import { q, one, logEvent } from '@/lib/db';
import { handle, body, requireUser, HttpError } from '@/lib/http';
import { normPhone, CATEGORIES } from '@/lib/util';
export const dynamic = 'force-dynamic';

const LIST = `select l.id,l.first_name,l.last_name,l.phone,l.city,l.category,l.stage,l.assignee_id,l.source,
  l.utm_source,l.utm_campaign,l.utm_content,l.utm_term,l.next_action_at,l.created_at,l.updated_at,u.name as assignee,
  l.course_price::float8 as course_price, c.name as course,
  coalesce((select sum(amount) from payments p where p.lead_id=l.id),0)::float8 as paid,
  (select e.text from events e where e.lead_id=l.id and e.kind in ('comment','touch') order by e.id desc limit 1) as last_note
  from leads l left join users u on u.id=l.assignee_id left join courses c on c.id=l.course_id`;

export const GET = handle(async (req) => {
  const me = await requireUser();
  const sp = new URL(req.url).searchParams;
  const where: string[] = [], args: any[] = [];
  const qs = (sp.get('q') || '').trim();
  if (qs) {
    args.push('%' + qs.toLowerCase() + '%');
    const digits = qs.replace(/\D/g, '');
    let w = `(lower(l.first_name||' '||l.last_name||' '||l.city||' '||coalesce(l.utm_campaign,'')||' '||coalesce(l.utm_content,'')||' '||coalesce(l.utm_term,'')) like $${args.length}`;
    if (digits.length >= 3) { args.push('%' + digits + '%'); w += ` or l.phone like $${args.length}`; }
    where.push(w + ')');
  }
  const src = sp.get('source');
  if (src === '_none') where.push(`coalesce(nullif(l.utm_source,''),l.source) is null`);
  else if (src) { args.push(src); where.push(`coalesce(nullif(l.utm_source,''),l.source)=$${args.length}`); }
  if (sp.get('mine') === '1') { args.push(me.id); where.push(`l.assignee_id=$${args.length}`); }
  if (sp.get('assignee')) { args.push(Number(sp.get('assignee'))); where.push(`l.assignee_id=$${args.length}`); }
  if (sp.get('today') === '1') where.push(`l.next_action_at is not null and l.next_action_at < (date_trunc('day', now() at time zone 'Asia/Tashkent') + interval '1 day') at time zone 'Asia/Tashkent' and l.stage not in ('lost','graduated')`);
  // Yopilgan bosqichlarda faqat oxirgi 60 kun ko'rsatiladi (qidiruvda hammasi)
  if (!qs) where.push(`(l.stage not in ('graduated','lost') or l.updated_at > now() - interval '60 days')`);
  const rows = await q(`${LIST} ${where.length ? 'where ' + where.join(' and ') : ''} order by l.updated_at desc limit 1500`, args);
  return Response.json({ leads: rows });
});

export const POST = handle(async (req) => {
  const me = await requireUser();
  const b: any = await body(req);
  const phone = normPhone(b.phone);
  if (!String(b.first_name || '').trim()) throw new HttpError(400, 'Ismni kiriting');
  if (phone.length !== 12) throw new HttpError(400, "Telefon raqami to'liq emas");
  const ex = await one<any>("select id from leads where phone=$1 and stage not in ('lost') order by id desc limit 1", [phone]);
  if (ex && !b.force) throw new HttpError(409, `Bu raqam bilan lead bor (#${ex.id})`);
  const lead = await one<any>(`insert into leads(first_name,last_name,phone,city,category,source,assignee_id,note)
     values($1,$2,$3,$4,$5,$6,$7,$8) returning id`,
    [String(b.first_name).trim(), String(b.last_name || '').trim(), phone, String(b.city || '').trim(),
     CATEGORIES.includes(b.category) ? b.category : 'B', String(b.source || 'manual'), b.assignee_id || me.id, String(b.note || '')]);
  await logEvent(lead.id, me.id, 'system', `Lead qo'lda qo'shildi (${me.name})`);
  return Response.json({ id: lead.id });
});
