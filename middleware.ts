import { NextResponse, type NextRequest } from 'next/server';
import { COOKIE } from './lib/token';

// Bu yerda faqat cookie borligi tekshiriladi; to'liq tekshiruv har bir API so'rovida bo'ladi
const OPEN = ['/login', '/api/auth/', '/api/bot/'];

export function middleware(req: NextRequest) {
  const p = req.nextUrl.pathname;
  if (OPEN.some(o => p.startsWith(o))) return NextResponse.next();
  if (!req.cookies.get(COOKIE)?.value) {
    if (p.startsWith('/api/')) return NextResponse.json({ error: 'Tizimga kiring' }, { status: 401 });
    const u = new URL('/login', req.url);
    if (p !== '/') u.searchParams.set('next', p);
    return NextResponse.redirect(u);
  }
  return NextResponse.next();
}
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|robots.txt).*)'] };
