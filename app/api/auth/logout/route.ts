import { cookies } from 'next/headers';
import { COOKIE } from '@/lib/token';
export async function POST() {
  cookies().delete(COOKIE);
  return Response.json({ ok: true });
}
