// Feed posts for 25, 27, 29 Nov (1080×1350 JPEG) in the app's design 2 look: Unbounded headlines, one idea per post.
// Run from the project root: node -r <win-shim.js> marketing/instagram/posts-48/build.js
const path = require('path'), fs = require('fs');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const OUT = path.join(__dirname, 'out');
const LOGO = 'data:image/png;base64,' + fs.readFileSync(path.join(ROOT, 'brand', 'xarajat-640.png')).toString('base64');
const CATS = 'data:image/png;base64,' + fs.readFileSync(path.join(ROOT, 'marketing', 'reel', 'public', 'w48', 'r1-home.png')).toString('base64');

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

/* 1. Kuniga 15 000 — carousel */
const p1s1 = t => page(t, `
<div style="position:absolute;left:80px;right:80px;top:170px">
  <div class="d g" style="font-size:212px;font-weight:300;line-height:.95;white-space:nowrap">15&nbsp;000</div>
  <div style="font-size:50px;color:${t.muted};margin-top:26px">soʻm kuniga. Kofe, taksi, shirinlik.</div>
  <div class="d" style="font-size:96px;font-weight:600;line-height:1.05;margin-top:120px">Yiliga<br>qancha?</div>
</div>
<div style="position:absolute;right:80px;top:820px;width:150px;height:150px;border-radius:99px;background:linear-gradient(135deg,${t.a1},${t.a2});display:grid;place-items:center">
  <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="${t.on}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
</div>`);
const p1s2 = t => {
  // the year as 365 squares, 12 months a row each, filling in the order the days pass
  const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let n = 0;
  const rows = days.map(d => `<div style="display:flex;gap:6px">${Array.from({ length: 31 }, (_, i) => i < d ? `<i style="width:22px;height:22px;border-radius:6px;background:linear-gradient(135deg,${t.a1},${t.a2});opacity:${(0.35 + 0.65 * (n++ / 364)).toFixed(2)}"></i>` : '<i style="width:22px;height:22px"></i>').join('')}</div>`).join('');
  return page(t, `
<div style="position:absolute;left:80px;right:80px;top:120px">
  <div class="d" style="font-size:64px;font-weight:600;line-height:1.1">Kuniga 15&nbsp;000 =</div>
  <div class="d g" style="font-size:128px;font-weight:500;line-height:1.05;margin-top:18px;white-space:nowrap">5&nbsp;475&nbsp;000</div>
  <div style="font-size:44px;color:${t.muted};margin-top:10px">soʻm yiliga. Har bir katak bitta kun.</div>
</div>
<div style="position:absolute;left:80px;top:610px;display:flex;flex-direction:column;gap:6px">${rows}</div>
<div style="position:absolute;left:80px;right:80px;top:1150px;font-size:34px;color:${t.muted}">15&nbsp;000 × 365 = 5&nbsp;475&nbsp;000</div>`);
};
const p1s3 = t => page(t, `
<div style="position:absolute;left:80px;right:80px;top:130px">
  <div class="d" style="font-size:76px;font-weight:600;line-height:1.08">Kichik xarajat koʻrinmaydi.</div>
  <div class="d g" style="font-size:76px;font-weight:600;line-height:1.08;margin-top:6px">Yozilsa, koʻrinadi.</div>
  <div style="font-size:40px;color:${t.muted};margin-top:30px;line-height:1.35">Xarajat har bir yozuvni kategoriyaga qoʻshib boradi. Oy oxirida qayerga ketgani tayyor.</div>
</div>
<div class="card" style="position:absolute;left:150px;right:150px;top:640px;height:420px;overflow:hidden;padding:0">
  <img src="${CATS}" style="width:100%;display:block;margin-top:-950px">
</div>
<div style="position:absolute;left:80px;right:80px;top:1100px;display:flex;align-items:center;gap:18px">
  <div style="padding:20px 34px;border-radius:99px;background:linear-gradient(135deg,${t.a1},${t.a2});color:${t.on};font-weight:700;font-size:38px">Saqlab qoʻying 🔖</div>
</div>`);

