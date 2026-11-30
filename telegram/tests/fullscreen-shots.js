// Screenshots of the Mini App on a Galaxy S24 Ultra–sized phone (412×915 CSS px), Telegram for Android, Bot API 8.0.
// The client reports these insets once the app is fullscreen: status bar 40, Telegram's close/menu row 48, gesture bar 24.
// - fullscreen: the page fills the screen; Telegram's status bar, its floating close/menu buttons and the gesture bar
//   are drawn over it (dashed lines = var(--sat) and var(--sab)), so anything they would cover is visible;
// - not fullscreen (the app never asked): the page is what is left under Telegram's own header bar and above the
//   navigation strip, drawn around it.
// Run: node tests/fullscreen-shots.js <tag> [page.html]   → qa-shots/fullscreen/<tag>-NN-*.png (page defaults to index.html)
const path = require('path');
const fs = require('fs');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const { installTelegram } = require('./mock-tg');
const APP = 'file://' + path.resolve(__dirname, '..', process.argv[3] || 'index.html');
const OUT = path.resolve(__dirname, '..', 'qa-shots', 'fullscreen');
const TAG = process.argv[2] || 'after';
const W = 412, H = 915, INS = { top: 40, contentTop: 48, bottom: 24 }, TG_BAR = 56;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const errors = [];

const lum = hex => { const n = parseInt(String(hex || '#000000').slice(1), 16); return (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255; };
const tgColor = (log, kind, dflt) => { const l = log.filter(x => x.startsWith(kind + ' ')).pop(); return l ? l.slice(kind.length + 1) : dflt; };

// Telegram's own controls over a fullscreen app (pointer-events:none, outside #app so renders don't touch it)
function phoneOverlay({ ins, onDark, w, h }) {
  const fg = onDark ? '#fff' : '#111';
  const d = document.createElement('div'); d.id = '__phone';
  d.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647;font:600 13px system-ui,sans-serif';
  d.innerHTML = `
    <div style="position:absolute;left:0;right:0;top:0;height:${ins.top}px;display:flex;align-items:center;justify-content:space-between;padding:0 22px;color:${fg};font-size:14px"><span>9:41</span><span style="letter-spacing:2px">▂▄▆ ◔ ▮</span></div>
    <div style="position:absolute;left:12px;top:${ins.top + 8}px;height:32px;padding:0 14px;border-radius:16px;background:rgba(0,0,0,.42);color:#fff;display:flex;align-items:center;gap:6px">✕ Close</div>
    <div style="position:absolute;right:12px;top:${ins.top + 8}px;height:32px;padding:0 14px;border-radius:16px;background:rgba(0,0,0,.42);color:#fff;display:flex;align-items:center;gap:12px"><span>⌄</span><span>⋯</span></div>
    <div style="position:absolute;left:0;right:0;top:${ins.top + ins.contentTop}px;border-top:1px dashed rgba(255,0,140,.75)"></div>
    <div style="position:absolute;left:0;right:0;top:${h - ins.bottom}px;border-top:1px dashed rgba(255,0,140,.75)"></div>
    <div style="position:absolute;left:${(w - 120) / 2}px;bottom:${(ins.bottom - 4) / 2}px;width:120px;height:4px;border-radius:2px;background:${fg};opacity:.8"></div>`;
  document.body.appendChild(d);
}

async function shot(ctx, page, name) {
  await page.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove()));
  await sleep(250);
  const st = await page.evaluate(() => ({ fs: !!(window.Telegram && window.Telegram.WebApp.isFullscreen), log: window.__tglog.slice() }));
  const file = path.join(OUT, `${TAG}-${name}.png`);
  const header = tgColor(st.log, 'header', '#FFFFFF');
  if (st.fs) {
    await page.evaluate(phoneOverlay, { ins: INS, onDark: lum(header) < 0.5, w: W, h: H });
    await page.screenshot({ path: file });
    await page.evaluate(() => document.getElementById('__phone').remove());
  } else {
    // the app is only the part between Telegram's header bar and the navigation strip
    const png = (await page.screenshot()).toString('base64');
    const bottom = tgColor(st.log, 'bottombar', '#000000');
    const fg = lum(header) < 0.5 ? '#fff' : '#111', fgB = lum(bottom) < 0.5 ? '#fff' : '#111';
    const fp = await ctx.browser().newPage({ viewport: { width: W, height: H } });
    await fp.setContent(`<body style="margin:0;background:#000;font:600 14px system-ui,sans-serif">
      <div style="height:${INS.top}px;background:${header};color:${fg};display:flex;align-items:center;justify-content:space-between;padding:0 22px"><span>9:41</span><span style="letter-spacing:2px">▂▄▆ ◔ ▮</span></div>
      <div style="height:${TG_BAR}px;background:${header};color:${fg};display:flex;align-items:center;gap:18px;padding:0 18px;border-bottom:1px solid rgba(127,127,127,.25)"><span style="font-size:20px">✕</span><span style="flex:1"><b style="font-size:17px">Xarajat</b><br><span style="font-weight:400;font-size:12.5px;opacity:.7">bot</span></span><span style="font-size:20px">⋮</span></div>
      <img style="display:block;width:${W}px" src="data:image/png;base64,${png}">
      <div style="height:${INS.bottom}px;background:${bottom};position:relative"><div style="position:absolute;left:${(W - 120) / 2}px;top:10px;width:120px;height:4px;border-radius:2px;background:${fgB};opacity:.8"></div></div></body>`);
    await fp.screenshot({ path: file });
    await fp.close();
  }
  console.log('wrote', path.relative(process.cwd(), file), st.fs ? '(fullscreen)' : '(not fullscreen)');
}

