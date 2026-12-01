// Feed posts for 2, 4, 6 Dec (1080×1350 JPEG) in the app's design 2 look: Unbounded headlines, one idea per post.
// Run from the project root: node -r <win-shim.js> marketing/instagram/posts-49/build.js
const path = require('path'), fs = require('fs');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const OUT = path.join(__dirname, 'out');
const LOGO = 'data:image/png;base64,' + fs.readFileSync(path.join(ROOT, 'brand', 'xarajat-640.png')).toString('base64');
const SHOT = n => 'data:image/png;base64,' + fs.readFileSync(path.join(ROOT, 'marketing', 'reel', 'public', 'w49', n + '.png')).toString('base64');

const THEMES = {
  dark: { bg: '#0D1024', glow: 'rgba(120,132,255,.30)', surf: '#161A33', edge: 'rgba(255,255,255,.08)', ink: '#F3F4FB', muted: '#8B91B5', a1: '#8E9CFF', a2: '#C2A8FF', on: '#12152E', dot: '#232845' },
  light: { bg: '#F3F4FA', glow: 'rgba(79,91,213,.12)', surf: '#FFFFFF', edge: '#E3E6F1', ink: '#14172B', muted: '#6B7194', a1: '#4F5BD5', a2: '#8B7CF6', on: '#FFFFFF', dot: '#E3E6F1' },
};
const page = (t, body) => `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600;700&family=Unbounded:wght@300;500;600;700&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{width:1080px;height:1350px;overflow:hidden;background:radial-gradient(80% 45% at 50% 0,${t.glow},transparent 70%),${t.bg};color:${t.ink};font-family:Onest,sans-serif;position:relative}
.d{font-family:Unbounded,sans-serif;letter-spacing:-.04em}
.g{background:linear-gradient(135deg,${t.a1},${t.a2});-webkit-background-clip:text;color:transparent}
.foot{position:absolute;left:80px;right:80px;bottom:56px;display:flex;align-items:center;gap:18px;font-size:30px;color:${t.muted}}
.foot img{width:56px;height:56px;border-radius:16px}
.foot b{color:${t.ink};font-weight:600}
.foot .h{margin-left:auto;font-weight:600;color:${t.a1}}
.card{background:${t.surf};border:2px solid ${t.edge};border-radius:40px}
</style></head><body>${body}
<div class="foot"><img src="${LOGO}"><b>Xarajat</b><span class="h">@xarajatttbot</span></div></body></html>`;

const n = s => s.replace(/ /g, '&nbsp;');

