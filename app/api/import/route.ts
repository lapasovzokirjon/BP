import { q, one, logEvent } from '@/lib/db';
import { handle, body, requireUser, HttpError } from '@/lib/http';
import { addPayment } from '@/lib/payments';
import { normPhone, METHODS, todayTZ } from '@/lib/util';

// Daftardagi sotilgan o'quvchilarni ommaviy kiritish
export const POST = handle(async (req) => {
  const me = await requireUser();
  const { rows } = await body<{ rows: any[] }>(req);
  if (!Array.isArray(rows) || !rows.length) throw new HttpError(400, "Ro'yxat bo'sh");
  if (rows.length > 300) throw new HttpError(400, "Bir martada 300 tagacha qator");
  const out: any[] = [];
  for (const r of rows) {
    const phone = normPhone(r.phone);
    const amount = Number(String(r.amount ?? '').replace(/\D/g, ''));
    const date = /^\d{4}-\d{2}-\d{2}$/.test(r.paid_at || '') ? r.paid_at : '';
    if (phone.length !== 12 || !amount || !date || date > todayTZ()) { out.push({ phone: r.phone, ok: false, error: 'telefon, summa yoki sana xato' }); continue; }
    let lead = await one<any>("select id from leads where phone=$1 order by id desc limit 1", [phone]);
    if (!lead) {
      lead = await one<any>(`insert into leads(first_name,last_name,phone,city,category,source,assignee_id,stage)
        values($1,$2,$3,$4,$5,'daftar',$6,'studying') returning id`,
        [String(r.first_name || '').trim(), String(r.last_name || '').trim(), phone, String(r.city || '').trim(), r.category || 'B', me.id]);
      await logEvent(lead.id, me.id, 'system', 'Daftardan import qilindi');
    }
    const dup = await one<any>('select id from payments where lead_id=$1 and amount=$2 and paid_at=$3', [lead.id, amount, date]);
    if (dup) { out.push({ phone, ok: false, error: "bu to'lov allaqachon bor", lead: lead.id }); continue; }
    const p = await addPayment(lead.id, me.id, amount, date, METHODS.includes(r.method) ? r.method : 'Naqd', { notify: false });
    out.push({ phone, ok: true, lead: lead.id, meta: p.meta.status });
  }
  return Response.json({ results: out });
});
