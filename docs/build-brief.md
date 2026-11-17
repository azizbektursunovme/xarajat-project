---
tags: [xarajat-app, spec, build]
---
# Build brief — Xarajat v1 (Daftar)

Asos: [[funksiyalar-mvp]], [[dizayn]], [[research-qarz-kredit]]

## Format
- Bitta o'zini-o'zi ta'minlaydigan `app/index.html` (vanilla JS, kutubxonasiz, build bosqichisiz). claude.ai artifact sifatida nashr qilinadi.
- Ruxsat etilgan tashqi resurs faqat Google Fonts (Newsreader, JetBrains Mono, Inter). Font yuklanmasa, fallback: `Newsreader, "GFS Baskerville", "Latin Modern Roman", Georgia, serif` / `"JetBrains Mono", "Latin Modern Mono", monospace` / `Inter, system-ui`.
- Sandbox: alert/confirm/prompt, window.open, `<a download>`, service worker ishlamaydi — barcha dialoglar sahifa ichida.
- Hash routing: `#asosiy #tarix #kalendar #qarzlar #kreditlar #sozlamalar` va detal uchun `#qarz-<id>`, `#kredit-<id>` (faqat harf, raqam, defis).

## Saqlash
- Asosiy: `db` capability, foydalanuvchining shaxsiy papkasi `data/users/<uid>/`:
  - `.../settings` — hisoblar, kategoriyalar, byudjet, USD kursi, mavzu, takroriy to'lovlar
  - `.../m-YYYY-MM` — `{tx:[...]}` shu oy yozuvlari
  - `.../debts` — `{debts:[], payments:[]}`
  - `.../loans` — `{loans:[], payments:[]}`
- Bitta `onSnapshot` butun kolleksiyaga; har hujjatga bir vaqtda bitta yozuv; 10 soniyalik yuklanish taymeri.
- Kesh va zaxira: `localStorage` (try/catch). `db` null bo'lsa — faqat localStorage bilan ishlaydi va "Ma'lumot faqat shu qurilmada" belgisi ko'rinadi.
- Soxta (seed) ma'lumot yo'q. Birinchi ochilishda: qisqa onboarding — hisoblar va boshlang'ich qoldiqlar.

## Funksiyalar (v1)
1. **Asosiy** — bugungi limit, oy qoldig'i, byudjet "chizg'ich"i, eslatmalar (qarz muddati, kredit to'lovi), hisoblar, kirim/chiqim, so'nggi yozuvlar.
2. **Tez kiritish** — Chiqim/Kirim/O'tkazma, raqamli klaviatura, UZS/USD, kategoriya, hisob, sana, izoh, takroriy. 3 bosishda saqlash. Kategoriya limiti bo'yicha maslahat.
3. **Tarix** — kunlar bo'yicha chek, qidiruv, filtr (tur, kategoriya, hisob), yozuvni tahrirlash/o'chirish (bekor qilish imkoniyati bilan). **Kalendar** — kun bo'yicha rang zichligi.
4. **Qarzlar** — sof qoldiq (faqat odamlar), menga qarzdor / men qarzdorman, ro'yxat, qarz qo'shish, qaytgan pulni yozish (qisman), kechirish, eslatish (matnni nusxalash), yopilganlar arxivi. Balansga ta'sir — ixtiyoriy (standart: yoqilgan). Qarz yozuvlari xarajat statistikasiga kirmaydi.
5. **Kreditlar** — bank (annuitet/differensial), nasiya (flat: ustama bilan jami narx), kredit karta (limit, ishlatilgan, minimal to'lov). Jadval avtomatik. "To'lov qildim" — hisobdan chiqim yozadi ("Kredit" kategoriyasi). Muddatidan oldin to'lash — oylik to'lovni yoki muddatni kamaytirish, jadval qayta hisoblanadi. Muddati o'tgan to'lov — qizil shtamp.
6. **Sozlamalar** — hisoblar, kategoriyalar (limit bilan), oylik byudjet, USD kursi, mavzu (avto/yorug'/qorong'i), CSV eksport (`downloads` capability, bo'lmasa "Nusxa olish"), JSON zaxira eksport/import.

## Hisob-kitob qoidalari
- Summalar butun so'mda. USD yozuvlar kurs bilan saqlanadi (`amount`, `currency`, `rate`), umumiy summalar UZSda.
- Kunlik limit = (oylik byudjet − shu oy chiqimi) / oy oxirigacha qolgan kunlar (bugun bilan).
- Annuitet: P·r/(1−(1+r)^−n), r = yillik/12. Differensial: asosiy qism teng, foiz qoldiqqa. Flat: jami/n.
