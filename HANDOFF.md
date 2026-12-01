# Xarajat — loyihani davom ettirish uchun qo'llanma

Yangi qurilmada repo'ni klon qiling va Claude'ga "HANDOFF.md ni o'qib, loyihani davom ettir" deb yozing. Avval quyidagi "Holat (2026-12-01)" bo'limini o'qing; undan pastdagi bo'limlar 2026-11-17 dagi asosiy qarorlar.

## Holat (2026-12-01): shu yerdan boshlang

### Yangi qurilmani tayyorlash
- `git clone https://github.com/azizbektursunovme/xarajat-project` (asosiy loyiha, **public**). Sayt uchun: `git clone https://github.com/azizbektursunovme/xarajat`.
- Node 20+ va Google Chrome kerak. Testlar Linux yo'llari bilan yozilgan; Windows/macOS'da: `cd tools && npm i playwright`, keyin `node -r tools/win-shim.js telegram/tests/tg.js` (boshqa Chrome yo'li bo'lsa `CHROME_PATH`).
- Remotion (Reel'lar): `cd marketing/reel && npm i`, render: `npx remotion render src/index.ts T1 out/w50/T1.mp4 --browser-executable="<Chrome yo'li>"`. ffmpeg/ffprobe `marketing/reel/node_modules/@remotion/compositor-*` ichida bor.
- Server deploy: `cd server && npx wrangler login && npx wrangler deploy` (login har bir qurilmada qayta kerak). Sirlar (BOT_TOKEN, WEBHOOK_SECRET, SETUP_KEY, ANTHROPIC_API_KEY) faqat Cloudflare dashboard'da, ularni so'ramang va hech qayerga yozmang.
- Ilovani chiqarish: testlar o'tgach `telegram/index.html` ni `xarajat` reposiga aynan `index.html` qilib ko'chiring, commit va push. GitHub Pages 1–2 daqiqada yangilanadi. Jonli fayl lokal fayl bilan bir xilligini `curl ... | md5sum` bilan tekshiring.

### Ilova (https://azizbektursunovme.github.io/xarajat/, sayt commit `c40503e`)
- Ikki dizayn: 1 "Daftar" va 2 "Zamonaviy" (qora va oq fon, Unbounded + Onest shriftlari). Birinchi kirishda "Ilova qanday ko'rinsin?" deb so'raladi, Sozlamalarda o'zgaradi (`settings.design`, sinxronlanadi). CSS: `html[data-design=daftar|zamonaviy]`.
- Sinxron: Telegram CloudStorage'da uch tomonlama birlashtirish (base `{h,lh,j}` localStorage'da, yozuvlar id bo'yicha, tahrir o'chirishdan ustun). Qurilmalar bir-birining ustidan yozmaydi. "Hammasini o'chirish" davomidagi yozuvlarni kutadi.
- To'liq ekran: Android/iOS'da Bot API 8.0+ bo'lsa `requestFullscreen`, kompyuter va web'da yo'q. Status bar va Telegram tugmalari ostiga kontent kirmaydi (`--sat/--sab`, `.topband`). Haqiqiy telefonda hali tekshirilmagan.
- "Bugun mumkin": kun boshidagi limit = (byudjet − bugungacha chiqim) / qolgan kunlar (bugun ham). Bugun sarflangan pul undan to'liq ayiriladi (`calc.dailyLimit(budget, expense, t, todayExp)`).
- Zamonaviy dizaynda qarz formasining sana maydonlari ekrandan chiqmaydi.
- Testlar (2026-11-30): design 30, features 163, smoke 43, amount-sheet 13, tg 107 — hammasi o'tadi. qa: 90 o'tadi, 1 ta ma'lum xato: "reload twice → no duplicates". Sabab test sanaga bog'liq: reloaddan keyin `setToday` qayta chaqirilmaydi va takroriy yozuvlar haqiqiy sana bo'yicha qo'shiladi. Testni tuzatish kerak, ilovani emas.

