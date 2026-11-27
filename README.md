# EdEx Academy — Kirish testi

Planshetda ishlaydigan daraja aniqlash testi. Next.js 16 (App Router), TypeScript, Tailwind v4, Zustand, zod.
Backend va admin panel yo‘q: fanlar va savollar `data/` ichidagi JSON fayllarda.

## Ishga tushirish

```bash
npm install
cp .env.example .env.local   # keyin qiymatlarni to‘ldiring
npm run dev                  # http://localhost:3000
```

| Buyruq | Nima qiladi |
|---|---|
| `npm run dev` | Dev server |
| `npm run validate` | `data/` dagi JSON’larni tekshiradi (har `build` oldidan ham ishlaydi) |
| `npm test` | Vitest: engine, store, maska, API |
| `npm run build && npm start` | Production build |
| `npm run e2e` | Playwright (o‘rnatilgan Google Chrome bilan; avval `npm run build`) |

## Muhit o‘zgaruvchilari

| O‘zgaruvchi | Qayerda | Vazifasi |
|---|---|---|
| `NEXT_PUBLIC_RESET_PIN` | brauzer bundle’i | Yashirin menyu PIN’i (logoni 3 s bosib turish). Build paytida kodga yoziladi. |
| `TELEGRAM_BOT_TOKEN` | faqat server | @BotFather bergan token |
| `TELEGRAM_CHAT_ID` | faqat server | Natija keladigan chat(lar). Bir nechta admin: `111,222,333` |

Telegram sozlanmagan bo‘lsa ham ilova ishlaydi: natijalar planshetdagi navbatda turadi va sozlangach yuboriladi.

### Telegram: natija adminlarga kelishi uchun

1. `@BotFather` → `/newbot` → token oling.
2. Har bir admin o‘z Telegram’idan botga **`/start`** yozadi (bot birinchi bo‘lib yoza olmaydi).
3. `https://api.telegram.org/bot<TOKEN>/getUpdates` → har adminning `"chat":{"id": 123456789}` soni.
4. `TELEGRAM_CHAT_ID` ga vergul bilan yozing: `111111111,222222222`. O‘zgartirgach — **Redeploy**.

Kamida bitta adminga yetib borsa, natija yuborilgan hisoblanadi (qolganlarga qayta yuborilmaydi, aks holda takror xabar keladi). Yetmagan chat ID Vercel loglarida `[submit] chat … failed` bo‘lib ko‘rinadi.

## Vercel’ga joylash

1. Repozitoriyni GitHub’ga yuklang va Vercel’da **Add New → Project → Import** qiling. Framework avtomatik aniqlanadi (Next.js), sozlamalarni o‘zgartirish shart emas.
2. **Settings → Environment Variables** ga yuqoridagi 3 ta o‘zgaruvchini qo‘shing (Production).
3. **Deploy**. O‘zgaruvchilarni keyin o‘zgartirsangiz — **Redeploy** qiling (`NEXT_PUBLIC_*` build vaqtida o‘qiladi).
4. Planshetda saytni oching, brauzer menyusidan **«Bosh ekranga qo‘shish»** — to‘liq ekranli PWA bo‘lib ochiladi. Birinchi ochilishda barcha sahifalar oflayn uchun keshlanadi.

Yangi versiya chiqarganda `public/sw.js` dagi `VERSION` ni oshiring, aks holda planshetlar eski keshni ushlab qolishi mumkin.

## Savollarni almashtirish

- Fanlar, daraja chegaralari (`bands`), savollar soni va vaqt: `data/subjects.json`.
- Savollar: `data/questions/<fan>.json` — `{ "passages": [...], "questions": [...] }`.
- Turlar: `single`, `code` (`code`, `language`), `math` (`$…$` LaTeX faqat shu turda), `image` (`/public/questions/...`), `reading` (`passageId`), `audio`.
- `**so‘z**` — savoldagi so‘zni ajratib ko‘rsatadi.
- Har o‘zgarishdan keyin: `npm run validate`.

## Tuzilma

```
app/            ekranlar: / · /register · /subjects · /intro/[fan] · /test/[fan] · /result · /api/submit
components/     brand · ui · test · result · admin · subject
lib/engine/     pickQuestions, grade, resolveBand, buildResult (sof funksiyalar, testlar bilan)
lib/store/      Zustand + persist (sessiya, tarix, yuborilmagan natijalar navbati)
lib/submit/     /api/submit sxemasi, Telegram xabari, navbatni yuborish
data/           subjects.json va savollar
```
# edexleveltest
