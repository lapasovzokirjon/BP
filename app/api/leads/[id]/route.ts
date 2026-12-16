import { q, one, logEvent } from '@/lib/db';
import { handle, body, requireUser, HttpError } from '@/lib/http';
import { normPhone, STAGE_IDS, stageName, CATEGORIES, som, fmtDate, todayTZ, parseBotToken } from '@/lib/util';
export const dynamic = 'force-dynamic';

export const GET = handle(async (_req, { params }) => {
  await requireUser();
  const id = Number(params.id);
  const lead = await one<any>(`select l.*, l.course_price::float8 as course_price, l.study_start::text as study_start, l.study_end::text as study_end,
    l.exam_date::text as exam_date, l.docs_given_at::text as docs_given_at, u.name as assignee, c.name as course
    from leads l left join users u on u.id=l.assignee_id left join courses c on c.id=l.course_id where l.id=$1`, [id]);
  if (!lead) throw new HttpError(404, 'Lead topilmadi');
  const [events, payments] = await Promise.all([
    q('select e.id,e.kind,e.text,e.created_at,u.name as user from events e left join users u on u.id=e.user_id where e.lead_id=$1 order by e.id desc', [id]),
    q('select p.id,p.amount::float8 as amount,p.paid_at::text as paid_at,p.method,p.meta_status,p.meta_error,p.created_at,u.name as user from payments p left join users u on u.id=p.user_id where p.lead_id=$1 order by p.paid_at desc, p.id desc', [id]),
  ]);
  lead.has_bot = !!lead.bot_token; delete lead.bot_token;
  return Response.json({ lead, events, payments });
});

const TEXT = ['first_name', 'last_name', 'city', 'license', 'note', 'lost_reason'];

export const PATCH = handle(async (req, { params }) => {
  const me = await requireUser();
  const id = Number(params.id);
  const b: any = await body(req);
  const lead = await one<any>('select * from leads where id=$1', [id]);
  if (!lead) throw new HttpError(404, 'Lead topilmadi');
  const sets: string[] = [], args: any[] = [];
  const set = (col: string, v: any) => { args.push(v); sets.push(`${col}=$${args.length}`); };
  for (const k of TEXT) if (k in b) set(k, String(b[k] ?? '').slice(0, 4000));
  if ('phone' in b) { const p = normPhone(b.phone); if (p.length !== 12) throw new HttpError(400, "Telefon raqami to'liq emas"); set('phone', p); }
  if ('category' in b && CATEGORIES.includes(b.category)) set('category', b.category);
  if ('next_action_at' in b) set('next_action_at', b.next_action_at ? new Date(b.next_action_at) : null);
  if ('stage' in b && b.stage !== lead.stage) {
    if (!STAGE_IDS.includes(b.stage)) throw new HttpError(400, "Noma'lum bosqich");
    set('stage', b.stage);
    await logEvent(id, me.id, 'stage', `Bosqich: ${stageName(lead.stage)} → ${stageName(b.stage)}${b.stage === 'lost' && b.lost_reason ? ' (' + b.lost_reason + ')' : ''}`);
  }
  if ('assignee_id' in b && (b.assignee_id || null) !== lead.assignee_id) {
    const u = b.assignee_id ? await one<any>('select name from users where id=$1', [b.assignee_id]) : null;
    set('assignee_id', b.assignee_id || null);
    await logEvent(id, me.id, 'assign', `Mas'ul: ${u?.name || 'yo\'q'}`);
  }
  if ('bot_link' in b) {
    if (!b.bot_link) set('bot_token', null);
    else {
      const t = parseBotToken(b.bot_link);
      if (!t) throw new HttpError(400, "Havola noto'g'ri: Telegramdagi \"To'lov tushdi\" tugmasi havolasini qo'ying");
      set('bot_token', t);
      await logEvent(id, me.id, 'system', "Bot to'lov havolasi ulandi (Purchase bot orqali ketadi)");
    }
  }
  const D = (v: any) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
  if ('course_id' in b) {
    const c = b.course_id ? await one<any>('select id,name,price::float8 as price from courses where id=$1', [Number(b.course_id)]) : null;
    set('course_id', c?.id ?? null);
    if (!('course_price' in b)) set('course_price', c ? c.price : null);
    if ((c?.id ?? null) !== lead.course_id) await logEvent(id, me.id, 'course', c ? `Kurs: ${c.name}` : 'Kurs olib tashlandi');
  }
  if ('course_price' in b) {
    const pr = b.course_price === null || b.course_price === '' ? null : Number(String(b.course_price).replace(/\D/g, '')) || 0;
    set('course_price', pr);
    if (pr !== null && Number(lead.course_price) !== pr && lead.course_price != null) await logEvent(id, me.id, 'course', `Kurs narxi: ${som(pr)}`);
  }
  if ('study_start' in b) {
    set('study_start', D(b.study_start));
    // O'qish boshlangan bo'lsa -> "O'qiyapti"
    if (D(b.study_start) && D(b.study_start)! <= todayTZ() && ['new', 'contact', 'thinking', 'paid'].includes(lead.stage) && !('stage' in b)) {
      set('stage', 'studying');
      await logEvent(id, me.id, 'stage', "Bosqich avtomatik: O'qiyapti (o'qish boshlandi)");
    }
  }
  if ('study_end' in b) set('study_end', D(b.study_end));
  if ('exam_date' in b) {
    set('exam_date', D(b.exam_date));
    if (D(b.exam_date)) await logEvent(id, me.id, 'course', `Imtihon sanasi: ${fmtDate(b.exam_date)}`);
  }
  if ('docs_given' in b) {
    if (b.docs_given) {
      // Qarz bo'lsa hujjat berilmaydi (admin "force" bilan istisno qila oladi)
      const r = await one<any>('select coalesce(l.course_price,0)::float8 as price, coalesce((select sum(amount) from payments p where p.lead_id=l.id),0)::float8 as paid from leads l where l.id=$1', [id]);
      const debt = (r?.price || 0) - (r?.paid || 0);
      if (debt > 0 && !(b.force && me.role === 'admin')) throw new HttpError(409, `Qarz bor: ${som(debt)}. Avval qarzni yoping.`);
      set('docs_given_at', todayTZ());
      if (lead.stage !== 'graduated' && !('stage' in b)) { set('stage', 'graduated'); await logEvent(id, me.id, 'stage', 'Bosqich avtomatik: Bitirdi (hujjat berildi)'); }
      await logEvent(id, me.id, 'course', debt > 0 ? `Hujjat berildi (qarz bilan: ${som(debt)}, admin ruxsati)` : 'Hujjat berildi, qarz yo\'q');
    } else {
      set('docs_given_at', null);
      await logEvent(id, me.id, 'course', 'Hujjat berilgani bekor qilindi');
    }
  }
  if (!sets.length) return Response.json({ ok: true });
  args.push(id);
  await q(`update leads set ${sets.join(',')}, updated_at=now() where id=$${args.length}`, args);
  return Response.json({ ok: true });
});

export const DELETE = handle(async (_req, { params }) => {
  await requireUser(true);
  await q('delete from leads where id=$1', [Number(params.id)]);
  return Response.json({ ok: true });
});
