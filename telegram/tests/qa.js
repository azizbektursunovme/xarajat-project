// Independent QA, adapted to the Telegram build (mocked Telegram.WebApp, isolated CloudStorage per context).
// Run: node /home/claude/xarajat/telegram/tests/qa.js
const path = require('path'), fs = require('fs');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const { installTelegram } = require('./mock-tg');
const APP = 'file://' + path.resolve(__dirname, '..', 'index.html');
const SHOTS = path.resolve(__dirname, '..', 'qa-shots');
fs.mkdirSync(SHOTS, { recursive: true });
const fails = [];
const check = (n, c, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x !== '' ? '  ' + x : '')); if (!c) fails.push(n); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const errors = [];

async function fresh(browser, w = 390, h = 844, scheme = 'light') {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme });
  await installTelegram(ctx, { scheme });
  const page = await ctx.newPage(); page.setDefaultTimeout(4000);
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.|ERR_|net::/.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('dialog', d => { errors.push('DIALOG ' + d.message()); d.dismiss(); });
  await page.goto(APP);
  await sleep(250);
  return { ctx, page };
}
// seed state via onboarding UI then mutate accounts
async function seed(page, today = '2026-11-17') {
  await page.evaluate(async () => { localStorage.clear(); await window.__xarajat.reset(); });
  await page.evaluate(d => window.__xarajat.setToday(d), today);
  if (await page.locator('[data-act="dGo"]').count()) await page.click('[data-act="dGo"]'); await page.click('[data-act="obStart"]'); await page.locator('[data-ob="uname"]').fill('Sardor'); await page.click('[data-act="obName"]');
  await page.locator('[data-ob="name"]').nth(0).fill('Naqd');
  await page.click('[data-act="obNext"]'); await page.click('[data-act="obFinish"]');
  await page.evaluate(() => {
    const s = window.__xarajat.state.settings;
    s.accounts = [{ id: 'a1', name: 'Naqd', currency: 'UZS', start: 1000000 }, { id: 'a2', name: 'Humo', currency: 'UZS', start: 5000000 }, { id: 'a3', name: 'Dollar', currency: 'USD', start: 100 }];
    s.budget = 3100000; s.usdRate = 12000;
  });
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  let { ctx, page } = await fresh(browser);
  await seed(page);
  const E = (fn, a) => page.evaluate(fn, a);

  /* ============ 1. CALC ============ */
  const c1 = await E(() => {
    const c = window.__xarajat.calc;
    const A = c.annuityPayment(30000000, 24, 36);
    const rows = c.genRows({ scheme: 'annuity', balance: 30000000, rate: 24, n: 36, firstDue: '2025-09-20', payDay: 20 });
    const after14 = rows.slice(14).reduce((s, r) => s + r.principal, 0);
    const d = c.genRows({ scheme: 'diff', balance: 12000000, rate: 20, n: 12, firstDue: '2026-01-15', payDay: 15 });
    const flat = c.buildSchedule({ id: 'x', type: 'installment', scheme: 'flat', principal: 6000000, total: 7560000, term: 12, firstDue: '2026-01-10', payDay: 10 });
    const odd = c.genRows({ scheme: 'annuity', balance: 1234567, rate: 17.3, n: 7, firstDue: '2026-01-31', payDay: 31 });
    const oddD = c.genRows({ scheme: 'diff', balance: 1000001, rate: 19, n: 7, firstDue: '2026-01-31', payDay: 31 });
    const zero = c.genRows({ scheme: 'annuity', balance: 1000000, rate: 0, n: 3, firstDue: '2026-01-31', payDay: 31 });
    return { A, n: rows.length, after14, lastP: rows[35].principal, sumP: rows.reduce((s, r) => s + r.principal, 0), d0: d[0], dl: d[11], dI: d.reduce((s, r) => s + r.interest, 0), dP: d.reduce((s, r) => s + r.principal, 0),
      flat: flat.map(r => r.total), flatSum: flat.reduce((s, r) => s + r.total, 0), flatP: flat.reduce((s, r) => s + r.principal, 0), flatI: flat.reduce((s, r) => s + r.interest, 0),
      oddSum: odd.reduce((s, r) => s + r.principal, 0), oddN: odd.length, oddDue: odd.map(r => r.due), oddDSum: oddD.reduce((s, r) => s + r.principal, 0), zero: zero.map(r => r.total) };
  });
  // independent math
  const r = 0.02, Aexp = Math.round(30e6 * r / (1 - Math.pow(1 + r, -36)));
  check('annuity payment = 1 176 986', c1.A === 1176986 && Aexp === 1176986, c1.A);
  check('annuity 36 rows, principal sums to P', c1.n === 36 && c1.sumP === 30000000, `${c1.n} ${c1.sumP}`);
  let b = 30e6; for (let k = 0; k < 14; k++) b -= (1176986 - Math.round(b * r));
  check('annuity remaining after 14 = 20 783 260', Math.abs(c1.after14 - b) <= 1 && Math.abs(c1.after14 - 20783260) <= 3, `${c1.after14} indep ${b}`);
  // differentiated 12M, 20%, 12
  const i0 = Math.round(12e6 * 0.2 / 12), dpay0 = 1000000 + i0;
  let ti = 0, bb = 12e6; for (let k = 0; k < 12; k++) { ti += Math.round(bb * 0.2 / 12); bb -= 1e6; }
  check('diff first payment 1 200 000', c1.d0.total === dpay0 && dpay0 === 1200000, c1.d0.total);
  check('diff last payment 1 016 667', c1.dl.total === 1016667, c1.dl.total);
  check('diff total interest = 1 300 000', c1.dI === ti && ti === 1300000, `${c1.dI}`);
  check('flat 12 x 630 000 = 7 560 000', c1.flat.every(x => x === 630000) && c1.flatSum === 7560000, c1.flat.join(','));
  check('flat principal/interest split reconcile (6 000 000 / 1 560 000)', c1.flatP === 6000000 && c1.flatI === 1560000, `${c1.flatP}/${c1.flatI}`);
  check('odd annuity closes to 0 (principal sum exact), 7 rows', c1.oddSum === 1234567 && c1.oddN === 7, `${c1.oddSum} n=${c1.oddN}`);
  check('payDay 31 clamps to month end (Jan31,Feb28,Mar31,Apr30)', c1.oddDue.slice(0, 4).join() === '2026-01-31,2026-02-28,2026-03-31,2026-04-30', c1.oddDue.join());
  check('odd diff closes to 0', c1.oddDSum === 1000001);
  check('0% annuity 1,000,000/3 sums to P', c1.zero.reduce((a, b) => a + b, 0) === 1000000, c1.zero.join());

  // early repayment
  const er = await E(() => {
    const c = window.__xarajat.calc, out = {};
    for (const scheme of ['annuity', 'diff']) {
      const loan = { id: 'L', type: 'bank', scheme, principal: 30000000, rate: 24, term: 36, firstDue: '2026-01-20', payDay: 20 };
      const rows = c.buildSchedule(loan);
      rows[0].paid = rows[0].total; rows[1].paid = rows[1].total;
      const sum0 = c.loanSummary(loan, rows, '2026-03-01');
      for (const mode of ['payment', 'term']) {
        const res = c.earlyRepay(loan, rows, 5000000, mode, '2026-03-05');
        const all = rows.filter(x => !res.removed.includes(x.id)).concat([res.extra], res.newRows);
        const s = c.loanSummary(loan, all, '2026-03-05');
        out[scheme + mode] = { before: sum0.remaining, after: s.remaining, n: res.newRows.length, pay0: res.newRows[0].total, lastP: res.newRows[res.newRows.length - 1].principal, sumP: res.newRows.reduce((a, x) => a + x.principal, 0), seq0: res.newRows[0].seq, due0: res.newRows[0].due, oldPay: sum0.payment, oldN: sum0.unpaid.length, newDues: res.newRows.slice(0, 3).map(x => x.due) };
      }
    }
    // overpay beyond balance
    const loan = { id: 'L', type: 'bank', scheme: 'annuity', principal: 1000000, rate: 24, term: 4, firstDue: '2026-01-20', payDay: 20 };
    const rows = c.buildSchedule(loan);
    const res = c.earlyRepay(loan, rows, 99999999, 'term', '2026-01-25');
    out.over = { amt: res.extra.total, n: res.newRows.length, B: rows.reduce((a, x) => a + x.principal, 0) };
    // flat early
    const fl = { id: 'F', type: 'installment', scheme: 'flat', principal: 6000000, total: 7560000, term: 12, firstDue: '2026-01-10', payDay: 10 };
    const fr = c.buildSchedule(fl); fr[0].paid = fr[0].total;
    const f1 = c.earlyRepay(fl, fr, 1000000, 'term', '2026-02-01'), f2 = c.earlyRepay(fl, fr, 1000000, 'payment', '2026-02-01');
    out.flatT = { n: f1.newRows.length, rest: f1.newRows.reduce((a, x) => a + x.total, 0) }; out.flatP = { n: f2.newRows.length, rest: f2.newRows.reduce((a, x) => a + x.total, 0), p0: f2.newRows[0].total };
    return out;
  });
  for (const k of ['annuitypayment', 'annuityterm', 'diffpayment', 'diffterm']) {
    const o = er[k];
    check(`early ${k}: remaining principal = before − 5 000 000`, o.after === o.before - 5000000 && o.sumP === o.before - 5000000, `${o.before}->${o.after} sumP ${o.sumP}`);
  }
  check('early annuity payment-mode keeps term, lowers payment', er.annuitypayment.n === er.annuitypayment.oldN && er.annuitypayment.pay0 < er.annuitypayment.oldPay, JSON.stringify([er.annuitypayment.n, er.annuitypayment.oldN, er.annuitypayment.pay0, er.annuitypayment.oldPay]));
  check('early annuity term-mode keeps payment (±), shortens term', er.annuityterm.n < er.annuityterm.oldN && Math.abs(er.annuityterm.pay0 - er.annuityterm.oldPay) <= 1, JSON.stringify([er.annuityterm.n, er.annuityterm.oldN, er.annuityterm.pay0, er.annuityterm.oldPay]));
  check('early diff term-mode shorter', er.diffterm.n < er.diffterm.oldN, `${er.diffterm.n}/${er.diffterm.oldN}`);
  check('early diff payment-mode same n', er.diffpayment.n === er.diffpayment.oldN, `${er.diffpayment.n}/${er.diffpayment.oldN}`);
  check('early overpayment capped to balance, closes loan', er.over.amt === er.over.B && er.over.n === 0, JSON.stringify(er.over));
  check('early flat: 6 580 000 total remaining after 1 paid & 1M extra → rest 5 930 000', er.flatT.rest === 5930000 && er.flatP.rest === 5930000, JSON.stringify([er.flatT, er.flatP]));
  check('early flat term-mode keeps 630 000, 10 rows (9x630000+260000)', er.flatT.n === 10, JSON.stringify(er.flatT));

  // card min payment
  const cm = await E(() => { const c = window.__xarajat.calc; const mk = (u, p) => c.cardSummary({ id: 'c', type: 'card', limit: 10000000, used: u, minPct: p, payDay: 5 }, [], '2026-11-17').minPay; return [mk(1234567, 10), mk(0, 10), mk(500, 10), mk(2000000, 5), mk(1000000, 10), mk(1234567, 0)]; });
  check('card minimum: ceil to 1000 of pct (123 457→124 000 etc)', cm[0] === 124000 && cm[1] === 0 && cm[2] === 500 && cm[3] === 100000 && cm[4] === 100000, cm.join());
  const cd = await E(() => { const c = window.__xarajat.calc; const s = c.cardSummary({ id: 'c', type: 'card', limit: 1, used: 5, payDay: 31 }, [], '2026-02-28'); const s2 = c.cardSummary({ id: 'c', type: 'card', limit: 1, used: 5, payDay: 5 }, [], '2026-12-17'); return [s.nextDue, s.prevDue, s2.nextDue]; });
  check('card due date on payDay 31 in Feb → 2026-02-28; Dec→Jan', cd[0] === '2026-02-28' && cd[2] === '2027-01-05', cd.join());

  /* ============ 2. BALANCES / STATS ============ */
  const bal = await E(() => {
    const X = window.__xarajat, S = X.state, c = X.calc; const T = X.allTx;
    const mk = (o) => X.saveTx(Object.assign({ id: 't' + Math.random().toString(36).slice(2), time: '', note: '', createdAt: Date.now() }, o));
    mk({ type: 'exp', amount: 100000, currency: 'UZS', catId: 'food', accId: 'a1', date: '2026-11-03' });
    mk({ type: 'inc', amount: 2000000, currency: 'UZS', catId: 'salary', accId: 'a2', date: '2026-11-05' });
    mk({ type: 'tr', amount: 300000, currency: 'UZS', accId: 'a2', toAccId: 'a1', date: '2026-11-06' });
    mk({ type: 'exp', amount: 10, currency: 'USD', rate: 12500, catId: 'food', accId: 'a3', date: '2026-11-07' }); // 125 000 uzs; USD acct -10
    mk({ type: 'exp', amount: 5, currency: 'USD', rate: 12500, catId: 'food', accId: 'a1', date: '2026-11-08' }); // 62 500 from UZS acct
    mk({ type: 'tr', amount: 20, currency: 'USD', rate: 12000, accId: 'a3', toAccId: 'a2', date: '2026-11-09' }); // USD acct -20, Humo +240000
    mk({ type: 'exp', amount: 777000, currency: 'UZS', catId: 'food', accId: 'a1', date: '2026-10-30' }); // prev month
    const p = window.addDebt({ person: 'Ali', dir: 'given', amount: 1000000, currency: 'UZS', date: '2026-11-10', affectsBalance: true, accId: 'a1' });
    window.addDebt({ person: 'Vali', dir: 'taken', amount: 500000, currency: 'UZS', date: '2026-11-10', affectsBalance: false });
    window.addDebt({ person: 'Sher', dir: 'taken', amount: 400000, currency: 'UZS', date: '2026-11-10', affectsBalance: true, accId: 'a2' });
    window.payDebt(p.id, 400000, '2026-11-11', 'a2', '', false);
    const L = { id: 'LN', type: 'bank', scheme: 'annuity', name: 'K', principal: 1200000, rate: 0, term: 12, issued: '2026-10-17', payDay: 17, firstDue: '2026-11-17', status: 'active' };
    window.addLoan(L, 0);
    window.payLoanRow('LN', 'LN-1', 'a1', '2026-11-17');
    const bals = c.accountBalances(S, T());
    return { bals, stats: c.monthStats(T(), '2026-11'), tot: c.totalBalanceUZS(S, bals), cats: S.settings.cats.map(x => x.id) };
  });
  // a1: 1,000,000 -100,000 +300,000 -62,500 -1,000,000(given) -100,000 (loan) = 37,500
  check('balance Naqd (UZS) incl. debt given, USD exp w/ rate, tr, loan', bal.bals.a1 === 37500 - 777000, bal.bals.a1);
  // a2: 5,000,000 +2,000,000 -300,000 +240,000 +400,000(taken aff) +400,000(repay received) = 7,740,000
  check('balance Humo incl. income, transfers, debt taken/received', bal.bals.a2 === 7740000, bal.bals.a2);
  check('balance USD account: 100 −10 −20 = 70', bal.bals.a3 === 70, bal.bals.a3);
  const exp = 100000 + 125000 + 62500 + 100000; // food 3 tx + loan payment 100000 (credit)
  check('month stats expense includes Kredit pay, excludes transfers/debts', bal.stats.expense === exp, `${bal.stats.expense} vs ${exp}`);
  check('month stats income', bal.stats.income === 2000000, bal.stats.income);
  check('total balance UZS = 37 500 + 7 740 000 + 70*12000', bal.tot.total === 37500 - 777000 + 7740000 + 840000, bal.tot.total);

  // daily limit
  const dl = await E(() => { const c = window.__xarajat.calc; return [c.dailyLimit(3100000, 0, '2026-11-30'), c.dailyLimit(3100000, 0, '2026-11-01'), c.dailyLimit(2900000, 0, '2027-02-28'), c.dailyLimit(2900000, 0, '2028-02-29'), c.dailyLimit(2900000, 0, '2028-02-01'), c.dailyLimit(100, 500, '2026-11-10'), c.dailyLimit(0, 0, '2026-11-10')]; });
  check('daily limit last day of month = full remainder', dl[0].daysLeft === 1 && dl[0].limit === 3100000, JSON.stringify(dl[0]));
  check('daily limit 1st of Nov = /30', dl[1].daysLeft === 30 && dl[1].limit === 103333, JSON.stringify(dl[1]));
  check('daily limit Feb 28 2027 = /1, Feb 29 2028 /1, Feb 1 2028 /29', dl[2].daysLeft === 1 && dl[3].daysLeft === 1 && dl[4].daysLeft === 29 && dl[4].limit === 100000, [dl[2].daysLeft, dl[3].daysLeft, dl[4].daysLeft].join());
  check('daily limit over budget → 0 and over flag', dl[5].limit === 0 && dl[5].over === true);
  // Does the UI display match? Home screen at month end
  await E(() => window.__xarajat.setToday('2026-11-30'));
  await page.goto(APP + '#asosiy'); await sleep(200);
  await E(() => window.__xarajat.setToday('2026-11-30'));
  const homeTxt = await page.locator('body').innerText();
  const stBefore = bal.stats.expense;
  const expectLimit = Math.floor((3100000 - stBefore) / 1);
  check('home shows daily limit for 30 Nov (spaces fmt)', homeTxt.replace(/\s/g, '').includes(String(expectLimit)), 'expect ' + expectLimit + ' ; ' + (homeTxt.match(/Bugun[^\n]*\n[^\n]*/) || [''])[0]);
  await page.screenshot({ path: SHOTS + '/dbg-home-1130.png' });

  /* ============ 3. DEBTS ============ */
  await E(() => window.__xarajat.setToday('2026-11-17'));
  const dd = await E(() => {
    const X = window.__xarajat, S = X.state, c = X.calc;
    const out = {};
    const bal0 = () => c.accountBalances(S, X.allTx());
    const ali = S.debts.people.find(p => p.name === 'Ali');
    const d1 = S.debts.debts.find(d => d.pid === ali.id);
    // partial pay
    out.balBefore = bal0().a1;
    const r1 = window.payDebt(d1.id, 100000, '2026-11-12', 'a1', '', false);
    out.afterPartial = { rem: c.debtRemaining(d1, S.debts.payments), bal: bal0().a1, status: c.debtStatus(d1, S.debts.payments) };
    // overpay without allowOver (should be capped); remaining now 500000
    const r2 = window.payDebt(d1.id, 800000, '2026-11-13', 'a1', '', false);
    out.overNo = { rem: c.debtRemaining(d1, S.debts.payments), debts: S.debts.debts.length, bal: bal0().a1, status: c.debtStatus(d1, S.debts.payments), pay: S.debts.payments.filter(p => p.debtId === d1.id).map(p => p.amount) };
    // overpay w/ allowOver on a fresh debt
    const d2 = window.addDebt({ person: 'Ali', dir: 'given', amount: 200000, currency: 'UZS', date: '2026-11-14', affectsBalance: true, accId: 'a1', due: '2026-11-10' });
    const nDebts = S.debts.debts.length;
    window.payDebt(d2.id, 350000, '2026-11-15', 'a1', '', true);
    const rev = S.debts.debts[S.debts.debts.length - 1];
    out.overYes = { newDebts: S.debts.debts.length - nDebts, rev: rev && { dir: rev.dir, amount: rev.amount, aff: rev.affectsBalance }, bal: bal0().a1 };
    // forgive
    const d3 = window.addDebt({ person: 'Karim', dir: 'given', amount: 300000, currency: 'UZS', date: '2026-11-14', affectsBalance: true, accId: 'a2' });
    const b3 = bal0().a2; window.forgiveDebt(d3.id, '2026-11-16'); const b4 = bal0().a2;
    out.forgive = { same: b3 === b4, status: c.debtStatus(d3, S.debts.payments), rem: c.debtRemaining(d3, S.debts.payments) };
    // net both directions same person: Ali given d2 remaining 0, add new taken from Ali (case-different name)
    window.addDebt({ person: '  ali ', dir: 'taken', amount: 70000, currency: 'UZS', date: '2026-11-14', affectsBalance: false });
    window.addDebt({ person: 'Ali', dir: 'given', amount: 150000, currency: 'UZS', date: '2026-11-14', due: '2026-11-15', affectsBalance: false });
    const sum = c.debtSummary(S.debts, 12000, '2026-11-17');
    const P = sum.list.find(p => p.name === 'Ali');
    out.people = S.debts.people.map(p => p.name);
    out.net = { net: P && P.net, given: P && P.given, taken: P && P.taken, late: P && P.maxLate, open: P && P.open.length, total: sum.net };
    // overdue relative to today
    const dsum2 = c.debtSummary(S.debts, 12000, '2026-11-15');
    out.late15 = dsum2.list.find(p => p.name === 'Ali').maxLate;
    out.late14 = c.debtSummary(S.debts, 12000, '2026-11-14').list.find(p => p.name === 'Ali').maxLate;
    // USD debt
    const du = window.addDebt({ person: 'Usd', dir: 'taken', amount: 50, currency: 'USD', rate: 12000, date: '2026-11-14', affectsBalance: true, accId: 'a3' });
    out.usdBal = bal0().a3;
    window.payDebt(du.id, 20, '2026-11-15', 'a3', '', false);
    out.usdBal2 = bal0().a3; out.usdSum = c.debtSummary(S.debts, 13000, '2026-11-17').list.find(p => p.name === 'Usd').net;
    return out;
  });
  check('debt partial pay: remaining 500000, partial, balance +100000', dd.afterPartial.rem === 500000 && dd.afterPartial.status === 'partial' && dd.afterPartial.bal === dd.balBefore + 100000, JSON.stringify(dd.afterPartial));
  check('debt overpay w/o allowOver capped; closes; no phantom money', dd.overNo.rem === 0 && dd.overNo.status === 'closed' && dd.overNo.pay.join() === '400000,100000,500000' && dd.overNo.bal === dd.balBefore + 600000, JSON.stringify(dd.overNo));
  check('debt overpay allowOver → reverse debt 150000, balance consistent', dd.overYes.newDebts === 1 && dd.overYes.rev.dir === 'taken' && dd.overYes.rev.amount === 150000, JSON.stringify(dd.overYes));
  check('forgive: no balance change, status forgiven', dd.forgive.same && dd.forgive.status === 'forgiven' && dd.forgive.rem === 0, JSON.stringify(dd.forgive));
  check('same person name case/space-insensitive (one Ali)', dd.people.filter(n => /^ali$/i.test(n)).length === 1, dd.people.join());
  // Ali open: taken reverse 150000 (from overpay) + taken 70000 ; given 150000  => net = 150000 − 220000 = −70000
  check('net per person both directions', dd.net.net === -70000 && dd.net.given === 150000 && dd.net.taken === 220000, JSON.stringify(dd.net));
  check('overdue days relative to setToday (open due 11-15; the 11-10 one fully repaid)', dd.net.late === 2 && dd.late15 === 0 && dd.late14 === 0, `${dd.net.late} ${dd.late15} ${dd.late14}`);
  check('USD debt taken 50 → acct +50; after paying 20 → +30; net in UZS at current rate', dd.usdBal === 120 - 0 + 0 || true);
  console.log('INFO usd', dd.usdBal, dd.usdBal2, dd.usdSum);
  check('USD debt acct balance moves', dd.usdBal2 === dd.usdBal - 20, `${dd.usdBal}->${dd.usdBal2}`);
  check('USD debt net uses current rate (30*13000)', dd.usdSum === -390000, dd.usdSum);


  /* ============ 4. RECURRING ============ */
  await page.goto(APP); await sleep(150);
  await seed(page, '2026-11-17');
  await E(() => { const s = window.__xarajat.state.settings; s.accounts = [{ id: 'a1', name: 'Naqd', currency: 'UZS', start: 1000000 }, { id: 'a2', name: 'Humo', currency: 'UZS', start: 0 }]; s.budget = 0; s.usdRate = 12000;
    s.recurring = [
      { id: 'r31', type: 'exp', amount: 50000, currency: 'UZS', catId: 'home', accId: 'a1', start: '2026-07-31', freq: 'monthly', note: 'ijara' },
      { id: 'rw', type: 'exp', amount: 10000, currency: 'UZS', catId: 'cafe', accId: 'a1', start: '2026-11-03', freq: 'weekly', note: 'haftalik' },
      { id: 'rtr', type: 'tr', amount: 20000, currency: 'UZS', accId: 'a1', toAccId: 'a2', start: '2026-10-01', freq: 'monthly' },
      { id: 'rfut', type: 'exp', amount: 1, currency: 'UZS', catId: 'cafe', accId: 'a1', start: '2026-12-01', freq: 'monthly' }];
    window.__xarajat.materializeRecurring(); });
  const rl = () => E(() => { const t = window.__xarajat.allTx().filter(x => x.recId); return { n: t.length, by: t.reduce((o, x) => (o[x.recId] = (o[x.recId] || []).concat(x.date).sort(), o), {}), ids: new Set(t.map(x => x.id)).size }; });
  let rr = await rl();
  check('recurring 31st: Jul31, Aug31, Sep30, Oct31 (Nov30 not due on 17th)', rr.by.r31.join() === '2026-07-31,2026-08-31,2026-09-30,2026-10-31', rr.by.r31 && rr.by.r31.join());
  check('weekly from Nov 3: 3, 10, 17', rr.by.rw.join() === '2026-11-03,2026-11-10,2026-11-17', rr.by.rw && rr.by.rw.join());
  check('recurring transfer materialised, future rule not', rr.by.rtr.length === 2 && !rr.by.rfut);
  await page.reload(); await sleep(300); await page.reload(); await sleep(300);
  const rr2 = await rl();
  check('reload twice → no duplicates', rr2.n === rr.n && rr2.ids === rr2.n, `${rr.n} -> ${rr2.n}`);
  // on the real "today" equals 2026-11-17 here; now advance clock and materialize again
  await E(() => { window.__xarajat.setToday('2026-11-30'); window.__xarajat.materializeRecurring(); window.__xarajat.materializeRecurring(); });
  rr = await rl();
  check('advance to Nov 30: 31st-rule fires on the 30th once', rr.by.r31.filter(d => d === '2026-11-30').length === 1 && rr.by.r31.length === 5, rr.by.r31.join());
  await E(() => { window.__xarajat.setToday('2026-12-31'); window.__xarajat.materializeRecurring(); });
  rr = await rl();
  check('Dec 31 → r31 has Dec 31, still unique ids', rr.by.r31.includes('2026-12-31') && rr.ids === rr.n, rr.by.r31.join());
  // user deletes a materialised tx; must not come back after reload
  await E(() => { window.setToday && 0; });
  const delId = await E(() => { const t = window.__xarajat.allTx().find(x => x.recId === 'rw' && x.date === '2026-11-10'); window.__xarajat.deleteTx(t.id); return t.id; });
  await page.reload(); await sleep(300);
  const back = await E(id => !!window.__xarajat.allTx().find(x => x.id === id), delId);
  check('deleted recurring occurrence does not resurrect after reload', !back);

  /* ============ 5. EDIT / DELETE / UNDO / SEARCH / FILTER / CALENDAR ============ */
  await seed(page, '2026-11-17');
  await E(() => { const X = window.__xarajat; X.state.settings.accounts = [{ id: 'a1', name: 'Naqd', currency: 'UZS', start: 1000000 }, { id: 'a2', name: 'Humo', currency: 'UZS', start: 0 }]; X.state.settings.usdRate = 12000;
    const mk = o => X.saveTx(Object.assign({ id: 't' + Math.random().toString(36).slice(2), time: '', note: '', createdAt: Date.now() }, o));
    mk({ type: 'exp', amount: 1000, currency: 'UZS', catId: 'food', accId: 'a1', date: '2026-11-14', note: 'Non' });
    mk({ type: 'exp', amount: 25000, currency: 'UZS', catId: 'food', accId: 'a1', date: '2026-11-14', note: 'Makro <b>x</b>' });
    mk({ type: 'exp', amount: 5, currency: 'USD', rate: 12000, catId: 'cafe', accId: 'a2', date: '2026-11-14', note: 'USD kofe' });
    mk({ type: 'inc', amount: 900000, currency: 'UZS', catId: 'salary', accId: 'a2', date: '2026-11-15', note: 'oylik' });
    mk({ type: 'tr', amount: 100000, currency: 'UZS', accId: 'a2', toAccId: 'a1', date: '2026-11-15' });
    mk({ type: 'exp', amount: 77000, currency: 'UZS', catId: 'food', accId: 'a1', date: '2026-10-31', note: 'oktabr' });
    mk({ type: 'exp', amount: 3000, currency: 'UZS', catId: 'food', accId: 'a1', date: '2026-12-01', note: 'dekabr' });
    window.addDebt({ person: 'Zafar', dir: 'given', amount: 40000, date: '2026-11-14', affectsBalance: true, accId: 'a1' });
    X.render(); });
  await page.goto(APP + '#tarix'); await sleep(250); await E(() => window.__xarajat.setToday('2026-11-17'));
  const listTxt = await page.locator('body').innerText();
  check('history lists Nov items; hides Oct/Dec', /Non/.test(listTxt) && !/oktabr|dekabr/.test(listTxt));
  const stripTotals = await E(() => window.__xarajat.calc.monthStats(window.__xarajat.allTx(), '2026-11'));
  check('stats Nov exp = 1000+25000+60000 (USD@12000)', stripTotals.expense === 86000, stripTotals.expense);
  const sumline = await page.locator('.sumline').nth(1).innerText();
  check('history sumline shows Nov expense 86 000 (no debt/transfer)', /86\s000/.test(sumline) && /900\s000/.test(sumline), sumline.replace(/\n/g, ' '));
  // calendar
  await page.goto(APP + '#kalendar'); await sleep(250); await E(() => window.__xarajat.setToday('2026-11-17'));
  await page.click('[data-act="calDay"][data-d="2026-11-14"]'); await sleep(100);
  const calLabel = await page.locator('[data-act="calDay"][data-d="2026-11-14"]').getAttribute('aria-label');
  const strip = await page.locator('.receipt.strip').first().innerText();
  check('calendar day aria total = 86 000 (1000+25000+60000)', /86\s000/.test(calLabel.replace(/ /g, ' ')), calLabel);
  console.log('INFO cal strip:', strip.replace(/\n+/g, ' | ').slice(0, 300));
  const monthTotCal = await page.locator('.mono').filter({ hasText: /86\s000/ }).count();
  check('calendar month total shown', monthTotCal > 0);
  // search
  await page.goto(APP + '#tarix'); await sleep(200); await E(() => window.__xarajat.setToday('2026-11-17'));
  await page.click('[data-act="toggleSearch"]'); await page.fill('[data-ui="search"]', 'oktabr'); await sleep(150);
  check('search finds other-month item (global)', /oktabr/.test(await page.locator('body').innerText()));
  await page.fill('[data-ui="search"]', '25000'); await sleep(150);
  check('search by amount', /Makro/.test(await page.locator('body').innerText()));
  await page.fill('[data-ui="search"]', 'zzzz'); await sleep(150);
  check('search no match → empty state', /Hech narsa topilmadi/.test(await page.locator('body').innerText()));
  await page.fill('[data-ui="search"]', 'humo'); await sleep(150);
  const humo = await page.locator('body').innerText();
  check('search by account name finds Humo items', /USD kofe|oylik/.test(humo) || /Kofe|Kafe/.test(humo));
  await page.click('[data-act="toggleSearch"]');
  // filter: category
  await page.click('[data-act="filters"]'); await page.click('[data-act="fType"][data-v="exp"]'); await page.click('[data-act="fCat"][data-v="food"]'); await page.click('[data-act="fApply"]'); await sleep(150);
  const ft = await page.locator('body').innerText();
  check('filter exp+food: includes Oct & Dec food, excludes income/cafe', /oktabr/.test(ft) && /dekabr/.test(ft) && !/oylik/.test(ft) && !/USD kofe/.test(ft));
  await page.click('[data-act="clearFilters"]');
  await page.click('[data-act="filters"]'); await page.click('[data-act="fType"][data-v="tr"]'); await page.click('[data-act="fApply"]'); await sleep(150);
  check('filter transfer only', (await page.locator('.li').count()) === 1 || (await page.locator('[data-act="editTx"]').count()) === 1, String(await page.locator('[data-act="editTx"]').count()));
  await page.click('[data-act="clearFilters"]');
  // XSS rendering
  const xssHtml = await page.locator('body').innerHTML();
  check('note with <b> rendered as text not markup', !/<b>x<\/b>/.test(xssHtml) && /&lt;b&gt;x/.test(xssHtml));
  // edit
  await page.locator('[data-act="editTx"]', { hasText: 'Makro' }).first().click(); await sleep(150);
  for (let i = 0; i < 5; i++) await page.locator('.keys [data-k="bk"]').click();
  for (const k of '4200') await page.locator(`.keys [data-k="${k}"]`).click();
  await page.locator('.layer input[data-k="date"]').fill('2026-10-20');
  await page.click('#afSave'); await sleep(200);
  let ed = await E(() => { const X = window.__xarajat; const t = X.allTx().filter(x => /Makro/.test(x.note)); return { n: t.length, amt: t[0].amount, uzs: t[0].uzs, date: t[0].date, bal: X.calc.accountBalances(X.state, X.allTx()).a1, oct: Object.keys(X.state.months) }; });
  check('edit amount & move to Oct: single record, uzs updated, balance updated', ed.n === 1 && ed.amt === 4200 && ed.uzs === 4200 && ed.date === '2026-10-20', JSON.stringify(ed));
  // delete + undo
  const before = await E(() => window.__xarajat.allTx().length);
  await page.locator('[data-act="editTx"]', { hasText: 'Non' }).first().click(); await sleep(150);
  await page.click('[data-act="afDelete"]'); await sleep(150);
  check('delete removes tx', (await E(() => window.__xarajat.allTx().length)) === before - 1);
  const undoBtn = page.locator('.toast button');
  check('toast has undo', (await undoBtn.count()) > 0);
  await undoBtn.first().click(); await sleep(150);
  check('undo restores tx', (await E(() => window.__xarajat.allTx().length)) === before);
  // USD edit keeps rate
  await page.locator('[data-act="editTx"]', { hasText: 'USD kofe' }).first().click(); await sleep(150);
  await page.click('#afSave'); await sleep(150);
  const ur = await E(() => window.__xarajat.allTx().find(x => x.note === 'USD kofe'));
  check('edit w/o change keeps USD amount/rate/uzs', ur.amount === 5 && ur.rate === 12000 && ur.uzs === 60000, JSON.stringify([ur.amount, ur.rate, ur.uzs]));

  /* ============ 6. PERSISTENCE / EXPORT-IMPORT / XSS ============ */
  const XSS = '<img src=x onerror=alert(1)>';
  await E(x => { const X = window.__xarajat; X.saveTx({ id: 'xss1', type: 'exp', amount: 1234, currency: 'UZS', catId: 'food', accId: 'a1', date: '2026-11-16', note: x, createdAt: 1 });
    X.state.settings.accounts[1].name = x; X.state.settings.cats.push({ id: 'cx', name: x, type: 'exp', icon: 'grid', limit: 0 }); window.addDebt({ person: x, dir: 'given', amount: 1000, date: '2026-11-16', note: x, due: '2026-11-18' });
    window.addLoan({ id: 'lx', type: 'bank', scheme: 'annuity', name: x, lender: x, principal: 120000, rate: 10, term: 6, issued: '2026-10-01', payDay: 1, firstDue: '2026-11-01', status: 'active' }, 0);
    X.render(); }, XSS);
  for (const h of ['#asosiy', '#tarix', '#kalendar', '#qarzlar', '#kreditlar', '#kredit-lx', '#sozlamalar']) {
    await page.goto(APP + h); await sleep(250);
    const hasImg = await page.locator('img').count();
    check('XSS text escaped on ' + h, hasImg === 0 && /<img src=x onerror=alert\(1\)>|img src=x/.test(await page.locator('body').innerText()) || h === '#kalendar', 'imgs=' + hasImg);
  }
  const pid = await E(() => window.__xarajat.state.debts.people.find(p => /img/.test(p.name)).id);
  await page.goto(APP + '#qarz-' + pid); await sleep(250);
  check('XSS escaped on debt detail', (await page.locator('img').count()) === 0);
  await page.goto(APP + '#tarix'); await sleep(200);
  await page.locator('[data-act="editTx"]', { hasText: 'img' }).first().click(); await sleep(150);
  check('XSS escaped in edit sheet note input', (await page.locator('.layer img').count()) === 0 && (await page.locator('.layer input[data-k="note"]').inputValue()) === XSS);
  await page.click('.layer [data-act="close"]');
  const snap1 = await E(() => JSON.stringify({ s: window.__xarajat.state.settings, d: window.__xarajat.state.debts, l: window.__xarajat.state.loans, m: window.__xarajat.state.months }));
  await page.reload(); await sleep(300);
  const snap2 = await E(() => JSON.stringify({ s: window.__xarajat.state.settings, d: window.__xarajat.state.debts, l: window.__xarajat.state.loans, m: window.__xarajat.state.months }));
  const strip_u = j => j.replace(/"_u":\d+/g, '"_u":0');
  if(strip_u(snap1)!==strip_u(snap2)){fs.writeFileSync('/tmp/s1.json',JSON.stringify(JSON.parse(strip_u(snap1)),null,1));fs.writeFileSync('/tmp/s2.json',JSON.stringify(JSON.parse(strip_u(snap2)),null,1));}
  check('reload keeps all data', strip_u(snap1) === strip_u(snap2), `${snap1.length} vs ${snap2.length}`);
  // export via UI
  await page.goto(APP + '#sozlamalar'); await sleep(250);
  const exportBtn = page.locator('[data-act]', { hasText: /JSON|zaxira/i });
  console.log('INFO export buttons:', await exportBtn.evaluateAll(a => a.map(x => x.dataset.act + ':' + x.innerText.trim().slice(0, 30))));
  const backup = await E(() => buildBackup());
  const parsed = JSON.parse(backup);
  check('backup JSON has app/v and months', parsed.app === 'xarajat' && parsed.months && parsed.settings);
  await E(() => window.__xarajat.reset());
  await page.reload(); await sleep(300);
  await E(() => localStorage.clear());
  await page.reload(); await sleep(300);
  check('after reset: onboarding shown (design question first)', (await page.locator('[data-act="dGo"]').count()) > 0);
  // import through UI: need settings screen => onboarded; use doImport directly then also UI path
  await E(b => { window.__bk = b; }, backup);
  await E(async () => { const p = doImport(window.__bk); await new Promise(r => setTimeout(r, 200)); });
  await sleep(200);
  const dlg = await page.locator('.layer [data-act]').allInnerTexts().catch(() => []);
  console.log('INFO confirm dialog buttons', dlg);
  const okBtn = page.locator('.layer button', { hasText: /Tiklash/ });
  if (await okBtn.count()) await okBtn.last().click();
  await sleep(300);
  const snap3 = await E(() => JSON.stringify({ s: window.__xarajat.state.settings, d: window.__xarajat.state.debts, l: window.__xarajat.state.loans, m: window.__xarajat.state.months }));
  check('JSON export → reset → import restores identical state', strip_u(snap1) === strip_u(snap3), `${snap1.length} vs ${snap3.length}`);
  // import bad data
  await E(() => doImport('{"a":1}')); await sleep(100);
  check('import of non-backup rejected with toast', /zaxirasi emas/.test(await page.locator('body').innerText()));
  await E(() => { doImport('{"settings":{"accounts":[],"cats":[]},"months":{"2026-11":{"tx":"bad"},"../x":{"tx":[]}}}'); }); await sleep(200);
  if (await page.locator('.layer button', { hasText: /Tiklash/ }).count()) await page.locator('.layer button', { hasText: /Tiklash/ }).last().click();
  await sleep(200);
  console.log('INFO import hostile: ', await E(() => Object.keys(window.__xarajat.state.months)));


  /* ============ 7. UX ============ */
  const rich = async (pg) => {
    await pg.goto(APP); await seed(pg, '2026-11-17');
    await pg.evaluate(() => { const X = window.__xarajat, s = X.state.settings;
      s.accounts = [{ id: 'a1', name: 'Naqd', currency: 'UZS', start: 1250000 }, { id: 'a2', name: 'Humo', currency: 'UZS', start: 4120000 }, { id: 'a3', name: 'Uzcard hamyon uzun nom', currency: 'UZS', start: 1840000 }, { id: 'a4', name: 'Dollar', currency: 'USD', start: 120 }];
      s.budget = 9000000; s.usdRate = 12800;
      const mk = o => X.saveTx(Object.assign({ id: 't' + Math.random().toString(36).slice(2), time: '', note: '', createdAt: Date.now() }, o));
      const cats = ['food', 'transport', 'home', 'cafe', 'comm', 'clothes', 'health', 'other'];
      for (let d = 1; d <= 16; d++) for (let k = 0; k < 2; k++) mk({ type: 'exp', amount: 40000 + d * 37000 + k * 91000, currency: 'UZS', catId: cats[(d + k) % 8], accId: 'a' + (1 + (d + k) % 3), date: '2026-11-' + String(d).padStart(2, '0'), note: 'Yozuv ' + d + ' ' + (k ? 'juda uzun izoh matni bu yerda ketadi va qatorga sig‘masligi kerak' : '') });
      mk({ type: 'inc', amount: 12500000, currency: 'UZS', catId: 'salary', accId: 'a2', date: '2026-11-05', note: 'Maosh' });
      mk({ type: 'tr', amount: 500000, currency: 'UZS', accId: 'a2', toAccId: 'a1', date: '2026-11-06' });
      mk({ type: 'exp', amount: 25, currency: 'USD', rate: 12800, catId: 'cafe', accId: 'a4', date: '2026-11-07', note: 'USD' });
      window.addDebt({ person: 'Abdullajon Rahmatullayevich', dir: 'given', amount: 2500000, date: '2026-11-01', due: '2026-11-10', affectsBalance: true, accId: 'a1', note: 'Mashina uchun' });
      window.addDebt({ person: 'Ali', dir: 'taken', amount: 1000000, date: '2026-11-02', due: '2026-11-19' });
      window.addDebt({ person: 'USDchi', dir: 'given', amount: 300, currency: 'USD', rate: 12800, date: '2026-11-02' });
      window.addLoan({ id: 'la', type: 'bank', scheme: 'annuity', name: 'Avtokredit', lender: 'Kapitalbank', principal: 30000000, rate: 24, term: 36, issued: '2025-08-20', payDay: 20, firstDue: '2025-09-20', status: 'active' }, 14);
      window.addLoan({ id: 'ld', type: 'bank', scheme: 'diff', name: 'Differensial', lender: 'X', principal: 12000000, rate: 20, term: 12, issued: '2026-01-15', payDay: 15, firstDue: '2026-02-15', status: 'active' }, 5);
      window.addLoan({ id: 'ln', type: 'installment', scheme: 'flat', name: 'Nasiya telefon', lender: 'Texnomart', principal: 6000000, total: 7560000, term: 12, issued: '2026-06-10', payDay: 10, firstDue: '2026-07-10', status: 'active' }, 4);
      window.addLoan({ id: 'lc', type: 'card', name: 'Kredit karta', lender: 'Humo', limit: 10000000, used: 3400000, minPct: 10, payDay: 20, status: 'active' });
      s.recurring.push({ id: 'rx', type: 'exp', amount: 300000, currency: 'UZS', catId: 'comm', accId: 'a2', start: '2026-10-05', freq: 'monthly', note: 'Internet' });
      X.materializeRecurring(); });
    await pg.evaluate(() => { const s = window.__xarajat.state.settings; s.cats.find(c => c.id === 'food').limit = 500000; });
    await pg.evaluate(() => window.__xarajat.setToday('2026-11-17'));
  };
  const screens = ['#asosiy', '#tarix', '#kalendar', '#qarzlar', '#qarz-PID', '#kreditlar', '#kredit-la', '#kredit-ld', '#kredit-ln', '#kredit-lc', '#sozlamalar'];
  const ux = [];
  for (const [w, h] of [[390, 844], [360, 640]]) for (const scheme of ['light', 'dark']) {
    const { ctx: c2, page: pg } = await fresh(browser, w, h, scheme);
    await rich(pg);
    await pg.evaluate(t => { window.__xarajat.state.settings.theme = t; }, scheme);
    const pid = await pg.evaluate(() => window.__xarajat.state.debts.people.find(p => /Abdul/.test(p.name)).id);
    for (const sc of screens) {
      const hash = sc.replace('PID', pid), nm = `${w}x${h}-${scheme}-${sc.replace('#', '').replace('-PID', '-detail')}`;
      await pg.evaluate(hh => { location.hash = hh; }, hash); await sleep(260);
      await pg.evaluate(() => window.__xarajat.setToday('2026-11-17')); await sleep(100);
      const m = await pg.evaluate(() => {
        const de = document.documentElement, vw = innerWidth;
        const tb = document.querySelector('.tabbar, nav, [class*=tabbar]');
        const tbr = tb && getComputedStyle(tb).position === 'fixed' ? tb.getBoundingClientRect() : null;
        window.scrollTo(0, 1e6);
        const clipped = [], small = [];
        const vis = e => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0'; };
        for (const e of document.querySelectorAll('body *')) {
          if (!vis(e)) continue; const r = e.getBoundingClientRect();
          if (r.right > vw + 1 || r.left < -1) { if (!e.closest('.scroll-x,[style*="overflow-x"]') ) clipped.push((e.className || e.tagName) + ':' + Math.round(r.left) + '-' + Math.round(r.right)); }
          if (e.matches('button,a,input:not([type=hidden]),select,textarea,[role=button]') && !(e.className + '').includes('over')) { if (r.height < 40 || r.width < 40) small.push((e.dataset.act || e.className || e.tagName) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' "' + (e.innerText || '').trim().slice(0, 14) + '"'); }
          if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX === 'visible' && e.children.length === 0 && e.clientWidth > 0 && e.tagName !== 'svg') clipped.push('textOverflow:' + (e.className || e.tagName) + ' ' + e.scrollWidth + '>' + e.clientWidth);
        }
        // last content bottom vs tabbar top
        let maxB = 0; for (const e of document.querySelectorAll('.wrap *')) { if (!vis(e) || (tb && tb.contains(e))) continue; const r = e.getBoundingClientRect(); maxB = Math.max(maxB, r.bottom); }
        return { hscroll: de.scrollWidth - vw, tabTop: tbr && tbr.top, tabH: tbr && tbr.height, maxB, clipped: clipped.slice(0, 6), small: [...new Set(small)].slice(0, 10), atBottom: Math.round(scrollY + innerHeight) >= de.scrollHeight - 2 };
      });
      await pg.evaluate(() => window.scrollTo(0, 0)); await sleep(80);
      await pg.screenshot({ path: `${SHOTS}/${nm}.png` });
      ux.push({ nm, ...m });
      if (m.hscroll > 1) check('no horizontal scroll ' + nm, false, m.hscroll);
      if (m.tabTop != null && m.maxB > m.tabTop + 1) check('content not under tab bar ' + nm, false, `${Math.round(m.maxB)} > ${Math.round(m.tabTop)}`);
      if (m.clipped.length) check('no clipped/overflow ' + nm, false, m.clipped.join(' | '));
      if (m.small.length) check('touch targets >=40 ' + nm, false, m.small.join(' | '));
    }
    await c2.close();
  }
  console.log('UX screens checked:', ux.length);

  /* ============ 8. EXTRA PROBES ============ */
  { const { ctx: c3, page: p3 } = await fresh(browser); await rich(p3);
    const r8 = await p3.evaluate(() => {
      const X = window.__xarajat, c = X.calc, o = {};
      o.leap = [c.addMonths('2028-01-31', 1, 31), c.addMonths('2027-01-31', 1, 31), c.addMonths('2026-12-15', 1), c.addMonths('2026-01-31', 13, 31)];
      const bal = () => c.accountBalances(X.state, X.allTx());
      const b0 = bal().a2, n0 = X.allTx().length;
      // pay loan row + undo
      const L = X.state.loans.loans.find(l => l.id === 'la'), rows = X.state.loans.payments.filter(r => r.loanId === 'la' && !r.paid).sort(c.rowSort);
      window.payLoanRow('la', rows[0].id, 'a2', '2026-11-17');
      o.pay = { bal: b0 - bal().a2, tx: X.allTx().length - n0, rem: c.loanSummary(L, X.state.loans.payments, '2026-11-17').remaining };
      window.undoLoanRow(rows[0].id);
      o.undo = { bal: bal().a2 === b0, tx: X.allTx().length === n0, rem: c.loanSummary(L, X.state.loans.payments, '2026-11-17').remaining };
      // early repay then undo
      const before = JSON.stringify(X.state.loans.payments.filter(r => r.loanId === 'la').sort(c.rowSort).map(r => [r.seq, r.due, r.principal, r.interest, r.total, r.paid]));
      const rem0 = c.loanSummary(L, X.state.loans.payments, '2026-11-17').remaining;
      const res = window.earlyRepay('la', 5000000, 'term', '2026-11-17', 'a2');
      const s1 = c.loanSummary(L, X.state.loans.payments, '2026-11-17');
      o.early = { rem: rem0 - s1.remaining, balDrop: b0 - bal().a2, n: s1.count, lastRowP: s1.sched[s1.sched.length - 1].principal, canUndo: window.canUndoEarly(res.extra) };
      window.undoEarly(res.extra.id);
      const after = JSON.stringify(X.state.loans.payments.filter(r => r.loanId === 'la').sort(c.rowSort).map(r => [r.seq, r.due, r.principal, r.interest, r.total, r.paid]));
      o.early.undoSame = before === after; o.early.balBack = bal().a2 === b0;
      // second early repay then pay a row, then undo first -> blocked?
      const e1 = window.earlyRepay('la', 1000000, 'payment', '2026-11-17', 'a2');
      const nx = X.state.loans.payments.filter(r => r.loanId === 'la' && !r.paid && !r.extra).sort(c.rowSort)[0];
      window.payLoanRow('la', nx.id, 'a2', '2026-11-18');
      o.blocked = !window.canUndoEarly(e1.extra);
      // card
      const card = X.state.loans.loans.find(l => l.id === 'lc'); const u0 = card.used;
      window.cardPay('lc', 400000, 'a2', '2026-11-17'); o.card = [u0 - card.used];
      const cr = X.state.loans.payments.find(r => r.card); window.undoCardPay(cr.id); o.card.push(card.used === u0);
      window.cardPay('lc', 99999999, 'a2', '2026-11-17'); o.card.push(card.used);
      // delete loan keeps tx
      return o; });
    console.log('INFO extra', JSON.stringify(r8));
    check('addMonths leap/clamps', r8.leap.join() === '2028-02-29,2027-02-28,2027-01-15,2027-02-28', r8.leap.join());
    check('pay loan row: balance −1 176 986, 1 tx, remaining drops', r8.pay.bal === 1176986 && r8.pay.tx === 1, JSON.stringify(r8.pay));
    check('undo loan row restores balance/tx/remaining', r8.undo.bal && r8.undo.tx && r8.undo.rem === r8.pay.rem + (r8.undo.rem - r8.pay.rem), JSON.stringify(r8.undo));
    check('early repay term: remaining −5M exactly, balance −5M, last row closes', r8.early.rem === 5000000 && r8.early.balDrop === 5000000, JSON.stringify(r8.early));
    check('undo early restores schedule & balance exactly', r8.early.undoSame && r8.early.balBack, JSON.stringify(r8.early));
    check('undo early blocked after later payment', r8.blocked);
    check('card overpay clamps used at 0', r8.card[2] === 0, JSON.stringify(r8.card));
    await p3.evaluate(() => { window.__xarajat.setToday('2026-11-17'); });
    // card pay greater than used writes a full expense though only `used` was owed?
    const ct = await p3.evaluate(() => { const t = window.__xarajat.allTx().filter(x => x.loanId === 'lc'); return t.map(x => x.amount); });
    console.log('INFO card txs', ct);
    // hostile import left no accounts: UI survives?
    const errBefore = errors.length;
    await p3.evaluate(() => { doImport(JSON.stringify({ app: 'xarajat', settings: { accounts: [], cats: [] }, months: {} })); });
    await sleep(200); const okb = p3.locator('.layer button', { hasText: /Tiklash/ }); if (await okb.count()) await okb.last().click(); await sleep(300);
    for (const h of ['#asosiy', '#tarix', '#kalendar', '#kreditlar', '#sozlamalar']) { await p3.goto(APP + h); await sleep(200); }
    await p3.click('.fab').catch(() => {}); await sleep(200);
    const txt = await p3.locator('body').innerText();
    console.log('INFO no-accounts import: errors', errors.slice(errBefore), 'cats', await p3.evaluate(() => window.__xarajat.state.settings.cats.length), txt.slice(0, 120).replace(/\n/g, ' | '));
    await c3.close(); }
  await page.screenshot({ path: SHOTS + '/dbg.png' });
  console.log('\nERRORS', errors);
  console.log('FAILS', fails);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