/* 2. 3 ta hisob, 1 ta jami */
const p2 = t => {
  const acc = [['Naqd', '900 000', '#F5A524'], ['Humo', '6 500 000', '#4F5BD5'], ['Uzcard', '1 200 000', '#14B8A6']];
  const row = ([n, v, c], i) => `<div class="card" style="display:flex;align-items:center;gap:26px;padding:30px 36px;margin-top:${i ? 18 : 0}px">
    <i style="width:22px;height:22px;border-radius:99px;background:${c}"></i><span style="font-size:42px;font-weight:600">${n}</span>
    <span class="d" style="margin-left:auto;font-size:46px;font-weight:500">${v}</span><span style="font-size:42px;color:${t.muted};width:52px;text-align:center">${i < 2 ? '+' : '='}</span></div>`;
  return page(t, `
<div style="position:absolute;left:80px;right:80px;top:130px">
  <div class="d" style="font-size:92px;font-weight:600;line-height:1.05">3 ta hisob.</div>
  <div class="d g" style="font-size:92px;font-weight:600;line-height:1.05">1 ta jami.</div>
  <div style="font-size:40px;color:${t.muted};margin-top:28px">Naqd, karta va boshqalar bitta ekranda.</div>
</div>
<div style="position:absolute;left:80px;right:80px;top:600px">${acc.map(row).join('')}
  <div style="display:flex;align-items:baseline;gap:20px;margin-top:42px;padding:0 8px">
    <span style="font-size:42px;color:${t.muted}">Jami</span>
    <span class="d g" style="margin-left:auto;font-size:104px;font-weight:500;white-space:nowrap">8&nbsp;600&nbsp;000</span>
  </div>
  <div style="text-align:right;font-size:30px;color:${t.muted};margin-top:6px;padding-right:8px">soʻm · raqamlar misol</div>
</div>`);
};

/* 3. Bir marta yozing, 12 marta o'zi yoziladi */
const p3 = t => {
  const M = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyn', 'Iyl', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek'];
  const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const first = days.map((_, i) => (new Date(2027, i, 1).getDay() + 6) % 7); // Monday-based weekday of each 1st, year 2027
  const cal = (m, i) => {
    const cells = [];
    for (let k = 0; k < first[i]; k++) cells.push('<i></i>');
    for (let d = 1; d <= days[i]; d++) cells.push(d === 5 ? `<i style="background:linear-gradient(135deg,${t.a1},${t.a2});border-radius:99px;box-shadow:0 0 0 4px ${t.surf},0 0 0 6px ${t.a1}"></i>` : `<i style="background:${t.dot}"></i>`);
    return `<div class="card" style="padding:20px 18px 18px;border-radius:26px"><div style="font-size:26px;font-weight:600;margin-bottom:12px">${m}</div>
      <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:5px">${cells.map(c => c.replace('<i', '<i style="display:block;height:14px;border-radius:4px"').replace('style="display:block;height:14px;border-radius:4px" style="', 'style="display:block;height:14px;border-radius:4px;')).join('')}</div></div>`;
  };
  return page(t, `
<div style="position:absolute;left:80px;right:80px;top:120px">
  <div class="d" style="font-size:80px;font-weight:600;line-height:1.06">Bir marta yozing.</div>
  <div class="d g" style="font-size:80px;font-weight:600;line-height:1.06">12 marta oʻzi yoziladi.</div>
  <div style="font-size:38px;color:${t.muted};margin-top:24px;line-height:1.35">Ijara har oyning 5-kuni: «Takroriy: har oy» deb bir marta yozasiz, qolganini daftar qiladi.</div>
</div>
<div style="position:absolute;left:80px;right:80px;top:600px;display:grid;grid-template-columns:repeat(4,1fr);gap:16px">${M.map(cal).join('')}</div>`);
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  const list = [['p1-1', p1s1, 'dark'], ['p1-2', p1s2, 'dark'], ['p1-3', p1s3, 'dark'], ['p2', p2, 'light'], ['p3', p3, 'light']];
  for (const [n, fn, th] of list) {
    await p.setContent(fn(THEMES[th]), { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(OUT, n + '.jpg'), type: 'jpeg', quality: 93 });
    console.log('ok', n);
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
