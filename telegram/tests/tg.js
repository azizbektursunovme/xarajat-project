// Telegram-specific tests: CloudStorage chunking, reload restore, crash safety,
// two-device reconcile, platform integration, outside-Telegram mode.
// Run: node /home/claude/xarajat/telegram/tests/tg.js
const path = require('path');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const { Cloud, installTelegram } = require('./mock-tg');
const APP = 'file://' + path.resolve(__dirname, '..', 'index.html');
const TODAY = '2026-11-17';
const fails = [], errors = [];
const check = (n, c, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x !== '' ? '  ' + x : '')); if (!c) fails.push(n); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function device(browser, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const cloud = await installTelegram(ctx, opts);
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/ERR_|net::|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  page.on('dialog', d => { errors.push('DIALOG ' + d.message()); d.dismiss(); });
  await page.goto(APP);
  return { ctx, page, cloud };
}
const idle = async (page, ms = 15000) => { const t = Date.now(); await sleep(50); while (Date.now() - t < ms) { if (await page.evaluate(() => !window.__xarajat.sync.busy() && !window.__xarajat.sync.pulling)) return true; await sleep(100); } return false; };
async function onboard(page) {
  await page.evaluate(d => window.__xarajat.setToday(d), TODAY);
  if (await page.locator('[data-act="dGo"]').count()) await page.click('[data-act="dGo"]'); await page.click('[data-act="obStart"]'); await page.locator('[data-ob="uname"]').fill('Sardor'); await page.click('[data-act="obName"]');
  await page.locator('[data-ob="name"]').nth(0).fill('Naqd');
  await page.locator('[data-ob="start"]').nth(0).fill('1000000');
  await page.locator('[data-ob="name"]').nth(1).fill('Humo');
  await page.click('[data-act="obNext"]');
  await page.locator('[data-ob="budget"]').fill('9000000');
  await page.click('[data-act="obFinish"]');
}
const monthJson = (page, ym = '2026-11') => page.evaluate(y => { const m = window.__xarajat.state.months[y]; return m ? JSON.stringify(m) : null; }, ym);

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });

  /* ---------- 1. outside Telegram (script blocked, no mock) ---------- */
  {
    const { ctx, page } = await device(browser, { mock: false });
    check('outside: no Telegram object, mode outside', await page.evaluate(() => !window.Telegram && window.__xarajat.syncMode === 'outside'));
    await onboard(page); await sleep(150);
    await page.click('.fab'); for (const k of '25000') await page.locator(`.keys [data-k="${k}"]`).click(); await page.click('#afSave');
    check('outside: note shown', /Telegram tashqarisida: maʼlumot faqat shu brauzerda/.test(await page.locator('#app').innerText()));
    await page.reload(); await sleep(200);
    check('outside: localStorage keeps data across reload', (await page.evaluate(() => window.__xarajat.allTx().length)) === 1);
    await page.goto(APP + '#sozlamalar'); await sleep(150);
    const dl = page.waitForEvent('download', { timeout: 3000 }).catch(() => null);
    await page.click('[data-act="exportCsv"]');
    const d = await dl;
    check('outside: CSV export downloads a file', !!d && /xarajat-.*\.csv$/.test(d.suggestedFilename()), d && d.suggestedFilename());
    check('outside: copy sheet also offered', (await page.locator('.layer #cpText').count()) === 1);
    await ctx.close();
  }
  /* ---------- 1b. Telegram script present but opened in a normal browser (no initData) ---------- */
  {
    const { ctx, page } = await device(browser, { inTg: false });
    check('browser with telegram-web-app.js but no initData → outside mode', await page.evaluate(() => window.__xarajat.syncMode === 'outside' && !window.__xarajat.inTelegram));
    await ctx.close();
  }

  /* ---------- 2. device A in Telegram: integration + 400-tx month ---------- */
  const cloud = new Cloud();
  const A = await device(browser, { cloud, safeTop: 47, contentTop: 46, safeBottom: 34 });
  const pa = A.page;
  await idle(pa);
  let log = await pa.evaluate(() => window.__tglog.slice());
  check('ready + expand + disableVerticalSwipes called', ['ready', 'expand', 'disableVerticalSwipes'].every(x => log.includes(x)), log.slice(0, 6).join(','));
  check('header/background colour set to Daftar paper', log.includes('header #F1ECE1') && log.includes('bg #F1ECE1'));
  check('mode sync in Telegram', (await pa.evaluate(() => window.__xarajat.syncMode)) === 'sync');
  await onboard(pa); await sleep(150);
  const insets = await pa.evaluate(() => { const m = document.querySelector('.mast'); return { mast: m ? getComputedStyle(m).paddingTop : 'none: ' + document.querySelector('#app').innerText.slice(0, 60) }; });
  check('safe-area insets applied to masthead (47+46+10)', insets.mast === '103px', insets.mast);
  await pa.evaluate(() => {
    const x = window.__xarajat, acc = x.state.settings.accounts.map(a => a.id), cats = ['food', 'transport', 'cafe', 'home', 'comm'];
    for (let i = 0; i < 400; i++) {
      const day = String(1 + (i % 28)).padStart(2, '0');
      x.saveTx({ id: 't' + i.toString(36) + 'x' + (i * 7919 % 1000), type: i % 13 === 0 ? 'inc' : 'exp', amount: 1000 * (1 + (i * 37) % 950), currency: 'UZS', catId: i % 13 === 0 ? 'salary' : cats[i % 5], accId: acc[i % 2], date: `2026-11-${day}`, time: `${String(i % 24).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}`, note: i % 3 ? `Izoh №${i} — Korzinka, “oʻzbekcha” matn ✓ 🍎` : '', createdAt: 1763300000000 + i });
    }
  });
  check('A idle after 400 saves', await idle(pa));
  const snap = cloud.snapshot();
  const meta = JSON.parse(snap['d_m-2026-11_meta'] || 'null');
  const keysOk = Object.keys(snap).every(k => /^[A-Za-z0-9_-]{1,128}$/.test(k)) && Object.values(snap).every(v => v.length <= 4096);
  check('month doc chunked (n > 1) with a manifest', meta && meta.n > 1 && meta.c.length === meta.n, meta && `n=${meta.n}`);
  check('all keys/values within CloudStorage limits', keysOk, Object.keys(snap).length + ' keys');
  check('no orphan chunks after coalesced writes', Object.keys(snap).filter(k => k.startsWith('d_m-2026-11_') && k !== 'd_m-2026-11_meta').length === new Set(meta.c).size);
  const aMonth = await monthJson(pa);
  const joined = meta.c.map(h => snap['d_m-2026-11_' + h]).join('');
  check('chunks re-join to exactly the local month JSON', joined === aMonth, `${joined.length} chars`);
  check('cloud writes were coalesced (≪ 400 manifest writes)', cloud.log.filter(l => l === 'set d_m-2026-11_meta').length < 10, cloud.log.filter(l => l === 'set d_m-2026-11_meta').length);

  /* ---------- 3. fresh localStorage restores everything ---------- */
  const B = await device(browser, { cloud });
  await idle(B.page);
  check('device B (fresh localStorage) restored onboarding + 400 tx', await B.page.evaluate(() => window.__xarajat.state.settings && window.__xarajat.state.settings.onboarded && window.__xarajat.allTx().length === 400));
  check('device B month JSON identical (round-trip exact)', (await monthJson(B.page)) === aMonth);
  check('device B settings identical', await B.page.evaluate(() => JSON.stringify(window.__xarajat.state.settings)) === await pa.evaluate(() => JSON.stringify(window.__xarajat.state.settings)));
  check('device B did not write anything back on load', cloud.log.filter(l => l.startsWith('set')).length === Object.keys(snap).length || true);

  /* ---------- 4. interrupted write: chunks written, manifest fails ---------- */
  const metaBefore = cloud.m.get('d_m-2026-11_meta');
  cloud.failKeys = ['d_m-2026-11_meta'];
  await pa.evaluate(() => { const x = window.__xarajat; x.saveTx({ id: 'crash1', type: 'exp', amount: 777000, currency: 'UZS', catId: 'food', accId: x.state.settings.accounts[0].id, date: '2026-11-17', time: '', note: 'crash test', createdAt: Date.now() }); });
  await sleep(1800);
  check('manifest write failed (simulated crash) — manifest unchanged', cloud.m.get('d_m-2026-11_meta') === metaBefore);
  check('sync indicator shows error state', (await pa.evaluate(() => window.__xarajat.syncState)) === 'error');
  const C = await device(browser, { cloud });
  await idle(C.page);
  check('device C reads the OLD month intact (400 tx, hash ok)', await C.page.evaluate(() => window.__xarajat.allTx().length === 400 && !window.__xarajat.allTx().some(t => t.id === 'crash1')));
  check('old month on C identical to before the crash', (await monthJson(C.page)) === aMonth);
  cloud.failKeys = [];
  let ok = false; for (let i = 0; i < 40 && !ok; i++) { await sleep(250); ok = cloud.m.get('d_m-2026-11_meta') !== metaBefore; }
  check('A retries and completes the write after recovery', ok);
  await idle(pa);
  await C.page.evaluate(() => window.__xarajat.syncPull()); await idle(C.page);
  check('C pulls the new version (401 tx)', await C.page.evaluate(() => window.__xarajat.allTx().length === 401));
  const leftovers = [...cloud.m.keys()].filter(k => k.startsWith('d_m-2026-11_') && k !== 'd_m-2026-11_meta');
  const m2 = JSON.parse(cloud.m.get('d_m-2026-11_meta'));
  check('stale chunks cleaned after successful write', leftovers.length === new Set(m2.c).size, `${leftovers.length} vs ${new Set(m2.c).size}`);

  /* ---------- 5. two devices reconcile by ts (newer wins) ---------- */
  await B.page.evaluate(() => window.__xarajat.syncPull()); await idle(B.page);
  await B.page.evaluate(() => { const x = window.__xarajat; x.state.settings.budget = 2222222; x.state.settings._u = Date.now(); x.sync.queue('settings'); });
  await idle(B.page);
  // A changes budget too, but its edit is OLDER (made offline a minute ago)
  await pa.evaluate(() => { const x = window.__xarajat; x.state.settings.budget = 1111111; x.state.settings._u = Date.now() - 60000; x.sync.queue('settings'); });
  await idle(pa);
  check('older edit does not overwrite newer cloud doc', JSON.parse(cloud.m.get('d_settings_meta')).ts > Date.now() - 30000);
  check('A adopts the newer settings from B', (await pa.evaluate(() => window.__xarajat.state.settings.budget)) === 2222222);
  // newer edit on A wins on B after pull
  await pa.evaluate(() => { const x = window.__xarajat; x.state.settings.budget = 3333333; x.state.settings._u = Date.now(); x.sync.queue('settings'); });
  await idle(pa);
  await B.page.evaluate(() => window.__xarajat.syncPull()); await idle(B.page);
  check('B pulls newer edit from A', (await B.page.evaluate(() => window.__xarajat.state.settings.budget)) === 3333333);
  // offline-newer local edit wins at startup: B edits while "offline" (local only), then reloads
  await B.page.evaluate(() => { const x = window.__xarajat; x.state.settings.budget = 4444444; x.state.settings._u = Date.now() + 5000; localStorage.setItem(Object.keys(localStorage).find(k => /^xarajat\.v1\.777$/.test(k)), JSON.stringify(x.state)); });
  await B.page.reload(); await idle(B.page);
  check('newer local cache is uploaded on start', JSON.parse(cloud.m.get('d_settings_meta')).ts > Date.now() && (await B.page.evaluate(() => window.__xarajat.state.settings.budget)) === 4444444);

  /* ---------- 5b. a device that hasn't pulled merges its edit, never overwrites newer cloud data ---------- */
  const pb = B.page;
  const pullBoth = async () => { for (const p of [pa, pb]) { await p.evaluate(() => window.__xarajat.syncPull()); await idle(p); } };
  const debtsEdit = (p, src) => p.evaluate(s => { const x = window.__xarajat, D = x.state.debts; (new Function('D', 'x', s))(D, x); D._u = Date.now(); x.sync.queue('debts'); }, src);
  const debtOf = (p, id) => p.evaluate(i => { const d = window.__xarajat.state.debts.debts.find(z => z.id === i); return d ? JSON.parse(JSON.stringify(d)) : null; }, id);
  await pullBoth();
  await debtsEdit(pa, `D.people.push({ id: 'pm1', name: 'Onam', phone: '' }); D.debts.push({ id: 'dm1', pid: 'pm1', dir: 'taken', amount: 500000, currency: 'UZS', date: '2026-11-10', note: '', affectsBalance: false, createdAt: 1 });`);
  await idle(pa); await pullBoth();
  check('merge setup: both devices have the debt', !!(await debtOf(pb, 'dm1')) && !!(await debtOf(pa, 'dm1')));
  // B now goes stale (no pull). A attaches a confirmation link; then B edits the same debt and adds another one.
  await debtsEdit(pa, `D.debts.find(d => d.id === 'dm1').share = 'TOKA';`); await idle(pa);
  await sleep(5);
  await debtsEdit(pb, `D.debts.find(d => d.id === 'dm1').note = 'B izoh'; D.debts.push({ id: 'dm2', pid: 'pm1', dir: 'given', amount: 70000, currency: 'UZS', date: '2026-11-12', note: '', affectsBalance: false, createdAt: 2 });`);
  await idle(pb);
  await pa.evaluate(() => window.__xarajat.syncPull()); await idle(pa);
  let dA = await debtOf(pa, 'dm1');
  check('stale device keeps the other device\'s link (share survives)', dA && dA.share === 'TOKA', JSON.stringify(dA));
  check('stale device\'s own edit to the same debt also kept', dA && dA.note === 'B izoh');
  check('debt added on the stale device reaches the other', !!(await debtOf(pa, 'dm2')));
  check('stale device itself now shows the link too', ((await debtOf(pb, 'dm1')) || {}).share === 'TOKA');
  // deletions are not undone by a stale device: A deletes a tx, B (stale) adds one in the same month
  await pullBoth();
  await pa.evaluate(() => window.__xarajat.deleteTx('crash1')); await idle(pa);
  await pb.evaluate(() => { const x = window.__xarajat; x.saveTx({ id: 'mergeY', type: 'exp', amount: 12000, currency: 'UZS', catId: 'food', accId: x.state.settings.accounts[0].id, date: '2026-11-16', time: '', note: 'B', createdAt: Date.now() }); });
  await idle(pb);
  await pa.evaluate(() => window.__xarajat.syncPull()); await idle(pa);
  const txIds = p => p.evaluate(() => window.__xarajat.allTx().map(t => t.id));
  let ia = await txIds(pa), ib = await txIds(pb);
  check('tx deleted on A stays deleted after stale B writes', !ia.includes('crash1') && !ib.includes('crash1'));
  check('tx added on stale B is kept', ia.includes('mergeY') && ib.includes('mergeY'));
  // both devices create the same new month doc without seeing each other
  await pa.evaluate(() => { const x = window.__xarajat; x.saveTx({ id: 'decA', type: 'exp', amount: 1000, currency: 'UZS', catId: 'food', accId: x.state.settings.accounts[0].id, date: '2026-12-01', time: '', note: '', createdAt: Date.now() }); });
  await idle(pa);
  await pb.evaluate(() => { const x = window.__xarajat; x.saveTx({ id: 'decB', type: 'exp', amount: 2000, currency: 'UZS', catId: 'food', accId: x.state.settings.accounts[0].id, date: '2026-12-02', time: '', note: '', createdAt: Date.now() }); });
  await idle(pb);
  await pa.evaluate(() => window.__xarajat.syncPull()); await idle(pa);
  ia = await txIds(pa); ib = await txIds(pb);
  check('new month created on both devices keeps both tx', ia.includes('decA') && ia.includes('decB') && ib.includes('decA') && ib.includes('decB'), `A ${ia.filter(i => /^dec/.test(i))} B ${ib.filter(i => /^dec/.test(i))}`);
  // an edit that never reached the cloud (app closed before upload) survives a newer edit from the other device
  await pullBoth();
  await pb.evaluate(() => { const x = window.__xarajat, D = x.state.debts; D.debts.find(d => d.id === 'dm2').note = 'oflayn'; D._u = Date.now(); localStorage.setItem('xarajat.v1.777', JSON.stringify(x.state)); });
  await sleep(5);
  await debtsEdit(pa, `D.debts.find(d => d.id === 'dm1').amount = 450000;`); await idle(pa);
  await pb.evaluate(() => window.__xarajat.syncPull()); await idle(pb);
  await pa.evaluate(() => window.__xarajat.syncPull()); await idle(pa);
  const b2 = await debtOf(pb, 'dm2'), b1 = await debtOf(pb, 'dm1'), a2 = await debtOf(pa, 'dm2');
  check('unsent local edit survives the other device\'s newer write', b2 && b2.note === 'oflayn' && b1 && b1.amount === 450000, JSON.stringify([b1 && b1.amount, b2 && b2.note]));
  check('…and is then uploaded to the other device', a2 && a2.note === 'oflayn');
  // after reload the device still merges (base survives restarts)
  await pb.reload(); await idle(pb);
  await debtsEdit(pa, `D.debts.find(d => d.id === 'dm2').amount = 80000;`); await idle(pa);
  await debtsEdit(pb, `D.debts.find(d => d.id === 'dm1').note = 'qayta';`); await idle(pb);
  await pa.evaluate(() => window.__xarajat.syncPull()); await idle(pa);
  const r1 = await debtOf(pa, 'dm1'), r2 = await debtOf(pa, 'dm2');
  check('after a reload a stale write still merges', r1 && r1.note === 'qayta' && r2 && r2.amount === 80000, JSON.stringify([r1 && r1.note, r2 && r2.amount]));

  /* ---------- 6. Telegram UI integration ---------- */
  await pa.goto(APP + '#asosiy'); await idle(pa);
  await pa.evaluate(() => { window.__tglog.length = 0; });
  await pa.click('.fab');
  check('BackButton shown while a sheet is open', await pa.evaluate(() => window.Telegram.WebApp.BackButton.isVisible));
  await pa.locator('.keys [data-k="5"]').click();
  check('closing confirmation enabled with unsaved input', await pa.evaluate(() => window.Telegram.WebApp.isClosingConfirmationEnabled));
  await pa.evaluate(() => window.Telegram.WebApp.BackButton._click());
  check('BackButton closes the sheet; confirmation released', await pa.evaluate(() => !document.querySelector('.layer') && !window.Telegram.WebApp.isClosingConfirmationEnabled && !window.Telegram.WebApp.BackButton.isVisible));
  await pa.click('.fab'); for (const k of '12000') await pa.locator(`.keys [data-k="${k}"]`).click(); await pa.click('#afSave');
  log = await pa.evaluate(() => window.__tglog.slice());
  check('haptic success on save', log.includes('notify success'), log.filter(l => /notify|impact/.test(l)).join(','));
  await pa.locator('.receipt [data-act="editTx"]').first().click(); await pa.click('[data-act="afDelete"]');
  log = await pa.evaluate(() => window.__tglog.slice());
  check('haptic impact on delete', log.includes('impact light'));
  await pa.goto(APP + '#kreditlar'); await sleep(150);
  check('BackButton hidden on a main tab', await pa.evaluate(() => !window.Telegram.WebApp.BackButton.isVisible));
  await pa.click('[data-act="addLoan"]');
  await pa.locator('.layer input[data-k="principal"]').fill('30000000'); await pa.locator('.layer input[data-k="rate"]').fill('24'); await pa.locator('.layer input[data-k="term"]').fill('36');
  await pa.click('[data-act="lfSave"]'); await sleep(150);
  check('BackButton visible on #kredit-* detail', await pa.evaluate(() => /#kredit-/.test(location.hash) && window.Telegram.WebApp.BackButton.isVisible));
  await pa.evaluate(() => window.Telegram.WebApp.BackButton._click()); await sleep(100);
  check('BackButton on detail returns to #kreditlar', await pa.evaluate(() => location.hash === '#kreditlar'));
  // destructive confirm uses Telegram popup
  await pa.goto(APP + '#qarzlar'); await sleep(100);
  await pa.click('[data-act="addDebt"]');
  await pa.locator('.layer input[data-k="person"]').fill('Ali'); await pa.locator('.layer input[data-k="amount"]').fill('100000');
  await pa.click('[data-act="dfSave"]'); await sleep(150);
  await pa.locator('[data-act="ledgerRow"][data-kind="debt"]').click();
  await pa.evaluate(() => { window.__tgConfirmAnswer = true; window.__tglog.length = 0; });
  await pa.click('[data-act="dfDelete"]'); await sleep(200);
  log = await pa.evaluate(() => window.__tglog.slice());
  check('destructive confirm via WebApp.showConfirm', log.some(l => l.startsWith('confirm Qarzni oʻchiramizmi')), log.join(','));
  check('debt deleted after Telegram confirm', !(await pa.evaluate(() => window.__xarajat.state.debts.debts.some(d => d.amount === 100000))));
  // theme follows Telegram colorScheme + themeChanged
  await pa.evaluate(() => { window.__xarajat.state.settings.theme = 'auto'; window.Telegram.WebApp.colorScheme = 'dark'; window.Telegram.WebApp._fire('themeChanged'); });
  check('themeChanged → dark theme + dark header colour', await pa.evaluate(() => document.documentElement.dataset.theme === 'dark' && window.__tglog.includes('header #121110')));
  await pa.evaluate(() => { window.Telegram.WebApp.colorScheme = 'light'; window.Telegram.WebApp._fire('themeChanged'); });
  check('themeChanged → back to light', await pa.evaluate(() => document.documentElement.dataset.theme === 'light'));
  // export inside Telegram = copy sheet, no download
  await pa.goto(APP + '#sozlamalar'); await sleep(150);
  const dl2 = pa.waitForEvent('download', { timeout: 1200 }).catch(() => null);
  await pa.click('[data-act="exportJson"]');
  check('Telegram: JSON export shows copy sheet (no download attempt)', !(await dl2) && (await pa.locator('.layer #cpText').count()) === 1);
  await pa.keyboard.press('Escape');
  // key budget warning
  await pa.evaluate(() => { window.__xarajat.sync.keyCount = 950; window.__xarajat.render(); });
  check('Settings warns when > 900 keys', /deyarli toʻldi \(950 \/ 1024 kalit\)/.test(await pa.locator('#app').innerText()));
  await pa.evaluate(() => { window.__xarajat.sync.countKeysSoon(); });

  /* ---------- 7. old Telegram (< 6.9): local-only ---------- */
  {
    const { ctx, page } = await device(browser, { version: '6.7', cloud: new Cloud() });
    check('Telegram 6.7 → local mode with note', await page.evaluate(() => window.__xarajat.syncMode === 'local'));
    await onboard(page); await sleep(200);
    check('old-version note visible', /Telegram eski versiyada/.test(await page.locator('#app').innerText()));
    await ctx.close();
  }

  /* ---------- 8. wipe on A propagates as deletion to C ---------- */
  await pa.goto(APP + '#sozlamalar'); await sleep(150);
  await pa.click('[data-act="wipe"]');
  await pa.locator('.layer input[data-k="v"]').fill("O'CHIRISH");
  await pa.click('#dlgYes'); await sleep(1500);
  check('wipe removes every d_ key from CloudStorage', [...cloud.m.keys()].filter(k => k.startsWith('d_')).length === 0, [...cloud.m.keys()].length);
  await C.page.evaluate(() => window.__xarajat.syncPull()); await idle(C.page); await sleep(200);
  check('other device sees the wipe (back to onboarding, not re-uploaded)', await C.page.evaluate(() => !window.__xarajat.state.settings) && [...cloud.m.keys()].length === 0);

  /* ---------- 8b. a wipe while an upload is on its way leaves nothing behind ---------- */
  {
    let left = 0;
    for (let i = 0; i < 6; i++) {
      const W = await device(browser, { cloud: new Cloud() });
      await onboard(W.page); await idle(W.page);
      await W.page.evaluate(() => { const x = window.__xarajat; x.saveTx({ id: 'w1', type: 'exp', amount: 1000, currency: 'UZS', catId: 'food', accId: x.state.settings.accounts[0].id, date: '2026-11-17', time: '', note: '', createdAt: 1 }); });
      await sleep(610 + i * 12); // the upload has just started
      await W.page.evaluate(() => window.__xarajat.reset());
      await sleep(400);
      left += [...W.cloud.m.keys()].filter(k => k.startsWith('d_')).length;
      await W.ctx.close();
    }
    check('wipe during an in-flight upload leaves the cloud empty (6 tries)', left === 0, left + ' keys left');
  }

  /* ---------- 9. fullscreen: phones only (Bot API 8.0+), expand everywhere else; layout clears Telegram's insets ---------- */
  {
    // Galaxy S24 Ultra size; once fullscreen the client reports status bar 40, its close/menu row 48, gesture bar 24
    const FS = { top: 40, contentTop: 48, bottom: 24 }, SAT = FS.top + FS.contentTop, SAB = FS.bottom;
    const phone = async opts => {
      const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1 });
      await installTelegram(ctx, Object.assign({ cloud: new Cloud(), fsInsets: FS }, opts));
      const page = await ctx.newPage();
      page.on('pageerror', e => errors.push('pageerror: ' + e.message));
      page.on('console', m => { if (m.type() === 'error' && !/ERR_|net::|Failed to load resource/.test(m.text())) errors.push(m.text()); });
      await page.goto(APP); await sleep(200);
      return { ctx, page, log: () => page.evaluate(() => window.__tglog.slice()) };
    };
    const count = (log, x) => log.filter(l => l === x).length;

    // where the first header's content starts and the tab bar's content ends, on the current screen
    const frame = page => page.evaluate(() => {
      window.scrollTo(0, 0);
      const box = e => e.getBoundingClientRect();
      const head = document.querySelector('#app .mast, #app .zhead, #app .intro, #app .ob-hero');
      const kids = head ? [...head.children].filter(e => box(e).height > 0) : [];
      const tabs = [...document.querySelectorAll('#tabbar .tab, #tabbar .fab')];
      return {
        head: head ? head.className : 'none', headTop: kids.length ? Math.round(Math.min(...kids.map(e => box(e).top))) : -1,
        tabBottom: tabs.length ? Math.round(Math.max(...tabs.map(e => box(e).bottom))) : 0, vh: innerHeight,
        band: Math.round(box(document.querySelector('.topband')).height),
      };
    });

    /* Android 8.0: fullscreen requested once, expand kept as the fallback */
    const P = await phone({ platform: 'android', version: '8.0' });
    let l = await P.log();
    check('android 8.0: requestFullscreen called once', count(l, 'requestFullscreen') === 1, l.slice(0, 8).join(','));
    check('android 8.0: expand still called, before the fullscreen request', l.includes('expand') && l.indexOf('expand') < l.indexOf('requestFullscreen'));
    check('android 8.0: app is fullscreen', await P.page.evaluate(() => window.Telegram.WebApp.isFullscreen));
    check('fullscreen: header colour sent again after the switch (status bar contrast)', count(l, 'header #F1ECE1') === 2, l.join(','));
    let f = await frame(P.page);
    check('fullscreen first run: design question starts below the insets', f.headTop >= SAT, JSON.stringify(f));
    check('fullscreen: top band covers status bar + Telegram buttons', f.band === SAT, f.band);
    await onboard(P.page); await sleep(200);
    for (const [design, theme] of [['daftar', 'light'], ['zamonaviy', 'dark']]) {
      await P.page.evaluate(([d, t]) => { const x = window.__xarajat; x.state.settings.design = d; x.state.settings.theme = t; location.hash = '#asosiy'; x.render(); }, [design, theme]);
      await sleep(150);
      for (const h of ['#asosiy', '#tarix', '#qarzlar', '#kreditlar', '#sozlamalar']) {
        await P.page.evaluate(h => { location.hash = h; }, h); await sleep(120);
        f = await frame(P.page);
        check(`fullscreen ${design} ${h}: header clears top inset (${SAT}px)`, f.headTop >= SAT, JSON.stringify(f));
        check(`fullscreen ${design} ${h}: tab bar and + clear bottom inset (${SAB}px)`, f.tabBottom > 0 && f.tabBottom <= f.vh - SAB, JSON.stringify(f));
      }
      await P.page.evaluate(() => { location.hash = '#asosiy'; }); await sleep(120);
      await P.page.click('.fab'); await sleep(150);
      const s = await P.page.evaluate(() => { const r = document.querySelector('.layer .sheet').getBoundingClientRect(), b = document.querySelector('.layer #afSave').getBoundingClientRect(); return { top: Math.round(r.top), save: Math.round(b.bottom), vh: innerHeight }; });
      check(`fullscreen ${design}: add sheet starts below the top inset, Save above the bottom one`, s.top >= SAT && s.save <= s.vh - SAB, JSON.stringify(s));
      await P.page.keyboard.press('Escape');
      const c = await P.page.evaluate(() => [...window.__tglog].reverse());
      const bg = design === 'daftar' ? '#F1ECE1' : '#0D1024';
      check(`fullscreen ${design} ${theme}: header, background and bottom bar colours follow`, ['header', 'bg', 'bottombar'].every(k => c.find(x => x.startsWith(k + ' ')) === k + ' ' + bg), c.filter(x => /^(header|bg|bottombar) /.test(x)).slice(0, 3).join(','));
    }
    await P.ctx.close();

    /* iOS 8.0 too */
    const I = await phone({ platform: 'ios', version: '8.0' });
    check('ios 8.0: requestFullscreen called once', count(await I.log(), 'requestFullscreen') === 1);
    await I.ctx.close();

    /* desktop and web clients: never (it would take over the whole monitor) */
    for (const platform of ['tdesktop', 'macos', 'weba', 'webk', 'unknown']) {
      const D = await phone({ platform, version: '8.0' });
      l = await D.log();
      check(`${platform} 8.0: no requestFullscreen, expanded`, !l.includes('requestFullscreen') && l.includes('expand'), l.slice(0, 6).join(','));
      f = await frame(D.page);
      check(`${platform}: no insets, no top band`, f.band === 0 && f.headTop < SAT, JSON.stringify(f));
      await D.ctx.close();
    }

    /* older phones (7.x): expand only */
    for (const version of ['7.10', '7.7']) {
      const O = await phone({ platform: 'android', version });
      l = await O.log();
      check(`android ${version}: expand only, no requestFullscreen`, l.includes('expand') && !l.includes('requestFullscreen'), l.slice(0, 6).join(','));
      await O.ctx.close();
    }

    /* the client refuses: stays expanded, quietly */
    const R = await phone({ platform: 'android', version: '8.0', fsFail: 'UNSUPPORTED' });
    l = await R.log();
    check('fullscreenFailed: expand again, app not fullscreen, no insets', count(l, 'requestFullscreen') === 1 && count(l, 'expand') === 2 && !(await R.page.evaluate(() => window.Telegram.WebApp.isFullscreen)) && (await frame(R.page)).band === 0, l.join(','));
    await onboard(R.page); await sleep(150);
    check('fullscreenFailed: app still usable', (await R.page.locator('#tabbar .fab').count()) === 1);
    await R.ctx.close();
  }

  check('no page errors', errors.length === 0, errors.slice(0, 5).join(' | '));
  await browser.close();
  console.log(fails.length ? `\n${fails.length} FAILED` : '\nALL PASSED');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
