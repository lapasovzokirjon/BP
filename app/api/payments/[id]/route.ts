import { q, one, logEvent } from '@/lib/db';
import { handle, requireUser, HttpError } from '@/lib/http';
import { sendPurchaseAuto } from '@/lib/meta';
import { som } from '@/lib/util';

// Meta'ga qayta yuborish (event_id bir xil, Meta takrorlamaydi)
export const POST = handle(async (_req, { params }) => {
  const me = await requireUser();
  const pay = await one<any>('select id, lead_id, amount::float8 as amount, paid_at::text as paid_at from payments where id=$1', [Number(params.id)]);
  if (!pay) throw new HttpError(404, 'To\'lov topilmadi');
  const lead = await one<any>('select * from leads where id=$1', [pay.lead_id]);
  const r = await sendPurchaseAuto(lead, pay);
  await q('update payments set meta_status=$1, meta_error=$2 where id=$3', [r.status, r.error || null, pay.id]);
  await logEvent(pay.lead_id, me.id, 'system', `Meta qayta yuborish (${som(pay.amount)}): ${r.status === 'sent' ? 'yuborildi' : r.error}`);
  return Response.json(r);
});

export const DELETE = handle(async (_req, { params }) => {
  const me = await requireUser(true);
  const pay = await one<any>('delete from payments where id=$1 returning lead_id, amount::float8 as amount', [Number(params.id)]);
  if (pay) await logEvent(pay.lead_id, me.id, 'system', `To'lov o'chirildi: ${som(pay.amount)} (Meta'dagi hodisa o'chmaydi)`);
  return Response.json({ ok: true });
});
