import crypto from 'crypto';
import { daysAgo, todayTZ } from './util';
import { getSetting } from './settings';

const h = (v: any) => crypto.createHash('sha256').update(String(v).trim().toLowerCase()).digest('hex');

export type MetaResult = { status: 'sent' | 'error' | 'csv' | 'skipped'; error?: string };

/**
 * Purchase hodisasini Meta Conversions API'ga yuboradi.
 * - event_time: bugungi to'lov bo'lsa hozirgi vaqt, aks holda o'sha kun 12:00 (Toshkent)
 * - 7 kundan eski to'lov API orqali qabul qilinmaydi -> 'csv' (Export bo'limidan yuklanadi)
 * - event_id = purchase_<to'lov id> -> qayta yuborilsa ham Meta ikki marta sanamaydi
 */
export async function sendPurchase(lead: any, pay: { id: number; amount: number; paid_at: string }): Promise<MetaResult> {
  const PIXEL = await getSetting('meta_pixel_id'), TOKEN = await getSetting('meta_access_token');
  if (!PIXEL || !TOKEN) return { status: 'skipped', error: 'Pixel ID / token kiritilmagan (Sozlamalar)' };
  const day = String(pay.paid_at).slice(0, 10);
  const age = daysAgo(day);
  if (age > 7) return { status: 'csv', error: "To'lov 7 kundan eski: Export -> Purchase CSV orqali yuklang" };
  const now = Math.floor(Date.now() / 1000);
  const event_time = day === todayTZ() || age < 0 ? now : Math.min(now, Math.floor(Date.parse(day + 'T12:00:00+05:00') / 1000));

  const source = (await getSetting('meta_action_source')) || 'website';
  const ud: any = { country: [h('uz')], external_id: [h('lead_' + lead.id)] };
  if (lead.phone) ud.ph = [h(lead.phone)];
  if (lead.first_name) ud.fn = [h(lead.first_name)];
  if (lead.last_name) ud.ln = [h(lead.last_name)];
  if (lead.city) ud.ct = [h(String(lead.city).replace(/\s+/g, ''))];
  if (lead.fbc) ud.fbc = lead.fbc;
  if (lead.fbp) ud.fbp = lead.fbp;
  if (source === 'website') {
    if (lead.client_ip) ud.client_ip_address = lead.client_ip;
    if (lead.user_agent) ud.client_user_agent = lead.user_agent;
  }
  const ev: any = {
    event_name: 'Purchase', event_time, event_id: 'purchase_' + pay.id, action_source: source,
    user_data: ud, custom_data: { value: Number(pay.amount), currency: 'UZS' },
  };
  if (source === 'website') ev.event_source_url = (await getSetting('meta_event_source_url')) || (await getSetting('app_url')) || 'https://bekzod-prava.vercel.app';
  const payload: any = { data: [ev] };
  const tec = await getSetting('meta_test_event_code');
  if (tec) payload.test_event_code = tec;

  try {
    const r = await fetch(`https://graph.facebook.com/v21.0/${PIXEL}/events?access_token=${encodeURIComponent(TOKEN)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
    });
    const j: any = await r.json().catch(() => ({}));
    if (r.ok && j.events_received >= 1) return { status: 'sent' };
    return { status: 'error', error: j?.error?.error_user_msg || j?.error?.message || 'HTTP ' + r.status };
  } catch (e: any) {
    return { status: 'error', error: e?.message || 'Tarmoq xatosi' };
  }
}
