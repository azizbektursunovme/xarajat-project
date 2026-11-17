# Xarajat brend kiti

Ilova ranglarida agentlik uslubi: 3D pufak shakllar, ulkan so‘zlar, ingichka va qalin so‘zlar aralash sarlavha, bitta ko‘k urg‘u. Instagram postlari, hikoyalar va Reel muqovalari 2026-yil 18-noyabrdan shu uslubda chiqadi.

Uslub uchta referensdan olingan (Rimer, Coach Link, Monade): oq va to‘q fon almashadi, markazda bitta katta 3D obyekt, sarlavhada bitta so‘z rangli qutida yoki kursivda. Ranglar esa faqat Xarajat ilovasiniki: krem qog‘oz, iliq qora va ilovadagi signal ko‘k. Shu sabab post ochilganda ilovaning o‘zi bilan bir oila bo‘lib ko‘rinadi.

## Kim uchun va qanday gapiramiz

**Auditoriya.** O‘zbekistondagi 20–40 yoshli, Telegram'ni har kuni ochadigan odam: maoshini oy oxirigacha yetkazmoqchi, do‘stlariga qarz beradi, kredit yoki nasiya to‘laydi.

**Ovoz.**
- "Siz" deb murojaat. Qisqa gaplar, bank tili yo‘q. Bitta post, bitta g‘oya.
- Sarlavha 2 qator, 8 so‘zgacha. Oddiy so‘zlar ingichka (`headline-light`), asosiy so‘z qalin (`headline-bold`), javob so‘zi kursiv (`accent`) yoki quti ichida (`box`). Bir sarlavhada faqat bitta kursiv yoki bitta quti.
- O‘zbek lotin; `o‘`, `g‘` uchun ‘ (U+2018).
- Raqamlar ilovaning haqiqiy ekranidan (`Ekranlar` guruhi). Uydirma sharh, reyting yoki foydalanuvchilar soni yo‘q.

**Namunalar:** "**Pul** qayerga *ketdi?*" · "Qarz **berdingizmi?** [Unutilmaydi.]" · "Yuklab olish [shart emas.]" · "Daftarda **nima** *bor?*"

## Ranglar

Uchta tema, hammasi ilovadan:

| Tema | Fon | Urg‘u | Qachon |
|---|---|---|---|
| **Kun** | krem `#F1ECE1` (ilovaning kunduzgi foni) | signal ko‘k `#2436C9` | Savol, ro‘yxat, CTA postlari |
| **Tun** | iliq qora `#121110` (ilovaning tungi foni) + ko‘k nur | `#8E9CFF` (ilovaning tungi ko‘ki) | Telefon ekrani bor postlar |
| **Ko‘k** | to‘liq signal ko‘k, chetlari quyuqroq | krem `#FBF8F1` | Katta raqam, e‘lon |

**Qoidalar.** Bir postda bitta urg‘u rangi. Qizil va yashil faqat pul ma‘nosida (chiqim, kirim). To‘rda temalar almashadi: kun, tun, ko‘k; bir xil tema yonma-yon ikkitadan oshmaydi.

## Shriftlar

Ilovaning o‘z shriftlari:
- **Inter** 300 / 800 / 900: sarlavha (ingichka + qalin), katta raqam, ulkan so‘z, takroriy qatorlar.
- **Newsreader** kursiv 500: sarlavhadagi bitta urg‘u so‘zi va "so‘m". Ilovadagi sarlavhalar ham shu shriftda.
- **JetBrains Mono**: yorliqlar (katta harflar, keng oraliq), @xarajatttbot, muhrlar.

## Kompozitsiya (1080 × 1350)

- **Yuqorida (60 px):** chapda logotip va "Xarajat", o‘ngda 2 qatorli mono yorliq ("OYLIK BYUDJET / HAR KUNI").
- **190 px dan:** sarlavha va izoh.
- **O‘rtada:** bitta asosiy 3D shakl (yoki telefon + 3D shakl), ortida `giant` so‘z chetdan kesilib turadi.
- **Pastda:** 116 px tasma, unda logotip, ikki qatorli izoh va `@xarajatttbot`.
- **Fonda:** 4 × 4 ingichka to‘r (`line`).

**Hikoya (1080 × 1920):** yuqoridagi 230 px va pastdagi 250 px Instagram interfeysi ostida qoladi; tasma pastdan 250 px yuqorida turadi.

## 3D pufak shakllar

8 ta shakl (`3D shakllar` guruhi): yulduz, ✓ belgi, chek (logotipdagi), tangalar, strelka, plyus, minus (qizil), halqa. Hammasi ilovaning ko‘kida, yaltiroq "shishirilgan" plastik, shaffof fonda: kun, tun va ko‘k postga birday qo‘yiladi.

- Postda bitta katta shakl (400–600 px) va ko‘pi bilan 2 ta kichik yordamchi shakl.
- Shakl ma‘noga mos: chek va tangalar — xarajat, ✓ — tasdiq va ro‘yxat, plyus — boshlash/qo‘shish, minus — chiqim, yulduz — odat va natija, strelka — ko‘rsatish, halqa — bezak.
- Shakl 6–20° qiya, soyasi `shadow-shape`. Matn ustiga tushmaydi.
- Yangi shakl kerak bo‘lsa: `marketing/brand-kit/fluffy.html` ga qo‘shiladi va `render-fluffy.js` bilan chiziladi. AI'da chizilgan odam yoki boshqa brend logotipi ishlatilmaydi.

## Shablonlar

`Postlar` guruhidagi namunalar:

| Fayl | Tema | Tuzilishi |
|---|---|---|
| `v3-01-pul-qayerga.jpg` | Kun | Savol sarlavha, ulkan "XARAJAT", 3D chek + tangalar + minus |
| `v3-02-qarz.jpg` | Tun | Quti ichidagi so‘z, haqiqiy ekranli telefon, 3D ✓, shisha kartochka |
| `v3-03-byudjet.jpg` | Ko‘k | Katta raqam, 3D tangalar, shisha kartochka |
| `v3-04-har-kuni.jpg` | Kun | Takroriy "TEJANG." qatorlari, 3D yulduz |
| `v3-05-nima-bor.jpg` | Tun | Shisha ro‘yxat (✓), 3D strelka |
| `v3-06-boshlash.jpg` | Kun | CTA: 3 qadam, 3D plyus |
| `v3-story-qarz.jpg` | Tun | Hikoya: yangi postga ishora |

## Qilinmaydi

- Ilovada yo‘q ranglar: laym-yashil, binafsha, gradientli matn.
- Bir sarlavhada ikkita kursiv yoki ikkita quti.
- 3D shakl ustida yozuv, uchtadan ortiq shakl bir postda.
- Ilovada yo‘q funksiya. Premium funksiya "Premium" deb yoziladi.
- 22 px dan kichik matn.

## Fayllar

- Shablonlar: `marketing/brand-kit/kit3.js` (`node -r <win-shim.js> marketing/brand-kit/kit3.js` → `out3/`).
- 3D shakllar: `fluffy.html` + `render-fluffy.js` → `shapes/`.
- Ilova ekranlari: `screens.js` → `screens/`.
- Oldingi "Tungi daftar" versiyasi (v2) `Arxiv v2` guruhida.
