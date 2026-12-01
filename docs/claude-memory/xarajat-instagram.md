---
name: xarajat-instagram
description: "What has been posted on @xarajat.app Instagram and how it did (likes/comments/followers), plus where real Insights numbers come from"
metadata:
  node_type: memory
  type: project
  originSessionId: 97fc56d3-bd9c-40bf-954c-c35fb8b8dca9
  modified: 2026-11-30T16:45:39.009Z
---

@xarajat.app posts so far (all 20:00-ish Tashkent):
- 2026-11-17: "Boshlash 10 soniya" (9 likes), "Yozing, qolganini daftar qiladi" (7), "Kredit olishdan oldin…" (7)
- 2026-11-18: "Ali qachon qaytaraman degandi?" (2), "Pul qayerga ketdi?" (2) — v3 brand kit
- 2026-11-19: "Bugun qancha sarflasam boʻladi?" (3), Reel "Cheklar yoʻqoladi, daftar qoladi" (4)
- 2026-11-20: "Tejash… har kungi kichik yozuvdan" (2), "Bitta daftarda hammasi" (2)
As of 2026-11-23: 9 posts, 5 followers, 0 comments anywhere, nothing posted after 20 Nov.
Insights (30 days to 2026-11-23): 229 viewers, 358 views (88.5% non-followers), 89 interactions from only 9 accounts, 15 profile visits, 1 link tap, 0 new followers, 0 shares. Reach per post: 17 Nov posts 12/10/9; 18–20 Nov feed posts 1–2 each; the Reel reached 105 (121 views) but average watch was 2 s of 21 s. Conclusion then: only Reels reach new people; the Reel's first seconds lose viewers.

Week of 24–30 Nov 2026: 4 Reels + 3 posts in `marketing/instagram/reels-48/` (plan.json, video/, covers/, preview/) and `posts-48/`. Scheduled 2026-11-23 in Metricool (pane account (Xarajat brendi)), all at 20:00 Tashkent, confirmed on the calendar: 24 R1 "Maosh oy oxirigacha", 25 carousel "Kuniga 15 000", 26 R2 "Qarzni unutadigan doʻst", 27 P2 "3 ta hisob", 28 R3 "5 bosish", 29 P3 "Bir marta yozing", 30 R4 "Kredit 5 mln oldindan". Compare against the first Reel (reach 105, 2 s avg watch) from about 1 Dec. Next week's batch (1–7 Dec) is to be made on 28 Nov 2026 (the user's choice), after the first Reels have results; a one-time scheduled task `xarajat-ig-hafta-49` fires 2026-11-28 10:00 Tashkent to do it and ask before scheduling. Metricool's List page often hangs on "Loading"; the Calendar view works.
How those Reels are made: `reels-48/capture.js` screenshots the real app (design 2, dark, fixed clock 19:30, example data) into `marketing/reel/public/w48` with tap points; `marketing/reel/src/W48.tsx` composes them; `scripts/make_audio_w48.py` makes the sound. Render needs `--browser-executable "C:\Program Files\Google\Chrome\Application\chrome.exe"` (Remotion's own headless shell is gone); ffmpeg/ffprobe for the skill's reel.py live in `marketing/reel/node_modules/@remotion/compositor-win32-x64-msvc`. Screenshot scripts must re-allow Google Fonts (`ctx.route(fonts…, r => r.continue())`) because the test mock blocks them.

**Why:** the first report could only use public likes/comments; reach, saves, shares and link taps need Insights.
**How to apply:** public counts come from each post page's meta description ("N likes, M comments"), readable logged out in the browser pane. For Insights use Metricool ([[metricool-accounts]]; its pane session had expired on 2026-11-23, the user must sign in) or the user's Instagram app screenshots (Professional dashboard).

2026-11-30: all of 24–30 Nov published (15 posts on the profile). 1–7 Dec scheduled in Metricool at 20:00 with alt texts.
8–14 Dec batch scheduled 2026-11-30 in Metricool (20:00 daily, alt texts on the 3 images, covers uploaded); Desktop copies in `Desktop\xarajat\instagram\metricool-50\`. December now uses 14 of the free plan's 20 posts.
Week of 8–14 Dec (made 2026-11-30, user wanted "creative like @convertboostai", and images/videos from Google Flow, NOT Higgsfield): metaphor series in `marketing/instagram/w50/` (plan.md, izohlar.txt, flow/ stills + Flow clips, build.js posts, capture.js recurring screen) + `marketing/reel/src/W50.tsx` (T1–T4). convertboostai style = one photoreal object per post, 2-line headline with one coloured word (light: bold sans + italic accent; dark: condensed caps + accent), small brand. Flow (flow.google.com, the user's PRO account; UI in Russian): images Nano Banana 2.1 (3:4 or 9:16, free), video "Кадры" first frame + Omni 1.2 Flash 720p 8 s = 24 bonus credits each; submit with the arrow button, not Enter (Enter can merge prompts); download = a save dialog the app owns, but the finished file sits in Downloads as a .tmp — copy it from there. Careful: in the video editor the trash icon is right next to download. Bot reminders are Premium; in-app "Eslatmalar" on home are free — say which in captions.
Week of 1–7 Dec 2026 (made 2026-11-28): `marketing/instagram/reels-49/` (plan.json, video S1–S4, covers) + `posts-49/out/`; compositions `marketing/reel/src/W49.tsx` (S1–S4), screens `reels-49/capture.js` + `seed.js` → `public/w49`. Desktop copies: `Desktop\xarajat\instagram\metricool-49\` (+ izohlar.txt). Ideas: S1 kalendar, 2 annuitet/differensial carousel, S2 transport filtri, 4 "daftar Telegram'da", S3 qarz qoldigʻi, 6 nasiya 7 560 000, S4 kredit karta minimal 400 000. Public counts 28 Nov: 24 R1 4 likes, 25 carousel 4, 26 R2 2, 27 post 3, 0 comments, still 5 followers; Metricool pane was logged out again, so reach/watch for 24–27 Nov still unread. Lesson: callouts must sit above y≈1070 of 1920 (reel.py zones red below); date inputs need Chrome `--lang=ru-RU` for dd.mm.yyyy.