async function phone(browser, scheme) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await installTelegram(ctx, { scheme, platform: 'android', version: '8.0', fsInsets: INS });
  const page = await ctx.newPage(); page.setDefaultTimeout(5000);
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  await page.goto(APP); await sleep(300);
  // not fullscreen: Telegram's header bar (status 40 + bar 56) and the navigation strip take their share of the screen
  if (!(await page.evaluate(() => window.Telegram.WebApp.isFullscreen))) { await page.setViewportSize({ width: W, height: H - INS.top - TG_BAR - INS.bottom }); await sleep(250); }
  await page.evaluate(() => window.__xarajat.setToday('2026-11-18'));
  return { ctx, page };
}

async function onboard(page, design, theme) {
  await page.click(`[data-act="dPick"][data-d="${design}"]`);
  if (design === 'zamonaviy') await page.click(`[data-act="dTheme"][data-t="${theme}"]`);
  await page.click('[data-act="dGo"]');
  await page.click('[data-act="obStart"]'); await page.locator('[data-ob="uname"]').fill('Sardor'); await page.click('[data-act="obName"]');
  await page.locator('[data-ob="name"]').nth(0).fill('Naqd'); await page.locator('[data-ob="start"]').nth(0).fill('2000000');
  await page.click('[data-act="obNext"]'); await page.locator('[data-ob="budget"]').fill('9000000'); await page.click('[data-act="obFinish"]'); await sleep(200);
  await page.evaluate(t => {
    const x = window.__xarajat, acc = x.state.settings.accounts[0].id;
    x.state.settings.theme = t;
    x.saveTx({ id: 'f1', type: 'exp', amount: 62000, currency: 'UZS', catId: 'food', accId: acc, date: '2026-11-18', time: '09:20', note: 'Korzinka', createdAt: Date.now() });
    x.saveTx({ id: 'f2', type: 'exp', amount: 1100000, currency: 'UZS', catId: 'home', accId: acc, date: '2026-11-05', time: '', note: '', createdAt: Date.now() });
    x.saveTx({ id: 'f3', type: 'inc', amount: 5000000, currency: 'UZS', catId: 'salary', accId: acc, date: '2026-11-05', time: '', note: 'Maosh', createdAt: Date.now() });
    window.addDebt({ person: 'Jasur', dir: 'given', amount: 300000, date: '2026-11-02' });
    location.hash = '#asosiy'; x.render();
  }, theme);
  await sleep(200);
}
const go = async (page, h) => { await page.evaluate(h => { location.hash = h; }, h); await sleep(200); };
const setTheme = (page, t) => page.evaluate(t => { window.__xarajat.state.settings.theme = t; window.__xarajat.render(); }, t);

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });

  /* Daftar */
  {
    const { ctx, page } = await phone(browser, 'light');
    await shot(ctx, page, '01-first-run-design-pick');
    await onboard(page, 'daftar', 'light');
    await shot(ctx, page, '02-daftar-light-home');
    await page.click('.fab'); await sleep(250);
    await shot(ctx, page, '03-daftar-light-add-sheet');
    await page.keyboard.press('Escape');
    await go(page, '#sozlamalar');
    await shot(ctx, page, '04-daftar-light-settings');
    await setTheme(page, 'dark'); await go(page, '#asosiy');
    await shot(ctx, page, '05-daftar-dark-home');
    await page.evaluate(() => window.scrollTo(0, 330));
    await shot(ctx, page, '11-daftar-dark-home-scrolled');
    await ctx.close();
  }
  /* Zamonaviy */
  {
    const { ctx, page } = await phone(browser, 'dark');
    await onboard(page, 'zamonaviy', 'dark');
    await shot(ctx, page, '06-zamonaviy-dark-home');
    await page.click('.fab'); await sleep(250);
    await shot(ctx, page, '07-zamonaviy-dark-add-sheet');
    await page.keyboard.press('Escape');
    await go(page, '#sozlamalar');
    await page.click('[data-act="wipe"]'); await sleep(250);
    await shot(ctx, page, '08-zamonaviy-dark-dialog');
    await page.keyboard.press('Escape');
    await setTheme(page, 'light'); await go(page, '#asosiy');
    await shot(ctx, page, '09-zamonaviy-light-home');
    await go(page, '#qarzlar');
    await shot(ctx, page, '10-zamonaviy-light-qarzlar');
    await go(page, '#asosiy'); await page.evaluate(() => window.scrollTo(0, 330));
    await shot(ctx, page, '12-zamonaviy-light-home-scrolled');
    await ctx.close();
  }
  await browser.close();
  if (errors.length) { console.log('page errors:', errors.slice(0, 5).join(' | ')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(2); });
