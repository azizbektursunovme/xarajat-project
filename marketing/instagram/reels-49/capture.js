// Real app screens for the 1–7 Dec Reels and posts: the Xarajat app itself (design 2 "Zamonaviy", dark), example data (seed.js).
// Run from the project root: node -r <win-shim.js> marketing/instagram/reels-49/capture.js
// Output: marketing/reel/public/w49/*.png (1170×2532, phone at 3×) + taps.json (tap points in 390×844 css px)
const path = require('path'), fs = require('fs');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const APP = 'file://' + path.join(ROOT, 'telegram', 'index.html');
const { installTelegram } = require(path.join(ROOT, 'telegram', 'tests', 'mock-tg.js'));
const { seed } = require('./seed.js');
const OUT = path.join(ROOT, 'marketing', 'reel', 'public', 'w49');
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--lang=ru-RU'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, locale: 'ru-RU' }); // dd.mm.yyyy date fields, as on an Uzbek phone
  await installTelegram(ctx, { scheme: 'dark', username: 'sardor' });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.continue());
  const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date('2026-11-30T19:30:00'));
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(APP); await sleep(2500);
  await p.evaluate(() => window.__xarajat.setToday('2026-11-30'));
  const shot = async n => { await sleep(400); await p.evaluate(() => { document.querySelectorAll('.toast').forEach(t => t.remove()); if (document.activeElement) document.activeElement.blur(); }); await sleep(60); await p.screenshot({ path: path.join(OUT, n + '.png') }); console.log('shot', n); };
  const taps = {};
  const at = async (key, sel) => { const r = await p.locator(sel).first().boundingBox(); taps[key] = { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; };
  const go = async (hash, y = 0) => { await p.evaluate(([h, y]) => { location.hash = h; window.scrollTo(0, y); }, [hash, y]); await sleep(400); };
  await seed(p, sleep);
  await p.evaluate(() => window.addLoan({ id: 'ln', type: 'installment', scheme: 'flat', name: 'Telefon', lender: 'Do‘kon', principal: 6000000, total: 7560000, rate: 0, term: 12, issued: '2026-11-30', payDay: 30, firstDue: '2026-12-30', status: 'active' }, 0));

  /* S1: November calendar, then the heaviest day */
  await go('#kalendar'); await shot('s1-cal'); await at('s1-d10', '[data-act="calDay"][data-d="2026-11-10"]');
  await p.click('[data-act="calDay"][data-d="2026-11-10"]'); await sleep(300);
  await shot('s1-d10');
  await p.evaluate(() => window.scrollTo(0, 420)); await shot('s1-d10-strip');

  /* S2: taxi in a month: list → filter Transport → result */
  await go('#tarix'); await shot('s2-list'); await at('s2-filters', '[data-act="filters"]');
  await p.click('[data-act="filters"]'); await sleep(400);
  await shot('s2-filter0'); await at('s2-cat', '[data-act="fCat"][data-v="transport"]');
  await p.click('[data-act="fCat"][data-v="transport"]'); await sleep(300);
  await shot('s2-filter'); await at('s2-apply', '[data-act="fApply"]');
  await p.click('[data-act="fApply"]'); await sleep(500); await p.evaluate(() => window.scrollTo(0, 0));
  await shot('s2-result');
  const s2text = await p.evaluate(() => document.querySelector('main, #app, body').innerText.slice(0, 600));
  console.log('S2 text:', s2text.replace(/\n/g, ' | '));
  await p.click('[data-act="clearFilters"]').catch(() => {});

  /* S3: a debt paid back in parts */
  await go('#qarzlar');
  await p.click('[data-act="addDebt"]'); await sleep(300);
  await p.locator('.layer input[data-k="person"]').fill('Ali'); await p.locator('.layer input[data-k="amount"]').fill('500000');
  await p.locator('.layer input[data-k="date"]').fill('2026-11-10').catch(() => {});
  await p.click('[data-act="dfSave"]'); await sleep(500);
  const pid = await p.evaluate(() => window.__xarajat.state.debts.people.find(z => z.name === 'Ali').id);
  await go('#qarz-' + pid); await shot('s3-detail'); await at('s3-pay', '[data-act="debtPay"]');
  await p.click('[data-act="debtPay"]'); await sleep(300);
  await p.locator('.layer input[data-k="amount"]').fill('200000'); await sleep(300);
  await shot('s3-pay'); await at('s3-save', '#dpSave');
  await p.click('#dpSave'); await sleep(600); await p.evaluate(() => window.scrollTo(0, 0));
  await shot('s3-after');
  console.log('S3 text:', (await p.evaluate(() => document.body.innerText.slice(0, 500))).replace(/\n/g, ' | '));

  /* S4: credit card: minimum payment and due date */
  await go('#kredit-lc'); await shot('s4-card');
  await at('s4-min', 'text=Minimal toʻlov'); await at('s4-pay', '[data-act="cardPay"]');
  await p.click('[data-act="cardPay"]'); await sleep(400); await shot('s4-pay');

  /* posts: scheme sheet, installment */
  await p.keyboard.press('Escape'); await sleep(300);
  await go('#kredit-ld'); await p.click('[data-act="schemeInfo"]'); await sleep(400); await shot('p1-scheme');
  await p.evaluate(() => { const s = document.querySelector('.layer .sheet, .layer'); if (s) s.scrollTop = 600; }); await sleep(300); await shot('p1-scheme-2');
  await p.keyboard.press('Escape'); await sleep(300);
  await go('#kredit-ln'); await shot('p3-nasiya');
  console.log('P3 text:', (await p.evaluate(() => document.body.innerText.slice(0, 700))).replace(/\n/g, ' | '));
  await go('#asosiy'); await shot('p2-home');

  fs.writeFileSync(path.join(OUT, 'taps.json'), JSON.stringify(taps, null, 1));
  console.log('taps', JSON.stringify(taps));
  console.log(errs.length ? 'ERRORS ' + errs.join(' | ') : 'no page errors');
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
