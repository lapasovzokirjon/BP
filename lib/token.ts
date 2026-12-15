import { SignJWT, jwtVerify } from 'jose';

export type Session = { id: number; name: string; role: 'admin' | 'manager' };
export const COOKIE = 'crm_session';
const enc = (s: string) => new TextEncoder().encode(s);

export async function signSession(s: Session, secret: string) {
  return new SignJWT({ ...s }).setProtectedHeader({ alg: 'HS256' }).setExpirationTime('30d').sign(enc(secret));
}
export async function readToken(t: string | undefined, secret: string): Promise<Session | null> {
  if (!t) return null;
  try { const { payload } = await jwtVerify(t, enc(secret)); return payload as unknown as Session; } catch { return null; }
}
