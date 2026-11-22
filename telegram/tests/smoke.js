// Smoke test for the Telegram Mini App build (telegram/index.html), with a mocked Telegram.WebApp
// Run: node /home/claude/xarajat/telegram/tests/smoke.js
// Completes onboarding, adds expenses/income/transfer, a debt + partial payment,
// an annuity loan + a nasiya, marks a payment, then screenshots every main screen
// in light and dark to app/shots/.
const path = require('path');
const fs = require('fs');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const { installTelegram } = require('./mock-tg');

const APP = 'file://' + path.resolve(__dirname, '..', 'index.html');
const SHOTS = path.resolve(__dirname, '..', 'shots');
const TODAY = '2026-11-17';
fs.mkdirSync(SHOTS, { recursive: true });

const fails = [];
const check = (name, cond, extra = '') => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); if (!cond) fails.push(name); };

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const cloud = await installTelegram(ctx, { scheme: 'light' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)|ERR_|net::/.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));

  await page.goto(APP);
  await page.waitForTimeout(300);
  await page.evaluate(async d => { await window.__xarajat.reset(); window.__xarajat.setToday(d); }, TODAY);
  const X = (fn, arg) => page.evaluate(fn, arg);
  const click = async sel => { await page.locator(sel).first().click(); await page.waitForTimeout(60); };
  // full-height shot: grow the viewport to the page height so the fixed tab bar sits at the bottom
  const shot = async name => {
    await page.waitForTimeout(150);
    await page.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove()));
    const h = await page.evaluate(() => Math.max(844, document.documentElement.scrollHeight));
    await page.setViewportSize({ width: 390, height: h });
    await page.waitForTimeout(120);
    await page.screenshot({ path: path.join(SHOTS, name + '.png') });
    await page.setViewportSize({ width: 390, height: 844 });
  };

  /* ---------- intro + name ---------- */
  check('design question is the first screen', await page.locator('[data-act="dGo"]').count() === 1 && await page.locator('[data-act="dPick"]').count() === 2);
  await click('[data-act="dGo"]');
  check('then the intro', await page.locator('[data-act="obStart"]').count() === 1);
  await page.waitForTimeout(1300);
  await shot('00-intro-light');
  await click('[data-act="obStart"]');
  await page.locator('[data-ob="uname"]').fill('Sardor');
  check('notebook label follows the typed name', (await page.locator('#obPlate').textContent()) === 'Sardorning daftari');
  await page.waitForTimeout(700);
  await shot('00-name-light');
  await click('[data-act="obName"]');
  /* ---------- onboarding ---------- */
  await shot('00-onboarding-light');
  const names = page.locator('[data-ob="name"]'), starts = page.locator('[data-ob="start"]');
  await names.nth(0).fill('Naqd'); await starts.nth(0).fill('1250000');
  await names.nth(1).fill('Humo'); await starts.nth(1).fill('4120000');
  await click('[data-act="obAdd"]');
  await names.nth(2).fill('Uzcard'); await starts.nth(2).fill('1840000');
  await click('[data-act="obAdd"]');
  await names.nth(3).fill('Dollar'); await starts.nth(3).fill('120');
  await click('[data-act="obCur"][data-i="3"][data-c="USD"]');
  await click('[data-act="obNext"]');
  await page.locator('[data-ob="budget"]').fill('9000000');
  await page.locator('[data-ob="rate"]').fill('12800');
  await click('[data-act="obFinish"]');
  const st0 = await X(() => window.__xarajat.state.settings);
  check('onboarding: 4 accounts, budget, rate', st0.accounts.length === 4 && st0.budget === 9000000 && st0.usdRate === 12800);
  check('onboarding: name saved, welcomed', st0.name === 'Sardor' && st0.welcomed === true);
  check('default categories incl. Kredit', st0.cats.some(c => c.id === 'credit') && st0.cats.filter(c => c.type === 'exp').length === 9);

  /* ---------- quick add helper (real UI clicks) ---------- */
  async function addTx({ type = 'exp', amount, cat, acc, note, date, from, to, rec }) {
    await click('.fab');
    if (type !== 'exp') await click(`[data-act="afType"][data-t="${type}"]`);
    for (const ch of String(amount)) await page.locator(`.keys [data-k="${ch}"]`).click();
    if (type === 'tr') {
      await click(`[data-act="afFrom"]:has-text("${from}")`);
      await click(`[data-act="afTo"]:has-text("${to}")`);
    } else {
      if (cat) await click(`[data-act="afCat"]:has-text("${cat}")`);
      if (acc) { await click('[data-act="afAcc"]'); await click(`[data-act="afAccPick"]:has-text("${acc}")`); }
    }
    if (note) await page.locator('.layer input[data-k="note"]').fill(note);
    if (date) await page.locator('.layer input[data-k="date"]').fill(date);
    if (rec) { await click('[data-act="afRec"]'); }
    await click('#afSave');
  }
  const exp = [
    ['2026-11-01', 85000, 'Kafe', 'Naqd', 'Kofe'], ['2026-11-02', 1200000, 'Uy/kommunal', 'Uzcard', 'Ijara ulushi'], ['2026-11-03', 265000, 'Oziq-ovqat', 'Humo', 'Makro'],
    ['2026-11-05', 610000, 'Oziq-ovqat', 'Humo', 'Korzinka'], ['2026-11-07', 760000, 'Kiyim', 'Humo', 'Kurtka'], ['2026-11-09', 275000, 'Transport', 'Humo', 'Benzin AI-92'],
    ['2026-11-10', 540000, 'Oziq-ovqat', 'Humo', ''], ['2026-11-12', 615000, 'Aloqa', 'Uzcard', 'Uzonline internet'], ['2026-11-14', 312000, 'Oziq-ovqat', 'Humo', 'Makro'],
    ['2026-11-14', 250000, 'Transport', 'Humo', 'Benzin AI-92'], ['2026-11-14', 180000, 'Uy/kommunal', 'Uzcard', 'Elektr energiya'], ['2026-11-16', 120000, 'Kafe', 'Naqd', 'Choyxona'],
  ];
  for (const [date, amount, cat, acc, note] of exp) await addTx({ amount, cat, acc, note, date });
  await addTx({ amount: 186000, cat: 'Oziq-ovqat', acc: 'Humo', note: 'Korzinka' });
  await addTx({ amount: 32000, cat: 'Transport', acc: 'Humo', note: 'Yandex Go' });
  await addTx({ amount: 38000, cat: 'Kafe', acc: 'Naqd' });
  await addTx({ type: 'inc', amount: 2500000, cat: 'Frilans', acc: 'Uzcard', note: 'Frilans loyiha', date: '2026-11-16' });
  await addTx({ type: 'inc', amount: 9000000, cat: 'Maosh', acc: 'Humo', date: '2026-11-05', rec: true });
  await addTx({ type: 'tr', amount: 500000, from: 'Humo', to: 'Naqd', date: '2026-11-13' });

  let r = await X(() => {
    const x = window.__xarajat, txs = x.allTx(), st = x.calc.monthStats(txs, '2026-11');
    const bal = x.calc.accountBalances(x.state, txs);
    return { n: txs.length, st, bal, recs: x.state.settings.recurring.length, ids: x.state.settings.accounts.map(a => a.id) };
  });
  check('18 transactions saved', r.n === 18, 'n=' + r.n);
  check('month expense = 5 468 000', r.st.expense === 5468000, r.st.expense);
  check('month income = 11 500 000 (transfer excluded)', r.st.income === 11500000, r.st.income);
  check('recurring rule created', r.recs === 1);
  const [naqd, humo] = r.ids;
  check('transfer moves balance (Naqd)', r.bal[naqd] === 1250000 - 85000 - 120000 - 38000 + 500000, r.bal[naqd]);

  /* daily limit */
  r = await X(() => window.__xarajat.calc.dailyLimit(9000000, 5468000, '2026-11-17'));
  check('daily limit = (9 000 000 − 5 468 000)/14', r.limit === Math.floor(3532000 / 14) && r.daysLeft === 14, JSON.stringify(r));
  // "today's allowance" is fixed at the start of the day, so what is spent today comes off it in full
  // (17 Nov: 186 000 + 32 000 + 38 000 = 256 000 spent today; before today 5 212 000)
  const TODAY_EXP = 256000, BASE = Math.floor((9000000 - 5468000 + TODAY_EXP) / 14), ALLOW = BASE - TODAY_EXP;
  r = await X(([e]) => window.__xarajat.calc.dailyLimit(9000000, 5468000, '2026-11-17', e), [TODAY_EXP]);
  check('daily limit minus today = (9 000 000 − 5 212 000)/14 − 256 000', r.limit === ALLOW && r.left === ALLOW && r.daysLeft === 14, JSON.stringify(r));
  r = await X(() => window.__xarajat.calc.dailyLimit(1000000, 900000, '2026-11-17', 300000));
  check('spent more than today allows: limit 0, left negative, month not over', r.limit === 0 && r.left < 0 && r.over === false, JSON.stringify(r));
  await click('#tabbar a[href="#asosiy"]');
  const digits = s => s.replace(/[^\d]/g, '');
  check('home shows today allowance after today\'s spending', digits(await page.locator('.hero-n').first().innerText()) === String(ALLOW), await page.locator('.hero-n').first().innerText());
  await click('.fab');
  for (const ch of '4000') await page.locator(`.keys [data-k="${ch}"]`).click();
  await page.waitForTimeout(80);
  const hint = await page.locator('.layer').innerText();
  check('add sheet: today allowance shrinks by the typed amount', /Bugungi limitdan/.test(hint) ? digits((hint.match(/Bugungi limitdan([^\n]*)qoladi/) || ['', ''])[1]) === String(ALLOW - 4000) : /limitidan|Bu oy/.test(hint), (hint.match(/[^\n]*(limit|Bu oy)[^\n]*/) || [''])[0]);
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  if (await page.locator('.layer').count()) { await page.locator('.layer [data-act="close"], .layer .x, .layer [aria-label="Yopish"]').first().click().catch(() => {}); await page.waitForTimeout(150); }

  /* edit + undo delete */
  await click('#tabbar a[href="#asosiy"]');
  await click('.receipt [data-act="editTx"]');
  await click('[data-act="afDelete"]');
  let n1 = await X(() => window.__xarajat.allTx().length);
  await click('.toast button');
  let n2 = await X(() => window.__xarajat.allTx().length);
  check('delete + undo', n1 === 17 && n2 === 18, `${n1}/${n2}`);

  /* ---------- debts ---------- */
  await page.goto(APP + '#qarzlar'); await page.waitForTimeout(200);
  await click('[data-act="addDebt"]');
  await page.locator('.layer input[data-k="person"]').fill('Ali Karimov');
  await page.locator('.layer input[data-k="amount"]').fill('2000000');
  await page.locator('.layer input[data-k="date"]').fill('2026-10-12');
  await page.locator('.layer input[data-k="due"]').fill('2026-11-14');
  await click('.layer [data-act="dfAcc"]:has-text("Humo")');
  await page.locator('.layer textarea[data-k="note"]').fill("Mashina ta'miri uchun oldi. Oylikdan keyin qaytaraman dedi.");
  await click('[data-act="dfSave"]');
  check('navigated to person page', /#qarz-p/.test(page.url()));
  await click('[data-act="debtPay"][data-dir="given"]');
  await page.locator('.layer input[data-k="amount"]').fill('3000000');
  const warnShown = await page.locator('#dpWarn .box.warn').count();
  check('overpayment warning shown', warnShown === 1);
  await page.locator('.layer input[data-k="amount"]').fill('500000');
  await page.locator('.layer input[data-k="date"]').fill('2026-11-01');
  await click('[data-act="dpSave"]');
  await click('[data-act="debtPay"][data-dir="given"]');
  await page.locator('.layer input[data-k="amount"]').fill('300000');
  await page.locator('.layer input[data-k="date"]').fill('2026-11-10');
  await click('.layer [data-act="dpAcc"]:has-text("Naqd")');
  await click('[data-act="dpSave"]');
  // taken debt
  await page.goto(APP + '#qarzlar'); await page.waitForTimeout(150);
  await click('[data-act="addDebt"]');
  await click('[data-act="dfDir"][data-d="taken"]');
  await page.locator('.layer input[data-k="person"]').fill('Dilnoza');
  await page.locator('.layer input[data-k="amount"]').fill('500000');
  await page.locator('.layer input[data-k="date"]').fill('2026-11-09');
  await page.locator('.layer input[data-k="due"]').fill('2026-12-01');
  await click('[data-act="dfSave"]');
  await page.goto(APP + '#qarzlar'); await page.waitForTimeout(150);
  await click('[data-act="addDebt"]');
  await page.locator('.layer input[data-k="person"]').fill('Sardorbek');
  await page.locator('.layer input[data-k="amount"]').fill('1500000');
  await page.locator('.layer input[data-k="date"]').fill('2026-10-28');
  await click('[data-act="dfAffects"]');
  await click('[data-act="dfSave"]');
  r = await X(() => { const x = window.__xarajat; return x.calc.debtSummary(x.state.debts, x.state.settings.usdRate, '2026-11-17'); });
  check('debt net = 1 200 000 + 1 500 000 − 500 000', r.net === 2200000, r.net);
  r = await X(() => { const x = window.__xarajat; return x.calc.accountBalances(x.state, x.allTx()); });
  check('debt moves affect Humo balance (given −2 000 000, repaid +500 000, taken +500 000)', r[humo] === 4120000 - (265000 + 610000 + 760000 + 275000 + 540000 + 312000 + 250000 + 186000 + 32000) + 9000000 - 500000 - 2000000 + 500000 + 500000, r[humo]);

  /* ---------- loans ---------- */
  await page.goto(APP + '#kreditlar'); await page.waitForTimeout(150);
  await click('[data-act="addLoan"]');
  await page.locator('.layer input[data-k="name"]').fill('Avtokredit');
  await page.locator('.layer input[data-k="lender"]').fill('Kapitalbank');
  await page.locator('.layer input[data-k="principal"]').fill('30000000');
  await page.locator('.layer input[data-k="rate"]').fill('24');
  await page.locator('.layer input[data-k="term"]').fill('36');
  await page.locator('.layer input[data-k="issued"]').fill('2025-08-20');
  await page.locator('.layer input[data-k="payDay"]').fill('20');
  await page.locator('.layer input[data-k="prepaid"]').fill('14');
  const prev = await page.locator('#lfPrev').innerText();
  check('annuity preview shows 1 176 986', /1\s176\s986/.test(prev));
  await click('[data-act="lfSave"]');
  r = await X(() => { const x = window.__xarajat, l = x.state.loans.loans[0]; return x.calc.loanSummary(l, x.state.loans.payments, '2026-11-17'); });
  check('annuity payment 1 176 986', r.payment === 1176986, r.payment);
  check('remaining after 14 = 20 783 260', r.remaining === 20783260, r.remaining);
  check('36 rows, ends 2028-08-20', r.count === 36 && r.end === '2028-08-20', r.end);

  await page.goto(APP + '#kreditlar'); await page.waitForTimeout(150);
  await click('[data-act="addLoan"]');
  await click('[data-act="lfType"][data-t="installment"]');
  await page.locator('.layer input[data-k="name"]').fill('Telefon');
  await page.locator('.layer input[data-k="lender"]').fill('Uzum Nasiya');
  await page.locator('.layer input[data-k="total"]').fill('7560000');
  await page.locator('.layer input[data-k="principal"]').fill('6000000');
  await page.locator('.layer input[data-k="term"]').fill('12');
  await page.locator('.layer input[data-k="issued"]').fill('2026-07-25');
  await page.locator('.layer input[data-k="payDay"]').fill('25');
  await page.locator('.layer input[data-k="prepaid"]').fill('2');
  await click('[data-act="lfSave"]');
  r = await X(() => { const x = window.__xarajat, l = x.state.loans.loans[1]; return x.calc.loanSummary(l, x.state.loans.payments, '2026-11-17'); });
  check('nasiya payment 630 000', r.payment === 630000, r.payment);
  check('nasiya overdue row (25-okt) detected', r.overdue.length === 1, r.overdue.length);

  await page.goto(APP + '#kreditlar'); await page.waitForTimeout(150);
  await click('[data-act="addLoan"]');
  await click('[data-act="lfType"][data-t="card"]');
  await page.locator('.layer input[data-k="name"]').fill('Humo kredit karta');
  await page.locator('.layer input[data-k="limit"]').fill('10000000');
  await page.locator('.layer input[data-k="used"]').fill('2300000');
  await page.locator('.layer input[data-k="grace"]').fill('50');
  await page.locator('.layer input[data-k="payDay"]').fill('28');
  await click('[data-act="lfSave"]');

  // mark payment on Avtokredit
  const loanId = await X(() => window.__xarajat.state.loans.loans[0].id);
  await page.goto(APP + '#kredit-' + loanId); await page.waitForTimeout(200);
  await click('[data-act="loanPay"]');
  await click('.layer [data-act="lpAcc"]:has-text("Humo")');
  await click('[data-act="lpSave"]');
  r = await X(id => { const x = window.__xarajat, l = x.state.loans.loans.find(l => l.id === id); const s = x.calc.loanSummary(l, x.state.loans.payments, '2026-11-17'); const t = x.allTx().find(t => t.loanId === id); return { paid: s.paidCount, rem: s.remaining, tx: t && { cat: t.catId, amt: t.amount } }; }, loanId);
  check('payment marked (15/36) and Kredit expense created', r.paid === 15 && r.tx && r.tx.cat === 'credit' && r.tx.amt === 1176986, JSON.stringify(r));

  // early repayment preview (not saved) — reduce term
  r = await X(id => { const x = window.__xarajat, l = x.state.loans.loans.find(l => l.id === id); const res = x.calc.earlyRepay(l, x.state.loans.payments, 5000000, 'term', '2026-11-20'); const res2 = x.calc.earlyRepay(l, x.state.loans.payments, 5000000, 'payment', '2026-11-20'); return { termN: res.newRows.length, termPay: res.newRows[0].total, payN: res2.newRows.length, payPay: res2.newRows[0].total }; }, loanId);
  check('early repay: term shortens, payment kept', r.termN < 21 && r.termPay === 1176986, JSON.stringify(r));
  check('early repay: payment reduces, term kept', r.payN === 21 && r.payPay < 1176986, JSON.stringify(r));

  /* ---------- screenshots ---------- */
  const pid = await X(() => window.__xarajat.state.debts.people[0].id);
  const screens = [['01-asosiy', '#asosiy'], ['03-tarix', '#tarix'], ['04-kalendar', '#kalendar'], ['05-qarzlar', '#qarzlar'], ['06-qarz-detail', '#qarz-' + pid], ['07-kreditlar', '#kreditlar'], ['08-kredit-detail', '#kredit-' + loanId], ['09-sozlamalar', '#sozlamalar']];
  for (const theme of ['light', 'dark']) {
    await X(t => { window.__xarajat.state.settings.theme = t; window.__xarajat.render(); }, theme);
    for (const [name, hash] of screens) {
      await page.goto(APP + hash); await page.waitForTimeout(250);
      if (name === '04-kalendar') await click('[data-act="calDay"][data-d="2026-11-14"]');
      await shot(`${name}-${theme}`);
    }
    await page.goto(APP + '#asosiy'); await page.waitForTimeout(150);
    await click('.fab');
    for (const ch of '45000') await page.locator(`.keys [data-k="${ch}"]`).click();
    await click('[data-act="afCat"]:has-text("Kafe")'); await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SHOTS, `02-qoshish-${theme}.png`) });
    await page.keyboard.press('Escape');
  }
  // reminder text
  await page.goto(APP + '#qarz-' + pid); await page.waitForTimeout(150);
  await click('[data-act="remind"]');
  const txt = await page.locator('.layer textarea').inputValue();
  check('reminder text built', /Assalomu alaykum, Ali Karimov/.test(txt) && /1 200 000/.test(txt), JSON.stringify(txt.slice(0, 80)));
  await page.screenshot({ path: path.join(SHOTS, '10-eslatish-dark.png') });

  // early repayment via UI (reduce term) + undo restores schedule
  await page.goto(APP + '#kredit-' + loanId); await page.waitForTimeout(150);
  await click('[data-act="loanEarly"]');
  await page.locator('.layer input[data-k="amount"]').fill('5000000');
  await click('[data-act="leMode"][data-m="term"]');
  const lePrev = await page.locator('#lePrev').innerText();
  check('early-repay preview rendered', /Qolgan toʻlovlar/.test(lePrev), lePrev.replace(/\n/g, ' | '));
  await click('.layer [data-act="leAcc"]:has-text("Humo")');
  await click('[data-act="leSave"]');
  r = await X(id => { const x = window.__xarajat, l = x.state.loans.loans.find(l => l.id === id); return x.calc.loanSummary(l, x.state.loans.payments, '2026-11-17'); }, loanId);
  check('early repay applied: remaining −5 000 000, fewer rows', r.remaining === 20021939 - 5000000 && r.count < 36, `${r.remaining} / ${r.count}`);
  const toastHasUndo = await page.locator('.toast button').count();
  check('early repay toast offers undo', toastHasUndo === 1);
  await click('.toast button');
  r = await X(id => { const x = window.__xarajat, l = x.state.loans.loans.find(l => l.id === id); return x.calc.loanSummary(l, x.state.loans.payments, '2026-11-17').count; }, loanId);
  check('undo brought back 36 rows', r === 36, r);
  // redo it to screenshot the regenerated schedule, then undo programmatically
  const exId = await X(id => earlyRepay(id, 5000000, 'term', '2026-11-17', window.__xarajat.state.settings.accounts[1].id).extra.id, loanId);
  await page.goto(APP + '#kredit-' + loanId); await page.waitForTimeout(150);
  await shot('08b-kredit-after-early-dark');
  await X(id => undoEarly(id), exId);
  r = await X(id => { const x = window.__xarajat, l = x.state.loans.loans.find(l => l.id === id); const s = x.calc.loanSummary(l, x.state.loans.payments, '2026-11-17'); return { rem: s.remaining, n: s.count, extra: s.rows.filter(r => r.extra).length, tx: x.allTx().filter(t => t.loanId === id).length }; }, loanId);
  check('early repay undo restores schedule + removes tx', r.rem === 20021939 && r.n === 36 && r.extra === 0 && r.tx === 1, JSON.stringify(r));

  // overpayment confirmed → reverse debt; forgive
  r = await X(() => {
    const x = window.__xarajat, d = x.state.debts.debts.find(d => d.dir === 'given' && d.affectsBalance === false);
    payDebt(d.id, 1800000, '2026-11-17', null, '', true);
    const ds = x.calc.debtSummary(x.state.debts, x.state.settings.usdRate, '2026-11-17');
    const P = ds.people[d.pid];
    return { net: P.net, open: P.open.length, rev: P.open[0] && P.open[0].dir };
  });
  check('overpayment creates reverse debt (net −300 000)', r.net === -300000 && r.open === 1 && r.rev === 'taken', JSON.stringify(r));
  r = await X(() => {
    const x = window.__xarajat, d = x.state.debts.debts.find(d => d.note === 'Ortiqcha toʻlov');
    forgiveDebt(d.id, '2026-11-17');
    return x.calc.debtStatus(d, x.state.debts.payments);
  });
  check('forgive closes debt as forgiven', r === 'forgiven', r);

  // recurring: catch-up months, idempotent
  await X(() => window.__xarajat.setToday('2027-01-10'));
  r = await X(() => { const x = window.__xarajat; x.materializeRecurring(); x.materializeRecurring(); return x.allTx().filter(t => t.recId).map(t => t.date).sort(); });
  check('recurring salary materialised for Dec + Jan, no duplicates', JSON.stringify(r) === JSON.stringify(['2026-11-05', '2026-12-05', '2027-01-05']), JSON.stringify(r));
  await X(d => window.__xarajat.setToday(d), TODAY);
  r = await X(() => { const x = window.__xarajat; for (const t of x.allTx().filter(t => t.recId && t.date > '2026-11-30')) x.deleteTx(t.id); x.state.settings.recurring[0].lastDone = '2026-11-05'; return x.allTx().length; });

  // small phone + desktop
  await X(() => { window.__xarajat.state.settings.theme = 'light'; window.__xarajat.render(); });
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto(APP + '#asosiy'); await page.waitForTimeout(150);
  await click('.fab'); await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(SHOTS, '11-qoshish-360x640-light.png') });
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(APP + '#kreditlar'); await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(SHOTS, '12-desktop-light.png') });
  await page.setViewportSize({ width: 390, height: 844 });

  // persistence: reload keeps state
  await page.reload(); await page.waitForTimeout(300);
  await X(d => window.__xarajat.setToday(d), TODAY);
  r = await X(() => window.__xarajat.allTx().length);
  check('state persisted in localStorage after reload', r === 19, r);
  check('Telegram CloudStorage sync mode', (await X(() => window.__xarajat.syncMode)) === 'sync');
  await page.waitForTimeout(1500);
  check('data mirrored to CloudStorage (settings, debts, loans, month manifests)', ['settings', 'debts', 'loans', 'm-2026-11'].every(d => cloud.m.has(`d_${d}_meta`)), [...cloud.m.keys()].filter(k => k.endsWith('_meta')).join(','));

  check('no console errors', errors.length === 0, errors.join(' | '));
  await browser.close();
  console.log(fails.length ? `\n${fails.length} FAILED` : '\nALL PASSED');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
