'use client';
export async function api<T = any>(url: string, opts: { method?: string; body?: any } = {}): Promise<T> {
  const r = await fetch(url, {
    method: opts.method || (opts.body ? 'POST' : 'GET'),
    headers: opts.body ? { 'Content-Type': 'application/json' } : undefined,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    cache: 'no-store',
  });
  if (r.status === 401 && !url.includes('/api/auth/')) { location.href = '/login?next=' + encodeURIComponent(location.pathname); throw new Error('Tizimga kiring'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Xato: ' + r.status);
  return j as T;
}
