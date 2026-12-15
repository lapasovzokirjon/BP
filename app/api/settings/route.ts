import crypto from 'crypto';
import { handle, body, requireUser } from '@/lib/http';
import { getSetting, setSetting, fromEnv, botKey } from '@/lib/settings';
export const dynamic = 'force-dynamic';

const PUBLIC = ['meta_pixel_id', 'meta_event_source_url', 'meta_action_source', 'telegram_chat_id', 'app_url'];
const SECRET = ['meta_access_token', 'meta_test_event_code', 'telegram_bot_token'];

export const GET = handle(async (req) => {
  await requireUser(true);
  const out: any = { origin: new URL(req.url).origin, bot_api_key: await botKey(), env: {} };
  for (const k of PUBLIC) { out[k] = await getSetting(k); out.env[k] = fromEnv(k); }
  for (const k of SECRET) { out[k + '_set'] = !!(await getSetting(k)); out.env[k] = fromEnv(k); }
  return Response.json(out);
});

export const POST = handle(async (req) => {
  await requireUser(true);
  const b: any = await body(req);
  for (const k of [...PUBLIC, ...SECRET]) if (k in b && typeof b[k] === 'string') await setSetting(k, b[k].trim());
  if (b.regen_bot_key) await setSetting('bot_api_key', crypto.randomBytes(20).toString('hex'));
  return Response.json({ ok: true });
});
