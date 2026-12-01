// Look around the real app for the 1–7 Dec ideas (not for the Reels themselves). Output: reels-49/explore/*.png
const path = require('path'), fs = require('fs');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const APP = 'file://' + path.join(ROOT, 'telegram', 'index.html');
const { installTelegram } = require(path.join(ROOT, 'telegram', 'tests', 'mock-tg.js'));
const OUT = path.join(__dirname, 'explore');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const { seed } = require('./seed.js');

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await installTelegram(ctx, { scheme: 'dark', username: 'sardor' });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.continue());
  const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date('2026-11-30T19:30:00'));
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(APP); await sleep(2500);
  await p.evaluate(() => window.__xarajat.setToday('2026-11-30'));
  const shot = async n => { await sleep(400); await p.evaluate(() => { document.querySelectorAll('.toast').forEach(t => t.remove()); if (document.activeElement) document.activeElement.blur(); }); await p.screenshot({ path: path.join(OUT, n + '.png'), fullPage: true }); console.log('shot', n); };
  await seed(p, sleep);

  await p.evaluate(() => { location.hash = '#kalendar'; window.scrollTo(0, 0); }); await shot('cal');
  await p.evaluate(() => { location.hash = '#tarix'; window.scrollTo(0, 0); }); await shot('tarix');
  await p.click('[data-act="filters"]').catch(e => console.log('no filters btn')); await shot('filters');
  await p.locator('[data-act="fCat"][data-id="transport"]').click().catch(e => console.log('no fCat transport'));
  await shot('filters-picked');
  await p.click('[data-act="fApply"]').catch(() => {}); await sleep(300); await p.evaluate(() => window.scrollTo(0, 0)); await shot('tarix-transport');
  await p.evaluate(() => { location.hash = '#kreditlar'; window.scrollTo(0, 0); }); await shot('kreditlar');
  await p.evaluate(() => { location.hash = '#kredit-lc'; window.scrollTo(0, 0); }); await shot('card');
  await p.evaluate(() => { location.hash = '#kredit-lb'; window.scrollTo(0, 0); }); await shot('annuity');
  await p.evaluate(() => { location.hash = '#kredit-ld'; window.scrollTo(0, 0); }); await shot('diff');
  await p.click('[data-act="schemeInfo"]').catch(() => console.log('no schemeInfo')); await shot('scheme-info');
  await p.keyboard.press('Escape');
  await p.evaluate(() => { location.hash = '#qarzlar'; window.scrollTo(0, 0); }); await shot('qarzlar');
  await p.evaluate(() => { location.hash = '#sozlamalar'; window.scrollTo(0, 0); }); await shot('sozlamalar');
  console.log(errs.length ? 'ERRORS ' + errs.join(' | ') : 'no page errors');
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
