// usage: node render.js <html dir> <out dir>
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const [inDir, outDir] = process.argv.slice(2);
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  for (const f of fs.readdirSync(inDir).filter(f => f.endsWith('.html')).sort()) {
    await page.goto('file://' + path.resolve(inDir, f));
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(outDir, f.replace('.html', '.png')), fullPage: true });
    console.log('ok', f);
  }
  await browser.close();
})();
