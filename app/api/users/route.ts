import bcrypt from 'bcryptjs';
import { q, one } from '@/lib/db';
import { handle, body, requireUser, HttpError } from '@/lib/http';
export const dynamic = 'force-dynamic';

export const GET = handle(async () => {
  await requireUser(true);
  const users = await q(`select u.id,u.name,u.login,u.role,u.active,u.created_at,
    (select count(*)::int from leads l where l.assignee_id=u.id and l.stage in ('new','contact','thinking')) as open_leads
    from users u order by u.active desc, u.name`);
  return Response.json({ users });
});

export const POST = handle(async (req) => {
  await requireUser(true);
  const b: any = await body(req);
  const name = String(b.name || '').trim(), login = String(b.login || '').trim().toLowerCase(), pw = String(b.password || '');
  if (!name || !login) throw new HttpError(400, 'Ism va loginni kiriting');
  if (pw.length < 6) throw new HttpError(400, 'Parol kamida 6 belgi');
  if (await one('select id from users where lower(login)=$1', [login])) throw new HttpError(409, 'Bu login band');
  await q('insert into users(name,login,pass_hash,role) values($1,$2,$3,$4)', [name, login, await bcrypt.hash(pw, 10), b.role === 'admin' ? 'admin' : 'manager']);
  return Response.json({ ok: true });
});
