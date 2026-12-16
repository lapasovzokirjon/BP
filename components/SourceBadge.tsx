// Lead qaysi kanaldan kelganini rangli belgi bilan ko'rsatadi
const MAP: [RegExp, string, string][] = [
  [/^(ig|insta)/i, 'Instagram', '#d62976'],
  [/^(fb|face)/i, 'Facebook', '#1877f2'],
  [/tele|^tg/i, 'Telegram', '#229ed9'],
  [/google|^gads/i, 'Google', '#34a853'],
  [/tiktok/i, 'TikTok', '#111'],
  [/sayt|site|web/i, 'Sayt', '#0b7285'],
  [/daftar/i, 'Daftar', '#868e96'],
  [/qo'ng'iroq|call/i, "Qo'ng'iroq", '#7c4dff'],
  [/^manual$/i, "Qo'lda", '#868e96'],
  [/^bot$/i, 'Sayt (bot)', '#0b7285'],
  [/tanish/i, 'Tanish orqali', '#e8590c'],
  [/ofis/i, 'Ofisga keldi', '#5c940d'],
];
export function sourceOf(l: any): [string, string] {
  const s = String(l.utm_source || l.source || '').trim();
  if (!s) return ['Noma\'lum', '#adb5bd'];
  for (const [re, n, c] of MAP) if (re.test(s)) return [n, c];
  return [s, '#495057'];
}
export function SourceBadge({ l }: { l: any }) {
  const [n, c] = sourceOf(l);
  const paid = /paid|cpc|cpm/i.test(String(l.utm_medium || '')) || !!l.utm_campaign;
  return <span className="pill" style={{ background: c, color: '#fff' }} title={l.utm_campaign || ''}>{n}{paid ? ' · reklama' : ''}</span>;
}
