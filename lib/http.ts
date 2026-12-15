import { cookies } from 'next/headers';
import { COOKIE, readToken, Session } from './token';
import { one } from './db';
import { authSecret } from './settings';

export class HttpError extends Error {
  status: number;
  constructor(status: number, msg: string) { super(msg); this.status = status; }
}

export function handle(fn: (req: Request, ctx: any) => Promise<Response>) {
  return async (req: Request, ctx: any) => {
    try { return await fn(req, ctx); }
    catch (e: any) {
      const st = e instanceof HttpError ? e.status : 500;
      if (st === 500) console.error(e);
      return Response.json({ error: e?.message || 'Server xatosi' }, { status: st });
    }
  };
}

export async function getSession(): Promise<Session | null> {
  const t = cookies().get(COOKIE)?.value;
  if (!t) return null;
  try { return await readToken(t, await authSecret()); } catch { return null; }
}

// Har so'rovda foydalanuvchi hali faolligini tekshiradi (o'chirilgan xodim kira olmaydi)
export async function requireUser(admin = false): Promise<Session> {
  const s = await getSession();
  if (!s) throw new HttpError(401, 'Tizimga kiring');
  const u = await one<any>('select id,name,role,active from users where id=$1', [s.id]);
  if (!u || !u.active) throw new HttpError(401, 'Hisob faol emas');
  if (admin && u.role !== 'admin') throw new HttpError(403, 'Faqat admin uchun');
  return { id: u.id, name: u.name, role: u.role };
}

export async function body<T = any>(req: Request): Promise<T> {
  try { return await req.json(); } catch { throw new HttpError(400, "Noto'g'ri so'rov"); }
}
