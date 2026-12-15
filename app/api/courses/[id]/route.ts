import { q } from '@/lib/db';
import { handle, body, requireUser } from '@/lib/http';

export const PATCH = handle(async (req, { params }) => {
  await requireUser(true);
  const b: any = await body(req);
  const sets: string[] = [], args: any[] = [];
  const set = (c: string, v: any) => { args.push(v); sets.push(`${c}=$${args.length}`); };
  if ('name' in b && String(b.name).trim()) set('name', String(b.name).trim());
  if ('price' in b) set('price', Number(String(b.price).replace(/\D/g, '')) || 0);
  if ('months' in b) set('months', Math.max(0, Number(b.months) || 0));
  if ('days' in b) set('days', Math.max(0, Number(b.days) || 0));
  if ('active' in b) set('active', !!b.active);
  if (!sets.length) return Response.json({ ok: true });
  args.push(Number(params.id));
  await q(`update courses set ${sets.join(',')} where id=$${args.length}`, args);
  return Response.json({ ok: true });
});
