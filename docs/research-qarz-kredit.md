---
tags: [xarajat-app, research]
---
# Research: Qarzlar va Kreditlar

## Qarz (IOU) — top ilovalardan olinadiganlar
- Maydonlar: kim, yo'nalish (berdim / oldim), summa, valyuta, sana, qaytarish muddati (ixtiyoriy), izoh.
- Qisman qaytarish: har bir to'lov alohida yozuv, qoldiq avtomatik hisoblanadi (Wallet, Money Lover, Cash Lender).
- Holatlar: ochiq / qisman / to'langan / kechirilgan. "Muddati o'tgan" hisoblanadi, saqlanmaydi.
- Kechirish (forgive) — to'lovdan alohida amal, balansga ta'sir qilmaydi (Wallet).
- Shaxs bo'yicha ko'rinish: "menga qarzdor" / "men qarzdorman" va **sof (netto) qoldiq**.
- Yopilgan qarzlar arxivlanadi, o'chirilmaydi.
- Balansga ta'sir — ixtiyoriy (Money Lover: berilgan qarz = chiqim, olingan qarz = kirim).

**Qochish kerak:** ortiqcha to'lovni e'tiborsiz qoldirish, bir odam bilan ikki tomonlama qarzni netto qilmaslik, tarixsiz o'chirish, eslatmalarni pullik qilish.

## Kredit
- Turlar: bank krediti, nasiya / muddatli to'lov, kredit karta.
- Sxemalar: **annuitet** (teng to'lov), **differensial** (asosiy qarz teng, foiz kamayadi), **flat** (nasiya: ustama bilan jami narx / oylar).
- Nasiya uchun foiz emas, "ustama bilan jami narx" kiritiladi. 2027-01-01 dan yangi qoidalar: maksimal 12 oy, 110 mln so'm, muddatidan oldin jarimasiz qaytarish (kun.uz).
- To'lov jadvali: to'langan / kelgusi / muddati o'tgan qatorlar; tepada "keyingi to'lov" va "qolgan qarz".
- Muddatidan oldin to'lash: to'lovni yoki muddatni kamaytirish, kelgusi qatorlarni qayta hisoblash.
- Bir nechta kredit bo'lsa: snowball / avalanche strategiyalari (Undebt.it).

## Ma'lumot modeli (tavsiya)
- **Debt**: id, person, direction (given|taken), amount, currency, date, dueDate?, note, status, affectsBalance, createdAt
- **DebtPayment**: id, debtId, amount, date, note
- **Loan**: id, name, type (bank|installment|card), lender, currency, principal, totalWithMarkup?, interestRateAnnual?, scheme (annuity|differentiated|flat), termMonths, startDate, paymentDay, monthlyPayment?, status, note
- **LoanPayment**: id, loanId, seq, dueDate, plannedPrincipal, plannedInterest, plannedTotal, paidAmount, paidDate?, isExtra

## Manbalar
- [Money Lover — personal loans](https://note.moneylover.me/how-to-manage-personal-loans/)
- [Wallet by BudgetBakers — debts](https://support.budgetbakers.com/hc/en-us/articles/7149520322706)
- [Cash Lender (App Store)](https://apps.apple.com/app/id1180859778)
- [Undebt.it](https://undebt.it/how-undebt.it-works.php)
- [depozit.uz — annuitet va differensial](https://depozit.uz/uz/news/annuitet-yoki-oddiy-differensial-yoki-tabaqalashtirilgan-tolovlar-qarz-oluvchi-uchun-qaysi-foydaliroq-va-kreditni-muddatidan-oldin-qaytarish-mumkinmi)
- [kun.uz — muddatli to'lov yangi qoidalari](https://kun.uz/news/2026/08/17/maksimal-muddat-12-oy-miqdor-110-mln-som-muddatli-tolov-boyicha-yangi-qoidalar)
