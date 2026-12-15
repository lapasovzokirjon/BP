# Bekzod Prava CRM

Avtomaktab uchun Bitrix'ga o'xshash CRM: lead voronkasi, menejerlar, to'lovlar, Meta Purchase (Conversions API), hisobotlar.
Telefon va kompyuterda ishlaydi. Next.js + PostgreSQL. Vercel'da bepul tarifda ham ishlaydi.

## Imkoniyatlar

- **Voronka (kanban):** Yangi lead → Bog'lanildi → O'ylayapti → To'lov qildi → O'qiyapti → Bitirdi / Rad etdi. Kompyuterda kartani sudrab o'tkazasiz, telefonda bosqich tugmalari orqali ishlaysiz.
- **Lead kartasi:** telefon (bosilsa qo'ng'iroq qiladi), UTM, izohlar va to'liq tarix, keyingi qo'ng'iroq vaqti, mas'ul xodim, rad etish sababi.
- **To'lov qo'shish:** to'lov kiritilishi bilan Purchase hodisasi Meta'ga ketadi:
  - `event_time` to'lov vaqti, lead sanasi emas;
  - `event_id` har bir to'lov uchun alohida, shuning uchun qayta bosilsa ham Meta ikki marta sanamaydi;
  - Meta javobini tekshiradi: ✅ ketdi yoki ❌ xato (xato bo'lsa "Qayta yuborish" tugmasi chiqadi);
  - 7 kundan eski to'lov "CSV orqali yuklang" deb belgilanadi va Purchase CSV fayliga tushadi.
- **Telegram bot ulanishi:** bot har bir yangi lead'ni CRM'ga yuboradi. Lead eng kam ochiq lead'i bor menejerga avtomatik biriktiriladi. 24 soat ichida shu raqamdan kelgan takroriy lead yangidan yaratilmaydi.
- **To'lov xabari:** to'lov kiritilganda Telegram guruhga xabar boradi (ixtiyoriy).
- **Bugungi ishlar:** qo'ng'iroq vaqti kelgan yoki o'tib ketgan leadlar ro'yxati.
- **Hisobot:** tushum, leadlar soni, konversiya va o'rtacha chek; kunlar, reklama kampaniyalari (`utm_campaign`) va xodimlar kesimida.
- **Yuklab olish:** Meta uchun Purchase CSV (62 kun), Custom Audience uchun mijozlar ro'yxati va barcha leadlar (Excel uchun).
- **Kurslar va o'quvchilar:** har bir o'quvchiga kurs biriktiriladi (B toifa, Express va boshqalar). Narx va tugash sanasi kursdan avtomatik olinadi, kerak bo'lsa qo'lda o'zgartiriladi. To'langan summa va qarz avtomatik hisoblanadi. Qarzi bor o'quvchiga hujjat berib bo'lmaydi: faqat admin alohida ruxsat bilan bera oladi. Imtihon yaqin qolib qarz bo'lsa, ogohlantirish chiqadi.
- **O'quvchilar sahifasi:** qarzdorlar, tugashiga 14 kun qolganlar, 7 kun ichida imtihonga kiradiganlar va hujjat kutayotganlar ro'yxati; jami qarz summasi.
- **Daftardan import:** eski sotuvlarni ro'yxat qilib joylashtirasiz, dastur ularni avtomatik lead va to'lov qilib kiritadi.
- **Xodimlar:** login va parollar, Admin yoki Menejer roli, xodimni o'chirib qo'yish. Menejer o'z parolini o'zi almashtiradi.

---

## O'rnatish (taxminan 5 daqiqa)

1. https://vercel.com/new sahifasida GitHub'dagi **BP** repozitoriyini tanlab, **Import → Deploy** qiling. Hech qanday sozlama kiritish shart emas.
2. Loyiha ichida **Storage → Create Database → Neon (Postgres)** ni tanlab, **Connect** qiling. `DATABASE_URL` avtomatik qo'shiladi.
3. **Deployments → ⋯ → Redeploy** qiling.
4. CRM manzilini oching. Birinchi ochilishda **admin yaratish** oynasi chiqadi: ism, login va parolni o'zingiz kiritasiz.
5. **Sozlamalar** bo'limida Meta Pixel ID va Conversions API tokenini kiriting. Telegram bot uchun manzil va kalit ham shu yerda ko'rinadi.
6. **Xodimlar** bo'limida menejerlarni qo'shing.

Maxfiy kalitlar (sessiya kaliti, bot kaliti) avtomatik yaratiladi va bazada saqlanadi. Xohlasangiz, ularni Vercel'ning Environment Variables bo'limida ham berishingiz mumkin (`.env.example`ga qarang). Vercel'dagi qiymat bazadagidan ustun turadi.

### 4. Meta'ni tekshirish
1. Events Manager → pixel → **Test events** bo'limida kodni oling va CRM'dagi **Sozlamalar → Test event code** maydoniga kiriting.
2. Istalgan lead'ga 1 000 so'm to'lov qo'shing: Test events'da Purchase paydo bo'lishi kerak.
3. Tekshirib bo'lgach, Test event code'ni o'chiring va sinov to'lovini ham o'chirib tashlang.

> Muhim: CRM ishga tushgach, Telegram'dagi eski "To'lov tushdi" tugmasidan foydalanishni to'xtating. To'lovni faqat CRM'da kiriting, aks holda bitta sotuv Meta'ga ikki marta ketadi.

---

## Telegram botni ulash

Bot lead'ni guruhga yuborgan joyda CRM'ga ham bitta so'rov yuborsin. CRM lead ID va havolani qaytaradi. Guruhdagi tugma o'sha havolaga olib borsin.

**So'rov:** `POST {CRM manzili}/api/bot/lead`, header: `x-api-key: <kalit>` (manzil va kalit CRM'dagi **Sozlamalar** sahifasida)

