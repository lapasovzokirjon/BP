import { NextResponse, type NextRequest } from 'next/server';
import { readToken, COOKIE } from './lib/token';

const OPEN = ['/login', '/api/auth/login', '/api/bot/'];

export async function middleware(req: NextRequest) {
  const p = req.nextUrl.pathname;
  if (OPEN.some(o => p.startsWith(o))) return NextResponse.next();
  const s = await readToken(req.cookies.get(COOKIE)?.value);
  if (!s) {
    if (p.startsWith('/api/')) return NextResponse.json({ error: 'Tizimga kiring' }, { status: 401 });
    const u = new URL('/login', req.url);
    if (p !== '/') u.searchParams.set('next', p);
    return NextResponse.redirect(u);
  }
  return NextResponse.next();
}
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|robots.txt).*)'] };
