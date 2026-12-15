import { handle, body, requireUser, HttpError } from '@/lib/http';
import { addPayment } from '@/lib/payments';
import { METHODS, todayTZ } from '@/lib/util';

export const POST = handle(async (req, { params }) => {
  const me = await requireUser();
  const b: any = await body(req);
  const amount = Number(String(b.amount ?? '').replace(/\D/g, ''));
  if (!amount) throw new HttpError(400, "Summani kiriting");
  const paidAt = /^\d{4}-\d{2}-\d{2}$/.test(b.paid_at || '') ? b.paid_at : todayTZ();
  if (paidAt > todayTZ()) throw new HttpError(400, 'Kelajakdagi sana bo\'lmaydi');
  const r = await addPayment(Number(params.id), me.id, amount, paidAt, METHODS.includes(b.method) ? b.method : 'Naqd');
  return Response.json(r);
});
