// Renders each variant: one overview PNG (3 phones) + one PNG per screen.
// Run: node -r <scratchpad>/win-shim.js redesign/render.js [a-toza b-tun c-rang]
const path = require('path'), fs = require('fs');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const names = process.argv.slice(2).length ? process.argv.slice(2) : ['a-toza', 'b-tun', 'c-rang'];
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const out = path.join(__dirname, 'out'); fs.mkdirSync(out, { recursive: true });
  for (const n of names) {
    const page = await browser.newPage({ viewport: { width: 1346, height: 1100 }, deviceScaleFactor: 2 });
    page.on('pageerror', e => console.log(n, 'pageerror', e.message));
    await page.goto('file://' + path.join(__dirname, n + '.html'));
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
    await page.locator('.board').screenshot({ path: path.join(out, `${n}.png`) });
    for (const id of ['home', 'debts', 'add']) await page.locator('#' + id).screenshot({ path: path.join(out, `${n}-${id}.png`) });
    console.log('ok', n);
    await page.close();
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
