import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { q, one } from '@/lib/db';
import { handle, body, HttpError } from '@/lib/http';
import { signSession, COOKIE } from '@/lib/token';
import { authSecret } from '@/lib/settings';

export const POST = handle(async (req) => {
  const { login, password } = await body(req);
  const l = String(login || '').trim().toLowerCase();
  if (!l || !password) throw new HttpError(400, 'Login va parolni kiriting');
  let u = await one<any>('select * from users where lower(login)=$1', [l]);
  // Birinchi ishga tushirish: hali admin yo'q bo'lsa, .env dagi ADMIN_LOGIN / ADMIN_PASSWORD bilan yaratiladi
  if (!u && process.env.ADMIN_LOGIN && l === process.env.ADMIN_LOGIN.toLowerCase() && password === process.env.ADMIN_PASSWORD) {
    const admins = await one<any>("select count(*)::int as n from users where role='admin'");
    if (admins.n === 0) {
      u = await one<any>("insert into users(name,login,pass_hash,role) values('Admin',$1,$2,'admin') returning *", [l, await bcrypt.hash(password, 10)]);
    }
  }
  if (!u || !(await bcrypt.compare(String(password), u.pass_hash))) throw new HttpError(401, "Login yoki parol noto'g'ri");
  if (!u.active) throw new HttpError(403, 'Hisobingiz o\'chirilgan');
  const token = await signSession({ id: u.id, name: u.name, role: u.role }, await authSecret());
  cookies().set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30 });
  return Response.json({ ok: true });
});
