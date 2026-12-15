import { q, logEvent } from '@/lib/db';
import { handle, body, requireUser, HttpError } from '@/lib/http';

export const POST = handle(async (req, { params }) => {
  const me = await requireUser();
  const { text } = await body(req);
  const t = String(text || '').trim();
  if (!t) throw new HttpError(400, 'Izoh bo\'sh');
  await logEvent(Number(params.id), me.id, 'comment', t.slice(0, 4000));
  await q('update leads set updated_at=now() where id=$1', [Number(params.id)]);
  return Response.json({ ok: true });
});
