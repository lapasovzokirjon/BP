export const STAGES = [
  { id: 'new', name: 'Yangi lead', color: '#2f6fed' },
  { id: 'contact', name: "Bog'lanildi", color: '#7c4dff' },
  { id: 'thinking', name: "O'ylayapti", color: '#f59f00' },
  { id: 'paid', name: "To'lov qildi", color: '#12b886' },
  { id: 'studying', name: "O'qiyapti", color: '#0b7285' },
  { id: 'graduated', name: 'Bitirdi', color: '#495057' },
  { id: 'lost', name: 'Rad etdi', color: '#e03131' },
];
export const STAGE_IDS = STAGES.map(s => s.id);
export const stageName = (id: string) => STAGES.find(s => s.id === id)?.name || id;
export const METHODS = ['Naqd', 'Karta', 'Click', 'Payme', "Bo'lib to'lash"];
export const CATEGORIES = ['B', 'BC', 'C', 'A', 'D', 'Boshqa'];

export function normPhone(p: any): string {
  let d = String(p ?? '').replace(/\D/g, '');
  if (d.length === 9) d = '998' + d;
  if (d.length === 13 && d.startsWith('0998')) d = d.slice(1);
  return d;
}
export function showPhone(d: string): string {
  if (!d) return '';
  return d.length === 12 ? `+${d.slice(0, 3)} ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10)}` : d;
}
export function som(n: any): string {
  return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + " so'm";
}
// Toshkent vaqti bo'yicha bugungi sana YYYY-MM-DD
export function todayTZ(d = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tashkent', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}
export function fmtDate(s: any): string {
  if (!s) return '';
  const str = typeof s === 'string' ? s : new Date(s).toISOString();
  const [y, m, d] = str.slice(0, 10).split('-');
  return `${d}.${m}.${y}`;
}
export function fmtDateTime(s: any): string {
  if (!s) return '';
  return new Intl.DateTimeFormat('ru-RU', { timeZone: 'Asia/Tashkent', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(s));
}
export function daysAgo(ymd: string): number {
  const a = Date.parse(todayTZ() + 'T00:00:00Z'), b = Date.parse(String(ymd).slice(0, 10) + 'T00:00:00Z');
  return Math.round((a - b) / 864e5);
}

// Boshlanish sanasiga oy va kun qo'shib tugash sanasini hisoblaydi (YYYY-MM-DD)
export function addPeriod(start: string, months: number, days: number): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start || '')) return '';
  const [y, m, d] = start.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + (months || 0), 1));
  const last = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate();
  dt.setUTCDate(Math.min(d, last) + (days || 0));
  return dt.toISOString().slice(0, 10);
}
export function durationText(months: number, days: number): string {
  const p = [];
  if (months) p.push(`${months} oy`);
  if (days) p.push(`${days} kun`);
  return p.join(' ') || '—';
}

// Botdagi "To'lov tushdi" havolasidan imzolangan kodni ajratib oladi
export function parseBotToken(v: any): string | null {
  const s = String(v ?? '').trim();
  if (!s) return null;
  const m = s.match(/\/purchase\/([A-Za-z0-9_\-]+\.[a-f0-9]{64})/);
  if (m) return m[1];
  if (/^[A-Za-z0-9_\-]+\.[a-f0-9]{64}$/.test(s)) return s;
  return null;
}
