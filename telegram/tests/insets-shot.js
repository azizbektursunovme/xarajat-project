// Screenshot with Telegram fullscreen safe-area insets (status bar 47 + Telegram header 46, home bar 34).
// Run: node /home/claude/xarajat/telegram/tests/insets-shot.js
const path = require('path');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const { installTelegram } = require('./mock-tg');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await installTelegram(ctx, { scheme: 'dark', safeTop: 47, contentTop: 46, safeBottom: 34 });
  const p = await ctx.newPage();
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(300);
  await p.evaluate(() => window.__xarajat.setToday('2026-11-17'));
  if (await p.locator('[data-act="dGo"]').count()) await p.click('[data-act="dGo"]'); await p.click('[data-act="obStart"]'); await p.locator('[data-ob="uname"]').fill('Sardor'); await p.click('[data-act="obName"]');
  await p.locator('[data-ob="name"]').nth(0).fill('Naqd'); await p.locator('[data-ob="start"]').nth(0).fill('1250000');
  await p.click('[data-act="obNext"]'); await p.locator('[data-ob="budget"]').fill('9000000'); await p.click('[data-act="obFinish"]');
  await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove()));
  await p.screenshot({ path: path.resolve(__dirname, '..', 'shots', '13-tg-insets-home-dark.png') });
  await p.click('.fab'); for (const k of '45000') await p.locator(`.keys [data-k="${k}"]`).click(); await p.waitForTimeout(300);
  await p.screenshot({ path: path.resolve(__dirname, '..', 'shots', '14-tg-insets-qoshish-dark.png') });
  await b.close();
})();
