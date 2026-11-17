---
tags: [xarajat-app, design]
---
# Dizayn tizimi (v1 mockup)

Asos: [[funksiyalar-mvp]]

- **Akcent:** to'q yashil `#1D5C4B`, tint `#E6EFEB`
- **Fon:** `#F7F6F2`, kartalar oq + 1px nozik chegara, soya yo'q
- **Matn:** `#111`, kulrang ikkinchi daraja; **xavf:** `#B4372B` (faqat muddati o'tganda)
- **Shrift:** Inter (UI), Inter Display semibold −0.03em (summalar), tabular raqamlar
- **Shkala:** 11 / 12 / 13 / 15 / 17 / 22 / 28 / 44 (tez kiritishda 52)
- **Summalar:** probel bilan ajratiladi — `12 450 000 so'm`
- **Navigatsiya:** Asosiy · Tarix · (+) · Qarzlar · Kreditlar

## Ekranlar
1. Asosiy · 2. Tez kiritish · 3. Tarix (ro'yxat) · 4. Tarix (kalendar) · 5. Qarzlar · 6. Qarz tafsiloti · 7. Kreditlar · 8. Kredit tafsiloti va to'lov jadvali

Skrinshotlar: `screens/` papkasida.

## Review izohlari (orkestrator)
- Raqamlar o'zaro mos tekshirildi: balans, kalendar kunlari yig'indisi (6 200 000), qarz netto summasi, kredit jadvali (annuitet 30 mln, 24%, 36 oy = 1 176 986/oy).
- Kichik tuzatishlar build paytida qilinadi: kalendarda "1.2m" o'rniga "1,2 mln", tanlangan kategoriya ikonasi akcent tintida.
- "Sof" faqat odamlar orasidagi qarzlarni hisoblaydi, bank kreditlari kirmaydi (tasdiqlanishi kerak).
- Real ilovada pastki panel ekranga qotiriladi (`position: fixed`).

## v2 — tasdiqlangan: "A — Daftar" (2026-11-17)
v1 juda oddiy deb topildi. Ikki yo'nalish (A Daftar, B Plitkalar) ichidan **A** tanlandi.
- Qog'oz-iliq yorug' va siyoh-qora qorong'i rejim, ultramarin aksent, ingichka chiziqlar
- Katta serif raqamlar (Newsreader), mayda raqamlar mono (JetBrains Mono), UI Inter
- Byudjet "chizg'ich" bari, shtamp-eslatmalar, yirtilgan chek qirrasi, daftar jadvallari
- Skrinshotlar: `screens/v2/A-*.png`