```json
{
  "first_name": "Ulugbek", "last_name": "Urinboev", "phone": "+998 94 274 66 84",
  "city": "Namangan", "license": "Yoq", "category": "B",
  "utm_source": "facebook", "utm_medium": "cpc", "utm_campaign": "BP - PURCHASE",
  "utm_content": "JIZZAX - TOF", "utm_term": "B toifa ayol - video",
  "fbc": "fb.1.1700000000.AbCdEf...", "fbp": "fb.1.1700000000.123456",
  "client_ip": "84.54.1.2", "user_agent": "Mozilla/5.0 ...", "source": "sayt"
}
```

`fbc`, `fbp`, `client_ip` va `user_agent`ni saytdagi forma yuborilgan paytda olib qo'ying (`_fbc` / `_fbp` cookie'lari). Ular bo'lsa, Meta to'lovni reklamaga ancha aniq bog'laydi.

**Javob:** `{"id": 15, "url": "https://bekzod-crm.vercel.app/leads/15"}`

### Node.js (Telegraf / grammY / oddiy fetch)
```js
const r = await fetch(process.env.CRM_URL + '/api/bot/lead', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.CRM_BOT_KEY },
  body: JSON.stringify({ first_name, last_name, phone, city, license,
    utm_source, utm_medium, utm_campaign, utm_content, utm_term, fbc, fbp, client_ip, user_agent }),
});
const { url } = await r.json();
// Guruhdagi xabar tugmasi:
reply_markup: { inline_keyboard: [[{ text: "📋 CRM'da ochish", url }]] }
```

### Python (aiogram / requests)
```python
import requests, os
r = requests.post(os.environ["CRM_URL"] + "/api/bot/lead",
    headers={"x-api-key": os.environ["CRM_BOT_KEY"]},
    json={"first_name": first_name, "last_name": last_name, "phone": phone, "city": city,
          "utm_campaign": utm_campaign, "utm_content": utm_content, "fbc": fbc, "fbp": fbp}, timeout=10)
url = r.json()["url"]
# InlineKeyboardButton(text="📋 CRM'da ochish", url=url)
```

Agar CRM javob bermasa (masalan, internet uzilsa), bot lead'ni guruhga baribir yuboraversin. Bunday lead'ni keyin CRM'da **+ Yangi lead** orqali qo'shish mumkin.

---

## Boshqa server yoki baza
- Neon/Vercel Postgres o'rniga istalgan PostgreSQL ishlaydi (Supabase, Railway, o'z serveringiz): `DATABASE_URL`ni o'zgartirsangiz kifoya.
- O'z serveringizda ishga tushirish: `npm install && npm run build && npm start` (Node 18+). Domenni Nginx orqali ulang.

## Xavfsizlik
- Parollar bcrypt bilan shifrlangan holda saqlanadi, sessiya 30 kun davom etadi.
- O'chirib qo'yilgan xodim keyingi so'rovdayoq tizimdan chiqariladi.
- Lead va to'lovni faqat admin o'chira oladi.
- Bot kaliti va Meta tokenini hech kimga bermang. Kalit tarqalib ketsa, Sozlamalar → "Yangi kalit yaratish" orqali almashtiring.
