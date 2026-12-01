// Real app screens for the 24–30 Nov Reels: the Xarajat app itself (design 2 "Zamonaviy", dark), example data.
// Run from the project root: node -r <win-shim.js> marketing/instagram/reels-48/capture.js
// Output: marketing/reel/public/w48/*.png (1170×2532, phone at 3×)
const path = require('path'), fs = require('fs');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const APP = 'file://' + path.join(ROOT, 'telegram', 'index.html');
const { installTelegram } = require(path.join(ROOT, 'telegram', 'tests', 'mock-tg.js'));
const OUT = path.join(ROOT, 'marketing', 'reel', 'public', 'w48');
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
  await installTelegram(ctx, { scheme: 'dark', username: 'sardor' });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.continue()); // real fonts
  // stand-in for the Worker, only for the shared-debt states (same shape as the real API)
  await ctx.addInitScript(() => { window.__XARAJAT_API = 'https://api.test'; });
  const srv = { status: 'pending', shared: false };
  await ctx.route('https://api.test/**', async route => {
    const u = new URL(route.request().url());
    const ok = o => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(Object.assign({ ok: true }, o)) });
    if (u.pathname === '/api/me') return ok({ user: { id: 777, first_name: 'Sardor' }, premium: { active: false }, bot: { username: 'xarajatttbot' }, plans: [], reminders: { enabled: false }, gifts: [] });
    if (u.pathname === '/api/debt-share') { srv.shared = true; return ok({ token: 'TOKW48', link: 'https://t.me/xarajatttbot?start=debt_TOKW48' }); }
    if (u.pathname === '/api/debt-shares') return ok({ mine: srv.shared ? [{ token: 'TOKW48', status: srv.status, other_name: 'Ali', amount: 500000, currency: 'UZS', dir: 'given', person: 'Ali', date: '2026-11-24', created_at: '2026-11-24T10:00:00Z' }] : [], toMe: [] });
    return route.fulfill({ status: 404, body: '{"ok":false}' });
  });
  const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date('2026-11-24T19:30:00')); // evening, like the 20:00 post: the app greets with «Xayrli kech»
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(APP); await sleep(2500);
  await p.evaluate(() => window.__xarajat.setToday('2026-11-24'));
  // no toast and no focused field in a frame: those belong to the moment before, not to the screen we show
  const shot = async n => { await sleep(350); await p.evaluate(() => { document.querySelectorAll('.toast').forEach(t => t.remove()); if (document.activeElement) document.activeElement.blur(); }); await sleep(60); await p.screenshot({ path: path.join(OUT, n + '.png') }); console.log('shot', n); };

  // design 2, dark, then onboarding
  await p.click('[data-act="dPick"][data-d="zamonaviy"]'); await p.click('[data-act="dGo"]');
  await p.click('[data-act="obStart"]'); await p.locator('[data-ob="uname"]').fill('Sardor'); await p.click('[data-act="obName"]');
  await p.locator('[data-ob="name"]').nth(0).fill('Naqd'); await p.locator('[data-ob="name"]').nth(1).fill('Humo');
  await p.click('[data-act="obNext"]'); await p.locator('[data-ob="budget"]').fill('9000000'); await p.click('[data-act="obFinish"]'); await sleep(3500);
  await p.evaluate(() => {
    const x = window.__xarajat, acc = x.state.settings.accounts;
    acc.push({ id: 'aU', name: 'Uzcard', currency: 'UZS', start: 1200000 }); acc[0].start = 900000; acc[1].start = 6500000;
    const T = (id, type, amount, catId, date, note, a = 1) => x.saveTx({ id, type, amount, currency: 'UZS', catId, accId: acc[a].id, date, time: '', note, createdAt: Date.now() });
    T('t1', 'exp', 48000, 'cafe', '2026-11-24', 'Tushlik', 0); T('t2', 'exp', 24000, 'transport', '2026-11-24', 'Yandex Go', 2);
    T('t5', 'exp', 1100000, 'home', '2026-11-05', 'Kommunal'); T('t6', 'exp', 2140000, 'food', '2026-11-10', 'Makro');
    T('t7', 'exp', 520000, 'transport', '2026-11-08', 'Benzin'); T('t8', 'exp', 610000, 'cafe', '2026-11-12', ''); T('t9', 'exp', 180000, 'comm', '2026-11-03', 'Beeline');
    T('t10', 'exp', 340000, 'health', '2026-11-14', 'Dorixona'); T('t11', 'exp', 800000, 'clothes', '2026-11-09', 'Kurtka'); T('t12', 'inc', 11000000, 'salary', '2026-11-05', 'Maosh');
    T('t13', 'exp', 95000, 'food', '2026-11-23', 'Korzinka');
    window.addLoan({ id: 'lb', type: 'bank', scheme: 'annuity', name: 'Avtokredit', lender: 'Bank', principal: 30000000, rate: 24, term: 36, issued: '2025-08-20', payDay: 20, firstDue: '2025-09-20', status: 'active' }, 15);
    location.hash = '#asosiy'; x.render(); window.scrollTo(0, 0);
  });
  await sleep(600);

  // where each tap lands (viewport px of the 390×844 screen, at the moment of that frame) for the tap marks in the Reels
  const taps = {};
  const at = async (key, sel) => { const r = await p.locator(sel).first().boundingBox(); taps[key] = { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; };

  /* Reel 1: the month gauge and one expense */
  await shot('r1-home'); await at('r1-fab', '.fab');
  await p.click('.fab'); await sleep(300);
  for (const k of ['6', '2', '000']) { await p.locator(`.keys [data-k="${k}"]`).click(); await sleep(120); }
  await shot('r1-add'); await at('r1-save', '#afSave');
  await p.click('#afSave'); await sleep(3600); // let the toast go
  await p.evaluate(() => window.scrollTo(0, 0));
  await shot('r1-home-after');

  /* Reel 3: five taps, one state per tap */
  await at('r3-fab', '.fab');
  await p.click('.fab'); await shot('r3-1-plus'); await at('r3-k3', '.keys [data-k="3"]'); await at('r3-k5', '.keys [data-k="5"]'); await at('r3-k000', '.keys [data-k="000"]'); await at('r3-save', '#afSave');
  await p.locator('.keys [data-k="3"]').click(); await shot('r3-2-k3');
  await p.locator('.keys [data-k="5"]').click(); await shot('r3-3-k5');
  await p.locator('.keys [data-k="000"]').click(); await shot('r3-4-k000');
  await p.click('#afSave'); await sleep(400); await shot('r3-5-saved');
  await sleep(3600);
  await p.evaluate(() => { location.hash = '#asosiy'; window.scrollTo(0, 680); }); await shot('r3-6-home-cats');
  await p.evaluate(() => window.scrollTo(0, 0));

  /* Reel 2: debt → sent → confirmed */
  await p.evaluate(() => { location.hash = '#qarzlar'; }); await sleep(300);
  await p.click('[data-act="addDebt"]'); await sleep(300);
  await p.locator('.layer input[data-k="person"]').fill('Ali'); await p.locator('.layer input[data-k="amount"]').fill('500000');
  await p.locator('.layer input[data-k="due"]').fill('2026-12-10');
  await shot('r2-form'); await at('r2-save', '[data-act="dfSave"]');
  await p.click('[data-act="dfSave"]'); await sleep(500);
  const pid = await p.evaluate(() => window.__xarajat.state.debts.people.find(z => z.name === 'Ali').id);
  await p.evaluate(id => { location.hash = '#qarz-' + id; window.scrollTo(0, 0); }, pid); await sleep(400);
  await p.evaluate(() => document.querySelector('[data-act="debtShare"]').scrollIntoView({ block: 'center' }));
  await shot('r2-detail'); await at('r2-share', '[data-act="debtShare"]');
  await p.click('[data-act="debtShare"]'); await sleep(4600); // the app looks for the answer by itself after 4 s
  await p.evaluate(() => { const sb = document.querySelector('.sharebox'); if (sb) sb.scrollIntoView({ block: 'center' }); });
  await shot('r2-pending');
  srv.status = 'accepted';
  await p.evaluate(() => sharesRefresh()); await sleep(600);
  await p.evaluate(() => { const sb = document.querySelector('.sharebox'); if (sb) sb.scrollIntoView({ block: 'center' }); });
  await shot('r2-accepted');

  /* Reel 4: early repayment, both choices */
  await p.evaluate(() => { location.hash = '#kredit-lb'; window.scrollTo(0, 0); }); await sleep(400);
  await p.evaluate(() => document.querySelector('[data-act="loanEarly"]').scrollIntoView({ block: 'center' }));
  await shot('r4-kredit'); await at('r4-early', '[data-act="loanEarly"]');
  await p.click('[data-act="loanEarly"]'); await sleep(300);
  await p.locator('.layer input[data-k="amount"]').fill('5000000'); await sleep(300);
  await shot('r4-early-payment'); await at('r4-term', '[data-act="leMode"][data-m="term"]');
  await p.click('[data-act="leMode"][data-m="term"]'); await sleep(300);
  await shot('r4-early-term');
  const prev = await p.evaluate(() => document.getElementById('lePrev').innerText);
  console.log('early preview (term):', prev.replace(/\n/g, ' | '));
  fs.writeFileSync(path.join(OUT, 'taps.json'), JSON.stringify(taps, null, 1));
  console.log('taps', JSON.stringify(taps));
  console.log(errs.length ? 'ERRORS ' + errs.join(' | ') : 'no page errors');
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
