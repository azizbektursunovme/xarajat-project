// Regression: every sheet built with openAmountSheet must actually save through the UI.
// Covers: monthly budget (home + settings), USD rate, credit card "used" and card payment.
// Run: node telegram/tests/amount-sheet.js
const path = require('path');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const { installTelegram } = require('./mock-tg');
const APP = 'file://' + path.resolve(__dirname, '..', 'index.html');
const TODAY = '2026-11-17';
const fails = [], errors = [];
const check = (n, c, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x !== '' ? '  ' + x : '')); if (!c) fails.push(n); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const cloud = await installTelegram(ctx, { scheme: 'light' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(4000);
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.|ERR_|net::|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  page.on('dialog', d => { errors.push('DIALOG ' + d.message()); d.dismiss(); });

  await page.goto(APP);
  await sleep(250);
  await page.evaluate(async d => { await window.__xarajat.reset(); window.__xarajat.setToday(d); }, TODAY);
  if (await page.locator('[data-act="dGo"]').count()) await page.click('[data-act="dGo"]'); await page.click('[data-act="obStart"]'); await page.locator('[data-ob="uname"]').fill('Sardor'); await page.click('[data-act="obName"]');
  // onboarding without a budget, so the home screen offers "Belgilash"
  await page.locator('[data-ob="name"]').nth(0).fill('Naqd');
  await page.locator('[data-ob="start"]').nth(0).fill('1000000');
  await page.click('[data-act="obNext"]');
  await page.click('[data-act="obFinish"]');
  await sleep(150);

  const S = () => page.evaluate(() => window.__xarajat.state);
  const fillSave = async v => {
    await page.locator('.layer input[data-k="v"]').fill(v);
    await page.click('.layer [data-act="amtSave"]');
    await sleep(150);
  };
  const toastText = () => page.evaluate(() => (document.querySelector('.toast') || {}).textContent || '');

  /* 1. budget from the home screen */
  await page.goto(APP + '#asosiy'); await sleep(150);
  check('home: budget starts unset', (await S()).settings.budget === 0);
  await page.click('[data-act="setBudget"]');
  await fillSave('5000000');
  check('home: budget saved from sheet', (await S()).settings.budget === 5000000, (await S()).settings.budget);
  check('home: "Byudjet saqlandi" toast shown', /Byudjet saqlandi/.test(await toastText()), await toastText());
  check('home: sheet closed after save', await page.locator('.layer').count() === 0);

  /* 2. budget from settings */
  await page.goto(APP + '#sozlamalar'); await sleep(150);
  await page.click('[data-act="setBudget"]');
  check('settings: sheet prefilled with current budget', await page.locator('.layer input[data-k="v"]').inputValue() === '5 000 000', await page.locator('.layer input[data-k="v"]').inputValue());
  await fillSave('7 000 000');
  check('settings: budget changed to 7 000 000', (await S()).settings.budget === 7000000, (await S()).settings.budget);

  /* 3. budget survives reload (localStorage) and reaches CloudStorage */
  await page.reload(); await sleep(400);
  check('budget persisted after reload', (await S()).settings.budget === 7000000, (await S()).settings.budget);
  await page.waitForFunction(() => !window.__xarajat.sync.busy(), null, { timeout: 15000 });
  const cloudBudget = (() => {
    const meta = JSON.parse(cloud.m.get('d_settings_meta') || 'null');
    if (!meta) return null;
    const json = meta.c.map(h => cloud.m.get('d_settings_' + h)).join('');
    return JSON.parse(json).budget;
  })();
  check('budget written to Telegram CloudStorage', cloudBudget === 7000000, cloudBudget);

  /* 4. USD rate */
  await page.goto(APP + '#sozlamalar'); await sleep(150);
  await page.click('[data-act="setRate"]');
  await fillSave('12900');
  check('settings: USD rate saved', (await S()).settings.usdRate === 12900, (await S()).settings.usdRate);

  /* 5. credit card: update "used", then record a payment */
  const accId = (await S()).settings.accounts[0].id;
  await page.evaluate(() => window.addLoan({ id: 'lc', type: 'card', name: 'Kredit karta', lender: 'Humo', limit: 10000000, used: 3400000, minPct: 10, payDay: 20, status: 'active' }));
  await page.goto(APP + '#kredit-lc'); await sleep(200);
  await page.click('[data-act="cardUsed"]');
  await fillSave('3000000');
  const usedNow = (await S()).loans.loans.find(l => l.id === 'lc').used;
  check('card: "used" updated from sheet', usedNow === 3000000, usedNow);

  const txBefore = (await page.evaluate(() => window.__xarajat.allTx().length));
  await page.click('[data-act="cardPay"]');
  await page.click(`.layer [data-act="amtAcc"][data-id="${accId}"]`).catch(() => {});
  await fillSave('400000');
  const card = await page.evaluate(() => { const X = window.__xarajat; return { used: X.state.loans.loans.find(l => l.id === 'lc').used, tx: X.allTx().filter(t => t.catId === 'credit').map(t => t.amount) }; });
  check('card: payment reduces used (3 000 000 → 2 600 000)', card.used === 2600000, card.used);
  check('card: payment writes a Kredit expense', card.tx.includes(400000) && (await page.evaluate(() => window.__xarajat.allTx().length)) === txBefore + 1, JSON.stringify(card.tx));

  check('no page errors', errors.length === 0, errors.join(' | '));
  await browser.close();
  console.log(fails.length ? `\n${fails.length} FAILED` : '\nALL PASSED');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
