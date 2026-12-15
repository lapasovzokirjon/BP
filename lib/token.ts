import { SignJWT, jwtVerify } from 'jose';

export type Session = { id: number; name: string; role: 'admin' | 'manager' };
export const COOKIE = 'crm_session';
const key = () => new TextEncoder().encode(process.env.AUTH_SECRET || 'dev-secret-change-me-please-32chars');

export async function signSession(s: Session) {
  return new SignJWT({ ...s }).setProtectedHeader({ alg: 'HS256' }).setExpirationTime('30d').sign(key());
}
export async function readToken(t?: string): Promise<Session | null> {
  if (!t) return null;
  try { const { payload } = await jwtVerify(t, key()); return payload as unknown as Session; } catch { return null; }
}
