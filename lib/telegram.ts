import { getSetting } from './settings';

export async function notify(text: string) {
  try {
    const t = await getSetting('telegram_bot_token'), c = await getSetting('telegram_chat_id');
    if (!t || !c) return;
    await fetch(`https://api.telegram.org/bot${t}/sendMessage`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: c, text, disable_web_page_preview: true }),
    });
  } catch { /* xabar ketmasa ham CRM ishlayveradi */ }
}
