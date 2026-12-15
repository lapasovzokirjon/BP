import crypto from 'crypto';
import { q, one } from './db';

// Sozlamalar bazada saqlanadi; .env da bo'lsa, o'sha ustun turadi
const ENV: Record<string, string> = {
  auth_secret: 'AUTH_SECRET', bot_api_key: 'BOT_API_KEY', meta_pixel_id: 'META_PIXEL_ID', meta_access_token: 'META_ACCESS_TOKEN',
  meta_test_event_code: 'META_TEST_EVENT_CODE', meta_event_source_url: 'META_EVENT_SOURCE_URL', meta_action_source: 'META_ACTION_SOURCE',
  telegram_bot_token: 'TELEGRAM_BOT_TOKEN', telegram_chat_id: 'TELEGRAM_CHAT_ID', app_url: 'APP_URL',
};
let cache: { at: number; map: Record<string, string> } | null = null;

async function all(): Promise<Record<string, string>> {
  if (cache && Date.now() - cache.at < 15000) return cache.map;
  await q('create table if not exists settings(key text primary key, value text not null)');
  const rows = await q<any>('select key,value from settings');
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  cache = { at: Date.now(), map };
  return map;
}
export async function getSetting(key: string): Promise<string> {
  const e = ENV[key] && process.env[ENV[key]];
  if (e) return e;
  return (await all())[key] || '';
}
export async function setSetting(key: string, value: string) {
  await q('create table if not exists settings(key text primary key, value text not null)');
  await q('insert into settings(key,value) values($1,$2) on conflict(key) do update set value=excluded.value', [key, value]);
  cache = null;
}
export function fromEnv(key: string) { return !!(ENV[key] && process.env[ENV[key]]); }

// Avtomatik yaratiladigan maxfiy kalitlar
export async function ensureSecret(key: string, bytes = 32): Promise<string> {
  const v = await getSetting(key);
  if (v) return v;
  const nv = crypto.randomBytes(bytes).toString('hex');
  await q('create table if not exists settings(key text primary key, value text not null)');
  await q('insert into settings(key,value) values($1,$2) on conflict(key) do nothing', [key, nv]);
  cache = null;
  return (await one<any>('select value from settings where key=$1', [key]))!.value;
}
export const authSecret = () => ensureSecret('auth_secret', 32);
export const botKey = () => ensureSecret('bot_api_key', 20);
