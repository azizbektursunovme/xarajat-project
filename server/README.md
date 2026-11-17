# Xarajat backend — telefondan oʻrnatish

Bu papkada bot va ilova uchun server bor: `worker.js` (Cloudflare Worker) va `schema.sql` (baza).
Hammasi bepul Cloudflare tarifida ishlaydi. Kompyuter kerak emas — faqat telefon brauzeri (Chrome yoki Safari).

Daftardagi yozuvlar serverga tushmaydi, ular Telegram'da qoladi. Serverda faqat Premium, toʻlovlar, sovgʻalar, ulashilgan qarzlar va eslatmalar saqlanadi.

> ⚠️ **BotFather tokenini hech kimga yubormang** — chatga ham, dasturchiga ham. U faqat Cloudflare'dagi `BOT_TOKEN` maydoniga yoziladi.

## Oʻrnatish

1. **Akkaunt.** `dash.cloudflare.com/sign-up` ni oching, email va parol bilan bepul akkaunt oching, emailni tasdiqlang.

2. **Baza (D1).** Chap menyu (☰) → **Storage & Databases** → **D1 SQL Database** → **Create**.
   Nomi: `xarajat`. Agar **Location** tanlash chiqsa, **Eastern Europe** ni tanlang (Oʻzbekistonga eng yaqini). **Create** ni bosing.

3. **Jadvallar.** Yangi baza ichida **Console** boʻlimini oching. Quyidagi **birinchi qatorni** toʻliq nusxalab, Console'dagi pastki maydonga qoʻying va **Execute** ni bosing. Keyin xuddi shunday **ikkinchi qatorni** (indekslar) bajaring. `/tables` deb yozsangiz, 7 ta jadval chiqishi kerak. Qayta ishga tushirish xavfsiz: hech narsa oʻchmaydi. (Xuddi shu buyruqlar `schema.sql` faylida ham bor.)

   ```sql
   CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, first_name TEXT, username TEXT, lang TEXT, premium_until TEXT, reminders INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, seen_at TEXT); CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, user_id INTEGER NOT NULL, plan TEXT NOT NULL, months INTEGER NOT NULL, stars INTEGER NOT NULL, gift INTEGER NOT NULL DEFAULT 0, note TEXT, created_at TEXT NOT NULL, paid_at TEXT); CREATE TABLE IF NOT EXISTS payments (charge_id TEXT PRIMARY KEY, order_id TEXT, user_id INTEGER NOT NULL, stars INTEGER NOT NULL, months INTEGER NOT NULL, gift INTEGER NOT NULL DEFAULT 0, refunded INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL); CREATE TABLE IF NOT EXISTS gifts (code TEXT PRIMARY KEY, order_id TEXT, from_user INTEGER NOT NULL, from_name TEXT, months INTEGER NOT NULL, note TEXT, redeemed_by INTEGER, redeemed_at TEXT, created_at TEXT NOT NULL); CREATE TABLE IF NOT EXISTS debt_shares (token TEXT PRIMARY KEY, owner_id INTEGER NOT NULL, owner_name TEXT, dir TEXT NOT NULL, amount INTEGER NOT NULL, currency TEXT NOT NULL, date TEXT, due TEXT, note TEXT, person TEXT, other_id INTEGER, other_name TEXT, status TEXT NOT NULL DEFAULT 'pending', created_at TEXT NOT NULL, responded_at TEXT); CREATE TABLE IF NOT EXISTS reminders (user_id INTEGER NOT NULL, item_id TEXT NOT NULL, date TEXT NOT NULL, text TEXT, sent_at TEXT, PRIMARY KEY (user_id, item_id)); CREATE TABLE IF NOT EXISTS drafts (id TEXT PRIMARY KEY, user_id INTEGER NOT NULL, kind TEXT NOT NULL, data TEXT NOT NULL, text TEXT, created_at TEXT NOT NULL, used_at TEXT);
   ```

   ```sql
   CREATE INDEX IF NOT EXISTS users_premium ON users(premium_until); CREATE INDEX IF NOT EXISTS orders_user ON orders(user_id); CREATE INDEX IF NOT EXISTS payments_user ON payments(user_id); CREATE INDEX IF NOT EXISTS payments_created ON payments(created_at); CREATE INDEX IF NOT EXISTS gifts_from ON gifts(from_user); CREATE INDEX IF NOT EXISTS gifts_order ON gifts(order_id); CREATE INDEX IF NOT EXISTS debt_owner ON debt_shares(owner_id, created_at); CREATE INDEX IF NOT EXISTS debt_other ON debt_shares(other_id); CREATE INDEX IF NOT EXISTS reminders_date ON reminders(date); CREATE INDEX IF NOT EXISTS drafts_user ON drafts(user_id, created_at);
   ```

