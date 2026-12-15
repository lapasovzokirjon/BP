import { q, one, logEvent } from './db';
import { sendPurchaseAuto } from './meta';
import { notify } from './telegram';
import { som, fmtDate, showPhone } from './util';

export async function addPayment(leadId: number, userId: number | null, amount: number, paidAt: string, method: string, opts: { notify?: boolean } = {}) {
  const lead = await one<any>('select * from leads where id=$1', [leadId]);
  if (!lead) throw new Error('Lead topilmadi');
  const pay = await one<any>(
    'insert into payments(lead_id,amount,paid_at,method,user_id) values($1,$2,$3,$4,$5) returning id, amount::float8 as amount, paid_at::text as paid_at',
    [leadId, amount, paidAt, method, userId]);
  if (['new', 'contact', 'thinking', 'lost'].includes(lead.stage)) {
    await q("update leads set stage='paid', updated_at=now() where id=$1", [leadId]);
  }
  const res = await sendPurchaseAuto(lead, pay);
  await q('update payments set meta_status=$1, meta_error=$2 where id=$3', [res.status, res.error || null, pay.id]);
  const metaTxt = res.status === 'sent' ? "Meta'ga yuborildi" : res.status === 'csv' ? 'Meta: CSV orqali yuklash kerak' : res.status === 'skipped' ? 'Meta: bot havolasi yo\'q' : 'Meta xato: ' + res.error;
  await logEvent(leadId, userId, 'payment', `To'lov: ${som(amount)} (${method}, ${fmtDate(paidAt)}). ${metaTxt}`);
  if (opts.notify !== false) {
    await notify(`✅ To'lov qayd etildi\n👤 ${lead.first_name} ${lead.last_name}\n📞 ${showPhone(lead.phone)}\n💵 ${som(amount)} (${method})\n📅 ${fmtDate(paidAt)}\n📊 ${metaTxt}`);
  }
  return { id: pay.id, meta: res };
}
