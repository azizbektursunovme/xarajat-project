// Two designs: 1 "Daftar" (paper notebook) and 2 "Zamonaviy" (dark + light).
// First-run question, live preview, onboarding, settings switch, existing users, backups, every screen without errors.
// Run: node tests/design.js
const path = require('path');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const { installTelegram } = require('./mock-tg');
const APP = 'file://' + path.resolve(__dirname, '..', 'index.html');
const fails = [], errors = [];
const check = (n, c, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x !== '' ? '  ' + x : '')); if (!c) fails.push(n); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await installTelegram(ctx, { scheme: 'light' });
  const page = await ctx.newPage(); page.setDefaultTimeout(5000);
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.|ERR_|net::|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  const X = (fn, a) => page.evaluate(fn, a);
  const attr = () => X(() => ({ d: document.documentElement.dataset.design, t: document.documentElement.dataset.theme }));
  await page.goto(APP); await sleep(300);
  await X(() => window.__xarajat.setToday('2026-11-18'));

  /* 1. first run: the question comes first, Daftar is preselected */
  check('first screen asks for the design (2 options + continue)', await page.locator('[data-act="dPick"]').count() === 2 && await page.locator('[data-act="dGo"]').count() === 1 && await page.locator('[data-act="obStart"]').count() === 0);
  let a = await attr();
  check('Daftar is preselected and shown', a.d === 'daftar' && await page.locator('.dopt.on[data-d="daftar"]').count() === 1, JSON.stringify(a));
  check('no tab bar on the question screen', await page.locator('#tabbar nav').count() === 0);

  /* 2. live preview */
  await page.click('[data-act="dPick"][data-d="zamonaviy"]');
  a = await attr();
  check('picking Zamonaviy previews it at once, dark background by default', a.d === 'zamonaviy' && a.t === 'dark', JSON.stringify(a));
  check('background choice appears for Zamonaviy', await page.locator('[data-act="dTheme"]').count() === 3);
  check('Telegram header follows the dark Zamonaviy background', await X(() => window.__tglog.includes('header #0D1024')));
  await page.click('[data-act="dTheme"][data-t="light"]');
  a = await attr();
  check('light background preview', a.t === 'light' && await X(() => getComputedStyle(document.body).backgroundColor) === 'rgb(243, 244, 250)', JSON.stringify(a));
  await page.click('[data-act="dPick"][data-d="daftar"]');
  a = await attr();
  check('back to Daftar: paper colours again, no background choice', a.d === 'daftar' && a.t === 'light' && await page.locator('[data-act="dTheme"]').count() === 0);
  await page.click('[data-act="dPick"][data-d="zamonaviy"]');
  check('choosing Zamonaviy again starts on dark', (await attr()).t === 'dark');

  /* 3. continue → intro in the chosen design → onboarding saves it */
  await page.click('[data-act="dGo"]');
  check('after the question: the intro, still Zamonaviy', await page.locator('[data-act="obStart"]').count() === 1 && (await attr()).d === 'zamonaviy');
  await page.click('[data-act="obStart"]'); await page.locator('[data-ob="uname"]').fill('Sardor'); await page.click('[data-act="obName"]');
  await page.locator('[data-ob="name"]').nth(0).fill('Naqd'); await page.locator('[data-ob="start"]').nth(0).fill('2000000');
  await page.click('[data-act="obNext"]'); await page.locator('[data-ob="budget"]').fill('9000000'); await page.click('[data-act="obFinish"]'); await sleep(200);
  let st = await X(() => ({ d: window.__xarajat.state.settings.design, t: window.__xarajat.state.settings.theme }));
  check('onboarding stores the design and background in settings (synced)', st.d === 'zamonaviy' && st.t === 'dark', JSON.stringify(st));

  /* 4. Zamonaviy home and every screen */
  await X(() => {
    const x = window.__xarajat, acc = x.state.settings.accounts[0].id;
    x.saveTx({ id: 'z1', type: 'exp', amount: 62000, currency: 'UZS', catId: 'food', accId: acc, date: '2026-11-18', time: '', note: 'Korzinka', createdAt: Date.now() });
    x.saveTx({ id: 'z2', type: 'exp', amount: 1100000, currency: 'UZS', catId: 'home', accId: acc, date: '2026-11-05', time: '', note: '', createdAt: Date.now() });
    x.saveTx({ id: 'z3', type: 'inc', amount: 5000000, currency: 'UZS', catId: 'salary', accId: acc, date: '2026-11-05', time: '', note: 'Maosh', createdAt: Date.now() });
    window.addDebt({ person: 'Jasur', dir: 'given', amount: 300000, date: '2026-11-02' });
    window.addLoan({ id: 'lb', type: 'bank', scheme: 'annuity', name: 'Avtokredit', lender: 'Kapitalbank', principal: 30000000, rate: 24, term: 36, issued: '2025-08-20', payDay: 20, firstDue: '2025-09-20', status: 'active' }, 14);
    location.hash = '#asosiy'; x.render();
  });
  await sleep(150);
  check('home: half-circle gauge with what is left this month', await page.locator('.zgauge svg').count() === 1 && /Oy oxirigacha qoldi/.test(await page.locator('.zgauge').innerText()));
  check('home: today allowance chip and days left', /Bugun mumkin/.test(await page.locator('.zchips').innerText()) && /kun qoldi/.test(await page.locator('.zchips').innerText()));
  check('home: a colour card per spent category', await page.locator('.zcc').count() === 2);
  check('home: no Daftar hero or ruler', await page.locator('.hero-n').count() === 0 && await page.locator('.rule2:visible').count() === 0);
  check('recent records carry a coloured category icon', await page.locator('.receipt .cdot').count() >= 1);
  for (const theme of ['dark', 'light']) {
    await X(t => { window.__xarajat.state.settings.theme = t; window.__xarajat.render(); }, theme);
    const pid = await X(() => window.__xarajat.state.debts.people[0].id);
    for (const h of ['#asosiy', '#tarix', '#kalendar', '#qarzlar', '#qarz-' + pid, '#kreditlar', '#kredit-lb', '#sozlamalar']) {
      await X(h => { location.hash = h; }, h); await sleep(120);
      const bad = await X(() => /Nimadir xato ketdi/.test(document.body.innerText));
      if (bad) check(`${theme} ${h} renders`, false);
    }
    await X(() => { location.hash = '#asosiy'; }); await sleep(100);
    await page.click('.fab'); await sleep(120);
    check(`${theme}: add sheet opens with coloured category icons`, await page.locator('.layer .cats button[style*="--cc"]').count() >= 6);
    await page.keyboard.press('Escape'); await sleep(120);
  }
  check('every screen renders in both backgrounds', !fails.some(f => / renders$/.test(f)));

  /* 5. settings: switch both ways */
  await X(() => { location.hash = '#sozlamalar'; }); await sleep(150);
  check('settings: Dizayn section with both options, current one marked', await page.locator('[data-act="setDesign"]').count() === 2 && await page.locator('.dopt.on[data-d="zamonaviy"]').count() === 1);
  await page.click('[data-act="setDesign"][data-d="daftar"]'); await sleep(150);
  check('switch to Daftar from settings', (await attr()).d === 'daftar' && await X(() => window.__xarajat.state.settings.design) === 'daftar');
  await X(() => { location.hash = '#asosiy'; }); await sleep(150);
  check('Daftar home is back (hero, no gauge)', await page.locator('.hero-n').count() === 1 && await page.locator('.zgauge').count() === 0);
  await X(() => { location.hash = '#sozlamalar'; }); await sleep(150);
  await page.click('[data-act="setDesign"][data-d="zamonaviy"]'); await sleep(150);
  check('and back to Zamonaviy', (await attr()).d === 'zamonaviy' && await X(() => window.__xarajat.state.settings.design) === 'zamonaviy');

  /* 6. a backup without a design keeps the one chosen here */
  await X(async () => {
    const o = JSON.parse(buildBackup()); delete o.settings.design;
    window.__tgConfirmAnswer = true;
    await doImport(JSON.stringify(o));
  });
  await sleep(200);
  check('older backup restored, design kept', await X(() => window.__xarajat.state.settings.design) === 'zamonaviy' && (await attr()).d === 'zamonaviy' && await page.locator('[data-act="dGo"]').count() === 0);

  /* 7. existing user from before this update: asked once, data untouched */
  await X(() => { const x = window.__xarajat; delete x.state.settings.design; localStorage.setItem('xarajat.v1.777', JSON.stringify(x.state)); const u = JSON.parse(localStorage.getItem('xarajat.ui') || '{}'); delete u.design; localStorage.setItem('xarajat.ui', JSON.stringify(u)); });
  await page.reload(); await sleep(400);
  await X(() => window.__xarajat.setToday('2026-11-18'));
  check('existing user without a design is asked once', await page.locator('[data-act="dGo"]').count() === 1 && await X(() => window.__xarajat.state.settings.onboarded && window.__xarajat.allTx().length === 3));
  await page.click('[data-act="dGo"]'); await sleep(200);
  check('keeping Daftar: home shown, data intact, question not asked again', await page.locator('.hero-n').count() === 1 && await X(() => window.__xarajat.state.settings.design === 'daftar' && window.__xarajat.allTx().length === 3));
  await page.reload(); await sleep(400);
  check('after reload: no question', await page.locator('[data-act="dGo"]').count() === 0);

  /* 8. Russian */
  await X(async () => { await window.__xarajat.reset(); localStorage.clear(); });
  await page.reload(); await sleep(400);
  await page.click('[data-act="lang"][data-l="ru"]'); await sleep(150);
  const ru = await page.locator('#app').innerText();
  check('question translated to Russian', /Выберите дизайн/.test(ru) && /Тетрадь/.test(ru) && /Современный/.test(ru), ru.slice(0, 120));
  await page.click('[data-act="dPick"][data-d="zamonaviy"]'); await page.click('[data-act="dGo"]');
  await page.click('[data-act="obStart"]'); await page.locator('[data-ob="uname"]').fill('Sardor'); await page.click('[data-act="obName"]');
  await page.locator('[data-ob="name"]').nth(0).fill('Naqd'); await page.click('[data-act="obNext"]'); await page.locator('[data-ob="budget"]').fill('9000000'); await page.click('[data-act="obFinish"]'); await sleep(250);
  await X(() => window.__xarajat.setToday('2026-11-18'));
  const ruHome = await page.locator('#app').innerText();
  check('Zamonaviy home in Russian', /Сегодня можно/.test(ruHome) && /дн. осталось/.test(ruHome) && /Бюджет 9/.test(ruHome) && !/Bugun mumkin|kun qoldi|Byudjet/.test(ruHome), ruHome.slice(0, 200));

  check('no page errors', errors.length === 0, errors.slice(0, 5).join(' | '));
  await browser.close();
  console.log(fails.length ? `\n${fails.length} FAILED` : '\nALL PASSED');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
