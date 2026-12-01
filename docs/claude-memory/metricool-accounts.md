---
name: metricool-accounts
description: "Which Metricool account has @xarajat.app Instagram, and how scheduling actually works (browser pane, not the connector)"
metadata:
  node_type: memory
  type: reference
  originSessionId: 97fc56d3-bd9c-40bf-954c-c35fb8b8dca9
  modified: 2026-11-30T15:55:07.157Z
---

@xarajat.app Instagram is connected to the Metricool account open in the built-in browser pane: brand "Xarajat", blogId (Xarajat brendi), userId, timezone Asia/Tashkent, free plan (20 posts/month, auto publish on).

The Claude Metricool connector (mcp tools) is signed in to a DIFFERENT Metricool account (brand (boshqa akkaunt)) with no networks, so createScheduledPost cannot reach Instagram. The user declined to reconnect the connector ("kirilganku").

**How to apply (since 2026-11-30):** schedule in the Playwright MCP browser, not the pane: the pane's native file picker belongs to the Claude app, which computer-use may never control. The user signs in to Metricool once in the Playwright window; then `browser_run_code_unsafe` can do everything, including `locator('input[type=file]').setInputFiles(<Desktop path>)` after "Add multimedia" → "Add video"/"Add image", the Reel cover via the thumbnail's ⋯ → "Upload video thumbnail", and alt text via the image's ⋯ → "Add alt text" (the menu toggles; click until the item is visible). A clicked calendar cell opens the editor with that date/time; scroll the 8:00pm label into view first. Post type (Post/Reel) is remembered between editors, so set it every time. Scripts it reads must sit in the workspace's `.playwright-mcp/` folder. Close the Black Friday-style popups with their Close button. Template that scheduled 1–7 Dec: scratchpad `mc/tpl.js` + `gen.py` (from izohlar.txt).

First schedule made 2026-11-18: 7 items 18–20 Nov 20:00/20:15/21:00. See [[xarajat-instagram]].
