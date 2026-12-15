import { q, one } from '@/lib/db';
import { handle, body, requireUser, HttpError } from '@/lib/http';
export const dynamic = 'force-dynamic';

export const GET = handle(async () => {
  await requireUser();
  const courses = await q(`select id,name,price::float8 as price,months,days,active,sort,
    (select count(*)::int from leads l where l.course_id=c.id) as students from courses c order by active desc, sort, id`);
  return Response.json({ courses });
});

export const POST = handle(async (req) => {
  await requireUser(true);
  const b: any = await body(req);
  const name = String(b.name || '').trim();
  if (!name) throw new HttpError(400, 'Kurs nomini kiriting');
  const price = Number(String(b.price ?? '').replace(/\D/g, '')) || 0;
  const m = await one<any>('select coalesce(max(sort),0)+1 as s from courses');
  await q('insert into courses(name,price,months,days,sort) values($1,$2,$3,$4,$5)',
    [name, price, Math.max(0, Number(b.months) || 0), Math.max(0, Number(b.days) || 0), m.s]);
  return Response.json({ ok: true });
});