4. **Worker.** Chap menyu → **Workers & Pages** → **Create** → **Create Worker** ("Hello World").
   Nomi: `xarajat-api` → **Deploy**.

5. **Kod — GitHub orqali.** Worker sahifasi → **Settings** → **Build** → **Connect** (Git repository).
   **GitHub** ni tanlang → Cloudflare ilovasiga faqat `xarajat-server` repoga ruxsat bering → repo: `xarajat-server`, branch: `main`.
   Build command: boʻsh qoldiring. Deploy command: `npx wrangler deploy`. → **Connect** / **Save**.
   Shundan keyin Cloudflare kodni oʻzi oladi va har yangi push'da oʻzi qayta joylaydi. Kodni qoʻlda qoʻyish shart emas.

6. **Bazani ulash.** Baza `wrangler.toml` orqali ulanadi. **D1 → xarajat → Overview** sahifasidagi **Database ID** ni (uzun `xxxxxxxx-xxxx-…` kod, maxfiy emas) dasturchiga yuboring — u faylga yozib push qiladi.

7. **Maxfiy kalitlar.** Worker → **Settings** → **Variables and Secrets** → **Add**, turi har doim **Secret**:

   | Nomi | Qiymati |
   |---|---|
   | `BOT_TOKEN` | BotFather bergan token (hech kimga, dasturchiga ham yubormang) |
   | `WEBHOOK_SECRET` | tasodifiy matn |
   | `SETUP_KEY` | boshqa tasodifiy matn |
   | `ANTHROPIC_API_KEY` | ixtiyoriy: Claude kaliti (AI uchun) |

   **Tasodifiy matn:** 30–40 ta harf va raqam (`A–Z`, `a–z`, `0–9`, `_`, `-`), boʻsh joysiz. `WEBHOOK_SECRET` va `SETUP_KEY` har xil boʻlsin.
   `APP_URL`, `ALLOWED_ORIGIN`, `OWNER_USERNAMES` va eslatmalar vaqti (cron) `wrangler.toml` da allaqachon bor — ularni dashboard'da qoʻshmang.

8. **Joylanganini tekshirish.** Worker → **Deployments** (yoki **Builds**) da oxirgi build **Success** boʻlishi kerak.

9. **Botni ulash.** Worker manzilini toping (masalan `https://xarajat-api.ismingiz.workers.dev`) va brauzerda bir marta oching:
   `https://xarajat-api.ismingiz.workers.dev/setup?key=SETUP_KEY_QIYMATI`
   Javobda `"ok": true` chiqsa, tayyor. Biror qatorda `XATO` boʻlsa, oʻsha sozlamani tekshirib, sahifani qayta oching.

10. **Tekshirish.** Telegram'da botga `/start` yozing — logo va tugmalar bilan salom kelishi kerak.

11. **Dasturchiga xabar.** Dasturchiga **faqat worker manzilini** yuboring (masalan `https://xarajat-api.ismingiz.workers.dev`). Ilovadagi `API_BASE` shu manzilga qoʻyiladi. Token va kalitlarni yubormang.

## Bilish foydali

- **Salomlashuv rasmi:** bot `brand/xarajat-640.png` rasmini GitHub Pages saytidan oladi (`…/xarajat/brand/xarajat-640.png`). Bu faylni dasturchi yuklaydi. Rasm hali boʻlmasa, bot salomni rasmsiz matn bilan yuboradi.
- **Telegram Stars** uchun BotFather'da qoʻshimcha toʻlov sozlamasi kerak emas.
- **Egasi uchun buyruqlar** (`OWNER_USERNAMES` dagi akkauntdan): `/stats` — statistika; `/refund` — oxirgi toʻlovlar roʻyxati; `/refund CHARGE_ID` — Stars'ni qaytarish va Premium'ni bekor qilish.
- **Yangi versiya:** `worker.js` yangilansa — **Edit code** → eski kodni almashtiring → **Deploy**. Sozlamalar va baza saqlanib qoladi.
- **Eslatmalar soni:** bitta ishga tushishda 40 kishiga yuboriladi (bepul tarif cheklovi). Foydalanuvchilar koʻpaysa, 8-qadamda yana bitta cron qoʻshing: `15 4 * * *` — qolganlar oʻshanda ketadi.
- **AI yordamchi** `ANTHROPIC_API_KEY` boʻlmasa oʻchiq turadi; qolgan hamma narsa ishlayveradi.