### Bot va foydalanuvchilar
- `/stats` (2026-11-30): 18 foydalanuvchi, oxirgi 7 kunda faol 1, Premium 1, to'lovlar 0. Hozircha muntazam foydalanuvchi yo'q.
- Daftar ma'lumoti foydalanuvchining Telegram hisobida saqlanadi. Server faqat kim ilovani ochganini biladi, yozuvlarni emas.
- Taklif qilingan, hali qilinmagan:
  1. Manba kuzatuvi (`t.me/xarajatttbot?start=ig` va hokazo), bugun/7/30 kunlik faollik, oxirgi 10 foydalanuvchi. Foydalanuvchi "hozircha yo'q" degan.
  2. Admin huquqini `OWNER_USERNAMES` (username) o'rniga Telegram ID raqamiga bog'lash: username bo'shab qolsa, boshqa odam admin bo'lib qolishi mumkin.
  3. `/api/parse` (AI, Premium) uchun kunlik limit (masalan, kuniga 30 ta).
- Bot eslatmalari Premium funksiya. Ilovaning bosh sahifasidagi "Eslatmalar" bo'limi tekin. Postlarda shunga qarab yozing.
- `xarajat-server` (private) reposi `server/` bilan 2026-11-18 holatida bir xil. Asosiy manba: shu repodagi `server/`.

