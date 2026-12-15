import { q, one, logEvent } from '@/lib/db';
import { handle, body, requireUser, HttpError } from '@/lib/http';
import { normPhone, STAGE_IDS, stageName, CATEGORIES } from '@/lib/util';
export const dynamic = 'force-dynamic';

export const GET = handle(async (_req, { params }) => {
  await requireUser();
  const id = Number(params.id);
  const lead = await one<any>('select l.*, u.name as assignee from leads l left join users u on u.id=l.assignee_id where l.id=$1', [id]);
  if (!lead) throw new HttpError(404, 'Lead topilmadi');
  const [events, payments] = await Promise.all([
    q('select e.id,e.kind,e.text,e.created_at,u.name as user from events e left join users u on u.id=e.user_id where e.lead_id=$1 order by e.id desc', [id]),
    q('select p.id,p.amount::float8 as amount,p.paid_at::text as paid_at,p.method,p.meta_status,p.meta_error,p.created_at,u.name as user from payments p left join users u on u.id=p.user_id where p.lead_id=$1 order by p.paid_at desc, p.id desc', [id]),
  ]);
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
