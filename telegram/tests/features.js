// New features (2026-11-17): intro + name, money colours, loan editing, scheme explainer, AI form filling.
// Run: node telegram/tests/features.js
const path = require('path');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const { installTelegram } = require('./mock-tg');
const APP = 'file://' + path.resolve(__dirname, '..', 'index.html');
const TODAY = '2026-11-17';
const fails = [], errors = [];
const check = (n, c, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x !== '' ? '  ' + (typeof x === 'string' ? x : JSON.stringify(x)) : '')); if (!c) fails.push(n); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const OWNER = 'azizbektursunovv';
async function fresh(browser, scheme = 'light', username) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme });
  await installTelegram(ctx, { scheme, username });
  const page = await ctx.newPage(); page.setDefaultTimeout(4000);
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.|ERR_|net::|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  page.on('dialog', d => { errors.push('DIALOG ' + d.message()); d.dismiss(); });
  await page.goto(APP); await sleep(250);
  await page.evaluate(async d => { await window.__xarajat.reset(); window.__xarajat.setToday(d); }, TODAY);
  return { ctx, page };
}
async function onboard(page, name = 'Sardor') {
  if (await page.locator('[data-act="dGo"]').count()) await page.click('[data-act="dGo"]'); await page.click('[data-act="obStart"]'); await page.locator('[data-ob="uname"]').fill(name); await page.click('[data-act="obName"]');
  await page.locator('[data-ob="name"]').nth(0).fill('Naqd'); await page.locator('[data-ob="start"]').nth(0).fill('5000000');
  await page.click('[data-act="obNext"]'); await page.click('[data-act="obFinish"]'); await sleep(100);
}
const X = (page, fn, arg) => page.evaluate(fn, arg);
/** tap a page-bottom button the way a user does: toast gone, page scrolled to the end */
const tapEnd = async (page, sel) => { await page.evaluate(() => { document.querySelectorAll('.toast').forEach(t => t.remove()); window.scrollTo(0, document.body.scrollHeight); }); await sleep(60); await page.click(sel); };
const color = (page, sel) => page.evaluate(s => { const e = document.querySelector(s); return e ? getComputedStyle(e).color : null; }, sel);

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });

  /* ---------- 1. intro for an existing user (onboarded before names existed) ---------- */
  {
    const { ctx, page } = await fresh(browser);
    await onboard(page);
    await X(page, () => { const s = window.__xarajat.state.settings; delete s.name; s.welcomed = false; window.__xarajat.render(); });
    check('existing user without a name sees the intro', await page.locator('[data-act="obStart"]').count() === 1);
    await page.click('[data-act="obStart"]');
    check('name prefilled from Telegram first_name', await page.locator('[data-ob="uname"]').inputValue() === 'Sardor', await page.locator('[data-ob="uname"]').inputValue());
    await page.locator('[data-ob="uname"]').fill('');
    await page.click('[data-act="obName"]');
    check('empty name is refused', await page.locator('[data-ob="uname"]').count() === 1);
    await page.locator('[data-ob="uname"]').fill('Aziz');
    check('label shows “Azizning daftari”', (await page.locator('#obPlate').textContent()) === 'Azizning daftari');
    await page.locator('[data-ob="uname"]').press('Enter'); await sleep(120);
    const s = await X(page, () => window.__xarajat.state.settings);
    check('Enter saves the name and goes home without re-onboarding', s.name === 'Aziz' && s.welcomed === true && s.accounts.length === 2 && await page.locator('.hero-n').count() === 1);
    check('home greets by name', /Aziz$/.test((await page.locator('.greet').textContent()) || ''), await page.locator('.greet').textContent());
    await page.goto(APP + '#sozlamalar'); await sleep(150);
    await page.click('[data-act="setName"]'); await page.locator('.layer input[data-k="v"]').fill('Sardor'); await page.click('[data-act="nameSave"]');
    check('name can be changed in settings', (await X(page, () => window.__xarajat.state.settings.name)) === 'Sardor');
    await ctx.close();
  }

  /* ---------- 2. money colours, light and dark ---------- */
  for (const scheme of ['light', 'dark']) {
    const { ctx, page } = await fresh(browser, scheme);
    await onboard(page);
    await X(page, () => {
      const X = window.__xarajat, acc = X.state.settings.accounts[0].id;
      X.saveTx({ id: 'te', type: 'exp', amount: 45000, currency: 'UZS', catId: 'food', accId: acc, date: '2026-11-17', time: '', note: 'Non', createdAt: 1 });
      X.saveTx({ id: 'ti', type: 'inc', amount: 900000, currency: 'UZS', catId: 'salary', accId: acc, date: '2026-11-17', time: '', note: 'Maosh', createdAt: 2 });
      window.addLoan({ id: 'lb', type: 'bank', scheme: 'annuity', name: 'Bank krediti', lender: 'TBC Bank', principal: 15000000, rate: 46, term: 14, issued: '2026-05-16', payDay: 16, firstDue: '2026-06-16', status: 'active' }, 6);
    });
    await page.goto(APP + '#tarix'); await sleep(150);
    const sig = await X(page, () => getComputedStyle(document.documentElement).getPropertyValue('--sig').trim());
    const expC = await color(page, '.li .a.exp'), incC = await color(page, '.li .a.inc');
    const expTxt = await page.locator('.li .a.exp').first().textContent(), incTxt = await page.locator('.li .a.inc').first().textContent();
    const red = c => { const [r, g, b] = c.match(/\d+/g).map(Number); return r > g + 60 && r > b + 60; };
    const green = c => { const [r, g, b] = c.match(/\d+/g).map(Number); return g > r + 40 && g > b + 20; };
    check(`${scheme}: expense is red with “−”`, red(expC) && expTxt.startsWith('−'), `${expC} ${expTxt}`);
    check(`${scheme}: income is green with “+”`, green(incC) && incTxt.startsWith('+'), `${incC} ${incTxt}`);
    check(`${scheme}: day total “Chiqim jami” is red`, red(await color(page, '.totrow .exp')));
    await page.goto(APP + '#asosiy'); await sleep(150);
    check(`${scheme}: home month expense red, income green`, red(await color(page, 'a.row .exp')) && green(await color(page, 'a.row .inc')));
    await page.goto(APP + '#kreditlar'); await sleep(150);
    const blue = await color(page, '.big2.owed');
    await page.goto(APP + '#asosiy'); await sleep(120);
    check(`${scheme}: section headings are big and ruled`, await X(page, () => { const h = [...document.querySelectorAll('.sec>.sechead:first-child h2')]; const cs = h.length && getComputedStyle(h[0].parentElement); return h.length >= 3 && parseFloat(getComputedStyle(h[0]).fontSize) >= 28 && cs.borderTopWidth === '2px'; }));
    await X(page, () => { window.__xarajat.saveTx({ id: 'tx-neg', type: 'exp', amount: 9000000, currency: 'UZS', catId: 'other', accId: window.__xarajat.state.settings.accounts[0].id, date: '2026-11-17', time: '', note: 'Katta', createdAt: 3 }); window.__xarajat.render(); });
    await sleep(120);
    const negC = await color(page, '.acct .mono.dng');
    check(`${scheme}: a negative account balance is red`, !!negC && red(negC), negC || await X(page, () => location.hash + ' | ' + ((document.querySelector('.acct') || {}).outerHTML || 'no .acct') + ' | layers=' + document.querySelectorAll('.layer').length));
    await page.goto(APP + '#kreditlar'); await sleep(120);
    check(`${scheme}: credit remaining uses the blue accent`, !!blue && await X(page, () => { const t = document.createElement('i'); t.style.color = 'var(--sig)'; document.body.appendChild(t); const c = getComputedStyle(t).color; t.remove(); return c; }) === blue, `${blue} ${sig}`);
    await ctx.close();
  }

  /* ---------- 3. loan editing ---------- */
  {
    const { ctx, page } = await fresh(browser);
    await onboard(page);
    const acc = await X(page, () => window.__xarajat.state.settings.accounts[0].id);
    await X(page, a => {
      window.addLoan({ id: 'lb', type: 'bank', scheme: 'annuity', name: 'Bank krediti', lender: 'TBC Bank', principal: 15000000, rate: 46, term: 14, issued: '2026-05-16', payDay: 16, firstDue: '2026-06-16', status: 'active' }, 5);
      const s = window.__xarajat.calc.loanSummary(window.__xarajat.state.loans.loans[0], window.__xarajat.state.loans.payments);
      window.payLoanRow('lb', s.next.id, a, '2026-11-16');
    }, acc);
    const before = await X(page, () => { const P = window.__xarajat.state.loans.payments.filter(r => r.loanId === 'lb'); const real = P.find(r => r.paid && !r.pre); return { real: { id: real.id, paid: real.paid, txId: real.txId }, n: P.length }; });
    await page.goto(APP + '#kredit-lb'); await sleep(150);
    check('loan page has a visible “Tahrirlash” button', await page.locator('[data-act="loanEdit"]').count() === 1);
    await tapEnd(page, '[data-act="loanEdit"]');
    check('edit form prefilled (15 000 000, 46, 14, paid 6)', await page.locator('.layer input[data-k="principal"]').inputValue() === '15 000 000' && await page.locator('.layer input[data-k="rate"]').inputValue() === '46' && await page.locator('.layer input[data-k="term"]').inputValue() === '14' && await page.locator('.layer input[data-k="prepaid"]').inputValue() === '6');
    await page.locator('.layer input[data-k="rate"]').fill('40');
    await page.locator('.layer input[data-k="name"]').fill('TBC kredit');
    await page.click('[data-act="lfSave"]'); await sleep(120);
    const after = await X(page, rid => {
      const X = window.__xarajat, l = X.state.loans.loans[0], s = X.calc.loanSummary(l, X.state.loans.payments);
      const real = X.state.loans.payments.find(r => r.id === rid), tx = X.allTx().find(t => t.id === real.txId);
      return { rate: l.rate, name: l.name, paid: s.paidCount, count: s.count, realPaid: real.paid, realTx: real.txId, txLinked: !!tx && tx.loanPayId === rid, payment: s.payment };
    }, before.real.id);
    check('edit: rate and name changed', after.rate === 40 && after.name === 'TBC kredit', after);
    check('edit: schedule rebuilt, still 6 of 14 paid', after.paid === 6 && after.count === 14, after);
    check('edit: the real payment keeps its amount and expense link', after.realPaid === before.real.paid && after.realTx === before.real.txId && after.txLinked, after);
    check('edit: monthly payment recalculated for 40%', after.payment > 0 && after.payment < 1404454, after.payment);
    check('edit: toast offers undo', /Kredit yangilandi/.test(await page.locator('.toast').textContent()));
    await page.locator('.toast button').click(); await sleep(100);
    check('edit: undo restores 46%', (await X(page, () => window.__xarajat.state.loans.loans[0].rate)) === 46);
    // paid months up, term too short, fewer than recorded
    await tapEnd(page, '[data-act="loanEdit"]');
    await page.locator('.layer input[data-k="prepaid"]').fill('8'); await page.click('[data-act="lfSave"]'); await sleep(100);
    check('edit: paid months raised to 8', (await X(page, () => window.__xarajat.calc.loanSummary(window.__xarajat.state.loans.loans[0], window.__xarajat.state.loans.payments).paidCount)) === 8);
    await tapEnd(page, '[data-act="loanEdit"]');
    await page.locator('.layer input[data-k="term"]').fill('5'); await page.locator('.layer input[data-k="prepaid"]').fill('5'); await page.click('[data-act="lfSave"]'); await sleep(100);
    check('edit: a term shorter than the recorded payments is refused', await page.locator('.layer').count() === 1 && (await X(page, () => window.__xarajat.state.loans.loans[0].term)) === 14);
    await page.locator('.layer [data-act="close"]').click();
    // early repayment blocks term changes
    await X(page, a => window.earlyRepay('lb', 1000000, 'term', '2026-11-17', a), acc);
    await tapEnd(page, '[data-act="loanEdit"]');
    check('edit: early-repayment warning shown', await page.locator('.layer .box.warn').count() >= 1);
    await page.locator('.layer input[data-k="rate"]').fill('30'); await page.click('[data-act="lfSave"]'); await sleep(100);
    check('edit: terms locked after early repayment', (await X(page, () => window.__xarajat.state.loans.loans[0].rate)) === 46 && await page.locator('.layer').count() === 1);
    await page.locator('.layer [data-act="close"]').click();
    // card edit via the ⋯ menu
    await X(page, () => window.addLoan({ id: 'lc', type: 'card', name: 'Karta', lender: 'Humo', limit: 10000000, used: 3400000, minPct: 10, payDay: 20, status: 'active' }));
    await page.goto(APP + '#kredit-lc'); await sleep(150);
    await page.click('[data-act="loanMenu"]');
    await page.locator('.layer input[data-k="limit"]').fill('12000000'); await page.click('[data-act="lfSave"]'); await sleep(100);
    check('card: limit edited through the ⋯ menu', (await X(page, () => window.__xarajat.state.loans.loans.find(l => l.id === 'lc').limit)) === 12000000);
    // nasiya: goods price + markup % → total
    await page.goto(APP + '#kreditlar'); await sleep(100);
    await page.click('[data-act="addLoan"]'); await page.click('[data-act="lfType"][data-t="installment"]');
    await page.locator('.layer input[data-k="principal"]').fill('6000000'); await page.locator('.layer input[data-k="markup"]').fill('49'); await page.locator('.layer input[data-k="term"]').fill('12');
    check('nasiya preview from price + markup (8 940 000 / 12 = 745 000)', /745 000/.test(await page.locator('#lfPrev').textContent()), await page.locator('#lfPrev').textContent());
    await page.click('[data-act="lfSave"]'); await sleep(100);
    check('nasiya saved with total 8 940 000', (await X(page, () => window.__xarajat.state.loans.loans.slice(-1)[0].total)) === 8940000);
    await ctx.close();
  }

  /* ---------- 3b. early repayments made before the app (a real user's education loan) ---------- */
  {
    const { ctx, page } = await fresh(browser);
    await onboard(page);
    const sumOf = () => X(page, () => { const X = window.__xarajat, l = X.state.loans.loans.find(x => x.id === 'le'), s = X.calc.loanSummary(l, X.state.loans.payments); return { payment: s.payment, remaining: s.remaining, paid: s.paidCount, count: s.count, left: s.unpaid.length, adj: l.adj, end: s.end }; });
    const num = s => Number(String(s).replace(/\D/g, ''));
    await X(page, () => window.addLoan({ id: 'le', type: 'bank', scheme: 'annuity', name: 'Taʼlim krediti', lender: 'Ipoteka bank', principal: 32500000, rate: 13.5, term: 120, issued: '2023-01-20', payDay: 4, firstDue: '2023-02-04', status: 'active' }, 46));
    check('contract payment is 494 891 (as on the screenshot)', (await sumOf()).payment === 494891, await sumOf());
    await page.goto(APP + '#kredit-le'); await sleep(150);
    await tapEnd(page, '[data-act="loanEdit"]');
    check('edit form offers “Muddatidan oldin qoʻshimcha toʻlaganmisiz?”', await page.locator('.layer [data-act="lfAdj"]').count() === 1);
    await page.click('.layer [data-act="lfAdj"]'); await sleep(80);
    await page.locator('.layer input[data-k="nowPay"]').fill('340000'); await sleep(80);
    const prev = await page.locator('#lfPrev').textContent();
    check('preview: contract 494 891 and current payment ~340 000', /494 891/.test(prev) && /Hozirgi oylik toʻlov\s*(339 99\d|340 00\d)/.test(prev.replace(/\s+/g, ' ')), prev.replace(/\s+/g, ' '));
    check('preview: extra paid before the app shown', /Ilovadan oldin qoʻshimcha toʻlangan/.test(prev) && /Foizdan tejaladi/.test(prev));
    await page.click('[data-act="lfSave"]'); await sleep(120);
    let s = await sumOf();
    check('saved: next payment ~340 000, 74 left, 46 of 120 paid', Math.abs(s.payment - 340000) <= 5 && s.left === 74 && s.paid === 46 && s.count === 120, s);
    check('saved: remaining principal ~17 mln (not 24.8 mln)', s.remaining > 16500000 && s.remaining < 17500000, s.remaining);
    check('saved: adj stored at month 46', s.adj && s.adj.after === 46 && s.adj.pay === 340000, s.adj);
    // the bank shows the balance too and the term got shorter
    await tapEnd(page, '[data-act="loanEdit"]');
    check('edit form keeps the bank numbers', num(await page.locator('.layer input[data-k="nowPay"]').inputValue()) === 340000);
    await page.locator('.layer input[data-k="nowBal"]').fill('15000000'); await sleep(60);
    await page.click('[data-act="lfSave"]'); await sleep(120);
    s = await sumOf();
    check('balance + payment: 340 000 a month, fewer months left', s.payment === 340000 && s.left < 74 && s.remaining === 15000000, s);
    // impossible numbers are refused
    await tapEnd(page, '[data-act="loanEdit"]');
    await page.locator('.layer input[data-k="nowPay"]').fill('100000'); await sleep(60);
    check('too small a payment: says it does not even cover the interest', /foizni ham qoplamaydi/.test(await page.locator('#lfPrev').textContent()));
    await page.click('[data-act="lfSave"]'); await sleep(100);
    check('too small a payment: not saved', await page.locator('.layer').count() === 1 && (await sumOf()).adj.pay === 340000);
    // what the real user typed: the bank's payment with the contract balance (no early repayments in it)
    await page.locator('.layer input[data-k="nowPay"]').fill('343671'); await page.locator('.layer input[data-k="nowBal"]').fill('24771458'); await sleep(60);
    let warnTxt = (await page.locator('#lfPrev .adj-err').textContent()).replace(/\s+/g, ' ');
    check('mismatch: how long it would really take vs the 74 months left', /24 771 458 qarz 1\d\d oyda yopiladi, shartnomada esa 74 oy qolgan/.test(warnTxt), warnTxt);
    check('mismatch: points out the balance is the contract one', /shartnoma boʻyicha, qoʻshimcha toʻlovlarsiz/.test(warnTxt), warnTxt);
    check('mismatch: suggests the balance that fits (~17 mln) and leaving it empty', /qolgan asosiy qarz ≈ 17 \d{3} \d{3}/.test(warnTxt) && /boʻsh qoldiring/.test(warnTxt), warnTxt);
    await page.click('[data-act="lfSave"]'); await sleep(100);
    check('mismatch: not saved', await page.locator('.layer').count() === 1 && (await sumOf()).adj.pay === 340000);
    // a balance that is merely off (not the contract one) gets no contract remark
    await page.locator('.layer input[data-k="nowBal"]').fill('21000000'); await sleep(60);
    warnTxt = await page.locator('#lfPrev .adj-err').textContent();
    check('mismatch with another balance: no contract remark', !/qoʻshimcha toʻlovlarsiz/.test(warnTxt) && /oyda yopiladi/.test(warnTxt), warnTxt);
    // only the payment from the bank: works
    await page.locator('.layer input[data-k="nowBal"]').fill(''); await sleep(60);
    check('payment alone: no warning, 343 671 a month', !(await page.locator('#lfPrev .adj-err').count()) && /343 67\d/.test(await page.locator('#lfPrev').textContent()));
    // the same warning in Russian
    await page.locator('.layer input[data-k="nowPay"]').fill('340000'); await page.locator('.layer input[data-k="nowBal"]').fill('15000000'); await sleep(60);
    await page.click('[data-act="lfSave"]'); await sleep(120);
    await X(page, () => window.setLang('ru')); await sleep(60);
    await tapEnd(page, '[data-act="loanEdit"]');
    await page.locator('.layer input[data-k="nowPay"]').fill('343671'); await page.locator('.layer input[data-k="nowBal"]').fill('24771458'); await sleep(60);
    warnTxt = (await page.locator('#lfPrev .adj-err').textContent()).replace(/\s+/g, ' ');
    check('ru: mismatch warning translated', /закроется за 1\d\d мес\., а по договору осталось 74 мес\./.test(warnTxt) && /без досрочных платежей/.test(warnTxt) && /остаток основного долга должен быть ≈ 17/.test(warnTxt) && /оставьте его пустым/.test(warnTxt) && !/[ʻʼ]/.test(warnTxt), warnTxt);
    await page.locator('.layer input[data-k="nowPay"]').fill('340000'); await page.locator('.layer input[data-k="nowBal"]').fill('15000000'); await sleep(60);
    await page.click('[data-act="lfSave"]'); await sleep(120);
    await X(page, () => window.setLang('uz')); await sleep(60);
    await tapEnd(page, '[data-act="loanEdit"]');
    // clearing both fields goes back to the contract schedule
    await page.locator('.layer input[data-k="nowPay"]').fill(''); await page.locator('.layer input[data-k="nowBal"]').fill(''); await sleep(60);
    await page.click('[data-act="lfSave"]'); await sleep(120);
    s = await sumOf();
    check('cleared: back to 494 891 and 74 left', s.payment === 494891 && s.left === 74 && !s.adj, s);
    // a new loan typed with the bank numbers
    await page.goto(APP + '#kreditlar'); await sleep(100);
    await page.click('[data-act="addLoan"]');
    for (const [k, v] of [['principal', '32500000'], ['rate', '13,5'], ['term', '120'], ['issued', '2023-01-20'], ['payDay', '4'], ['prepaid', '46']]) await page.locator(`.layer input[data-k="${k}"]`).fill(v);
    await page.click('.layer [data-act="lfAdj"]'); await sleep(60);
    await page.locator('.layer input[data-k="nowPay"]').fill('340000'); await sleep(60);
    await page.click('[data-act="lfSave"]'); await sleep(150);
    const nl = await X(page, () => { const X = window.__xarajat, l = X.state.loans.loans.slice(-1)[0], s = X.calc.loanSummary(l, X.state.loans.payments); return { payment: s.payment, left: s.unpaid.length, paid: s.paidCount }; });
    check('new loan with bank numbers: ~340 000, 74 left', Math.abs(nl.payment - 340000) <= 5 && nl.left === 74 && nl.paid === 46, nl);
    // other schemes, straight through the calculator
    const other = await X(page, () => {
      const c = window.__xarajat.calc;
      const base = { type: 'bank', principal: 12000000, rate: 24, term: 24, firstDue: '2025-01-10', payDay: 10, adj: { after: 10, bal: 4000000, pay: 0 } };
      const d = c.buildSchedule({ ...base, scheme: 'diff' }).slice(10);
      const f = c.buildSchedule({ type: 'installment', scheme: 'flat', principal: 6000000, total: 7200000, rate: 0, term: 12, firstDue: '2026-01-15', payDay: 15, adj: { after: 4, bal: 2400000, pay: 600000 } }).slice(4);
      return { dN: d.length, dSum: d.reduce((a, r) => a + r.principal, 0), fN: f.length, fSum: f.reduce((a, r) => a + r.total, 0) };
    });
    check('diff: balance only keeps the term (14 left, 4 mln)', other.dN === 14 && other.dSum === 4000000, other);
    check('nasiya: 2.4 mln at 600 000 a month = 4 months', other.fN === 4 && other.fSum === 2400000, other);
    await ctx.close();
  }

  /* ---------- 4. scheme explainer ---------- */
  {
    const { ctx, page } = await fresh(browser);
    await onboard(page);
    await X(page, () => window.addLoan({ id: 'lb', type: 'bank', scheme: 'annuity', name: 'Bank krediti', lender: 'TBC Bank', principal: 15000000, rate: 46, term: 14, issued: '2026-05-16', payDay: 16, firstDue: '2026-06-16', status: 'active' }, 6));
    await page.goto(APP + '#kredit-lb'); await sleep(150);
    await page.click('[data-act="schemeInfo"]'); await sleep(100);
    const txt = await page.locator('.layer').textContent();
    check('explainer opens from the scheme name', /Annuitet va differensial/.test(txt) && /Qaysi biri sizda/.test(txt));
    check('explainer uses the user’s own loan (1 404 454 a month)', /1 404 454/.test(txt) && /sizda shu/i.test(txt), txt.slice(0, 160));
    check('explainer draws two bar charts', await page.locator('.layer .schx svg').count() === 2);
    await page.locator('.layer [data-act="close"]').click();
    await page.goto(APP + '#kreditlar'); await page.click('[data-act="addLoan"]');
    check('form explains the selected scheme', /bir xil summa/.test(await page.locator('.layer .help').first().textContent()));
    await page.click('[data-act="lfScheme"][data-s="diff"]');
    check('form help follows the scheme switch', /teng qismda/.test(await page.locator('.layer .help').first().textContent()));
    await ctx.close();
  }

  /* ---------- 5. AI: offline parser ---------- */
  {
    const { ctx, page } = await fresh(browser, 'light', OWNER);
    await onboard(page);
    const P = txt => X(page, t => window.aiLocalParse(t), txt);
    const a = await P("menda Uzum nasiyadan 12 oyga olingan 49% li kredit limiti bor. 3oy to'langan. To'lov sanasi 15-sanada");
    check('parser: user example → nasiya, Uzum Nasiya, 12 oy, 49% ustama, 3 paid, day 15', a.kind === 'loan' && a.loanType === 'installment' && a.lender === 'Uzum Nasiya' && a.termMonths === 12 && a.markupPct === 49 && a.paidMonths === 3 && a.payDay === 15, a);
    check('parser: issue date inferred so 3 payments are behind (2026-08-15)', a.issued === '2026-08-15', a.issued);
    check('parser: missing price is flagged', /narx/.test(a.note || ''), a.note);
    const b = await P('TBC bankdan 15 mln kredit, 46% yillik, 14 oyga, annuitet, 6 oyi toʻlangan, har oy 16-sanada');
    check('parser: bank loan fields', b.loanType === 'bank' && b.lender === 'TBC Bank' && b.amount === 15000000 && b.ratePct === 46 && b.termMonths === 14 && b.paidMonths === 6 && b.payDay === 16 && b.scheme === 'annuity', b);
    const c = await P('Aliga 2 mln qarz berdim, 1-dekabrgacha qaytaradi');
    check('parser: debt given to Ali, due 2026-12-01', c.kind === 'debt' && c.dir === 'given' && c.person === 'Ali' && c.amount === 2000000 && c.due === '2026-12-01', c);
    const d = await P('Humo kredit karta limiti 10 mln, 3,4 mln ishlatilgan, toʻlov 20-sanada');
    check('parser: card limit / used / day', d.loanType === 'card' && d.limit === 10000000 && d.used === 3400000 && d.payDay === 20, d);
    const e = await P('Sardordan 500 ming oldim');
    check('parser: debt taken from Sardor', e.kind === 'debt' && e.dir === 'taken' && e.person === 'Sardor' && e.amount === 500000, e);
    const f = await P('Кредит олдим Капиталбанкдан 30 млн 24% 3 йилга');
    check('parser: Cyrillic note → bank, 30 mln, 24%, 36 months', f.kind === 'loan' && f.amount === 30000000 && f.ratePct === 24 && f.termMonths === 36 && f.lender === 'Kapitalbank', f);
    const h = await P("InfinBankdan kredit limitini 24 oyga 25 mln so'm olganman, 3 oylik to'langan. Jami 37.4 mln so'm, to'lov kuni 5");
    check('parser: Infinbank note → bank 25 mln, 24 oy, 3 paid, day 5, total 37,4 mln', h.kind === 'loan' && h.loanType === 'bank' && h.lender === 'Infinbank' && h.amount === 25000000 && h.total === 37400000 && h.termMonths === 24 && h.paidMonths === 3 && h.payDay === 5 && h.limit === null, h);
    check('parser: yearly rate derived from the total (≈42,1 %)', Math.abs(h.ratePct - 42.1) < 0.2 && /jami summadan/.test(h.note || ''), h.ratePct);
    const k = await P('Kapitalbonkdan 30 mln kerdit oldim 2 yilga 24 foyiz, differnsial, 4 oyi tolangan, har oyning 10-chi kuni');
    check('parser: typos fixed (Kapitalbonk, kerdit, foyiz, differnsial, tolangan)', k.kind === 'loan' && k.lender === 'Kapitalbank' && k.amount === 30000000 && k.ratePct === 24 && k.termMonths === 24 && k.scheme === 'diff' && k.paidMonths === 4 && k.payDay === 10, k);
    const n = await P('nasya alif 6 oy telefon 4 mln 800 ming, ustamasi 30%, tolov kuni 20');
    check('parser: “nasya”, “4 mln 800 ming” = 4 800 000, apostrophe-less “tolov kuni 20”', n.loanType === 'installment' && n.lender === 'Alif' && n.amount === 4800000 && n.markupPct === 30 && n.termMonths === 6 && n.payDay === 20 && n.name === 'Telefon', n);
    const o = await P('Alisherga 1,5 mln qarz berdim dekabr oxirigacha qaytaradi');
    check('parser: “dekabr oxirigacha” → due 2026-12-31', o.kind === 'debt' && o.person === 'Alisher' && o.amount === 1500000 && o.due === '2026-12-31', o);
    const q = await P('kridit olganman ipoteka bnk 120 mln 20 yilga 18%');
    check('parser: “kridit”, “bnk” still a bank loan of 120 mln for 240 months', q.kind === 'loan' && q.amount === 120000000 && q.termMonths === 240 && q.ratePct === 18, q);
    const g = await P('salom qalaysan');
    check('parser: unrelated text → unknown', g.kind === 'unknown');
    check('parser: unknown fields stay empty (no 0 % / 0 paid)', a.ratePct === null && a.used === null && c.paidMonths === null && b.markupPct === null, { a: a.ratePct, u: a.used, p: c.paidMonths, m: b.markupPct });

    /* AI sheet → form → saved loan */
    await page.goto(APP + '#kreditlar'); await sleep(120);
    check('Kreditlar has the ✦ AI buttons', await page.locator('[data-act="aiOpen"]').count() === 2);
    await page.locator('[data-act="aiOpen"]').first().click();
    await page.locator('.layer textarea[data-k="text"]').fill("menda Uzum nasiyadan 12 oyga olingan 49% li kredit limiti bor. 3oy to'langan. To'lov sanasi 15-sanada");
    await page.click('[data-act="aiGo"]'); await sleep(100);
    check('AI sheet shows what it understood', /Uzum Nasiya/.test(await page.locator('#aiOut').textContent()) && !/API kaliti|ichki tahlil/.test(await page.locator('.layer').textContent()));
    await page.click('[data-act="aiApply"]'); await sleep(100);
    check('form opened as nasiya with AI values', await page.locator('.layer input[data-k="markup"]').inputValue() === '49' && await page.locator('.layer input[data-k="term"]').inputValue() === '12' && await page.locator('.layer input[data-k="prepaid"]').inputValue() === '3' && await page.locator('.layer input[data-k="payDay"]').inputValue() === '15' && /AI toʻldirdi/.test(await page.locator('.layer .shead').textContent()));
    await page.locator('.layer input[data-k="principal"]').fill('6000000');
    await page.click('[data-act="lfSave"]'); await sleep(120);
    const ln = await X(page, () => { const X = window.__xarajat, l = X.state.loans.loans.slice(-1)[0], s = X.calc.loanSummary(l, X.state.loans.payments); return { lender: l.lender, total: l.total, term: l.term, paid: s.paidCount, next: s.next && s.next.due }; });
    check('AI-filled nasiya saved: 8 940 000, 3/12 paid, next on 15-dek', ln.lender === 'Uzum Nasiya' && ln.total === 8940000 && ln.term === 12 && ln.paid === 3 && ln.next === '2026-12-15', ln);
    /* debt through the AI sheet */
    await page.goto(APP + '#qarzlar'); await sleep(120);
    await page.locator('[data-act="aiOpen"]').first().click();
    await page.locator('.layer [data-act="aiEx"]').first().click();
    await page.click('[data-act="aiGo"]'); await sleep(80);
    await page.click('[data-act="aiApply"]'); await sleep(100);
    check('debt form prefilled from AI (Ali, 2 000 000, due 1-dek)', await page.locator('.layer input[data-k="person"]').inputValue() === 'Ali' && await page.locator('.layer input[data-k="amount"]').inputValue() === '2 000 000' && await page.locator('.layer input[data-k="due"]').inputValue() === '2026-12-01');
    await page.click('[data-act="dfSave"]'); await sleep(100);
    check('debt saved', (await X(page, () => window.__xarajat.state.debts.debts.length)) === 1);
    await ctx.close();
  }

  /* ---------- 6. AI: Claude path (mocked network; no key UI any more, developer hook only) ---------- */
  {
    const { ctx, page } = await fresh(browser, 'light', OWNER);
    await onboard(page);
    let req = null;
    await page.route('https://api.anthropic.com/v1/messages', async route => {
      req = { headers: route.request().headers(), body: JSON.parse(route.request().postData() || '{}') };
      const out = { kind: 'loan', loanType: 'bank', name: 'Avtokredit', lender: 'Kapitalbank', person: null, dir: null, amount: 30000000, total: null, markupPct: null, ratePct: 24, termMonths: 36, scheme: 'diff', paidMonths: 2, payDay: 20, issued: '2026-08-20', limit: null, used: null, currency: 'UZS', due: null, note: null };
      await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: JSON.stringify(out) }], usage: {} }) });
    });
    await page.goto(APP + '#sozlamalar'); await sleep(120);
    check('settings: no Claude API key row any more', await page.locator('[data-act="aiKeySheet"]').count() === 0 && !/API kaliti/.test(await page.locator('#app').textContent()));
    await X(page, () => localStorage.setItem('xarajat.aiKey', 'sk-ant-test-0123456789abcdefghijklmnop'));
    await page.goto(APP + '#kreditlar'); await sleep(100);
    await page.locator('[data-act="aiOpen"]').first().click();
    await page.locator('.layer textarea[data-k="text"]').fill('Kapitalbankdan avtokredit oldim 30 mln, 24 foiz, 3 yil, differensial, 2 oy toʻlaganman, 20-sanada');
    await page.click('[data-act="aiGo"]'); await page.waitForSelector('[data-act="aiApply"]', { timeout: 8000 });
    check('Claude request: model, version, browser header, JSON schema', !!req && req.body.model === 'claude-opus-5-5' && req.headers['anthropic-version'] === '2026-10-21' && req.headers['anthropic-dangerous-direct-browser-access'] === 'true' && req.headers['x-api-key'].startsWith('sk-ant-') && req.body.output_config.format.type === 'json_schema' && req.body.fallbacks === 'default', req && { model: req.body.model, h: req.headers['anthropic-version'] });
    check('Claude result shown', /Claude/.test(await page.locator('#aiOut .sechead').textContent()) && /Kapitalbank/.test(await page.locator('#aiOut').textContent()));
    await page.click('[data-act="aiApply"]');
    check('form filled from Claude (diff, 24%, 36 months)', await page.locator('.layer button.on[data-s="diff"]').count() === 1 && await page.locator('.layer input[data-k="rate"]').inputValue() === '24' && await page.locator('.layer input[data-k="term"]').inputValue() === '36');
    await page.locator('.layer [data-act="close"]').click();
    // API error → falls back to the offline parser with a visible note
    await page.unroute('https://api.anthropic.com/v1/messages');
    await page.route('https://api.anthropic.com/v1/messages', route => route.fulfill({ status: 401, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } }) }));
    await page.locator('[data-act="aiOpen"]').first().click();
    await page.locator('.layer [data-act="aiEx"]').first().click();
    await page.click('[data-act="aiGo"]'); await page.waitForSelector('#aiOut .box.warn', { timeout: 8000 });
    check('bad key → message + offline result instead', /API kaliti notoʻgʻri/.test(await page.locator('#aiOut').textContent()) && await page.locator('[data-act="aiApply"]').count() === 1);
    await ctx.close();
  }

  /* ---------- 7. Premium: free plan vs owner ---------- */
  {
    const seedOld = page => X(page, () => {
      const X = window.__xarajat, acc = X.state.settings.accounts[0].id;
      const mk = (id, amount, date, note) => X.saveTx({ id, type: 'exp', amount, currency: 'UZS', catId: 'food', accId: acc, date, time: '', note, createdAt: 1 });
      mk('o1', 111000, '2026-09-10', 'Sentabr non'); mk('o2', 222000, '2026-10-10', 'Oktabr non'); mk('o3', 333000, '2026-11-10', 'Noyabr non');
    });
    const free = await fresh(browser);
    let page = free.page;
    await onboard(page); await seedOld(page);
    await page.goto(APP + '#kreditlar'); await sleep(100);
    check('free: AI button carries a Premium chip', /Premium/.test(await page.locator('.aibtn').textContent()));
    await page.locator('[data-act="aiOpen"]').first().click(); await sleep(80);
    check('free: ✦ opens the Premium sheet, not the AI sheet', await page.locator('.layer textarea[data-k="text"]').count() === 0 && /Xarajat Premium/.test(await page.locator('.layer').textContent()) && await page.locator('.layer .btn[aria-disabled="true"]').count() === 1);
    await page.locator('.layer [data-act="close"]').click();
    await page.goto(APP + '#asosiy'); await sleep(100);
    await page.click('[data-act="month"][data-d="-1"]'); await sleep(80);
    check('free: previous month (Oktabr) is open', await page.locator('.lock').count() === 0 && /222 000/.test(await page.locator('#app').textContent()));
    check('free: past month shows only spending (no Eslatmalar / Hisoblar)', /Nimaga sarflandi/.test(await page.locator('#app').textContent()) && !/Eslatmalar|Hisoblar/.test(await page.locator('#app').textContent()));
    await page.click('[data-act="month"][data-d="-1"]'); await sleep(80);
    check('free: two months back (Sentabr) is locked on home', await page.locator('.lock').count() === 1 && !/111 000/.test(await page.locator('#app').textContent()));
    await page.goto(APP + '#tarix'); await sleep(100);
    check('free: Tarix for Sentabr is locked', await page.locator('.lock').count() === 1);
    await page.goto(APP + '#kalendar'); await sleep(100);
    check('free: Kalendar for Sentabr is locked', await page.locator('.lock').count() === 1);
    await page.locator('.lock [data-act="premium"]').click(); await sleep(80);
    check('lock card opens the Premium sheet', /Oldingi oylar/.test(await page.locator('.layer').textContent()));
    await page.locator('.layer [data-act="close"]').click();
    await X(page, () => { window.__xarajat.ui.search = 'non'; window.__xarajat.render(); });
    await page.goto(APP + '#tarix'); await sleep(150);
    const st = await page.locator('#app').textContent();
    check('free: search shows open months and counts the hidden ones', /Oktabr non/.test(st) && /Noyabr non/.test(st) && !/Sentabr non/.test(st) && /Yana 1 ta yozuv oldingi oylarda/.test(st));
    await X(page, () => { window.__xarajat.ui.search = ''; });
    await page.goto(APP + '#sozlamalar'); await sleep(100);
    check('free: settings show the free plan and a Premium button', /Tekin tarif/.test(await page.locator('.profile').textContent()) && await page.locator('#app [data-act="premium"].btn').count() === 1);
    await free.ctx.close();

    const own = await fresh(browser, 'light', OWNER);
    page = own.page;
    await onboard(page, 'Azizbek'); await seedOld(page);
    await page.goto(APP + '#asosiy'); await sleep(100);
    check('owner: avatar shows the initial with the Premium ring and opens settings', (await page.locator('a.avatar').textContent()).trim() === 'A' && await page.locator('a.avatar.pro').count() === 1);
    await page.click('a.avatar'); await sleep(100);
    check('owner: settings profile says Premium, @username', /Premium/.test(await page.locator('.profile').textContent()) && /@azizbektursunovv/.test(await page.locator('.profile').textContent()));
    await page.goto(APP + '#asosiy'); await sleep(80);
    await page.click('[data-act="month"][data-d="-1"]'); await page.click('[data-act="month"][data-d="-1"]'); await sleep(80);
    check('owner: Sentabr is open', await page.locator('.lock').count() === 0 && /111 000/.test(await page.locator('#app').textContent()));
    await page.goto(APP + '#kreditlar'); await sleep(80);
    await page.locator('[data-act="aiOpen"]').first().click(); await sleep(80);
    check('owner: ✦ opens the AI sheet', await page.locator('.layer textarea[data-k="text"]').count() === 1);
    await own.ctx.close();
  }

  /* ---------- 8. debt search, keyboard, avatar, wipe twice, logo ---------- */
  {
    const { ctx, page } = await fresh(browser);
    await onboard(page);
    await X(page, () => { window.addDebt({ person: 'Ali', dir: 'taken', amount: 2300000, date: '2026-11-01' }); window.addDebt({ person: 'Vali', dir: 'given', amount: 500000, date: '2026-11-02' }); window.addDebt({ person: 'Sanjar', dir: 'given', amount: 900000, date: '2026-11-03' }); });
    await page.goto(APP + '#qarzlar'); await sleep(100);
    await page.click('[data-act="toggleDebtSearch"]');
    await page.locator('[data-ui="debtSearch"]').type('vali'); await sleep(300);
    const txt = await page.locator('#app').textContent();
    check('debt search: only the person found, summary hidden', await page.locator('.drow').count() === 1 && /Vali/.test(txt) && !/Sof, faqat odamlar/.test(txt) && /1 ta topildi/.test(txt));
    check('debt search: input keeps focus while typing', await X(page, () => document.activeElement && document.activeElement.dataset.ui === 'debtSearch'));
    await page.keyboard.press('Enter'); await sleep(60);
    check('debt search: Enter closes the keyboard (input blurred)', await X(page, () => !(document.activeElement && document.activeElement.dataset.ui)));
    await page.locator('[data-ui="debtSearch"]').focus();
    await page.setViewportSize({ width: 390, height: 520 }); await sleep(250);
    await X(page, () => document.activeElement.blur());
    await page.setViewportSize({ width: 390, height: 844 }); await sleep(300);
    check('keyboard hidden (height change) does not re-focus the search box', await X(page, () => !(document.activeElement && document.activeElement.dataset.ui)));
    await page.click('[data-act="clearDebtSearch"]'); await sleep(150);
    check('debt search cleared → full page back', await page.locator('.drow').count() === 3 && /Sof, faqat odamlar/.test(await page.locator('#app').textContent()));
    check('favicon is the receipt logo', await X(page, () => /svg/.test((document.querySelector('link[rel=icon]') || {}).href || '')));
    // wipe asks twice; cancelling the first question keeps everything
    await page.goto(APP + '#sozlamalar'); await sleep(100);
    await X(page, () => { window.__tgConfirmAnswer = false; });
    await page.click('[data-act="wipe"]'); await sleep(150);
    check('wipe: “No” to the first question keeps the data', (await X(page, () => window.__xarajat.state.settings && window.__xarajat.state.debts.debts.length)) === 3 && await page.locator('.layer').count() === 0);
    await X(page, () => { window.__tgConfirmAnswer = true; });
    await page.click('[data-act="wipe"]'); await sleep(150);
    check('wipe: after the first “Yes” a second, typed confirmation appears', await page.locator('.layer input[data-k="v"]').count() === 1);
    await page.locator('.layer [data-act="dlgNo"]').click(); await sleep(80);
    check('wipe: cancelling the second question keeps the data', (await X(page, () => window.__xarajat.state.debts.debts.length)) === 3);
    await ctx.close();
  }

  /* ---------- 9. languages + light theme by default ---------- */
  {
    const { ctx, page } = await fresh(browser, 'dark');
    check('opens in the light (day) theme even when Telegram is dark', (await X(page, () => document.documentElement.dataset.theme)) === 'light');
    check('opens in Uzbek', /Dizaynni tanlang/.test(await page.locator('#app').textContent()) && (await X(page, () => document.documentElement.lang)) === 'uz');
    await page.click('[data-act="lang"][data-l="ru"]'); await sleep(100);
    check('design question switches to Russian', /Выберите дизайн/.test(await page.locator('#app').textContent()));
    await page.click('[data-act="dGo"]'); await sleep(100);
    check('intro switches to Russian', /Блокнот прямо в Telegram/.test(await page.locator('#app').textContent()));
    await onboard(page);
    const ht = await page.locator('#app').textContent();
    check('home in Russian: month, headings, dates', /Ноябрь/.test(ht) && /17 ноября, вторник/.test(ht) && !/Oylik byudjet|Eslatmalar|Hisoblar/.test(ht), ht.slice(0, 120));
    check('tab bar in Russian', /Главная/.test(await page.locator('#tabbar').textContent()));
    await page.goto(APP + '#sozlamalar'); await sleep(100);
    await page.click('[data-act="langSheet"]'); await page.locator('.layer [data-act="lang"][data-l="uz-Cyrl"]').click(); await sleep(120);
    check('settings → Ўзбекча: Cyrillic everywhere', /Созламалар/.test(await page.locator('#app').textContent()) && /Асосий/.test(await page.locator('#tabbar').textContent()));
    check('language is saved in settings (synced)', (await X(page, () => window.__xarajat.state.settings.lang)) === 'uz-Cyrl');
    await page.evaluate(() => { window.__tgConfirmAnswer = true; });
    await page.click('[data-act="wipe"]'); await sleep(150);
    check('typed wipe word stays Latin in Cyrillic mode', /OʻCHIRISH/.test(await page.locator('.layer').textContent()));
    await page.locator('.layer [data-act="dlgNo"]').click(); await sleep(60);
    await page.click('[data-act="langSheet"]'); await page.locator('.layer [data-act="lang"][data-l="uz"]').click(); await sleep(120);
    check('back to Uzbek Latin', /Sozlamalar/.test(await page.locator('#app').textContent()));
    await ctx.close();
  }

  /* ---------- 10. server features against a fake Worker ---------- */
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await installTelegram(ctx, { scheme: 'light', username: 'tester' });
    await ctx.addInitScript(() => { window.__XARAJAT_API = 'https://api.test'; });
    const srv = { until: null, gifts: [], invoices: [], shares: [], shareStatus: 'pending', reminders: [], drafts: [], parse: [] };
    await ctx.route('https://api.test/**', async route => {
      const u = new URL(route.request().url()), body = route.request().postData() ? JSON.parse(route.request().postData()) : null;
      const hdr = route.request().headers()['x-init-data'];
      const ok = o => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(Object.assign({ ok: true }, o)) });
      if (!hdr) return route.fulfill({ status: 401, body: '{"ok":false,"error":"auth"}' });
      if (u.pathname === '/api/me') return ok({ user: { id: 777, first_name: 'Sardor', username: 'tester' }, premium: { active: !!srv.until, until: srv.until, owner: false }, bot: { username: 'xarajattt_bot' }, plans: [], reminders: { enabled: false }, gifts: srv.gifts });
      if (u.pathname === '/api/invoice') { srv.invoices.push(body); if (body.gift) srv.gifts.unshift({ code: 'GIFT' + srv.gifts.length, months: body.plan === 'y1' ? 12 : body.plan === 'm6' ? 6 : 1, note: body.note, redeemed: false, to_name: null, link: 'https://t.me/xarajattt_bot?start=gift_GIFT' + srv.gifts.length, created_at: '2026-11-17T10:0' + srv.gifts.length + ':00Z' }); else srv.until = '2027-05-17'; return ok({ link: 'https://t.me/$inv' + srv.invoices.length, order: 'o' + srv.invoices.length }); }
      if (u.pathname === '/api/debt-share') { srv.shares.push(body); if (srv.swapDebts) { srv.swapDebts = false; await page.evaluate(() => { const x = window.__xarajat; x.state.debts = JSON.parse(JSON.stringify(x.state.debts)); }); } return ok({ token: 'TOK1', link: 'https://t.me/xarajattt_bot?start=debt_TOK1' }); }
      if (u.pathname === '/api/debt-shares') { srv.shareReads = (srv.shareReads || 0) + 1; } // counted for the refresh checks
      if (u.pathname === '/api/debt-shares') return ok({ mine: (srv.shares.length ? [{ token: 'TOK1', status: srv.shareStatus, other_name: 'Ali', amount: 2000000, currency: 'UZS', dir: 'given', person: 'Ali', date: '2026-11-05', created_at: '2026-11-18T10:00:00Z' }] : []).concat(srv.extraMine || []), toMe: [{ token: 'TM1', owner_name: 'Jasur', amount: 700000, currency: 'UZS', dir: 'given', date: '2026-11-10', due: null, note: null, status: 'accepted' }] });
      if (u.pathname === '/api/reminders') { srv.reminders.push(body); return ok({ enabled: body.enabled, count: body.items.length }); }
      if (u.pathname === '/api/draft') return ok({ draft: { id: u.searchParams.get('id'), kind: 'tx', data: { type: 'exp', amount: 45000, currency: 'UZS', date: '2026-11-17', note: 'Korzinka', catHint: 'food', accHint: 'Karta' }, text: 'Humo: Pokupka 45 000', created_at: '' } });
      if (u.pathname === '/api/draft/done') { srv.drafts.push(body.id); return ok({}); }
      if (u.pathname === '/api/parse') { srv.parse.push(body.text); return ok({ kind: 'loan', data: { loanType: 'bank', lender: 'Hamkorbank', amount: 20000000, ratePct: 22, termMonths: 24, payDay: 5 } }); }
      return route.fulfill({ status: 404, body: '{"ok":false}' });
    });
    const page = await ctx.newPage(); page.setDefaultTimeout(5000);
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    await page.goto(APP); await sleep(300);
    await page.evaluate(async d => { await window.__xarajat.reset(); window.__xarajat.setToday(d); }, TODAY);
    await onboard(page); await sleep(300);
    // buy Premium
    await page.goto(APP + '#sozlamalar'); await sleep(150);
    check('non-owner: no admin "Premium berish" button', await page.locator('[data-act="adminGrant"]').count() === 0);
    await page.locator('#app .btn[data-act="premium"]').click(); await sleep(100);
    check('premium sheet shows 3 plans: 100 / 350 / 500 ⭐', await page.locator('.layer .plan').count() === 3 && /100/.test(await page.locator('.layer .plan').nth(0).textContent()) && /350/.test(await page.locator('.layer .plan').nth(1).textContent()) && /500/.test(await page.locator('.layer .plan').nth(2).textContent()));
    check('yearly plan preselected and marked best value', /500 ⭐/.test(await page.locator('.layer [data-act="premBuy"]').textContent()) && /eng foydali/.test(await page.locator('.layer .plan').nth(2).textContent()));
    await page.locator('.layer .plan').nth(1).click();
    await page.locator('.layer [data-act="premBuy"]').click(); await sleep(400);
    check('invoice requested for the 6-month plan, opened in Telegram', srv.invoices.length === 1 && srv.invoices[0].plan === 'm6' && !srv.invoices[0].gift && (await X(page, () => window.Telegram.WebApp && true)));
    check('after payment Premium is on (avatar ring, toast)', await page.locator('a.avatar.pro').count() + await page.locator('.profile .avatar.pro').count() >= 1 && /Premium faollashdi/.test(await page.locator('.toast').textContent()));
    check('Premium end date is cached for offline starts', (await X(page, () => JSON.parse(localStorage.getItem('xarajat.ui')).prem)) === '2027-05-17');
    // gift
    await page.locator('#app [data-act="gift"]').click(); await sleep(100);
    await page.locator('.layer [data-act="giftPlan"][data-p="y1"]').click();
    await page.locator('.layer textarea[data-k="note"]').fill('Tugʻilgan kuning bilan!');
    check('gift receipt shows the wish live', /Tugʻilgan kuning bilan!/.test(await page.locator('#gcNote').textContent()) && /1 yil/.test(await page.locator('.giftcard').textContent()));
    await page.locator('.layer [data-act="giftBuy"]').click(); await sleep(500);
    check('gift invoice: yearly, gift flag, wish', srv.invoices[1] && srv.invoices[1].plan === 'y1' && srv.invoices[1].gift === true && srv.invoices[1].note === 'Tugʻilgan kuning bilan!');
    check('gift ready screen', /Sovgʻa tayyor/.test(await page.locator('.layer').textContent()));
    await page.locator('.layer [data-act="giftSend"]').click(); await sleep(80);
    const links = await X(page, () => window.__tgLinks || []);
    check('share link carries the gift code', links.some(l => l.startsWith('https://t.me/share/url') && decodeURIComponent(l).includes('start=gift_GIFT')));
    await page.locator('.layer [data-act="close"]').click();
    // shared debt
    await X(page, () => { window.addDebt({ person: 'Ali', dir: 'given', amount: 2000000, date: '2026-11-05' }); window.__xarajat.render(); });
    const pid = await X(page, () => window.__xarajat.state.debts.people.find(p => p.name === 'Ali').id);
    await page.goto(APP + '#qarz-' + pid); await sleep(150);
    srv.swapDebts = true; // a cloud sync replaces the notebook while the app waits for the server
    await page.locator('[data-act="debtShare"]').click(); await sleep(300);
    check('link saved into the current record even if a sync replaced the notebook meanwhile', (await X(page, () => (window.__xarajat.state.debts.debts.find(x => x.amount === 2000000) || {}).share)) === 'TOK1');
    check('debt sent for confirmation: amount and direction', srv.shares.length === 1 && srv.shares[0].amount === 2000000 && srv.shares[0].dir === 'given' && srv.shares[0].person === 'Ali');
    check('share link opens Telegram share with the debt token', (await X(page, () => window.__tgLinks)).some(l => decodeURIComponent(l).includes('start=debt_TOK1')));
    await sleep(4000); // the app looks once by itself 4 s after sending
    check('after sending: waiting for the answer', /javob kutilmoqda/.test(await page.locator('.sharebox').textContent()) && await X(page, () => sharesWaiting()));
    // Ali confirms in the bot while the app sits minimized in Telegram; coming back must show it (a real user's report)
    srv.shareStatus = 'accepted';
    let reads = srv.shareReads;
    await X(page, () => window.Telegram.WebApp._fire('activated')); await sleep(200);
    check('back within 3 s of the last look: no extra request', srv.shareReads === reads && /javob kutilmoqda/.test(await page.locator('.sharebox').textContent()));
    await sleep(3000);
    await X(page, () => window.Telegram.WebApp._fire('activated')); await sleep(300);
    check('back from minimized (activated): person page shows the other side confirmed', /tasdiqladi/.test(await page.locator('.sharebox').textContent()) && srv.shareReads === reads + 1);
    check('nothing awaited any more: no polling', !(await X(page, () => sharesWaiting())));
    // the tab/page becomes visible again (other Telegram clients)
    srv.shareStatus = 'rejected'; await sleep(3100);
    await X(page, () => document.dispatchEvent(new Event('visibilitychange'))); await sleep(300);
    check('back to visible: answer refreshed (rad etdi)', /rad etdi/.test(await page.locator('.sharebox').textContent()));
    srv.shareStatus = 'accepted'; await X(page, () => sharesRefresh()); await sleep(200);
    check('person page shows the other side confirmed', /tasdiqladi/.test(await page.locator('.sharebox').textContent()));
    // “Qayta yuborish”: the link names the bot; if the server could not tell the bot's name, no broken t.me/?start=… link goes out
    await X(page, () => { window.__tgLinks = []; });
    await page.locator('[data-act="debtShare"]').click(); await sleep(300);
    let resent = (await X(page, () => window.__tgLinks || [])).map(l => decodeURIComponent(l));
    check('re-send: same token, link names the bot', resent.length === 1 && resent[0].includes('t.me/xarajattt_bot?start=debt_TOK1') && srv.shares.length === 1, resent);
    await X(page, () => { window.__meKeep = ME; ME = Object.assign({}, ME, { bot: { username: null } }); window.__tgLinks = []; });
    await page.locator('[data-act="debtShare"]').click(); await sleep(300);
    resent = await X(page, () => window.__tgLinks || []);
    check('re-send without the bot name: nothing broken is sent', resent.length === 0, resent);
    await X(page, () => { ME = window.__meKeep; });
    // two links for one debt (a real user's report: the bot said “confirmed”, the app kept “waiting”):
    // the debt's own link waits, an earlier link for the same debt (person, direction, date, currency) was confirmed
    const shareTxt = async () => (await page.locator('.sharebox').textContent()).replace(/\s+/g, ' ');
    const OLD = { token: 'OLD1', status: 'accepted', other_name: 'Ali', amount: 2000000, currency: 'UZS', dir: 'given', person: 'Ali', date: '2026-11-05', created_at: '2026-11-05T10:00:00Z', responded_at: '2026-11-05T11:00:00Z' };
    srv.shareStatus = 'pending'; srv.extraMine = [OLD];
    await X(page, () => sharesRefresh()); await sleep(200);
    check('two links, the earlier one confirmed: shows “tasdiqladi”, nothing to poll', /tasdiqladi/.test(await shareTxt()) && !(await X(page, () => sharesWaiting())), await shareTxt());
    // an answer for a different debt (another date) does not count
    srv.extraMine = [Object.assign({}, OLD, { date: '2026-10-01' })];
    await X(page, () => sharesRefresh()); await sleep(200);
    check('a confirmation of another debt (other date) does not count', /javob kutilmoqda/.test(await shareTxt()) && await X(page, () => sharesWaiting()), await shareTxt());
    // the notebook lost the link (another device saved over it): sending again reuses the server's link, no second one
    srv.extraMine = [];
    await X(page, () => { const d = window.__xarajat.state.debts.debts.find(x => x.amount === 2000000); delete d.share; window.__tgLinks = []; window.__xarajat.render(); });
    let posts = srv.shares.length;
    check('lost link: the button still says “Qayta yuborish”', /Qayta yuborish/.test(await shareTxt()));
    await page.locator('[data-act="debtShare"]').click(); await sleep(300);
    resent = (await X(page, () => window.__tgLinks || [])).map(l => decodeURIComponent(l));
    check('lost link: re-send uses the existing link, no new one', srv.shares.length === posts && resent.length === 1 && resent[0].includes('start=debt_TOK1') && (await X(page, () => window.__xarajat.state.debts.debts.find(x => x.amount === 2000000).share)) === 'TOK1', resent);
    // after a refusal a new link is made (the bot answers an old one “already answered”)
    srv.shareStatus = 'rejected'; await X(page, () => sharesRefresh()); await sleep(200);
    await page.locator('[data-act="debtShare"]').click(); await sleep(300);
    check('after “rad etdi”: sending again makes a new link', srv.shares.length === posts + 1);
    srv.shareStatus = 'accepted'; srv.extraMine = []; await X(page, () => sharesRefresh()); await sleep(4000);
    await page.goto(APP + '#qarzlar'); await sleep(150);
    check('debts sent to me appear', /Sizga yuborilgan/.test(await page.locator('#app').textContent()) && /Jasur/.test(await page.locator('#app').textContent()));
    await page.locator('[data-act="shareImport"]').click(); await sleep(150);
    check('import adds it to my notebook as money I owe', (await X(page, () => { const d = window.__xarajat.state.debts.debts.find(x => x.amount === 700000); return d && d.dir; })) === 'taken' && !/Sizga yuborilgan/.test(await page.locator('#app').textContent()));
    // reminders
    await X(page, () => window.addLoan({ id: 'lr', type: 'bank', scheme: 'annuity', name: 'Mashina', lender: 'X', principal: 10000000, rate: 20, term: 12, issued: '2026-10-25', payDay: 25, firstDue: '2026-11-25', status: 'active' }));
    await page.goto(APP + '#sozlamalar'); await sleep(150);
    await page.locator('[data-act="remToggle"]').click(); await sleep(300);
    const rem = srv.reminders[srv.reminders.length - 1];
    check('bot reminders: enabled with upcoming loan payment', !!rem && rem.enabled === true && rem.items.some(i => i.date === '2026-11-25' && /Mashina/.test(i.text)) && (await X(page, () => window.__xarajat.state.settings.botReminders)) === true, rem && rem.items.slice(0, 2));
    // AI through the server
    await page.goto(APP + '#kreditlar'); await sleep(100);
    await page.locator('[data-act="aiOpen"]').first().click();
    await page.locator('.layer textarea[data-k="text"]').fill('Hamkorbankdan 20 mln');
    await page.click('[data-act="aiGo"]'); await page.waitForSelector('[data-act="aiApply"]');
    check('premium AI uses the server', srv.parse.length === 1 && /Hamkorbank/.test(await page.locator('#aiOut').textContent()));
    await page.locator('.layer [data-act="close"]').click();
    // a draft from the bot
    await page.goto(APP.replace('index.html', 'index.html?draft=D1')); await sleep(1300);
    check('draft from the bot opens a filled expense form', await page.locator('#afAmt').count() === 1 && /45 000/.test(await page.locator('#afAmt').textContent()) && srv.drafts.includes('D1'));
    await ctx.close();
  }

  /* ---------- 11. server not deployed yet (answers “Hello World!”) ---------- */
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await installTelegram(ctx, { scheme: 'light', username: 'tester' });
    await ctx.addInitScript(() => { window.__XARAJAT_API = 'https://down.test'; });
    let hits = 0;
    await ctx.route('https://down.test/**', r => { hits++; return r.fulfill({ status: 200, contentType: 'text/plain', body: 'Hello World!' }); });
    const page = await ctx.newPage(); page.setDefaultTimeout(5000);
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    await page.goto(APP); await sleep(300);
    await page.evaluate(async d => { await window.__xarajat.reset(); window.__xarajat.setToday(d); }, TODAY);
    await onboard(page); await sleep(300);
    await page.goto(APP + '#sozlamalar'); await sleep(150);
    await page.locator('#app .btn[data-act="premium"]').click(); await sleep(100);
    const b = page.locator('.layer [data-act="premBuy"]');
    check('server down: buy button stays “Tez orada” and disabled', hits > 0 && /Tez orada/.test(await b.textContent()) && (await b.getAttribute('aria-disabled')) === 'true');
    await page.locator('.layer [data-act="close"]').click();
    await page.locator('[data-act="remToggle"]').click(); await sleep(150);
    const bodyTxt = await page.evaluate(() => [...document.querySelectorAll('.layer, .toast')].map(e => e.innerText).join(' | '));
    check('server down: reminders toggle explains instead of failing', /Premium/.test(bodyTxt) && !/Server javob bermadi/.test(bodyTxt), (bodyTxt.match(/.{0,60}Server javob bermadi.{0,20}/) || [''])[0] + ' | layers=' + await page.locator('.layer').count());
    await ctx.close();
  }

  /* ---------- 12. owner: free Premium for other people ---------- */
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await installTelegram(ctx, { scheme: 'light', username: 'azizbektursunovv' });
    await ctx.addInitScript(() => { window.__XARAJAT_API = 'https://api.test'; });
    const srv = { grants: [], gifts: [] };
    await ctx.route('https://api.test/**', async route => {
      const u = new URL(route.request().url()), body = route.request().postData() ? JSON.parse(route.request().postData()) : null;
      const reply = (status, o) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(o) });
      if (u.pathname === '/api/me') return reply(200, { ok: true, user: { id: 1, first_name: 'Azizbek', username: 'azizbektursunovv' }, premium: { active: true, until: null, owner: true }, bot: { username: 'xarajattt_bot' }, plans: [], reminders: { enabled: false }, gifts: [] });
      if (u.pathname === '/api/admin/premium') {
        srv.grants.push(body);
        if (body.user === '@nobody') return reply(404, { ok: false, error: 'user_404', message: 'Bunday foydalanuvchi topilmadi.' });
        return reply(200, { ok: true, user: { id: 5, name: '@ali' }, months: body.months, until: '2027-05-18' });
      }
      if (u.pathname === '/api/admin/gift') { srv.gifts.push(body); return reply(200, { ok: true, code: 'FREE1', months: body.months, link: 'https://t.me/xarajattt_bot?start=gift_FREE1' }); }
      if (u.pathname === '/api/debt-shares') return reply(200, { ok: true, mine: [], toMe: [] });
      return reply(404, { ok: false });
    });
    const page = await ctx.newPage(); page.setDefaultTimeout(5000);
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    await page.goto(APP); await sleep(300);
    await page.evaluate(async d => { await window.__xarajat.reset(); window.__xarajat.setToday(d); }, TODAY);
    await onboard(page); await sleep(400);
    await page.goto(APP + '#sozlamalar'); await sleep(200);
    check('owner sees the admin "Premium berish" button', await page.locator('#app [data-act="adminGrant"]').count() === 1);
    await page.locator('#app [data-act="adminGrant"]').click(); await sleep(150);
    await page.locator('.layer input[data-k="who"]').fill('@nobody');
    await page.locator('.layer [data-act="agGo"]').click(); await sleep(300);
    check('admin grant to an unknown person: the server message, no success screen', /topilmadi/.test(await page.locator('.toast').last().textContent()) && !/berildi/.test(await page.locator('.layer').textContent()));
    await page.locator('.layer input[data-k="who"]').fill('@ali');
    await page.locator('.layer [data-act="agMonths"][data-n="6"]').click();
    await page.locator('.layer [data-act="agGo"]').click(); await sleep(300);
    const g = srv.grants[srv.grants.length - 1];
    check('admin grant sent: the person and 6 months', !!g && g.user === '@ali' && g.months === 6, JSON.stringify(g));
    const done = await page.locator('.layer').textContent();
    check('admin grant done: name, period, end date', /@ali/.test(done) && /6 oy/.test(done) && /berildi/.test(done), done.slice(0, 200));
    await page.locator('.layer [data-act="agMode"][data-m="link"]').click();
    await page.locator('.layer [data-act="agMonths"][data-n="12"]').click();
    await page.locator('.layer [data-act="agGo"]').click(); await sleep(300);
    check('admin free gift link: 12 months, link shown', srv.gifts.length === 1 && srv.gifts[0].months === 12 && /start=gift_FREE1/.test(await page.locator('#agLink').textContent()));
    await page.locator('.layer [data-act="agShare"]').click(); await sleep(80);
    check('admin free gift link shared through Telegram', (await X(page, () => window.__tgLinks || [])).some(l => decodeURIComponent(l).includes('start=gift_FREE1')));
    await ctx.close();
  }

  check('no page errors', errors.length === 0, errors.join(' | '));
  await browser.close();
  console.log(fails.length ? `\n${fails.length} FAILED` : '\nALL PASSED');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