### Instagram (@xarajat.app)
- 30-noyabrgacha 15 ta post chiqqan, 5 obunachi, izoh 0. Insights (23-noyabr, 30 kun): yagona Reel 105 kishiga yetgan, o'rtacha 2 soniya ko'rilgan; oddiy postlar 1–12 kishiga. Xulosa: yangi odamlarga faqat Reel yetadi, birinchi soniya hal qiladi.
- Metricool'da rejalashtirilgan, har kuni 20:00 (Toshkent):
  - 1–7-dekabr: `marketing/instagram/reels-49`, `posts-49` (kalendar, annuitet/differensial, transport filtri, daftar Telegram'da, qarz qoldig'i, nasiya, kredit karta).
  - 8–14-dekabr: `marketing/instagram/w50` (metafora seriyasi: bo'sh benzin baki, uzun chek, aysberg, barmoqdagi ip, jo'mrak, konvertlar, qoqio't).
  - Dekabrda bepul tarifning 20 ta postidan 14 tasi ishlatilgan.
- Keyingi ish: 15-dekabrdan keyingi hafta kontenti; 1–14-dekabr natijalarini (qamrov, ko'rish vaqti, saqlash, yuborish) Metricool Analytics'dan o'qish.
- Foydalanuvchi talabi: bir xil, zerikarli postlar emas, @convertboostai kabi kreativ. Uslub: bitta fotoreal metafora-buyum, 2 qatorli sarlavha, bitta rangli so'z (oq postlarda qalin sans + indigo kursiv, qora postlarda Oswald katta harflar + oltin rang), kichik Xarajat belgisi. Barcha raqamlar ilovaning o'z hisobidan, "Raqamlar misol" deb yoziladi.
- Rasm va video: **Google Flow** (flow.google.com, foydalanuvchining PRO hisobi), Higgsfield emas. Rasm: Nano Banana 2.1, 3:4 yoki 9:16 (tekin). Video: "Кадры" (birinchi kadr) + Omni 1.2 Flash, 720p, 8 s, har biri 24 bonus. Promptni Enter bilan emas, strelka tugmasi bilan yuboring (aks holda promptlar qo'shilib ketadi). Yuklab olishda saqlash oynasini Claude bosa olmaydi: tayyor fayl Downloads'da `.tmp` bo'lib turadi, `tools/flow/grab.sh` uni ko'chiradi. Video muharririda savat tugmasi yuklab olish tugmasining yonida, ehtiyot bo'ling.
- Metricool: Xarajat brendi, bepul tarif. Claude'ning Metricool konnektori boshqa akkauntga ulangan, ishlatmang. Postlarni qo'yish: `tools/metricool/README.md` (Playwright MCP brauzeri, foydalanuvchi bir marta login qiladi).
- Reel quvuri: `marketing/instagram/<hafta>/capture.js` ilovaning haqiqiy ekranlarini oladi → `marketing/reel/src/W48|W49|W50.tsx` → render. Postlar `build.js` bilan HTML'dan JPEG qilinadi. Tayyor fayllar nusxasi: `Desktop\xarajat\instagram\metricool-48/49/50` (OneDrive).
- Claude'ning shu loyiha bo'yicha eslatmalari: `docs/claude-memory/`.

### Ishlash qoidalari (foydalanuvchi bilan kelishilgan)
- Javoblar o'zbek tilida, qisqa. Foydalanuvchi ko'pincha telefondan yozadi.
- Bot tokeni va boshqa sirlar so'ralmaydi va berilmaydi. Parol va kodlarni foydalanuvchi o'zi kiritadi.
- Instagram'ga faqat foydalanuvchi ko'rib, aniq "ha" degandan keyin joylanadi. Ilova yoki serverni deploy qilish faqat foydalanuvchi so'raganda.
- Commit muallifi: `azizbektursunovme <295263659+azizbektursunovme@users.noreply.github.com>`.

## Loyiha nima
Sardorning shaxsiy xarajat, qarz va kredit daftari. UI o'zbek tilida (lotin), valyuta UZS va ixtiyoriy USD. Dizayn "A — Daftar" uslubida: qog'oz/siyoh ranglar, katta serif raqamlar, chek va daftar elementlari, yorug' va qorong'i rejim.

## Ikki versiya
| Versiya | Fayl | Saqlash | Holat |
|---|---|---|---|
| claude.ai artifact | `app/index.html` | Claude `db` capability (`data/users/<uid>/…`) + localStorage | Nashr qilingan (eski akkauntda) |
| **Telegram Mini App** (asosiy) | `telegram/index.html` | Telegram CloudStorage, ≤4000 belgili bo'laklarga bo'lingan + localStorage | Ishga tushgan (GitHub Pages + bot menyusi) |

Ikkalasi ham bitta fayldan iborat, vanilla JS, kutubxonasiz.

## Telegram deploy holati (2026-11-17, yakunlangan)
- Bot: BotFather'da yaratilgan (nomi "xarajattt"). Token kodga kerak emas, hech kimga berilmasin.
- Hosting: GitHub `azizbektursunovme/xarajat` (public), Pages: `main` / root, manzil `https://azizbektursunovme.github.io/xarajat/`.
- Repoda faqat `index.html` bor va u `telegram/index.html` bilan aynan bir xil (commit `0bec7b6`). Sayt ochiladi (HTTP 200).
- BotFather: Mini App yoqilgan, Menu Button "Daftar" shu manzilga ulangan. Ilova bot ichida ochiladi.
- Yangi versiyani chiqarish: `telegram/index.html` ni repoga **aynan `index.html`** nomi bilan yuklab, eskisini almashtiring. Telefon faylni `index (2).html` deb saqlashi mumkin, shunda nomini to'g'rilash kerak. Pages 1–2 daqiqada yangilanadi.

## Backend (`server/`) — Cloudflare'da (2026-11-17)
- Bitta Cloudflare Worker (`server/worker.js`, npm'siz) + D1 baza (`server/schema.sql`). Kontrakt: `server/API.md`, telefondan deploy: `server/README.md`. Testlar: `node server/test/worker.test.js` (Miniflare, 192 ta tekshiruv).
- Bajaradi: bot `/start` (logo, tugmalar), Premium xaridi Telegram Stars'da (m1 100⭐, m6 350⭐, y1 500⭐, bir martalik), sovg'a kodlari (`/start gift_KOD`), ikki tomonlama qarz (`/start debt_TOKEN` → Tasdiqlayman/Rad etaman), bot eslatmalari (cron 09:00 Toshkent), bank SMS'ini botga yuborsa Claude bilan qoralama (`?draft=ID`), `/api/parse`, egasi uchun `/stats`, `/refund`.
- Kontraktdan farqlar (agent hisobotidan): `gifts.order_id` ustuni qo'shilgan; 401 `auth_expired`; debt havolasini birinchi ochgan odam ikkinchi tomon bo'ladi; cron bir ishga tushishda 40 tagacha foydalanuvchiga yuboradi (ko'p bo'lsa ikkinchi cron `15 4 * * *`).
- Joylash: Cloudflare Worker `xarajat-api` → `https://xarajat-api.azizbektursunov-me.workers.dev`. Kod yopiq GitHub repoda `azizbektursunovme/xarajat-server` (main). **Ishlayapti (2026-11-17):** kompyuterdan `wrangler deploy` bilan joylandi (`wrangler login` shu PC'da qilingan). Workers Builds (GitHub → avtomatik deploy) ulanmadi: Connect oynasida repo ro'yxati bo'sh chiqdi — Cloudflare GitHub ilovasining repo ruxsatini tekshirish kerak, ixtiyoriy. Shuning uchun server o'zgarishlari: test → `wrangler deploy` → `xarajat-server` ga push. D1 baza `xarajat` (ID `8273636a-d421-4f68-8790-f569c241f585`, `wrangler.toml` da). Maxfiy kalitlar (BOT_TOKEN, WEBHOOK_SECRET, SETUP_KEY, ANTHROPIC_API_KEY) faqat Cloudflare dashboard'da — kodda va repoda yo'q. Bot tokeni dashboard'da `BOT-TOKEN` nomi bilan saqlangan; worker ikkala nomni ham o'qiydi (`withAliases`). Bot: @xarajatttbot. `wrangler.toml`: `preview_urls = false`, `[observability] enabled = true`.
- Bot ulanishi avtomatik: `API_ORIGIN` bo'lsa, server birinchi so'rovda `getWebhookInfo` ni tekshirib, kerak bo'lsa webhook/buyruqlar/tavsif/menu tugmasini o'rnatadi. Holatni ko'rish: `GET /health` (maxfiy qiymatlarsiz). Qo'lda: `/setup?key=SETUP_KEY`.
- Ilova `API_BASE` = shu Worker manzili; sayt `brand/xarajat-640.png` (bot salom rasmi) bilan.
- Ilovada server funksiyalari `API_BASE` bo'sh bo'lsa "Tez orada" holatida turadi. Testlarda `window.__XARAJAT_API` bilan soxta server ulanadi.

## Papkalar
- `docs/`: research, funksiyalar (MVP), dizayn tizimi, build brief (Obsidian bilan mos markdown)
- `screens/`: v1 mockup skrinshotlari; `screens/v2/`: tasdiqlangan "A — Daftar" uslubi va rad etilgan "B — Plitkalar"
- `mockups/`: mockup HTML'lari va generatorlar
- `app/`: artifact versiyasi va testlari (`tests/smoke.js`, `qa.js`, `sync.js`)
- `telegram/`: Telegram versiyasi va testlari (`tests/tg.js`, `smoke.js`, `qa.js`, `amount-sheet.js`, `features.js`, `mock-tg.js`)
- `brand/`: tanlangan logo "4 — Yirtilgan chek" (SVG va PNG). 640px PNG — BotFather `/setuserpic` uchun.

## Testlar
Playwright va Chrome kerak. `node telegram/tests/tg.js`, `node telegram/tests/qa.js`, `node telegram/tests/smoke.js`, `node telegram/tests/amount-sheet.js` (summa oynalari: byudjet, USD kursi, karta) va `node telegram/tests/features.js` (tanishtiruv, ranglar, kredit tahrirlash, sxema izohi, AI), hammasi o'tadi (2026-11-17: tg 50, smoke 38, qa 91, amount-sheet 13, features 118; backend 183). Ichki hisob funksiyalari `window.__xarajat` orqali ochiq.
Testlarda Linux yo'llari yozilgan (`/opt/npm-tools/node_modules/playwright`, `/usr/bin/google-chrome`). Boshqa kompyuterda bu ikki yo'lni o'sha muhitga moslash kerak.

## Qabul qilingan qarorlar
- Qarzlardagi "Sof" faqat odamlar orasidagi qarzni hisoblaydi, bank kreditlari kirmaydi.
- Qarz harakati va o'tkazmalar statistikaga kirmaydi. Kredit to'lovlari "Kredit" kategoriyasida xarajat sifatida hisoblanadi.
- Kunlik limit (2026-11-24 dan): kun boshida (byudjet − bugungacha chiqim) / qolgan kunlar (bugun ham), bugungi chiqim undan to'liq ayiriladi.
- Kredit sxemalari: annuitet, differensial, flat (nasiya: ustama bilan jami narx) va kredit karta. Nasiyada jami narx o'rniga "tovar narxi + ustama %" ham kiritish mumkin.
- Pul ranglari (2026-11-17, foydalanuvchi so'rovi): chiqim doim "−" va qizil (`--exp`), kirim "+" va yashil (`--inc`), kreditdagi qolgan qarz ko'k (`--sig`). Qarz harakatlari neytral rangda qoladi. Qorong'i rejim uchun alohida qiymatlar bor.
- Birinchi kirish: tanishtiruv (chek ko'rinishida) → ism → hisoblar → byudjet. Ism `settings.name`, o'tganlik `settings.welcomed`. Ilgari ro'yxatdan o'tgan foydalanuvchiga tanishtiruv va ism bir marta ko'rsatiladi. Asosiy ekranda "Xayrli tong, <ism>".
- Kreditni tahrirlash (detal sahifasidagi "Tahrirlash" yoki ⋯): jadval qayta quriladi, ilovada qilingan to'lovlar (summa, sana, hisob, chiqim bog'lanishi) joyida qoladi, bekor qilish mumkin. Muddatidan oldin to'lov bo'lsa summa/foiz/muddat qulflanadi. Kredit turini o'zgartirib bo'lmaydi.
- Tipografiya (2026-11-17, foydalanuvchi so'rovi): asosiy matn 16px, bo'lim sarlavhalari (h2) 30px va ustida 2px qora chiziq, ikkinchi darajali matnlar 1px kattaroq, kulrang (`--muted`) biroz to'qroq. Manfiy hisob qoldig'i qizil, nol kirim neytral.
- Annuitet/differensial: formada qisqa izoh, kredit sahifasida sxema nomini bosganda shu kredit raqamlari bilan solishtirish va diagramma.
- Tillar (2026-11-17): o'zbek lotin (standart), o'zbek kirill (lotindan avtomatik `uzCyr`), rus (`I18N_RU` lug'ati, ~760 matn). Shablonlar o'zbekcha qoladi; har chizishdan keyin `i18nTree` ilova matnlarini almashtiradi, foydalanuvchi ma'lumoti o'zgarmaydi. Sana/oy nomlari va mln/ming birliklari kodda tilga moslanadi; JS'da yig'iladigan matnlar `T()` bilan. Yangi matn qo'shilsa `I18N_RU` ga qo'shing; tekshirish: `node telegram/tests/i18n-scan.js telegram/index.html ru`. Til `settings.lang` (sinxron) + `UIP.lang`. Ochilganda til o'zbekcha, tema yorug' (eski `auto` → `light` migratsiya, `themeV: 2`).
- Premium narxlari (2026-11-17, egasi tanladi): 1 oy 100⭐, 6 oy 350⭐, 1 yil 500⭐; bir martalik, avtomatik yechilmaydi. Sovg'a: "sovg'a cheki" (lenta, bant, tilak, imzo), xariddan keyin do'stga havola.
- Premium (2026-11-17): AI yordamchi va to'liq tarix Premium'da. Tekin tarifda joriy va o'tgan oy ko'rinadi (`FREE_MONTHS_BACK = 1`), eski oylar qulf kartasi bilan yopiladi, ma'lumot o'chmaydi; qidiruvda eski oylardagi yozuvlar soni ko'rsatiladi. Hozircha to'lov yo'q (Telegram Stars uchun bot backend kerak), Premium faqat `PREMIUM_OWNERS = ['azizbektursunovv']` (Telegram username, klient tomonda tekshiriladi). Narxlar hali kelishilmagan — Premium oynasida "Tez orada".
- Asosiy sahifa: o'ngda ism bosh harfli dumaloq avatar (Premium'da ko'k halqa) → Sozlamalar; Sozlamalar tepasida profil kartasi va Premium bo'limi. O'tgan/kelgusi oylarda faqat xarajatlar: "Nimaga sarflandi" (kategoriya bo'yicha summa va %), Eslatmalar va Hisoblar faqat joriy oyda.
- Qarz qidiruvi: yozilganda faqat topilgan odamlar ko'rsatiladi (yig'indi va ro'yxat yashiriladi). Klaviatura yopilishi (faqat balandlik o'zgarishi) sahifani qayta chizmaydi, aks holda input fokusni qaytarib olib klaviaturani qayta ochardi. Enter qidiruvda klaviaturani yopadi.
- "Hammasini o'chirish" ikki marta so'raladi: avval oddiy tasdiq, keyin "O'CHIRISH" deb yozish.
- AI yordamchi (✦, Kreditlar va Qarzlar sahifasida): matndan kredit yoki qarz formasini to'ldiradi, saqlashni foydalanuvchi o'zi qiladi. Ichki offline tahlilchi har doim ishlaydi: apostrofsiz yozuvni (tolov), kirillni va 1–2 harflik imlo xatolarini (kerdit, Kapitalbonk, foyiz, nasya) lug'at orqali tuzatadi, "4 mln 800 ming" va "dekabr oxirigacha" ni tushunadi, bank kreditida foiz yozilmay "jami" berilsa, foizni annuitet bo'yicha hisoblab izohda aytadi. Claude (`claude-opus-5-5`, JSON schema, `fallbacks: "default"`) yo'li kodda saqlangan, lekin Sozlamalardagi kalit UI olib tashlangan: faqat dasturchi `localStorage['xarajat.aiKey']` ni qo'lda qo'ysa ishlaydi. Keyinchalik backend proxy orqali Premium foydalanuvchilarga yoqiladi. Claude xato bersa, ichki tahlil natijasi ko'rsatiladi.

## Hali yo'q yoki keyingi ishlar
PIN qulf, haftalik va yillik hisobotlar, USD summada tiyin (keypadda vergul yo'q), CSV import, kredit olingan paytdagi kirim yozuvi. Telegram'ga xos: botdan eslatma xabarlari yuborish (buning uchun backend kerak). AI'ni kalitsiz hamma uchun Claude bilan ishlatish ham backend (kalitni yashiradigan proxy) talab qiladi. `app/index.html` (artifact versiyasi) da summa oynalari xatosi (`openLayer` `onSave` ni tashlab yuborishi) hali tuzatilmagan.

## Git va repolar
- `azizbektursunovme/xarajat-project` (2026-12-01 dan **ochiq**; tarix sirlarga tekshirilgan): butun loyiha — hujjatlar, mockuplar, ilova, testlar, server, brend. Ish shu yerda davom etadi.
- `azizbektursunovme/xarajat` (ochiq, GitHub Pages): faqat deploy qilingan `index.html` va `brand/xarajat-640.png`.
- `azizbektursunovme/xarajat-server` (yopiq): Cloudflare Worker kodi (`server/` nusxasi); Cloudflare shu repodan deploy qiladi.
- Eski `xarajat-toliq.zip` da `.git` yo'q edi — avvalgi commit tarixi saqlanmagan.
