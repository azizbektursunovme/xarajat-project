---
tags: [xarajat-app, spec]
---
# Xarajat app — funksiyalar va MVP

Asos: [[research-xarajat-ilovalar]], [[research-qarz-kredit]]

## Navigatsiya (pastki panel)
**Asosiy · Tarix · ( + ) · Qarzlar · Kreditlar**. Sozlamalar tepadagi ikonda. Desktopda pastki panel o'rniga chap sidebar.

## 1. Asosiy
- Umumiy balans (barcha hisoblar), oy almashtirgich
- Oy kirim / chiqim, donut diagramma kategoriya bo'yicha
- Byudjet progressi (oylik limit), bugungi limit qoldig'i
- "Diqqat" kartasi: yaqin kredit to'lovi, muddati kelgan qarz
- So'nggi yozuvlar

## 2. Tez kiritish (+)
Chiqim / Kirim / O'tkazma · katta summa + raqamli klaviatura · kategoriya chiplari (ko'p ishlatilgan birinchi) · hisob · sana (bugun) · izoh · takroriy.

## 3. Tarix
Kunlar bo'yicha guruhlangan ro'yxat, kun jami · kalendar ko'rinish · qidiruv, filtr (kategoriya, hisob, tur, summa).

## 4. Qarzlar
- Tepada: **Menga qarzdor**, **Men qarzdorman**, **Sof** (netto)
- Shaxslar ro'yxati: ism, qoldiq, muddat, "muddati o'tdi" belgisi
- Qarz qo'shish: kim, berdim/oldim, summa, valyuta, sana, qaytarish muddati, izoh, "balansga ta'sir qilsin" (ixtiyoriy)
- Shaxs sahifasi: barcha qarzlar va to'lovlar tarixi, qisman qaytarish, "kechirish", arxiv

## 5. Kreditlar
- Turlar: bank krediti, nasiya, kredit karta
- Sxema: annuitet / differensial / flat (nasiya uchun ustama bilan jami narx)
- Ro'yxat: qolgan qarz, progress, keyingi to'lov sanasi va summasi
- Kredit sahifasi: to'lov jadvali (to'langan / kelgusi / muddati o'tgan), "to'lov qildim", muddatidan oldin to'lash (oylik to'lovni yoki muddatni kamaytirish)
- Jami oylik kredit yuki

## 6. Hisobot va byudjet
Davr bo'yicha (hafta/oy/yil), kategoriya ulushi, oyma-oy trend, kategoriya limitlari.

## 7. Sozlamalar
Hisoblar, kategoriyalar, asosiy valyuta (UZS), USD kursi, qorong'i rejim, PIN, CSV eksport/import, zaxira.

## Texnik yo'nalish (taklif)
Offline-first PWA, ma'lumot brauzerda (IndexedDB), keyinroq bulut sinxronizatsiya. Summalar butun son (tiyin emas, so'm), har bir yozuvda valyuta va kurs.
