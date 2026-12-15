import bcrypt from 'bcryptjs';
import { q, one } from '@/lib/db';
import { handle, body, requireUser, HttpError } from '@/lib/http';

export const PATCH = handle(async (req, { params }) => {
  const me = await requireUser();
  const id = Number(params.id);
  const b: any = await body(req);
  // Har kim o'z parolini almashtira oladi; boshqalarini faqat admin
  if (me.id !== id && me.role !== 'admin') throw new HttpError(403, 'Faqat admin uchun');
  const sets: string[] = [], args: any[] = [];
  const set = (c: string, v: any) => { args.push(v); sets.push(`${c}=$${args.length}`); };
  if (b.password) { if (String(b.password).length < 6) throw new HttpError(400, 'Parol kamida 6 belgi'); set('pass_hash', await bcrypt.hash(String(b.password), 10)); }
  if (me.role === 'admin') {
    if ('name' in b && String(b.name).trim()) set('name', String(b.name).trim());
    if ('role' in b) set('role', b.role === 'admin' ? 'admin' : 'manager');
    if ('active' in b) {
      if (me.id === id && !b.active) throw new HttpError(400, "O'zingizni o'chira olmaysiz");
      set('active', !!b.active);
    }
  }
  if (!sets.length) return Response.json({ ok: true });
  if (me.role === 'admin' && (b.role === 'manager' || b.active === false)) {
    const t = await one<any>("select count(*)::int as n from users where role='admin' and active and id<>$1", [id]);
    const target = await one<any>('select role from users where id=$1', [id]);
    if (target?.role === 'admin' && t.n === 0) throw new HttpError(400, 'Kamida bitta faol admin qolishi kerak');
  }
  args.push(id);
  await q(`update users set ${sets.join(',')} where id=$${args.length}`, args);
  return Response.json({ ok: true });
});
