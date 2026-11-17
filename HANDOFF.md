# Xarajat — loyihani davom ettirish uchun qo'llanma

Bu faylni yangi Claude suhbatiga zip bilan birga yuklang va "HANDOFF.md ni o'qib, loyihani davom ettir" deb yozing.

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
- Kunlik limit = (byudjet − oy chiqimi) / qolgan kunlar, bugun ham hisobga olinadi.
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
- `azizbektursunovme/xarajat-project` (yopiq): butun loyiha — hujjatlar, mockuplar, ilova, testlar, server, brend. Ish shu yerda davom etadi.
- `azizbektursunovme/xarajat` (ochiq, GitHub Pages): faqat deploy qilingan `index.html` va `brand/xarajat-640.png`.
- `azizbektursunovme/xarajat-server` (yopiq): Cloudflare Worker kodi (`server/` nusxasi); Cloudflare shu repodan deploy qiladi.
- Eski `xarajat-toliq.zip` da `.git` yo'q edi — avvalgi commit tarixi saqlanmagan.
