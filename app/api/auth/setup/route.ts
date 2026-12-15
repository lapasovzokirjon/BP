import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { q, one } from '@/lib/db';
import { handle, body, HttpError } from '@/lib/http';
import { signSession, COOKIE } from '@/lib/token';
import { authSecret } from '@/lib/settings';
export const dynamic = 'force-dynamic';

// Birinchi ishga tushirish: hali hech bir xodim bo'lmasa, admin yaratiladi
export const GET = handle(async () => {
  const n = await one<any>('select count(*)::int as n from users');
  return Response.json({ needed: n.n === 0 });
});

export const POST = handle(async (req) => {
  const b: any = await body(req);
  const name = String(b.name || '').trim(), login = String(b.login || '').trim().toLowerCase(), pw = String(b.password || '');
  if (!name || !login) throw new HttpError(400, 'Ism va loginni kiriting');
  if (pw.length < 8) throw new HttpError(400, 'Parol kamida 8 belgi');
  const u = await one<any>(`insert into users(name,login,pass_hash,role)
      select $1,$2,$3,'admin' where not exists(select 1 from users) returning *`, [name, login, await bcrypt.hash(pw, 10)]);
  if (!u) throw new HttpError(403, 'Admin allaqachon yaratilgan. Login orqali kiring.');
  const token = await signSession({ id: u.id, name: u.name, role: 'admin' }, await authSecret());
  cookies().set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30 });
  return Response.json({ ok: true });
});
