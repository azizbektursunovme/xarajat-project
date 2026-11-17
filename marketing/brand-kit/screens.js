// Real Xarajat app screens for phone mockups in the brand kit (not a test).
// Run: node -r <win-shim.js> marketing/brand-kit/screens.js  ->  marketing/brand-kit/screens/<theme>-<screen>.png (1170×2532)
const path = require('path');
const fs = require('fs');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const APPFILE = path.join(ROOT, 'telegram', 'index.html');
const { installTelegram } = require(path.join(ROOT, 'telegram', 'tests', 'mock-tg.js'));
const APP = 'file:///' + APPFILE.replace(/\\/g, '/');
const OUT = path.join(__dirname, 'screens');
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  for (const scheme of ['dark', 'light']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, colorScheme: scheme });
    await installTelegram(ctx, { scheme, username: 'demo' });
    const p = await ctx.newPage();
    await p.clock.setFixedTime(new Date('2026-11-17T10:30:00')); // daytime greeting
    await p.goto(APP); await sleep(300);
    await p.evaluate(async () => { await window.__xarajat.reset(); window.__xarajat.setToday('2026-11-17'); });
    await sleep(300);
    await p.click('[data-act="obStart"]'); await sleep(500);
    await p.locator('[data-ob="uname"]').fill('Dilnoza');
    await p.click('[data-act="obName"]'); await sleep(200);
    await p.locator('[data-ob="start"]').nth(0).fill('1250000');
    await p.click('[data-act="obNext"]'); await p.locator('[data-ob="budget"]').fill('9000000'); await p.click('[data-act="obFinish"]'); await sleep(300);
    await p.evaluate(() => {
      const X = window.__xarajat;
      const acc = X.state.settings.accounts[0].id;
      const mk = (id, type, amount, cat, note, date, time) => X.saveTx({ id, type, amount, currency: 'UZS', catId: cat, accId: acc, date, time, note, createdAt: Date.now() });
      mk('a1', 'inc', 8500000, 'salary', 'Maosh', '2026-11-05', '10:00');
      mk('a2', 'exp', 1850000, 'home', 'Kommunal', '2026-11-06', '12:30');
      mk('a3', 'exp', 960000, 'food', 'Bozor', '2026-11-09', '11:15');
      mk('a4', 'exp', 64000, 'food', 'Non va sut', '2026-11-17', '09:10');
      mk('a5', 'exp', 18000, 'transport', 'Taksi', '2026-11-17', '08:20');
      mk('a6', 'exp', 45000, 'cafe', 'Tushlik', '2026-11-17', '13:05');
      mk('a7', 'exp', 22000, 'cafe', 'Kofe', '2026-11-17', '16:40');
      window.addDebt({ person: 'Ali Karimov', dir: 'given', amount: 1200000, date: '2026-10-20', due: '2026-11-15' });
      window.addDebt({ person: 'Sardor', dir: 'given', amount: 500000, date: '2026-11-02', due: '2026-11-25' });
      window.addDebt({ person: 'Akam', dir: 'taken', amount: 2000000, date: '2026-09-01', due: '2026-12-31' });
      window.addLoan({ id: 'lb', type: 'bank', scheme: 'annuity', name: 'Avtokredit', lender: 'Bank', principal: 24000000, rate: 24, term: 24, issued: '2026-05-20', payDay: 20, firstDue: '2026-06-20', status: 'active' }, 5);
      document.querySelectorAll('.toast').forEach(t => t.remove());
    });
    await p.evaluate(t => { window.__xarajat.state.settings.theme = t; window.applyTheme(); window.__xarajat.render(); }, scheme);
    for (const [hash, name] of [['#asosiy', 'home'], ['#qarzlar', 'debts'], ['#kreditlar', 'loans'], ['#tarix', 'history']]) {
      await p.goto(APP + hash); await sleep(400);
      await p.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove()));
      await p.screenshot({ path: path.join(OUT, `${scheme}-${name}.png`) });
      console.log('ok', scheme, name);
    }
    await ctx.close();
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
