# Xarajat brend kiti

Tungi daftar: qora fon, bitta ko‘k nur, shisha va yirtilgan chek. Instagram postlari, hikoyalar va Reel muqovalari uchun 2026-yil noyabrdan boshlab shu uslub ishlatiladi.

Bu kit fintech ilovalaridagi zamonaviy janrdan foydalanadi: qora fon, yorqin bitta rang, shisha kartochkalar, ilova ekrani tushirilgan telefon. Lekin rangi, belgisi va imzo elementlari faqat Xarajat'niki. Raqobatchimiz Hamyon laym-yashil rangni ishlatadi, shuning uchun biz u rangga yaqinlashmaymiz: odamlar ikki ilovani adashtirmasligi kerak.

## Kim uchun va qanday gapiramiz

**Auditoriya.** O‘zbekistondagi 20–40 yoshli, Telegram'dan har kuni foydalanadigan odam. Oylik maoshini oy oxirigacha yetkazishni xohlaydi, do‘stlariga qarz beradi, kredit yoki nasiya to‘laydi.

**Ovoz.**
- "Siz" deb murojaat qilamiz. Qisqa gaplar, oddiy so‘zlar, bank tili yo‘q.
- Bitta post, bitta g‘oya. Sarlavha 8 so‘zdan oshmaydi.
- Sarlavhada bitta so‘z `glow` rangida ajratiladi. Bu odatda javob yoki natija so‘zi bo‘ladi: *Unutilmaydi*, *bitta*, *ketdi?*
- O‘zbek lotin yozuvi. `o‘` va `g‘` uchun ‘ belgisi (U+2018) ishlatiladi. Manrope shriftida ʻ belgisi xira chiqadi.
- Raqamlar faqat ilovaning haqiqiy ekranidan olinadi, masalan "431 500 so‘m" `ekran-tun-asosiy.jpg`dan. Uydirma sharh, foydalanuvchilar soni yoki natija yozilmaydi.
- Emoji izohda me'yorida ishlatiladi, rasm ustiga qo‘yilmaydi.

**Namuna sarlavhalar:** "Qarz berdingizmi? *Unutilmaydi.*" · "Pul qayerga *ketdi?*" · "Hammasi *bitta* daftarda."

## Vizual asoslar

### Ranglar
Ikki tema bor: **Tun** asosiy, **Kun** esa to‘rda ritm berish uchun ishlatiladi (har 3–4 postdan bittasi).

| Token | Nima uchun |
|---|---|
| `ground` | Post foni. Tunda deyarli qora ko‘k, kunda chek qog‘ozi rangi. |
| `ground-2` | Fon ichidagi ikkinchi sath: chiziqlar orasi, ichki bloklar. |
| `signal` | Yagona urg‘u: tugma, logotip foni, fondagi nur. Matn uchun emas, to‘ldirish uchun. |
| `glow` | Sarlavhadagi ajratilgan so‘z va yorliq nuqtasi. Tunda yorug‘ ko‘k, kunda `signal`. |
| `glass`, `glass-line` | Shisha kartochka foni va qirrasi. |
| `stub`, `stub-ink` | Pastdagi chek bo‘lagi (CTA) foni va matni. |
| `text`, `muted` | Asosiy va ikkinchi darajali matn. |
| `income`, `expense` | Faqat ilova raqamlari ichida: kirim +, chiqim −. Bezak uchun ishlatilmaydi. |

**Qoida: bitta urg‘u.** Bir postda `signal`/`glow` dan boshqa yorqin rang bo‘lmaydi. Qizil va yashil faqat pul ma'nosini bildiradi.

### Fon
Fon uch qatlamdan iborat:
1. `ground` rangi.
2. Asosiy obyekt ortida `signal` rangidagi yumshoq radial nur (42% shaffoflik, ekranning 60% kengligida).
3. 28 px qadamli juda xira nuqtali to‘r.

Katta gradient fonlar, neon qirralar va kamalak ishlatilmaydi.

