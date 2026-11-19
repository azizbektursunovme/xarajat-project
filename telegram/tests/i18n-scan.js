// Visit every screen in a language and list text that stayed Uzbek. node -r win-shim.js i18n-scan.js <index.html> <lang> [shotsDir]
const path = require('path'), fs = require('fs');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const APPFILE = process.argv[2], LANG = process.argv[3] || 'ru', SHOTS = process.argv[4];
const { installTelegram } = require(path.join(path.dirname(APPFILE), 'tests', 'mock-tg.js'));
const APP = 'file://' + path.resolve(APPFILE);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const USER = /^(Naqd|Humo|Karta|Dollar|Sardor|Ali|Vali|Avtokredit|Kapitalbank|Texnomart|Uzum|Uzum Nasiya|Nasiya telefon|Humo karta|Non|Taksi|Internet|Maosh|Bozor|TBC bank|Bank krediti|Telegram|Premium|Xarajat|Xarajat Premium|AI|USD|UZS|JSON|CSV|PIN|Stars|Claude|SMS|OʻCHIRISH|@\w+|Oʻz|Ўз|Ру|Oʻzbekcha|Ўзбекча|Русский|Lotin|Кирилл|Rus tili)$/;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await installTelegram(ctx, { scheme: 'light', username: 'azizbektursunovv' });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(APP); await sleep(300);
  await p.evaluate(async () => { await window.__xarajat.reset(); window.__xarajat.setToday('2026-11-17'); });
  const left = new Map();
  let shotN = 0;
  const scan = async (where) => {
    await sleep(120);
    const found = await p.evaluate(() => {
      const out = [];
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) {
        const n = w.currentNode, t = n.nodeValue.trim();
        if (!t || !/[A-Za-zʻ]{2}/.test(t)) continue;
        let skip = false;
        for (let e = n.parentElement; e; e = e.parentElement) { if (/^(SCRIPT|STYLE|TEXTAREA)$/.test(e.nodeName) || e.getAttribute('translate') === 'no') { skip = true; break; } }
        if (!skip) out.push(t);
      }
      document.querySelectorAll('[placeholder],[aria-label]').forEach(e => { ['placeholder', 'aria-label'].forEach(a => { const v = e.getAttribute(a); if (v && /[A-Za-zʻ]{2}/.test(v)) out.push('@' + a + ': ' + v); }); });
      return out;
    });
    for (const t of found) { const k = t.replace(/^@[a-z-]+: /, ''); if (USER.test(k) || /^[A-Z][a-z]+ ?\d*$/.test(k) && USER.test(k)) continue; if (!left.has(t)) left.set(t, where); }
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: `${SHOTS}/${String(++shotN).padStart(2, '0')}-${where.replace(/[^a-z0-9]+/gi, '_')}.png` }); }
  };
  const close = async () => { const c = p.locator('.layer [data-act="close"]'); if (await c.count()) await c.last().click(); else await p.keyboard.press('Escape'); await sleep(80); };
  // intro + onboarding in the chosen language
  await p.click(`[data-act="lang"][data-l="${LANG}"]`); await sleep(150);
  await scan('design'); await p.click('[data-act="dPick"][data-d="zamonaviy"]'); await scan('design-z'); await p.click('[data-act="dPick"][data-d="daftar"]'); await p.click('[data-act="dGo"]');
  await scan('intro');
  await p.click('[data-act="obStart"]'); await scan('name');
  await p.locator('[data-ob="uname"]').fill('Sardor'); await p.click('[data-act="obName"]'); await scan('accounts');
  await p.locator('[data-ob="start"]').nth(0).fill('1250000'); await p.click('[data-act="obNext"]'); await scan('budget');
  await p.locator('[data-ob="budget"]').fill('9000000'); await p.click('[data-act="obFinish"]'); await sleep(200);
  await p.evaluate(() => {
    const X = window.__xarajat, s = X.state.settings, a = s.accounts[0].id, k = s.accounts[1].id;
    const mk = (id, type, amount, cat, note, date) => X.saveTx({ id, type, amount, currency: 'UZS', catId: cat, accId: a, date, time: '', note, createdAt: 1 });
    mk('t1', 'exp', 45000, 'food', 'Non', '2026-11-17'); mk('t2', 'inc', 4500000, 'salary', 'Maosh', '2026-11-16'); mk('t3', 'exp', 120000, 'transport', 'Taksi', '2026-11-12'); mk('t4', 'exp', 70000, 'cafe', '', '2026-10-12'); mk('t5', 'exp', 50000, 'food', 'Bozor', '2026-09-03');
    X.saveTx({ id: 't6', type: 'tr', amount: 300000, currency: 'UZS', accId: a, toAccId: k, date: '2026-11-15', time: '', note: '', createdAt: 2 });
    s.cats.find(c => c.id === 'food').limit = 30000;
    s.recurring.push({ id: 'rx', type: 'exp', amount: 300000, currency: 'UZS', catId: 'comm', accId: a, start: '2026-10-05', freq: 'monthly', note: 'Internet' });
    window.addDebt({ person: 'Ali', dir: 'taken', amount: 2300000, date: '2026-11-01', due: '2026-11-10' });
    window.addDebt({ person: 'Vali', dir: 'given', amount: 500000, date: '2026-11-02', due: '2026-12-01', affectsBalance: true, accId: a });
    window.addLoan({ id: 'la', type: 'bank', scheme: 'annuity', name: 'Avtokredit', lender: 'Kapitalbank', principal: 30000000, rate: 24, term: 36, issued: '2025-08-20', payDay: 20, firstDue: '2025-09-20', status: 'active' }, 14);
    window.addLoan({ id: 'ln', type: 'installment', scheme: 'flat', name: 'Nasiya telefon', lender: 'Texnomart', principal: 6000000, total: 7560000, term: 12, issued: '2026-06-10', payDay: 10, firstDue: '2026-07-10', status: 'active' }, 3);
    window.addLoan({ id: 'lc', type: 'card', name: 'Humo karta', lender: 'Humo', limit: 10000000, used: 3400000, minPct: 10, payDay: 20, status: 'active' });
    X.materializeRecurring(); X.render();
  });
  const pid = await p.evaluate(() => window.__xarajat.state.debts.people.find(x => x.name === 'Ali').id);
  for (const h of ['asosiy', 'tarix', 'kalendar', 'qarzlar', 'qarz-' + pid, 'kreditlar', 'kredit-la', 'kredit-ln', 'kredit-lc', 'sozlamalar']) { await p.goto(APP + '#' + h); await scan(h); await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await scan(h + '-bottom'); }
  await p.goto(APP + '#asosiy'); await p.click('[data-act="month"][data-d="-1"]'); await scan('home-past');
  // sheets
  const sheet = async (where, open) => { try { await open(); await scan(where); } catch (e) { left.set('!! could not open ' + where + ': ' + e.message.split('\n')[0], where); } await close(); };
  await p.goto(APP + '#asosiy'); await sleep(100);
  await sheet('add', () => p.click('.fab'));
  await sheet('budget', () => p.click('[data-act="setBudget"]'));
  await p.goto(APP + '#tarix'); await sheet('filters', () => p.click('[data-act="filters"]'));
  await p.goto(APP + '#qarzlar'); await sheet('debt-form', () => p.click('[data-act="addDebt"]'));
  await sheet('ai', () => p.locator('[data-act="aiOpen"]').first().click());
  await p.goto(APP + '#qarz-' + pid); await sheet('debt-pay', () => p.click('[data-act="debtPay"]'));
  await sheet('forgive', () => p.click('[data-act="forgive"]'));
  await p.goto(APP + '#kreditlar'); await sheet('loan-form', () => p.click('[data-act="addLoan"]'));
  await p.goto(APP + '#kredit-la'); await sheet('scheme', () => p.click('[data-act="schemeInfo"]'));
  await sheet('loan-pay', () => p.click('[data-act="loanPay"]'));
  await sheet('early', () => p.click('[data-act="loanEarly"]'));
  await p.evaluate(() => { document.querySelectorAll('.toast').forEach(t => t.remove()); window.scrollTo(0, document.body.scrollHeight); });
  await sheet('loan-edit', () => p.click('[data-act="loanEdit"]'));
  await p.goto(APP + '#sozlamalar'); await sheet('premium', () => p.locator('[data-act="premium"]').first().click());
  await sheet('gift', () => p.locator('[data-act="gift"]').first().click());
  await sheet('lang', () => p.click('[data-act="langSheet"]'));
  await sheet('acc', () => p.locator('[data-act="editAcc"]').first().click());
  await sheet('cat', () => p.locator('[data-act="editCat"]').first().click());
  await sheet('rec', () => p.locator('[data-act="editRec"]').first().click());
  await p.evaluate(() => { window.__tgConfirmAnswer = true; });
  await p.click('[data-act="wipe"]'); await sleep(200); await scan('wipe-typed'); await close();
  console.log(`\n${LANG}: ${left.size} untranslated strings`);
  for (const [t, w] of left) console.log(`  [${w}] ${t}`);
  if (errs.length) console.log('PAGE ERRORS', errs);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
