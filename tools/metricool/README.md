# Metricool'ga postlarni avtomatik qo'yish

Metricool'ning fayl tanlash oynasi Claude ilovasining o'z oynasi bo'lgani uchun Claude uni bosa olmaydi. Shuning uchun Playwright MCP brauzeri ishlatiladi: u faylni `setInputFiles` bilan to'g'ridan-to'g'ri yuklaydi.

1. Playwright MCP brauzerida `https://app.metricool.com/planner/calendar` ni oching. Metricool'ga foydalanuvchi o'zi kiradi (Xarajat brendi). Oynani 1280×900 qiling (`browser_resize`). Chiqib qolgan reklama oynalarini "Close" bilan yoping.
2. Media va `izohlar.txt` bitta papkada bo'lsin (masalan `Desktop\xarajat\instagram\metricool-50`).
3. `python tools/metricool/gen.py "<papka>" .playwright-mcp` — har bir post uchun `post-YYYY-MM-DD.js` yasaydi.
4. Har birini `browser_run_code_unsafe` ga `filename: ".playwright-mcp/post-....js"` bilan bering. Natijada `"msg":"Post successfully created"` chiqishi kerak.
5. Rasmlardagi alt matn ba'zan qo'shilmay qoladi (`alt 1 menu missing`). Postni kalendardan ochib, rasm ustidagi ⋯ → "Add alt text" → Accept → Schedule bilan qo'shing ("successfully edited").
6. Oxirida ikkala haftani kalendarda tekshiring: har kuni 8:00 PM da bittadan post.

Eslatmalar:
- Post turi (Post/Reel) muharrirlar orasida eslab qolinadi, skript uni har safar o'rnatadi.
- Kalendar katagini bosish o'sha kun va soat bilan muharrirni ochadi. Avval `8:00pm` yorlig'i ko'rinadigan qilinadi.
- Bepul tarif: oyiga 20 ta post.
