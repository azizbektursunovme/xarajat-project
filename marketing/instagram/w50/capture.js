// Real app screen for the 12 Dec Reel (recurring payments), example data from reels-49/seed.js plus four monthly rules.
// Run from the project root: node -r <win-shim.js> marketing/instagram/w50/capture.js
const path = require('path'), fs = require('fs');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const APP = 'file://' + path.join(ROOT, 'telegram', 'index.html');
const { installTelegram } = require(path.join(ROOT, 'telegram', 'tests', 'mock-tg.js'));
const { seed } = require(path.join(ROOT, 'marketing', 'instagram', 'reels-49', 'seed.js'));
const OUT = path.join(ROOT, 'marketing', 'reel', 'public', 'w50');
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--lang=ru-RU'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, locale: 'ru-RU' });
  await installTelegram(ctx, { scheme: 'dark', username: 'sardor' });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.continue());
  const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date('2026-11-30T19:30:00'));
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(APP); await sleep(2500);
  await p.evaluate(() => window.__xarajat.setToday('2026-11-30'));
  await seed(p, sleep);
  const cats = await p.evaluate(() => window.__xarajat.state.settings.cats.filter(c => c.type === 'exp').map(c => c.id + ':' + c.name));
  console.log('cats', cats.join(', '));
  await p.evaluate(() => {
    const x = window.__xarajat, s = x.state.settings, acc = s.accounts;
    const rule = (id, amount, catId, note, day) => ({ id, type: 'exp', amount, currency: 'UZS', catId, accId: acc[1].id, toAccId: null, note, freq: 'monthly', start: '2026-11-' + String(day).padStart(2, '0'), day, lastDone: '2026-11-' + String(day).padStart(2, '0'), active: true });
    s.recurring.push(rule('rnet', 150000, 'comm', 'Uy interneti', 3), rule('rmob', 55000, 'comm', 'Mobil aloqa', 3),
      rule('rgym', 250000, 'health', 'Sport zal', 12), rule('rkino', 39000, 'other', 'Kino obunasi', 18));
    x.render();
  });
  await p.evaluate(() => { location.hash = '#sozlamalar'; }); await sleep(700);
  const y = await p.evaluate(() => { const h = [...document.querySelectorAll('.sechead h2')].find(e => /Takroriy/.test(e.textContent)); const r = h.getBoundingClientRect(); return r.top + window.scrollY - 90; });
  await p.evaluate(y => window.scrollTo(0, y), y); await sleep(500);
  await p.evaluate(() => { document.querySelectorAll('.toast').forEach(t => t.remove()); if (document.activeElement) document.activeElement.blur(); });
  await p.screenshot({ path: path.join(OUT, 'recur.png') });
  const txt = await p.evaluate(() => { const h = [...document.querySelectorAll('.sechead h2')].find(e => /Takroriy/.test(e.textContent)); return h.closest('section').innerText; });
  console.log(txt.replace(/\n/g, ' | '));
  console.log('errors', errs.length ? errs : 'none');
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
