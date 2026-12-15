import { q } from '@/lib/db';
import { handle, requireUser } from '@/lib/http';
export const dynamic = 'force-dynamic';

const cell = (v: any) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const csv = (h: string[], rows: any[][]) => '﻿' + [h.join(','), ...rows.map(r => r.map(cell).join(','))].join('\n');
const low = (s: any) => String(s || '').trim().toLowerCase();

export const GET = handle(async (req) => {
  await requireUser();
  const type = new URL(req.url).searchParams.get('type');
  let text = '', name = '';
  if (type === 'purchase') {
    // Meta oflayn yuklash: oxirgi 62 kun, API orqali ketmagan to'lovlar
    const rows = await q<any>(`select l.phone,l.first_name,l.last_name,l.city,p.paid_at::text as paid_at,p.amount::float8 as amount,p.id
      from payments p join leads l on l.id=p.lead_id
      where p.paid_at >= (now() at time zone 'Asia/Tashkent')::date - 62 and p.meta_status <> 'sent' order by p.paid_at`);
    text = csv(['phone', 'fn', 'ln', 'ct', 'country', 'event_name', 'event_time', 'value', 'currency', 'order_id'],
      rows.map(r => [r.phone, low(r.first_name), low(r.last_name), low(r.city).replace(/\s+/g, ''), 'uz', 'Purchase', r.paid_at + 'T12:00:00+05:00', r.amount, 'UZS', 'purchase_' + r.id]));
    name = 'meta_purchase.csv';
  } else if (type === 'audience') {
    const rows = await q<any>(`select distinct on (l.phone) l.phone,l.first_name,l.last_name,l.city,
      (select coalesce(sum(amount),0)::float8 from payments p where p.lead_id=l.id) as value
      from leads l where exists(select 1 from payments p where p.lead_id=l.id) and l.phone<>'' order by l.phone`);
    text = csv(['phone', 'fn', 'ln', 'ct', 'country', 'value'], rows.map(r => [r.phone, low(r.first_name), low(r.last_name), low(r.city).replace(/\s+/g, ''), 'uz', r.value]));
    name = 'meta_mijozlar.csv';
  } else {
    const rows = await q<any>(`select l.id,l.first_name,l.last_name,l.phone,l.city,l.category,l.stage,u.name as assignee,l.utm_source,l.utm_campaign,l.utm_content,
      (l.created_at at time zone 'Asia/Tashkent')::text as created,
      (select coalesce(sum(amount),0)::float8 from payments p where p.lead_id=l.id) as paid
      from leads l left join users u on u.id=l.assignee_id order by l.id`);
    text = csv(['id', 'ism', 'familiya', 'telefon', 'shahar', 'toifa', 'bosqich', 'masul', 'utm_source', 'utm_campaign', 'utm_content', 'yaratilgan', 'tolangan'],
      rows.map(r => [r.id, r.first_name, r.last_name, r.phone, r.city, r.category, r.stage, r.assignee, r.utm_source, r.utm_campaign, r.utm_content, String(r.created).slice(0, 16), r.paid]));
    name = 'barcha_leadlar.csv';
  }
  return new Response(text, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${name}"` } });
});