/* 1. Annuitet yoki differensial (carousel). Numbers: the app's «Annuitet va differensial» sheet, 30 mln, 24%, 36 oy */
const p1s1 = t => page(t, `
<div style="position:absolute;left:80px;right:80px;top:150px">
  <div style="font-size:40px;color:${t.muted}">Kredit olishdan oldin</div>
  <div class="d" style="font-size:104px;font-weight:600;line-height:1.04;margin-top:26px">Annuitet</div>
  <div class="d" style="font-size:60px;font-weight:300;line-height:1.1;color:${t.muted};margin:10px 0">yoki</div>
  <div class="d g" style="font-size:104px;font-weight:600;line-height:1.04">differensial?</div>
  <div style="font-size:46px;margin-top:70px;line-height:1.3">Qaysi biri arzon va<br>farqi qancha?</div>
</div>
<div style="position:absolute;left:80px;top:1040px;padding:18px 30px;border-radius:99px;border:2px solid ${t.edge};font-size:34px;color:${t.muted}">Misol: 30 mln · yillik 24% · 36 oy</div>
<div style="position:absolute;right:80px;top:1020px;width:120px;height:120px;border-radius:99px;background:linear-gradient(135deg,${t.a1},${t.a2});display:grid;place-items:center">
  <svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="${t.on}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
</div>`);
const bars = (t, kind) => {
  // the real shape of both schedules: annuity = equal payments, differentiated = falling from 1 433 333 to 850 012
  const P = 30e6, r = 0.02, N = 36, A = P * r / (1 - Math.pow(1 + r, -N));
  let out = '', bal = P;
  for (let i = 0; i < N; i++) {
    const pay = kind === 'a' ? A : P / N + (P - i * P / N) * r;
    const h = Math.round(pay / 1433333 * 150);
    out += `<i style="display:block;width:16px;height:${h}px;border-radius:5px 5px 2px 2px;background:linear-gradient(180deg,${t.a1},${t.a2})"></i>`;
  }
  return `<div style="display:flex;align-items:flex-end;gap:5px;height:150px">${out}</div>`;
};
const p1s2 = t => {
  const box = (title, sub, rows, kind, hl) => `<div class="card" style="padding:34px 40px;margin-top:${kind === 'a' ? 0 : 24}px">
    <div style="display:flex;align-items:baseline;gap:18px"><span class="d" style="font-size:46px;font-weight:600">${title}</span><span style="font-size:30px;color:${t.muted}">${sub}</span></div>
    <div style="margin-top:22px">${bars(t, kind)}</div>
    ${rows.map(([k, v, b]) => `<div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:16px;font-size:34px"><span style="color:${t.muted}">${k}</span><span class="d" style="font-size:${b ? 50 : 38}px;font-weight:500;${b ? '' : ''}" ${b && hl ? 'class="d g"' : ''}>${n(v)}</span></div>`).join('')}
  </div>`;
  return page(t, `
<div style="position:absolute;left:80px;right:80px;top:100px">
  ${box('Annuitet', 'har oy bir xil', [['Har oy', '1 176 986'], ['Jami foiz', '12 371 469', 1]], 'a')}
  ${box('Differensial', 'har oy kamayadi', [['1-oy → 36-oy', '1 433 333 → 850 012'], ['Jami foiz', '11 100 004', 1]], 'd', 1)}
  <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:34px;padding:0 8px"><span style="font-size:38px">Foizdagi farq:</span><span class="d g" style="font-size:64px;font-weight:600">${n('1 271 465')}</span></div>
</div>`);
};
const p1s3 = t => page(t, `
<div style="position:absolute;left:80px;right:80px;top:120px">
  <div class="d" style="font-size:72px;font-weight:600;line-height:1.08">Arzonroq,</div>
  <div class="d g" style="font-size:72px;font-weight:600;line-height:1.08">lekin boshida ogʻirroq.</div>
  <div style="font-size:38px;color:${t.muted};margin-top:28px;line-height:1.38">Differensialda 1-oy toʻlovi annuitetdan ${n('256 347')} soʻm koʻp. Oylik daromadingiz shuni koʻtarsa, jami foiz kamroq ketadi.</div>
</div>
<div class="card" style="position:absolute;left:80px;right:80px;top:600px;padding:34px 42px">
  <div style="font-size:34px;color:${t.muted}">1-oy toʻlovi, soʻm</div>
  ${[['Annuitet', '1 176 986', 1176986, t.muted], ['Differensial', '1 433 333', 1433333, t.a1]].map(([k, v, x, c]) => `<div style="margin-top:28px"><div style="display:flex;justify-content:space-between;align-items:baseline;font-size:38px"><span>${k}</span><span class="d" style="font-size:46px;font-weight:500">${n(v)}</span></div><div style="height:26px;border-radius:10px;margin-top:12px;width:${Math.round(x / 1433333 * 100)}%;background:${c}"></div></div>`).join('')}
</div>
<div style="position:absolute;left:80px;right:80px;top:1080px;display:flex;align-items:center;gap:22px">
  <div style="padding:20px 34px;border-radius:99px;background:linear-gradient(135deg,${t.a1},${t.a2});color:${t.on};font-weight:700;font-size:36px;white-space:nowrap">Saqlab qoʻying 🔖</div>
  <div style="font-size:28px;color:${t.muted};line-height:1.3">Misol hisob. Bankingiz<br>jadvalini tekshiring.</div>
</div>`);

/* 2. Daftaringiz qayerda saqlanadi? */
const p2 = t => {
  const row = (ic, a, b) => `<div class="card" style="display:flex;align-items:center;gap:30px;padding:32px 38px;margin-top:20px">
    <div style="width:84px;height:84px;flex:none;border-radius:24px;background:linear-gradient(135deg,${t.a1},${t.a2});display:grid;place-items:center">${ic}</div>
    <div><div style="font-size:40px;font-weight:600">${a}</div><div style="font-size:32px;color:${t.muted};margin-top:6px">${b}</div></div></div>`;
  const sv = d => `<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="${t.on}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  return page(t, `
<div style="position:absolute;left:80px;right:80px;top:130px">
  <div class="d" style="font-size:88px;font-weight:600;line-height:1.05">Daftaringiz</div>
  <div class="d g" style="font-size:88px;font-weight:600;line-height:1.05">qayerda turadi?</div>
  <div style="font-size:42px;color:${t.muted};margin-top:28px">Telegram hisobingizda.</div>
</div>
<div style="position:absolute;left:80px;right:80px;top:560px">
  ${row(sv('<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>'), 'Telefon almashsa ham', 'Telegram\'ga kirasiz, daftar joyida')}
  ${row(sv('<path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3"/><path d="M18 3v4h-4M6 21v-4h4"/>'), 'Ikki qurilmada bir daftar', 'Telefon va kompyuterda bir xil')}
  ${row(sv('<path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 21h14"/>'), 'Ilova yuklash shart emas', 'Bot ichida ochiladi')}
</div>`);
};

/* 3. Nasiyada telefon. Numbers: the app's installment card: 6 000 000, ustama 26%, 12 oy */
const p3 = t => {
  const rows = [['Tovar narxi', '6 000 000'], ['Ustama 26%', '+ 1 560 000'], ['Har oy, 12 oy', '630 000']];
  return page(t, `
<div style="position:absolute;left:80px;right:80px;top:120px">
  <div style="font-size:40px;color:${t.muted}">Nasiyaga telefon: narxi 6&nbsp;000&nbsp;000</div>
  <div class="d" style="font-size:80px;font-weight:600;line-height:1.08;margin-top:22px">Aslida qancha</div>
  <div class="d" style="font-size:80px;font-weight:600;line-height:1.08">toʻlaysiz?</div>
</div>
<div style="position:absolute;left:80px;right:80px;top:520px">
  <div class="card" style="padding:36px 42px">
    ${rows.map(([k, v]) => `<div style="display:flex;justify-content:space-between;align-items:baseline;font-size:38px;margin-top:14px"><span style="color:${t.muted}">${k}</span><span class="d" style="font-size:42px;font-weight:500">${n(v)}</span></div>`).join('')}
    <div style="height:2px;background:${t.edge};margin:30px 0 24px"></div>
    <div style="display:flex;justify-content:space-between;align-items:baseline"><span style="font-size:40px">Jami</span><span class="d g" style="font-size:96px;font-weight:600">${n('7 560 000')}</span></div>
  </div>
  <div style="font-size:34px;color:${t.muted};margin-top:34px;line-height:1.38">Xarajat nasiyani kredit kabi yuritadi: har oyning toʻlovi va qolgan qarz koʻrinib turadi.</div>
</div>
<div style="position:absolute;left:80px;top:1180px;font-size:28px;color:${t.muted}">Raqamlar misol</div>`);
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  const list = [['p1-1', p1s1, 'dark'], ['p1-2', p1s2, 'dark'], ['p1-3', p1s3, 'dark'], ['p2', p2, 'light'], ['p3', p3, 'light']];
  for (const [name, fn, th] of list) {
    await p.setContent(fn(THEMES[th]), { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 93 });
    console.log('ok', name);
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
