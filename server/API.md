# Xarajat backend — API kontrakti (v1)

Bitta Cloudflare Worker (`server/worker.js`, npm bog'liqliksiz, ES module) + Cloudflare D1 (SQLite) baza.
Deploy telefondan Cloudflare dashboard orqali bo'ladi: kodni "Quick edit"ga qo'yish, D1 ni bog'lash, secret'larni kiritish, cron qo'shish.

Moliyaviy daftar (yozuvlar, hisoblar, kreditlar) **serverga tushmaydi** — u Telegram CloudStorage'da qoladi.
Serverda faqat: foydalanuvchi, Premium muddati, to'lovlar, sovg'alar, ulashilgan qarz yozuvlari, eslatma sanalari, bot orqali kelgan qoralamalar.

## Sozlamalar (Worker env)
| Nomi | Turi | Izoh |
|---|---|---|
| `DB` | D1 binding | baza |
| `BOT_TOKEN` | secret | BotFather tokeni (faqat Cloudflare'da saqlanadi) |
| `WEBHOOK_SECRET` | secret | Telegram webhook `X-Telegram-Bot-Api-Secret-Token` |
| `SETUP_KEY` | secret | `/setup?key=` himoyasi |
| `ANTHROPIC_API_KEY` | secret, ixtiyoriy | Premium AI (Claude) |
| `APP_URL` | var | `https://azizbektursunovme.github.io/xarajat/` |
| `ALLOWED_ORIGIN` | var | `https://azizbektursunovme.github.io` |
| `OWNER_USERNAMES` | var | `azizbektursunovv` (vergul bilan bir nechta) — Premium abadiy tekin, `/stats` va `/refund` huquqi |

Cron: `0 4 * * *` (Toshkent 09:00) — eslatmalar.

## Autentifikatsiya (Mini App → API)
Har `/api/*` so'rovda header `X-Init-Data: <Telegram.WebApp.initData>`.
Worker Telegram algoritmi bilan tekshiradi: `secret = HMAC_SHA256(key="WebAppData", msg=BOT_TOKEN)`, `hash == hex(HMAC_SHA256(key=secret, msg=data_check_string))`, `data_check_string` = `hash`dan boshqa barcha maydonlar `key=value`, kalit bo'yicha saralangan, `\n` bilan. `auth_date` 30 kundan eski bo'lsa — 401.
Muvaffaqiyatli bo'lsa `users` jadvaliga upsert (`id, first_name, username, seen_at`).
CORS: `Access-Control-Allow-Origin: ALLOWED_ORIGIN`, headers `content-type, x-init-data`, methods `GET, POST, OPTIONS`.
Javob: `{ "ok": true, ... }` yoki `{ "ok": false, "error": "<code>", "message": "<o'zbekcha matn>" }` (HTTP 4xx/5xx).

## Tariflar
| id | oy | Stars |
|---|---|---|
| `m1` | 1 | 100 |
| `m6` | 6 | 350 |
| `y1` | 12 | 500 |

Hammasi bir martalik xarid (avtomatik yangilanmaydi). Premium muddati: `premium_until = max(bugun, premium_until) + N oy`.

## Endpointlar

### `GET /api/me`
```json
{ "ok": true,
  "user": { "id": 1, "first_name": "Azizbek", "username": "azizbektursunovv" },
  "premium": { "active": true, "until": "2027-05-17", "owner": true },
  "bot": { "username": "xarajattt_bot" },
  "plans": [ { "id": "m1", "months": 1, "stars": 100 }, { "id": "m6", "months": 6, "stars": 350 }, { "id": "y1", "months": 12, "stars": 500 } ],
  "reminders": { "enabled": false },
  "gifts": [ { "code": "AB12CD34", "months": 6, "note": "Tug'ilgan kuning bilan!", "redeemed": false, "to_name": null, "link": "https://t.me/xarajattt_bot?start=gift_AB12CD34", "created_at": "..." } ] }
```
`owner` bo'lsa `until: null`, `active: true`.

### `POST /api/invoice`  body `{ "plan": "m1|m6|y1", "gift": false, "note": "≤140 belgi, faqat sovg'a uchun" }`
`orders` qatorini yaratadi (id = tasodifiy 16 belgi) va `createInvoiceLink` (currency `XTR`, `provider_token` bo'sh, bitta narx, `payload` = order id) qaytaradi:
`{ "ok": true, "link": "https://t.me/$...", "order": "..." }`

### `GET /api/draft?id=ID` → `{ "ok": true, "draft": { "id", "kind": "tx|loan|debt", "data": {...}, "text": "asl matn", "created_at" } }` (faqat egasiga)
### `POST /api/draft/done` body `{ "id": "..." }` → `{ "ok": true }`

### `POST /api/parse` body `{ "text": "..." }` — faqat Premium. Claude bilan ajratadi.
Javob `{ "ok": true, "kind": "tx|loan|debt|unknown", "data": {...} }`.
- `loan`/`debt` uchun `data` maydonlari ilovadagi `AI_FIELDS` bilan bir xil:
  `kind, loanType, name, lender, person, dir, amount, total, markupPct, ratePct, termMonths, scheme, paidMonths, payDay, issued, limit, used, currency, due, note`
- `tx` uchun: `{ "type": "exp|inc", "amount": 45000, "currency": "UZS|USD", "date": "YYYY-MM-DD|null", "note": "do'kon/izoh|null", "catHint": "food|transport|home|cafe|comm|health|clothes|other|salary|freelance|other-inc|credit|null", "accHint": "karta oxirgi 4 raqami yoki nomi|null" }`
Premium bo'lmasa: 403 `{ error: "premium" }`. Kalit yo'q bo'lsa: 503 `{ error: "ai_off" }`.

### `POST /api/debt-share` body `{ "dir": "given|taken", "amount": 2000000, "currency": "UZS|USD", "date": "YYYY-MM-DD", "due": "YYYY-MM-DD|null", "note": "≤140|null", "person": "Ali" }`
Ulashish tokeni (10 belgi) yaratadi. Kunlik limit: 20 ta. → `{ "ok": true, "token": "...", "link": "https://t.me/<bot>?start=debt_<token>" }`

### `GET /api/debt-shares` → `{ "ok": true, "mine": [ { "token", "status": "pending|accepted|rejected", "other_name", "amount", "currency", "dir", "due", "created_at", "responded_at" } ], "toMe": [ { "token", "owner_name", "amount", "currency", "dir", "date", "due", "note", "status" } ] }`
`toMe` — boshqalar menga yuborgan va men javob bergan/kutayotgan yozuvlar. `dir` har doim **yaratuvchining** nuqtai nazaridan.

### `POST /api/reminders` body `{ "enabled": true, "items": [ { "id": "loan-lb-7", "date": "2026-12-16", "text": "TBC krediti: 1 404 454 soʻm" } ] }`
Faqat Premium yoqa oladi (`enabled:false` hamma uchun). Foydalanuvchining eski elementlari almashtiriladi (max 100, `text` ≤120). → `{ "ok": true, "enabled": true, "count": 12 }`

## Bot (webhook `POST /tg`, header `X-Telegram-Bot-Api-Secret-Token == WEBHOOK_SECRET`)
- `/start` — salomlashuv: logo rasmi (`APP_URL + 'brand/xarajat-640.png'`), qisqa tanishtiruv, tugmalar: `📒 Daftarni ochish` (web_app → APP_URL), `⭐ Premium`, `🎁 Sovg'a qilish`, `❓ Yordam`.
- `/start gift_<CODE>` — sovg'ani olish (o'zi sotib olgan sovg'ani o'zi ololmaydi, bir marta), ikkala tomonga xabar.
- `/start debt_<TOKEN>` — qarz kartasi + `✅ Tasdiqlayman` / `❌ Rad etaman` (callback `debt:<TOKEN>:yes|no`), yaratuvchiga xabar. O'z yozuvini o'zi tasdiqlay olmaydi.
- `/premium` — 3 ta tarif tugmasi (callback `buy:<plan>` → `sendInvoice`), `/gift` — sovg'a tariflari (callback `gift:<plan>`).
- `/help` — qisqa yordam.
- `pre_checkout_query` — order mavjud va summa mos bo'lsa `ok:true`, aks holda xato matni bilan `ok:false`.
- `successful_payment` — `payments`ga yozish (`telegram_payment_charge_id` noyob), order'ni yopish; sovg'a bo'lsa kod yaratib, xaridorga chiroyli "sovg'a cheki" xabari + ulashish tugmasi (`https://t.me/share/url?url=<gift link>&text=...`); aks holda Premium muddatini uzaytirib rahmat xabari.
- Oddiy matn (masalan bank SMS'i) — Premium bo'lsa Claude bilan ajratib `drafts`ga yozadi va javob: qisqa xulosa + `➕ Ilovada qo'shish` (web_app → `APP_URL?draft=<id>`). Premium bo'lmasa — Premium taklifi.
- Egasi uchun: `/stats` (foydalanuvchilar, faol Premium, shu oy va jami Stars), `/refund <charge_id>` (`refundStarPayment` + Premium'ni qaytarish).

## `GET /setup?key=SETUP_KEY`
`getMe`, `setWebhook(url=<origin>/tg, secret_token, allowed_updates=[message, callback_query, pre_checkout_query])`, `setMyCommands`, `setMyDescription`, `setMyShortDescription`, `setChatMenuButton(web_app "Daftar" → APP_URL)`. Natijani JSON qaytaradi.

## Baza (D1) — `server/schema.sql`
`users, orders, payments, gifts, debt_shares, reminders, drafts` (ustunlar schema.sql da).

## Tillar
Bot matnlari: `uz` (lotin, standart), `uz-Cyrl` (lotindan transliteratsiya), `ru`. Til: `users.lang` (ilova `/api/me?lang=` bilan yuboradi) yoki Telegram `language_code` (`ru*` → `ru`), aks holda `uz`.
