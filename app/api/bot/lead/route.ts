import { q, one, logEvent } from '@/lib/db';
import { handle, body, HttpError } from '@/lib/http';
import { normPhone, parseBotToken } from '@/lib/util';
import { botKey, getSetting } from '@/lib/settings';

// Telegram bot / sayt yangi lead'ni shu manzilga yuboradi.
// Header: x-api-key: BOT_API_KEY
export const POST = handle(async (req) => {
  if (req.headers.get('x-api-key') !== await botKey()) throw new HttpError(401, 'API kalit noto\'g\'ri');
  const base = (await getSetting('app_url')) || new URL(req.url).origin;
  const b: any = await body(req);
  const phone = normPhone(b.phone);
  if (!phone && !b.first_name) throw new HttpError(400, 'phone yoki first_name kerak');
  const s = (v: any) => (v == null || v === '' ? null : String(v).slice(0, 500));

  // 24 soat ichida shu raqamdan lead bo'lsa, takror yaratilmaydi
  const dup = phone ? await one<any>("select id from leads where phone=$1 and created_at > now() - interval '24 hours' order by id desc limit 1", [phone]) : null;
  const botTok = parseBotToken(b.purchase_link || b.purchase_token);
  if (dup) {
    if (botTok) await q('update leads set bot_token=coalesce(bot_token,$1) where id=$2', [botTok, dup.id]);
    return Response.json({ id: dup.id, duplicate: true, url: `${base}/leads/${dup.id}` });
  }

  // Avtomatik taqsimlash: eng kam ochiq lead'i bor faol menejerga
  const m = await one<any>(`select u.id from users u
      left join leads l on l.assignee_id=u.id and l.stage in ('new','contact','thinking')
      where u.active and u.role='manager' group by u.id order by count(l.id), random() limit 1`);

  const lead = await one<any>(`insert into leads(first_name,last_name,phone,city,license,category,source,
      utm_source,utm_medium,utm_campaign,utm_content,utm_term,fbc,fbp,client_ip,user_agent,assignee_id,note,bot_token)
      values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19) returning id`,
    [s(b.first_name) || '', s(b.last_name) || '', phone, s(b.city) || '', s(b.license) || '', s(b.category) || 'B', s(b.source) || 'bot',
     s(b.utm_source), s(b.utm_medium), s(b.utm_campaign), s(b.utm_content), s(b.utm_term),
     s(b.fbc), s(b.fbp), s(b.client_ip), s(b.user_agent), m?.id ?? null, s(b.note) || '', botTok]);
  await logEvent(lead.id, null, 'system', `Lead tushdi (${s(b.source) || 'bot'})${b.utm_campaign ? ' · ' + b.utm_campaign : ''}`);
  return Response.json({ id: lead.id, url: `${base}/leads/${lead.id}` });
});