### Shriftlar
- **Manrope 800:** sarlavhalar va katta raqamlar.
- **Inter:** matn, kartochka yozuvlari.
- **JetBrains Mono:** @xarajatttbot, chek ichidagi raqamlar, muhrlar ("2 KUN O‘TDI").

Uchala shrift Google Fonts'da bepul. O‘lchamlar `tokens.json`dagi Typography bo‘limida.

### Tarmoq (1080 × 1350 post)
- Chet: 72 px.
- Tepada (64 px): logotip + "Xarajat" chapda, `@xarajatttbot` o‘ngda.
- 178 px dan: yorliqlar, sarlavha, 1–2 qatorli izoh.
- O‘rtada: asosiy vizual (telefon, katta raqam yoki shisha chek) va 1–3 ta shisha kartochka.
- Pastda: 150 px balandlikdagi chek bo‘lagi (CTA).

**Hikoya (1080 × 1920):** yuqoridagi 230 px va pastdagi 250 px Instagram interfeysi ostida qoladi. Muhim narsa shu oraliqda turadi.

## Imzo elementlari

1. **Chek bo‘lagi (CTA).** Har bir post pastida yirtilgan qirrali chek qog‘ozi: chapda qalin bir gap va izoh, o‘ngda `signal` rangidagi `@xarajatttbot →` tugmasi. Bu bizning imzomiz. Hamyon'da do‘kon nishonlari turadi, bizda chek.
2. **Shisha chek.** Logotipdagi yirtilgan chek qalin, ichidan nurlangan shisha bo‘lak sifatida chiziladi. "Pul qayerga ketdi?" kabi hisobot postlarida asosiy obyekt bo‘ladi.
3. **Haqiqiy ekran.** Telefon ichida doim ilovaning haqiqiy ekrani turadi (`screens.js` bilan olinadi). Uydirma interfeys chizilmaydi.
4. **Shisha kartochkalar.** Ekrandan bitta muhim qatorni olib, telefon yonida kattaroq ko‘rsatadi: "Ali Karimov +1 200 000 · 2 KUN O‘TDI".
5. **Yorliqlar.** Sarlavha ustida 1–3 ta kichik yorliq: "Bepul", "Telegram ichida", "Oylik byudjet".
6. **Muhr.** Muddat holati qiyshiq muhr shaklida chiqadi, xuddi ilovadagidek: qizil "O‘TDI", ko‘k "QOLDI".

## Shablonlar

`Postlar` guruhidagi namunalar:
- `post-qarz.jpg`: **Funksiya.** Sarlavha, telefon ekrani va ikkita shisha kartochka.
- `post-byudjet.jpg`: **Katta raqam.** Bitta raqam markazda, ostida shisha kartochkada izoh.
- `post-pul-qayerga.jpg`: **Savol va obyekt.** Shisha chek va atrofida kategoriya kartochkalari.
- `post-kunduzgi.jpg`: **Kun temasi.** To‘rda ritm uchun.
- `hikoya-qarz.jpg`: **Hikoya.** Yangi postga ishora qiladi.

**To‘r ritmi.** Tun, tun, kun. Ikkita "katta raqam" posti yonma-yon turmaydi.

## Qilinmaydi
- Laym-yashil, binafsha-ko‘k gradient va gradientli matn.
- Bitta sarlavhada bir nechta rangli so‘z.
- AI'da chizilgan odam yuzi, maskot yoki boshqa ilova logotiplari.
- Ilovada yo‘q funksiyani ko‘rsatish. Premium funksiya bo‘lsa, "Premium" deb yoziladi.
- Uydirma sharh, reyting, foydalanuvchilar soni.
- Mayda matn: eng kichik yozuv 22 px (1080 kenglikda).

## Fayllar
- Shablon kodi: `marketing/brand-kit/kit.js`. Postlar `node -r <win-shim.js> marketing/brand-kit/kit.js` bilan `out/` papkasiga chiqadi.
- Ilova ekranlari: `marketing/brand-kit/screens.js`. Tun va kun temalarida, demo ma'lumot bilan olinadi.
- Logotip: `brand/` papkasida va shu kitning `Logo` guruhida.
