// Render the fluffy 3D shapes to transparent PNGs.
// Run: node -r <win-shim.js> marketing/brand-kit/render-fluffy.js [shape] -> marketing/brand-kit/shapes/<shape>.png
const path = require('path');
const fs = require('fs');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');

const OUT = path.join(__dirname, 'shapes');
fs.mkdirSync(OUT, { recursive: true });
const PAGE = 'file:///' + path.join(__dirname, 'fluffy.html').replace(/\\/g, '/');
const SHAPES = {
  star: { rx: 14, ry: -24, rz: -10 },
  check: { rx: 12, ry: 22, rz: 4 },
  receipt: { rx: 10, ry: -26, rz: -9 },
  coins: { rx: 8, ry: -10, rz: 0 },
  arrow: { rx: 18, ry: -30, rz: 12 },
  plus: { rx: 16, ry: 28, rz: 10 },
  minus: { rx: 16, ry: -28, rz: -8 },
  loop: { rx: 20, ry: -20, rz: 0 },
};

(async () => {
  const only = process.argv[2];
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: 1200, height: 1200 } });
  page.on('pageerror', e => console.log('pageerror:', e.message));
  for (const [name, p] of Object.entries(SHAPES)) {
    if (only && only !== name) continue;
    await page.goto(`${PAGE}?shape=${name}&rx=${p.rx}&ry=${p.ry}&rz=${p.rz}&size=1200`);
    await page.waitForFunction(() => window.__done === true, null, { timeout: 180000 });
    await page.locator('canvas').screenshot({ path: path.join(OUT, `${name}.png`), omitBackground: true });
    console.log('ok', name);
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
