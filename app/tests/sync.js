// Sync test with an in-memory fake of the artifact `db` capability.
// Run: node /home/claude/xarajat/app/tests/sync.js
const path = require('path');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const APP = 'file://' + path.resolve(__dirname, '..', 'index.html');

const FAKE = (seed) => {
  if (/nofake/.test(location.search)) return;
  const store = { docs: seed ? JSON.parse(seed) : {}, listeners: [], writes: {}, failNext: null };
  window.__store = store;
  const snap = () => ({ docs: Object.keys(store.docs).map(id => ({ id, exists: true, data: () => Object.freeze(JSON.parse(JSON.stringify(store.docs[id]))) })) });
  store.fire = () => { const qs = snap(); store.listeners.forEach(l => setTimeout(() => l(qs), 5)); };
  const db = {
    collection(p) {
      store.path = p;
      return {
        doc(id) {
          return {
            async set(o) {
              await new Promise(r => setTimeout(r, 30));
              if (store.failNext) { const e = new Error('x'); e.code = store.failNext; store.failNext = null; throw e; }
              store.writes[id] = (store.writes[id] || 0) + 1; store.docs[id] = JSON.parse(JSON.stringify(o)); store.fire();
            },
            async delete() { delete store.docs[id]; store.fire(); },
            async get() { return { id, exists: id in store.docs, data: () => store.docs[id] }; },
          };
        },
        onSnapshot(next) { store.listeners.push(next); setTimeout(() => next(snap()), 20); return () => { store.listeners = store.listeners.filter(l => l !== next); }; },
      };
    },
  };
  window.claude = { use: async n => n === 'db' ? db : n === 'user' ? { id: async () => 'user42' } : null };
};

const fails = [];
const check = (n, c, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x !== '' ? '  ' + x : '')); if (!c) fails.push(n); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const errors = [];
  /* ---- device A: local-only use first, then cloud appears ---- */
  const A = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await A.addInitScript(FAKE, null);
  const pa = await A.newPage();
  pa.on('pageerror', e => errors.push(e.message));
  await pa.goto(APP + '?nofake=1');
  await pa.evaluate(() => { localStorage.clear(); window.__xarajat.reset(); });
  await pa.locator('[data-ob="name"]').nth(0).fill('Naqd');
  await pa.click('[data-act="obNext"]'); await pa.click('[data-act="obFinish"]');
  await pa.click('.fab'); for (const k of '25000') await pa.locator(`.keys [data-k="${k}"]`).click(); await pa.click('#afSave');
  check('local-only mode shows note', (await pa.evaluate(() => window.__xarajat.syncMode)) === 'local' && (await pa.locator('.syncnote').count()) > 0);

  await sleep(300);
  await pa.goto(APP);
  for (let i = 0; i < 30; i++) { await sleep(150); if (await pa.evaluate(() => window.__store && Object.keys(window.__store.docs).length >= 2)) break; }
  let st = await pa.evaluate(() => ({ mode: window.__xarajat.syncMode, docs: Object.keys(window.__store.docs).sort(), path: window.__store.path }));
  check('db attached, mode sync', st.mode === 'sync', st.mode);
  check('collection path data/users/<uid>', st.path === 'data/users/user42', st.path);
  check('migrated local data up once (settings + month doc)', st.docs.includes('settings') && st.docs.some(d => /^m-\d{4}-\d{2}$/.test(d)), st.docs.join(','));
  check('no sync note when synced', (await pa.locator('.syncnote').count()) === 0);

  // rapid edits coalesce into few writes
  const ym = await pa.evaluate(() => 'm-' + new Date().toISOString().slice(0, 7));
  const w0 = await pa.evaluate(id => window.__store.writes[id] || 0, ym);
  await pa.evaluate(() => { const x = window.__xarajat, acc = x.state.settings.accounts[0].id, d = new Date(); const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    for (let i = 0; i < 4; i++) x.saveTx({ id: 'burst' + i, type: 'exp', amount: 1000, currency: 'UZS', catId: 'food', accId: acc, date: day, time: '', note: '', createdAt: Date.now() }); });
  await sleep(900);
  const w1 = await pa.evaluate(id => window.__store.writes[id] || 0, ym);
  const remoteN = await pa.evaluate(id => window.__store.docs[id].tx.length, ym);
  check('4 rapid saves coalesced into 1 write', w1 - w0 === 1, `${w1 - w0} writes`);
  check('remote month doc has 5 tx', remoteN === 5, remoteN);

  // remote change from another device is applied
  await pa.evaluate(() => { const s = window.__store; s.docs.settings.budget = 5000000; s.docs.settings._u = Date.now() + 1000; s.fire(); });
  await sleep(200);
  check('remote settings change applied', (await pa.evaluate(() => window.__xarajat.state.settings.budget)) === 5000000);
  check('UI re-rendered with new budget', /5 000 000/.test(await pa.locator('#app').innerText()));

  /* ---- device B: fresh, same account ---- */
  const seed = await pa.evaluate(() => JSON.stringify(window.__store.docs));
  const B = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await B.addInitScript(FAKE, seed);
  const pb = await B.newPage();
  pb.on('pageerror', e => errors.push(e.message));
  await pb.goto(APP); await sleep(400);
  st = await pb.evaluate(() => ({ on: !!(window.__xarajat.state.settings && window.__xarajat.state.settings.onboarded), n: window.__xarajat.allTx().length }));
  check('device B loads cloud data (no onboarding)', st.on && st.n === 5, JSON.stringify(st));
  const writesB = await pb.evaluate(() => Object.values(window.__store.writes).reduce((a, b) => a + b, 0));
  check('device B does not write back on load', writesB === 0, writesB);

  // error codes
  await pb.evaluate(() => { window.__store.failNext = 'invalid_argument'; });
  await pb.click('.fab'); for (const k of '5000') await pb.locator(`.keys [data-k="${k}"]`).click(); await pb.click('#afSave');
  await sleep(700);
  check('invalid_argument → read-only mode', (await pb.evaluate(() => window.__xarajat.syncMode)) === 'readonly');
  check('edit kept locally in read-only', (await pb.evaluate(() => window.__xarajat.allTx().length)) === 6);

  // unavailable → retried once
  await pa.evaluate(() => { window.__store.failNext = 'unavailable'; });
  await pa.click('.fab'); for (const k of '7000') await pa.locator(`.keys [data-k="${k}"]`).click(); await pa.click('#afSave');
  await sleep(3000);
  check('unavailable → retried and written', (await pa.evaluate(id => window.__store.docs[id].tx.length, ym)) === 6);

  check('no page errors', errors.length === 0, errors.join(' | '));
  await browser.close();
  console.log(fails.length ? `\n${fails.length} FAILED` : '\nALL PASSED');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
