// Generates 8 self-contained HTML mockups into ../html
// usage: node build.js
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'html');

/* ---------------- tokens / shared CSS ---------------- */
const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
:root{
  --bg:#F7F6F2; --card:#FFFFFF; --line:#E8E6E0; --line-2:#F0EEE9; --track:#ECEAE4;
  --ink:#111111; --ink-2:#3A3935; --muted:#6E6C66; --faint:#A3A19A;
  --accent:#1D5C4B; --accent-soft:#E6EFEB; --accent-line:#C9DDD5;
  --danger:#B4372B; --danger-soft:#FBEAE7;
  --r-lg:16px; --r-md:12px; --r-sm:10px;
}
html,body{background:var(--bg)}
body{position:relative;width:390px;min-height:844px;font-family:Inter,system-ui,sans-serif;color:var(--ink);
  font-size:15px;line-height:1.4;-webkit-font-smoothing:antialiased;padding-bottom:120px}
body.sheet-open{height:844px;overflow:hidden;padding-bottom:0}
svg{display:block;flex:none}
.num{font-variant-numeric:tabular-nums;white-space:nowrap}
.disp{font-family:"Inter Display",Inter,system-ui,sans-serif;font-weight:600;letter-spacing:-0.03em}
.muted{color:var(--muted)} .faint{color:var(--faint)} .acc{color:var(--accent)} .dng{color:var(--danger)}
.wrap{padding:0 20px}
.stack>*+*{margin-top:16px}

/* status bar */
.status{height:44px;display:flex;align-items:center;justify-content:space-between;padding:0 26px 0 32px;font-size:15px;font-weight:600}
.status .sb{display:flex;gap:6px;align-items:center}

/* headers */
.topbar{height:56px;display:flex;align-items:center;justify-content:space-between;padding:0 12px 0 20px}
.topbar.nav{padding:0 12px}
.h1{font-size:28px;font-weight:600;letter-spacing:-0.02em}
.icon-btn{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;color:var(--ink)}
.icon-btn.bordered{border:1px solid var(--line);background:var(--card)}
.month{display:flex;align-items:center;gap:4px}
.month .t{font-size:17px;font-weight:600;padding:0 4px;letter-spacing:-0.01em}
.month .icon-btn{width:32px;height:32px;color:var(--muted)}

/* text */
.label{font-size:13px;color:var(--muted)}
.title{font-size:17px;font-weight:600;letter-spacing:-0.01em}
.sec{display:flex;align-items:baseline;justify-content:space-between;margin:28px 0 12px}
.link{font-size:13px;font-weight:500;color:var(--accent);display:inline-flex;align-items:center;gap:2px}
.hero{display:flex;align-items:baseline;gap:8px}
.hero .v{font-size:44px;line-height:1.05}
.hero .u{font-size:17px;color:var(--muted);font-weight:500}

/* surfaces */
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--r-lg)}
.pad{padding:16px}
.divide>*+*{border-top:1px solid var(--line-2)}

/* category marker */
.cat{border-radius:50%;display:grid;place-items:center;flex:none}

/* rows */
.row{display:flex;align-items:center;gap:12px;padding:12px 16px}
.row .mid{flex:1;min-width:0}
.row .t{font-size:15px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.row .s{font-size:13px;color:var(--muted);margin-top:1px;white-space:nowrap}
.row .r{text-align:right}
.amt{font-size:15px;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
.amt.in{color:var(--accent)}

/* chips & badges */
.chip{display:inline-flex;align-items:center;gap:8px;height:36px;padding:0 12px;border:1px solid var(--line);
  border-radius:999px;background:var(--card);font-size:13px;white-space:nowrap}
.chip .n{color:var(--muted)} .chip .a{font-weight:600;font-variant-numeric:tabular-nums}
.badge{display:inline-flex;align-items:center;height:20px;padding:0 8px;border-radius:999px;font-size:11px;font-weight:600;white-space:nowrap}
.badge.dng{background:var(--danger-soft);color:var(--danger)}
.badge.acc{background:var(--accent-soft);color:var(--accent)}
.badge.grey{background:var(--line-2);color:var(--muted)}
.tag{display:inline-flex;align-items:center;height:22px;padding:0 8px;border-radius:6px;background:var(--line-2);font-size:12px;color:var(--ink-2);font-weight:500}

/* segmented */
.seg{display:flex;background:#EDEBE5;border-radius:var(--r-md);padding:3px}
.seg>div{flex:1;height:34px;display:flex;align-items:center;justify-content:center;white-space:nowrap;font-size:14px;font-weight:500;color:var(--muted);border-radius:9px}
.seg>div.on{background:var(--card);color:var(--ink);box-shadow:0 0 0 1px var(--line)}

/* progress */
.bar{height:6px;border-radius:3px;background:var(--track);overflow:hidden}
.bar>i{display:block;height:100%;background:var(--accent);border-radius:3px}
.bar.thin{height:4px}

/* buttons */
.btn{height:52px;border-radius:14px;display:flex;align-items:center;justify-content:center;gap:8px;font-size:15px;font-weight:600;white-space:nowrap}
.btn.primary{background:var(--accent);color:#fff}
.btn.secondary{background:var(--card);border:1px solid var(--line);color:var(--ink)}
.btn.ghost{border:1px dashed #CFCCC4;color:var(--ink-2);background:transparent}
.btn.sm{height:44px;font-size:14px;border-radius:12px}

/* avatar */
.ava{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font-size:14px;font-weight:600;flex:none;letter-spacing:0.01em}

/* tab bar */
.tabbar{position:absolute;left:0;right:0;bottom:0;height:86px;background:rgba(255,255,255,0.97);border-top:1px solid var(--line);
  display:grid;grid-template-columns:repeat(5,1fr);padding:8px 6px 0;z-index:10}
.tab{display:flex;flex-direction:column;align-items:center;gap:3px;font-size:11px;font-weight:500;color:var(--faint)}
.tab.on{color:var(--accent)}
.fab{width:52px;height:52px;border-radius:50%;background:var(--accent);color:#fff;display:grid;place-items:center;margin:-2px auto 0}
.homebar{position:absolute;left:50%;bottom:8px;width:134px;height:5px;margin-left:-67px;border-radius:3px;background:var(--ink);z-index:11}
`;

/* ---------------- icons (24 grid, 1.5 stroke) ---------------- */
const P = {
  chevL: '<path d="M15 6l-6 6 6 6"/>',
  chevR: '<path d="M9 6l6 6-6 6"/>',
  chevD: '<path d="M7 10l5 5 5-5"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h4M12 17h8"/><circle cx="15" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  home: '<path d="M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4.2l2.8 1.8"/>',
  users: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19.5c.6-3.1 2.8-5 5.5-5s4.9 1.9 5.5 5"/><path d="M15.5 5.6a3 3 0 0 1 0 5.8"/><path d="M17 14.8c1.8.6 3 2.2 3.4 4.7"/>',
  bank: '<path d="M3.5 9.5L12 4.5l8.5 5"/><path d="M5.5 10.5v7M10 10.5v7M14 10.5v7M18.5 10.5v7M3.5 19.5h17"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
  filter: '<path d="M4 7h16M7 12h10M10 17h4"/>',
  cart: '<path d="M3 4.5h2.2l2 10a1 1 0 0 0 1 .8h8.7a1 1 0 0 0 1-.8l1.4-6.5H6"/><circle cx="9.5" cy="19" r="1.2"/><circle cx="16.5" cy="19" r="1.2"/>',
  car: '<path d="M4.5 13.5l1.7-4.4A2 2 0 0 1 8.1 7.8h7.8a2 2 0 0 1 1.9 1.3l1.7 4.4"/><rect x="3.5" y="13.5" width="17" height="4.5" rx="1.2"/><path d="M6.5 18v1.5M17.5 18v1.5"/><circle cx="7.5" cy="15.8" r=".6"/><circle cx="16.5" cy="15.8" r=".6"/>',
  house: '<path d="M3.5 11.5L12 5l8.5 6.5"/><path d="M6 10v9h12v-9"/><path d="M10 19v-5h4v5"/>',
  cup: '<path d="M5 9h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10.5h1.2a2.3 2.3 0 0 1 0 4.6H16"/><path d="M9 3.5v2.5M12.5 3.5v2.5"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2.2"/><path d="M11 18h2"/>',
  grid: '<rect x="4.5" y="4.5" width="6" height="6" rx="1.5"/><rect x="13.5" y="4.5" width="6" height="6" rx="1.5"/><rect x="4.5" y="13.5" width="6" height="6" rx="1.5"/><rect x="13.5" y="13.5" width="6" height="6" rx="1.5"/>',
  heart: '<path d="M12 19s-7-4.2-7-9.4A3.7 3.7 0 0 1 12 7.6a3.7 3.7 0 0 1 7 2C19 14.8 12 19 12 19z"/>',
  shirt: '<path d="M9 4.5L4.5 7l1.8 3.6L8 9.8V19.5h8V9.8l1.7.8L19.5 7 15 4.5c-.5 1.4-1.6 2.2-3 2.2s-2.5-.8-3-2.2z"/>',
  wallet: '<path d="M4.5 8V17a2 2 0 0 0 2 2h12a1 1 0 0 0 1-1V9.5a1 1 0 0 0-1-1H6a1.5 1.5 0 0 1 0-3h11"/><circle cx="16" cy="14" r=".9"/>',
  card: '<rect x="3.5" y="6" width="17" height="12.5" rx="2"/><path d="M3.5 10h17M7 15h3"/>',
  cash: '<rect x="3" y="7" width="18" height="11" rx="2"/><circle cx="12" cy="12.5" r="2.3"/><path d="M6.5 10.5v4M17.5 10.5v4"/>',
  dollar: '<circle cx="12" cy="12" r="8.5"/><path d="M14.6 9.3c-.4-.9-1.4-1.5-2.6-1.5-1.5 0-2.6.8-2.6 2s1 1.7 2.6 2.1 2.7 1 2.7 2.2-1.2 2.1-2.7 2.1c-1.3 0-2.4-.6-2.8-1.6M12 6.3v1.5M12 16.2v1.5"/>',
  calendar: '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  pen: '<path d="M4.5 19.5h4l10-10-4-4-10 10z"/><path d="M13 7l4 4"/>',
  repeat: '<path d="M16.5 3.5l3 3-3 3"/><path d="M4.5 11V9.5a3 3 0 0 1 3-3h12"/><path d="M7.5 20.5l-3-3 3-3"/><path d="M19.5 13v1.5a3 3 0 0 1-3 3h-12"/>',
  bksp: '<path d="M9 5.5h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9L3.5 12z"/><path d="M12 9.5l5 5M17 9.5l-5 5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  bell: '<path d="M6.5 16V11a5.5 5.5 0 0 1 11 0v5l1.5 2H5z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  alert: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.8v4.8"/><path d="M12 15.8v.4"/>',
  down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  transfer: '<path d="M4 8.5h15l-3.5-3.5"/><path d="M20 15.5H5l3.5 3.5"/>',
  gift: '<rect x="4" y="9" width="16" height="4" rx="1"/><path d="M5.5 13v6.5h13V13M12 9v10.5"/><path d="M12 9c-2.6 0-4.2-.9-4.2-2.3S9.6 4.2 12 9c2.4-4.8 4.2-3.7 4.2-2.3S14.6 9 12 9z"/>',
  dots: '<circle cx="5.5" cy="12" r="1.1"/><circle cx="12" cy="12" r="1.1"/><circle cx="18.5" cy="12" r="1.1"/>',
  archive: '<rect x="3.5" y="4.5" width="17" height="4" rx="1"/><path d="M5 8.5v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-10M10 12.5h4"/>',
  percent: '<path d="M6 18L18 6"/><circle cx="7.5" cy="7.5" r="2"/><circle cx="16.5" cy="16.5" r="2"/>',
};
const ic = (n, s = 22, sw = 1.5, extra = '') =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${extra}>${P[n]}</svg>`;

/* ---------------- data helpers ---------------- */
const fmt = n => String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const M = '−';
const CAT = {
  food: { n: "Oziq-ovqat", c: '#C68A2E', i: 'cart' },
  transport: { n: 'Transport', c: '#4C76A3', i: 'car' },
  home: { n: 'Uy/kommunal', c: '#7E68A6', i: 'house' },
  cafe: { n: 'Kafe', c: '#B26A4E', i: 'cup' },
  comm: { n: 'Aloqa', c: '#3E8F99', i: 'phone' },
  other: { n: 'Boshqa', c: '#8F8C84', i: 'grid' },
  health: { n: "Sog'liq", c: '#B65E7E', i: 'heart' },
  clothes: { n: 'Kiyim', c: '#857C4C', i: 'shirt' },
  income: { n: 'Kirim', c: '#1D5C4B', i: 'down' },
  transfer: { n: "O'tkazma", c: '#8F8C84', i: 'transfer' },
};
const cat = (k, s = 40) => {
  const c = CAT[k];
  return `<div class="cat" style="width:${s}px;height:${s}px;background:${c.c}1A;color:${c.c}">${ic(c.i, Math.round(s * 0.5))}</div>`;
};
const money = (n, cls = '') => {
  if (n > 0) return `<span class="amt in ${cls}">+${fmt(n)}</span>`;
  if (n < 0) return `<span class="amt ${cls}">${M}${fmt(n)}</span>`;
  return `<span class="amt ${cls}">0</span>`;
};
const txRow = (t) => `
  <div class="row">
    ${cat(t.c)}
    <div class="mid"><div class="t">${t.t}</div><div class="s">${t.s}</div></div>
    <div class="r">${t.neutral ? `<span class="amt" style="color:var(--ink-2)">${fmt(t.a)}</span>` : money(t.a)}${t.time ? `<div class="s" style="font-size:12px;color:var(--faint);margin-top:2px">${t.time}</div>` : ''}</div>
  </div>`;

/* ---------------- chrome ---------------- */
const statusBar = () => `
<div class="status"><span class="num">9:41</span><span class="sb">
  <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>
  <svg width="16" height="12" viewBox="0 0 16 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M1.5 4.2a9.5 9.5 0 0 1 13 0M4 7a6 6 0 0 1 8 0"/><circle cx="8" cy="10" r="1" fill="currentColor" stroke="none"/></svg>
  <svg width="26" height="12" viewBox="0 0 26 12" fill="none"><rect x=".5" y=".5" width="22" height="11" rx="3.5" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="17" height="8" rx="2" fill="currentColor"/><rect x="23.8" y="4" width="1.6" height="4" rx=".8" fill="currentColor" opacity=".4"/></svg>
</span></div>`;

const tabbar = (active) => {
  const t = (k, label, icon) => `<div class="tab ${active === k ? 'on' : ''}">${ic(icon, 24)}<span>${label}</span></div>`;
  return `<nav class="tabbar">${t('home', 'Asosiy', 'home')}${t('hist', 'Tarix', 'clock')}<div><div class="fab">${ic('plus', 26, 1.8)}</div></div>${t('debt', 'Qarzlar', 'users')}${t('loan', 'Kreditlar', 'bank')}</nav><div class="homebar"></div>`;
};

const uz = html => html.replace(/([oOgG])'/g, '$1ʻ').replace(/'/g, 'ʼ');

const page = (file, title, body, bodyClass = '') => {
  const html = `<!DOCTYPE html>
<html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${uz(title)}</title>
<style>${CSS}</style></head>
<body class="${bodyClass}">
${uz(body)}
</body></html>`;
  fs.writeFileSync(path.join(OUT, file), html);
};

/* ---------------- shared data ---------------- */
const LOAN_PAY = 1176986;           // annuitet: 30 000 000, 24% yillik, 36 oy
const LOAN_LEFT = 20783260;         // 14 to'lovdan keyin qolgan asosiy qarz
const NASIYA_LEFT = 630000 * 8;     // 5 040 000
const CARD_USED = 2300000;
const LOANS_TOTAL = LOAN_LEFT + NASIYA_LEFT + CARD_USED;  // 28 123 260
const LOANS_MONTHLY = LOAN_PAY + 630000 + 300000;          // 2 106 986

const DONUT = [
  ['food', 2140000], ['home', 1380000], ['transport', 960000], ['cafe', 820000], ['other', 590000], ['comm', 310000],
];

const homeTop = () => `
${statusBar()}
<div class="topbar">
  <div class="month"><div class="icon-btn">${ic('chevL', 20)}</div><span class="t">Noyabr 2026</span><div class="icon-btn">${ic('chevR', 20)}</div></div>
  <div class="icon-btn bordered">${ic('sliders', 20)}</div>
</div>
<div class="wrap">
  <div style="margin-top:12px">
    <div class="label">Umumiy balans</div>
    <div class="hero" style="margin-top:6px"><span class="v disp num">${fmt(8740000)}</span><span class="u">so'm</span></div>
  </div>
  <div style="display:flex;gap:6px;margin-top:16px">
    <div style="flex:1 1 auto;padding:10px 10px;border:1px solid var(--line);border-radius:12px;background:var(--card)"><div style="font-size:12px;color:var(--muted);white-space:nowrap">Naqd</div><div class="num" style="font-size:14px;font-weight:600;margin-top:2px">${fmt(1250000)}</div></div><div style="flex:1 1 auto;padding:10px 10px;border:1px solid var(--line);border-radius:12px;background:var(--card)"><div style="font-size:12px;color:var(--muted);white-space:nowrap">Humo karta</div><div class="num" style="font-size:14px;font-weight:600;margin-top:2px">${fmt(4120000)}</div></div><div style="flex:1 1 auto;padding:10px 10px;border:1px solid var(--line);border-radius:12px;background:var(--card)"><div style="font-size:12px;color:var(--muted);white-space:nowrap">Uzcard</div><div class="num" style="font-size:14px;font-weight:600;margin-top:2px">${fmt(1840000)}</div></div><div style="flex:1 1 auto;padding:10px 10px;border:1px solid var(--line);border-radius:12px;background:var(--card)"><div style="font-size:12px;color:var(--muted);white-space:nowrap">USD</div><div class="num" style="font-size:14px;font-weight:600;margin-top:2px">$120</div></div>
  </div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:24px">
    <div class="card pad">
      <div style="display:flex;align-items:center;gap:6px" class="label"><span class="acc">${ic('down', 16, 1.8)}</span>Kirim</div>
      <div class="disp num acc" style="font-size:22px;margin-top:8px">+${fmt(11500000)}</div>
    </div>
    <div class="card pad">
      <div style="display:flex;align-items:center;gap:6px" class="label"><span>${ic('up', 16, 1.8)}</span>Chiqim</div>
      <div class="disp num" style="font-size:22px;margin-top:8px">${M}${fmt(6200000)}</div>
    </div>
  </div>
</div>`;

/* ================= 01 ASOSIY ================= */
function screen1() {
  const total = DONUT.reduce((s, d) => s + d[1], 0);
  const R = 54, C = 2 * Math.PI * R, GAP = 3;
  let off = 0;
  const segs = DONUT.map(([k, v]) => {
    const len = v / total * C;
    const s = `<circle cx="70" cy="70" r="${R}" fill="none" stroke="${CAT[k].c}" stroke-width="14" stroke-dasharray="${(len - GAP).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 70 70)"/>`;
    off += len; return s;
  }).join('');
  const legend = DONUT.map(([k, v]) => `
    <div style="display:flex;align-items:center;gap:8px;font-size:13px;height:22px">
      <i style="width:8px;height:8px;border-radius:50%;background:${CAT[k].c};flex:none"></i>
      <span style="flex:1">${CAT[k].n}</span><span class="num muted">${Math.round(v / total * 100)}%</span>
    </div>`).join('');

  const body = `
${homeTop()}
<div class="wrap">
  <div class="sec"><span class="title">Xarajatlar tarkibi</span><span class="link">Hisobot ${ic('chevR', 14, 1.8)}</span></div>
  <div class="card pad" style="display:flex;align-items:center;gap:20px">
    <div style="position:relative;width:140px;height:140px;flex:none">
      <svg width="140" height="140" viewBox="0 0 140 140">${segs}</svg>
      <div style="position:absolute;inset:0;display:grid;place-content:center;text-align:center">
        <div class="disp num" style="font-size:17px">6.2 mln</div><div class="label" style="font-size:12px">so'm chiqim</div>
      </div>
    </div>
    <div style="flex:1;display:flex;flex-direction:column;gap:2px">${legend}</div>
  </div>

  <div class="card pad" style="margin-top:12px">
    <div style="display:flex;justify-content:space-between;align-items:baseline">
      <span style="font-size:15px;font-weight:600">Oylik byudjet</span>
      <span class="num" style="font-size:13px"><b style="font-weight:600">6.2 mln</b><span class="muted"> / 9 mln</span></span>
    </div>
    <div class="bar" style="margin-top:12px"><i style="width:68.9%"></i></div>
    <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:12px">
      <span style="font-size:14px">Bugun yana <b class="num" style="font-weight:600">${fmt(186000)}</b> so'm sarflash mumkin</span>
    </div>
    <div class="label" style="font-size:12px;margin-top:2px">Oy oxirigacha 15 kun, ${fmt(2800000)} so'm qoldi</div>
  </div>

  <div class="sec"><span class="title">Diqqat</span></div>
  <div class="card divide">
    <div class="row" style="padding:14px 16px">
      <div class="cat" style="width:40px;height:40px;background:var(--line-2);color:var(--ink)">${ic('bank', 20)}</div>
      <div class="mid"><div class="t">Kredit to'lovi</div><div class="s">Avtokredit, 20-noyabr</div></div>
      <div class="r"><div class="amt">${fmt(LOAN_PAY)}</div><div style="margin-top:4px"><span class="badge grey">4 kun qoldi</span></div></div>
    </div>
    <div class="row" style="padding:14px 16px">
      <div class="ava" style="background:#EFE7DC;color:#7A5A2E">AK</div>
      <div class="mid"><div class="t">Ali qaytarishi kerak edi</div><div class="s">Muddat: 14-noyabr</div></div>
      <div class="r"><div class="amt">${fmt(1200000)}</div><div style="margin-top:4px"><span class="badge dng">2 kun o'tdi</span></div></div>
    </div>
  </div>

  <div class="sec"><span class="title">So'nggi yozuvlar</span><span class="link">Barchasi ${ic('chevR', 14, 1.8)}</span></div>
  <div class="card divide">
    ${txRow({ c: 'food', t: 'Korzinka', s: 'Humo karta', a: -186000, time: 'Bugun, 14:20' })}
    ${txRow({ c: 'transport', t: 'Yandex Go', s: 'Humo karta', a: -32000, time: 'Bugun, 09:05' })}
    ${txRow({ c: 'cafe', t: 'Kofe', s: 'Naqd', a: -38000, time: 'Bugun, 08:40' })}
    ${txRow({ c: 'income', t: 'Frilans loyiha', s: 'Uzcard', a: 2500000, time: 'Kecha, 18:12' })}
  </div>
</div>
${tabbar('home')}`;
  page('01-asosiy.html', 'Asosiy', body);
}

/* ================= 02 QO'SHISH ================= */
function screen2() {
  const chips = ['food', 'cafe', 'transport', 'home', 'comm', 'health', 'clothes', 'other'].map(k => {
    const on = k === 'cafe';
    return `<div style="display:flex;flex-direction:column;align-items:center;gap:6px;padding:8px 0 6px;border-radius:12px;${on ? 'background:var(--accent-soft);box-shadow:inset 0 0 0 1.5px var(--accent)' : ''}">
      ${cat(k, 36)}<span style="font-size:11px;font-weight:${on ? 600 : 500};color:${on ? 'var(--accent)' : 'var(--ink-2)'};white-space:nowrap">${CAT[k].n}</span></div>`;
  }).join('');
  const field = (icon, l, v, muted, grow = 1) => `<div style="flex:${grow};min-width:0;border:1px solid var(--line);border-radius:12px;padding:8px 10px;display:flex;align-items:center;gap:8px">
      <span class="muted">${ic(icon, 16)}</span><div style="min-width:0"><div style="font-size:11px;color:var(--muted)">${l}</div><div style="font-size:13px;font-weight:600;white-space:nowrap;${muted ? 'color:var(--faint);font-weight:500' : ''}">${v}</div></div></div>`;
  const key = (k, extra = '') => `<div style="height:46px;display:grid;place-items:center;font-size:22px;font-weight:500;border-radius:12px;background:#F4F3EF;${extra}">${k}</div>`;
  const body = `
<div style="position:relative;height:844px;overflow:hidden">
  ${homeTop()}
  <div style="position:absolute;inset:0;background:rgba(17,17,17,0.42)"></div>
  <div style="position:absolute;left:0;right:0;bottom:0;background:var(--card);border-radius:24px 24px 0 0;padding:8px 20px 30px">
    <div style="width:36px;height:4px;border-radius:2px;background:#D9D6CF;margin:0 auto 12px"></div>
    <div class="seg"><div class="on">Chiqim</div><div>Kirim</div><div>O'tkazma</div></div>

    <div style="display:flex;align-items:center;justify-content:space-between;margin:18px 0 14px">
      <div class="hero" style="gap:8px"><span class="disp num" style="font-size:52px;line-height:1">45&nbsp;000</span><span class="u" style="font-size:20px;color:var(--muted);font-weight:500">so'm</span></div>
      <div class="seg" style="padding:2px;border-radius:10px"><div class="on" style="height:28px;width:46px;font-size:12px;font-weight:600;border-radius:8px">UZS</div><div style="height:28px;width:46px;font-size:12px;font-weight:600">USD</div></div>
    </div>

    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px">${chips}</div>

    <div style="display:flex;gap:8px;margin-top:12px">
      ${field('card', 'Hisob', 'Humo karta', false, 1.35)}
      ${field('calendar', 'Sana', 'Bugun')}
      ${field('pen', 'Izoh', "Qo'shish", true)}
    </div>

    <div style="display:flex;align-items:center;gap:10px;margin-top:10px;height:40px">
      <span class="muted">${ic('repeat', 18)}</span><span style="flex:1;font-size:14px;font-weight:500">Takroriy</span>
      <span style="width:44px;height:26px;border-radius:13px;background:#E3E1DB;position:relative"><i style="position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.15)"></i></span>
    </div>

    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px" class="num">
      ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => key(n)).join('')}
      ${key('000', 'font-size:18px')}${key(0)}${key(ic('bksp', 24), 'color:var(--ink-2)')}
    </div>
    <div class="btn primary" style="margin-top:12px">Saqlash</div>
  </div>
  <div class="homebar"></div>
</div>`;
  page('02-qoshish.html', "Qo'shish", body, 'sheet-open');
}

/* ================= 03 / 04 TARIX ================= */
const histHeader = (mode) => `
${statusBar()}
<div class="topbar"><span class="h1">Tarix</span><div style="height:40px"></div></div>
<div class="wrap">
  <div style="display:flex;gap:8px;margin-top:4px">
    <div style="flex:1;height:44px;border:1px solid var(--line);background:var(--card);border-radius:12px;display:flex;align-items:center;gap:8px;padding:0 12px;color:var(--faint);font-size:15px">${ic('search', 20)}Qidirish</div>
    <div class="icon-btn bordered" style="width:44px;height:44px;border-radius:12px;position:relative">${ic('filter', 20)}</div>
  </div>
  <div class="seg" style="margin-top:12px"><div class="${mode === 'list' ? 'on' : ''}">Ro'yxat</div><div class="${mode === 'cal' ? 'on' : ''}">Kalendar</div></div>
</div>`;

const DAYS = [
  { h: "Bugun, 16-noyabr", tot: -256000, rows: [
    { c: 'food', t: 'Korzinka', s: 'Humo karta', a: -186000 },
    { c: 'transport', t: 'Yandex Go', s: 'Humo karta', a: -32000 },
    { c: 'cafe', t: 'Kofe', s: 'Naqd', a: -38000 }] },
  { h: 'Kecha, 15-noyabr', tot: -209000, inc: 2500000, rows: [
    { c: 'income', t: 'Frilans loyiha', s: 'Uzcard', a: 2500000 },
    { c: 'cafe', t: 'Choyxona', s: 'Naqd', a: -120000 },
    { c: 'comm', t: 'Beeline', s: 'Uzcard', a: -89000 }] },
  { h: '14-noyabr, shanba', tot: -742000, rows: [
    { c: 'food', t: 'Makro', s: 'Humo karta', a: -312000 },
    { c: 'transport', t: 'Benzin AI-92', s: 'Humo karta', a: -250000 },
    { c: 'home', t: 'Elektr energiya', s: 'Uzcard', a: -180000 }] },
  { h: '13-noyabr, juma', tot: 0, rows: [
    { c: 'transfer', t: "Humo karta → Naqd", s: "O'tkazma", a: 500000, neutral: true }] },
  { h: '12-noyabr, payshanba', tot: -615000, rows: [
    { c: 'food', t: 'Korzinka', s: 'Humo karta', a: -299000 },
    { c: 'comm', t: 'Uzonline internet', s: 'Uzcard', a: -221000 },
    { c: 'health', t: 'Dorixona', s: 'Naqd', a: -95000 }] },
];

function screen3() {
  const groups = DAYS.map(d => `
    <div style="display:flex;justify-content:space-between;align-items:baseline;margin:24px 4px 8px">
      <span style="font-size:13px;font-weight:600;color:var(--ink-2)">${d.h}</span>
      <span class="num" style="font-size:13px;font-weight:600">${d.inc ? `<span class="acc">+${fmt(d.inc)}</span><span class="faint" style="margin:0 6px">/</span>` : ''}${d.tot ? `<span class="muted">${M}${fmt(d.tot)}</span>` : '<span class="faint">0</span>'}</span>
    </div>
    <div class="card divide">${d.rows.map(txRow).join('')}</div>`).join('');
  const body = `
${histHeader('list')}
<div class="wrap">
  <div style="display:flex;justify-content:space-between;margin-top:20px;font-size:13px" class="num">
    <span class="muted">Noyabr, 43 ta yozuv</span>
    <span><span class="acc" style="font-weight:600">+${fmt(11500000)}</span><span class="faint" style="margin:0 6px">/</span><span style="font-weight:600">${M}${fmt(6200000)}</span></span>
  </div>
  ${groups}
</div>
${tabbar('hist')}`;
  page('03-tarix.html', 'Tarix', body);
}

function screen4() {
  const tot = { 1: 85, 2: 1200, 3: 265, 4: 103, 5: 610, 6: 230, 7: 760, 8: 120, 9: 275, 10: 540, 11: 190, 12: 615, 13: 0, 14: 742, 15: 209, 16: 256 };
  const lab = v => v >= 1000 ? (v / 1000).toFixed(1) + 'm' : v + 'k';
  const cells = [];
  for (let i = 0; i < 6; i++) cells.push('<div></div>'); // Nov 1, 2026 = yakshanba
  for (let d = 1; d <= 30; d++) {
    const past = d <= 16, sel = d === 14, today = d === 16, v = tot[d];
    const strong = v >= 600;
    let st = 'height:52px;border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;';
    if (sel) st += 'background:var(--ink);color:#fff;';
    else if (today) st += 'box-shadow:inset 0 0 0 1.5px var(--accent);';
    const numC = sel ? '#fff' : today ? 'var(--accent)' : past ? 'var(--ink)' : 'var(--faint)';
    const subC = sel ? 'rgba(255,255,255,.7)' : strong ? 'var(--ink-2)' : 'var(--muted)';
    cells.push(`<div style="${st}"><span class="num" style="font-size:15px;font-weight:${today || sel ? 600 : 500};color:${numC}">${d}</span>
      <span class="num" style="font-size:10px;font-weight:${strong ? 600 : 500};color:${subC};height:12px;line-height:12px">${past ? (v ? lab(v) : '·') : ''}</span></div>`);
  }
  const wd = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'].map(w => `<div style="text-align:center;font-size:12px;color:var(--faint);font-weight:500;padding-bottom:6px">${w}</div>`).join('');
  const d14 = DAYS[2];
  const body = `
${histHeader('cal')}
<div class="wrap">
  <div style="display:flex;justify-content:space-between;align-items:center;margin-top:16px">
    <div class="month" style="margin-left:-8px"><div class="icon-btn">${ic('chevL', 20)}</div><span class="t">Noyabr 2026</span><div class="icon-btn">${ic('chevR', 20)}</div></div>
    <span class="num" style="font-size:13px;font-weight:600">${M}${fmt(6200000)}</span>
  </div>
  <div class="card" style="padding:12px 8px 8px;margin-top:8px">
    <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:2px">${wd}${cells.join('')}</div>
  </div>
  <div style="display:flex;justify-content:space-between;align-items:baseline;margin:24px 4px 8px">
    <span style="font-size:13px;font-weight:600;color:var(--ink-2)">${d14.h}</span>
    <span class="num muted" style="font-size:13px;font-weight:600">${M}${fmt(d14.tot)}</span>
  </div>
  <div class="card divide">${d14.rows.map(txRow).join('')}</div>
</div>
${tabbar('hist')}`;
  page('04-tarix-kalendar.html', 'Tarix — kalendar', body);
}

/* ================= 05 QARZLAR ================= */
function screen5() {
  const ppl = [
    { i: 'AK', bg: '#EFE7DC', fg: '#7A5A2E', n: 'Ali Karimov', s: 'Berdim, 12-okt', due: 'Muddat: 14-noyabr', badge: ['dng', "2 kun o'tdi"], a: 1200000, mine: true, p: 40 },
    { i: 'S', bg: '#E3EAF2', fg: '#3F6189', n: 'Sardorbek', s: 'Berdim, 28-okt', due: 'Muddatsiz', a: 1200000, mine: true, p: 20 },
    { i: 'V', bg: '#E6EFEB', fg: '#1D5C4B', n: 'Vali', s: 'Berdim, 3-noy', due: 'Muddat: 30-noyabr', a: 800000, mine: true },
    { i: 'D', bg: '#F2E4EA', fg: '#8E4562', n: 'Dilnoza', s: 'Oldim, 9-noy', due: 'Muddat: 1-dekabr', a: 500000, mine: false },
    { i: 'AJ', bg: '#ECE9F3', fg: '#5E4E86', n: 'Akam Jasur', s: 'Oldim, 1-sen', due: 'Muddat: 31-dekabr', a: 1000000, mine: false, p: 33 },
  ];
  const rows = ppl.map(p => `
    <div class="row" style="align-items:flex-start;padding:14px 16px">
      <div class="ava" style="background:${p.bg};color:${p.fg}">${p.i}</div>
      <div class="mid">
        <div class="t">${p.n}</div>
        <div class="s">${p.s}</div>
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;margin-top:4px;font-size:12px;white-space:nowrap;color:${p.badge ? 'var(--ink-2)' : 'var(--muted)'}">${p.due}${p.badge ? `<span class="badge ${p.badge[0]}">${p.badge[1]}</span>` : ''}</div>
      </div>
      <div class="r" style="width:96px">
        <div class="amt" style="${p.mine ? 'color:var(--accent)' : ''}">${fmt(p.a)}</div>
        <div style="font-size:12px;color:var(--muted);margin-top:1px">${p.mine ? 'sizga qaytaradi' : 'siz qaytarasiz'}</div>
        ${p.p ? `<div class="bar thin" style="margin-top:8px"><i style="width:${p.p}%;${p.mine ? '' : 'background:var(--ink-2)'}"></i></div><div class="num" style="font-size:11px;color:var(--faint);margin-top:3px">${p.p}% qaytarildi</div>` : ''}
      </div>
    </div>`).join('');
  const body = `
${statusBar()}
<div class="topbar"><span class="h1">Qarzlar</span><div class="icon-btn bordered">${ic('search', 20)}</div></div>
<div class="wrap">
  <div style="margin-top:8px">
    <div class="label">Sof</div>
    <div class="hero" style="margin-top:6px"><span class="v disp num acc">+${fmt(1700000)}</span><span class="u">so'm</span></div>
    <div class="label" style="margin-top:4px">Sizga qaytariladigani ko'proq</div>
  </div>
  <div class="card" style="display:grid;grid-template-columns:1fr 1fr;margin-top:20px">
    <div style="padding:14px 16px"><div class="label" style="font-size:12px">Menga qarzdor</div><div class="disp num acc" style="font-size:20px;margin-top:4px">${fmt(3200000)}</div><div class="label" style="font-size:12px;margin-top:2px">3 kishi</div></div>
    <div style="padding:14px 16px;border-left:1px solid var(--line-2)"><div class="label" style="font-size:12px">Men qarzdorman</div><div class="disp num" style="font-size:20px;margin-top:4px">${fmt(1500000)}</div><div class="label" style="font-size:12px;margin-top:2px">2 kishi</div></div>
  </div>

  <div class="seg" style="margin-top:16px"><div class="on">Hammasi <span class="faint" style="margin-left:5px;font-size:12px">5</span></div><div>Berganlarim <span class="faint" style="margin-left:5px;font-size:12px">3</span></div><div>Olganlarim <span class="faint" style="margin-left:5px;font-size:12px">2</span></div></div>

  <div class="card divide" style="margin-top:12px">${rows}</div>

  <div class="btn secondary" style="margin-top:16px">${ic('plus', 20, 1.8)}Qarz qo'shish</div>
  <div style="display:flex;align-items:center;gap:10px;margin-top:20px;padding:0 4px;color:var(--muted);font-size:14px">
    ${ic('archive', 20)}<span style="flex:1">Yopilgan qarzlar (4)</span>${ic('chevR', 18)}
  </div>
</div>
${tabbar('debt')}`;
  page('05-qarzlar.html', 'Qarzlar', body);
}

/* ================= 06 QARZ DETAIL ================= */
function screen6() {
  const ev = [
    { d: '10-noyabr', t: 'Qaytardi', acc: 'Naqd', a: 300000, left: 1200000, kind: 'in' },
    { d: '1-noyabr', t: 'Qaytardi', acc: 'Humo karta', a: 500000, left: 1500000, kind: 'in' },
    { d: '12-oktabr', t: 'Qarz berdim', acc: 'Humo karta', a: 2000000, left: 2000000, kind: 'out' },
  ];
  const tl = ev.map((e, i) => `
    <div style="display:flex;gap:14px;position:relative">
      <div style="width:24px;display:flex;flex-direction:column;align-items:center;flex:none">
        <div style="width:24px;height:24px;border-radius:50%;display:grid;place-items:center;${e.kind === 'in' ? 'background:var(--accent-soft);color:var(--accent)' : 'background:var(--line-2);color:var(--ink)'}">${ic(e.kind === 'in' ? 'down' : 'up', 14, 1.8)}</div>
        ${i < ev.length - 1 ? '<div style="flex:1;width:1.5px;background:var(--line);margin:4px 0"></div>' : ''}
      </div>
      <div style="flex:1;padding-bottom:${i < ev.length - 1 ? 20 : 0}px">
        <div style="display:flex;justify-content:space-between;align-items:baseline">
          <span style="font-size:15px;font-weight:500">${e.t}</span>
          ${e.kind === 'in' ? `<span class="amt in">+${fmt(e.a)}</span>` : `<span class="amt">${fmt(e.a)}</span>`}
        </div>
        <div style="display:flex;justify-content:space-between;font-size:13px;color:var(--muted);margin-top:2px">
          <span>${e.d}, ${e.acc}</span><span class="num">qoldiq ${fmt(e.left)}</span>
        </div>
      </div>
    </div>`).join('');
  const body = `
${statusBar()}
<div class="topbar nav"><div class="icon-btn">${ic('back', 22)}</div><span style="font-size:15px;font-weight:600">Qarz</span><div class="icon-btn">${ic('dots', 22)}</div></div>
<div class="wrap">
  <div style="display:flex;align-items:center;gap:12px;margin-top:8px">
    <div class="ava" style="width:52px;height:52px;font-size:17px;background:#EFE7DC;color:#7A5A2E">AK</div>
    <div><div style="font-size:22px;font-weight:600;letter-spacing:-0.02em">Ali Karimov</div><div class="label num">+998 90 123 45 67</div></div>
  </div>

  <div style="margin-top:28px">
    <div class="label" style="color:var(--accent);font-weight:500">Sizga qarzdor</div>
    <div class="hero" style="margin-top:6px"><span class="v disp num">${fmt(1200000)}</span><span class="u">so'm</span></div>
  </div>
  <div style="margin-top:16px">
    <div class="bar"><i style="width:40%"></i></div>
    <div style="display:flex;justify-content:space-between;margin-top:8px;font-size:13px">
      <span class="num"><b style="font-weight:600">${fmt(800000)}</b><span class="muted"> / ${fmt(2000000)} qaytarildi</span></span><span class="num muted">40%</span>
    </div>
  </div>
  <div style="display:flex;align-items:center;gap:8px;margin-top:16px;font-size:14px">
    <span class="muted">${ic('calendar', 18)}</span><span>Muddat: 14-noyabr</span><span class="badge dng">2 kun o'tdi</span>
  </div>

  <div style="display:grid;grid-template-columns:1.35fr 1fr 1fr;gap:8px;margin-top:24px">
    <div class="btn primary sm" style="gap:6px">${ic('plus', 16, 1.8)}To'lov qo'shish</div>
    <div class="btn secondary sm" style="gap:6px">${ic('bell', 16)}Eslatma</div>
    <div class="btn secondary sm" style="gap:6px">${ic('gift', 16)}Kechirish</div>
  </div>

  <div class="sec"><span class="title">Tarix</span><span class="label">3 ta yozuv</span></div>
  <div class="card pad">${tl}</div>

  <div class="sec"><span class="title">Izoh</span></div>
  <div class="card pad" style="font-size:15px;color:var(--ink-2);line-height:1.5">Mashina ta'miri uchun oldi. Oylikdan keyin qolganini bir yo'la qaytaraman dedi.</div>
</div>
${tabbar('debt')}`;
  page('06-qarz-detail.html', 'Ali Karimov', body);
}

/* ================= 07 KREDITLAR ================= */
function screen7() {
  const loanCard = (o) => `
  <div class="card" style="margin-top:12px">
    <div style="padding:16px 16px 14px">
      <div style="display:flex;align-items:center;gap:12px">
        <div class="cat" style="width:40px;height:40px;background:var(--line-2);color:var(--ink)">${ic(o.icon, 20)}</div>
        <div style="flex:1;min-width:0"><div style="font-size:15px;font-weight:600">${o.t}</div><div class="label">${o.s}</div></div>
        <span class="faint">${ic('chevR', 18)}</span>
      </div>
      <div style="display:flex;gap:6px;margin-top:12px">${o.tags.map(t => `<span class="tag">${t}</span>`).join('')}</div>
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:16px">
        <span class="label">${o.ll}</span>
        <span><span class="disp num" style="font-size:20px">${fmt(o.left)}</span><span class="muted" style="font-size:13px"> ${o.lu || "so'm"}</span></span>
      </div>
      <div class="bar" style="margin-top:10px"><i style="width:${o.p}%;${o.barC ? 'background:' + o.barC : ''}"></i></div>
      <div style="display:flex;justify-content:space-between;margin-top:8px;font-size:12px" class="muted num"><span>${o.pl}</span><span>${o.pr}</span></div>
    </div>
    <div style="border-top:1px solid var(--line-2);padding:12px 16px;display:flex;justify-content:space-between;align-items:center">
      <span style="font-size:13px"><span class="muted">${o.nl} </span><b style="font-weight:600">${o.nd}</b></span>
      <span class="amt">${fmt(o.na)}</span>
    </div>
  </div>`;
  const body = `
${statusBar()}
<div class="topbar"><span class="h1">Kreditlar</span><div style="height:40px"></div></div>
<div class="wrap">
  <div style="margin-top:8px">
    <div class="label">Jami qolgan qarz</div>
    <div class="hero" style="margin-top:6px"><span class="v disp num">${fmt(LOANS_TOTAL)}</span><span class="u">so'm</span></div>
  </div>
  <div class="card" style="display:grid;grid-template-columns:1fr 1fr;margin-top:20px">
    <div style="padding:14px 16px"><div class="label" style="font-size:12px">Oylik to'lov jami</div><div class="disp num" style="font-size:18px;margin-top:4px">${fmt(LOANS_MONTHLY)}</div></div>
    <div style="padding:14px 16px;border-left:1px solid var(--line-2)"><div class="label" style="font-size:12px">Keyingi to'lov</div><div style="font-size:18px;margin-top:4px;font-weight:600;letter-spacing:-0.02em">20-noyabr <span class="badge grey" style="vertical-align:3px;margin-left:2px">4 kun</span></div></div>
  </div>

  ${loanCard({ icon: 'car', t: 'Avtokredit', s: 'Kapitalbank, bank krediti', tags: ['Annuitet', '24% yillik', '36 oy'], ll: 'Qolgan qarz', left: LOAN_LEFT, p: 38.9, pl: "14 / 36 to'langan", pr: '39%', nl: "Keyingi:", nd: '20-noyabr', na: LOAN_PAY })}
  ${loanCard({ icon: 'phone', t: 'Telefon', s: 'Uzum Nasiya', tags: ['Nasiya', 'Flat', 'Ustama 26%'], ll: 'Qolgan qarz', left: NASIYA_LEFT, p: 33.3, pl: "4 / 12 to'langan", pr: `Jami narx ${fmt(7560000)}`, nl: 'Keyingi:', nd: '25-noyabr', na: 630000 })}
  ${loanCard({ icon: 'card', t: 'Humo kredit karta', s: 'Kredit karta', tags: ['Limit 10 mln', '0% 50 kungacha'], ll: 'Ishlatilgan', left: CARD_USED, p: 23, barC: 'var(--ink-2)', pl: `Limit ${fmt(10000000)}`, pr: `Mavjud ${fmt(7700000)}`, nl: 'Minimal to\'lov:', nd: '28-noyabr', na: 300000 })}

  <div class="btn secondary" style="margin-top:16px">${ic('plus', 20, 1.8)}Kredit qo'shish</div>
</div>
${tabbar('loan')}`;
  page('07-kreditlar.html', 'Kreditlar', body);
}

/* ================= 08 KREDIT DETAIL ================= */
function screen8() {
  // full annuity schedule
  const P0 = 30000000, r = 0.02, n = 36, A = LOAN_PAY;
  let b = P0; const sch = [];
  const mon = ['yan', 'fev', 'mar', 'apr', 'may', 'iyun', 'iyul', 'avg', 'sen', 'okt', 'noy', 'dek'];
  for (let k = 1; k <= n; k++) {
    const i = Math.round(b * r); let p = A - i; if (k === n) p = b; b -= p;
    const m = (8 + k - 1) % 12, y = 2025 + Math.floor((8 + k - 1) / 12); // #1 = 20-sen-2025
    sch.push({ k, d: `20-${mon[m]}`, y, p, i, t: p + i, b });
  }
  if (sch[13].b !== LOAN_LEFT) throw new Error('schedule mismatch ' + sch[13].b);
  const rowsHtml = sch.slice(12, 18).map(s => {
    const paid = s.k <= 14, next = s.k === 15;
    const st = paid ? `<span class="acc" style="display:inline-flex">${ic('check', 16, 2)}</span>` : next ? '<span class="badge acc" style="height:18px;padding:0 6px;font-size:10px">keyingi</span>' : '<span class="faint">—</span>';
    return `<tr style="${next ? 'background:var(--accent-soft);' : ''}${paid ? 'color:var(--muted);' : ''}">
      <td>${s.k}</td><td>${s.d}${s.y !== 2026 ? `<span class="faint"> ’${String(s.y).slice(2)}</span>` : ''}</td><td class="n">${fmt(s.p)}</td><td class="n">${fmt(s.i)}</td><td class="n" style="font-weight:${next ? 600 : 500};color:${paid ? 'var(--muted)' : 'var(--ink)'}">${fmt(s.t)}</td><td class="c">${st}</td></tr>`;
  }).join('');
  const C = 2 * Math.PI * 34, frac = 14 / 36;
  const meta = [
    ['Asosiy summa', fmt(30000000)], ['Foiz', '24% yillik'], ['Muddat', '36 oy'],
    ['Sxema', 'Annuitet'], ['Boshlangan', '20-avg 2025'], ["Oylik to'lov", fmt(LOAN_PAY)],
  ].map(([l, v], i) => `<div style="padding:12px 16px;${i % 2 ? 'border-left:1px solid var(--line-2);' : ''}${i > 1 ? 'border-top:1px solid var(--line-2);' : ''}"><div class="label" style="font-size:12px">${l}</div><div class="num" style="font-size:15px;font-weight:600;margin-top:2px">${v}</div></div>`).join('');
  const body = `
<style>
.sch{width:100%;border-collapse:collapse;font-size:12px;font-variant-numeric:tabular-nums}
.sch th{font-weight:500;color:var(--faint);text-align:left;padding:10px 4px;border-bottom:1px solid var(--line-2);font-size:11px}
.sch td{padding:11px 4px;border-bottom:1px solid var(--line-2);white-space:nowrap}
.sch tr:last-child td{border-bottom:0}
.sch th:first-child,.sch td:first-child{padding-left:14px}
.sch th:last-child,.sch td:last-child{padding-right:14px}
.sch .n{text-align:right} .sch .c{text-align:center}
.sch th.n{text-align:right} .sch th.c{text-align:center}
</style>
${statusBar()}
<div class="topbar nav"><div class="icon-btn">${ic('back', 22)}</div><span style="font-size:15px;font-weight:600">Kredit</span><div class="icon-btn">${ic('dots', 22)}</div></div>
<div class="wrap">
  <div style="display:flex;align-items:center;gap:12px;margin-top:8px">
    <div class="cat" style="width:44px;height:44px;background:var(--line-2);color:var(--ink)">${ic('car', 22)}</div>
    <div><div style="font-size:22px;font-weight:600;letter-spacing:-0.02em">Avtokredit</div><div class="label">Kapitalbank, bank krediti</div></div>
  </div>

  <div style="display:flex;align-items:center;justify-content:space-between;margin-top:28px">
    <div>
      <div class="label">Qolgan</div>
      <div class="hero" style="margin-top:6px"><span class="disp num" style="font-size:36px;line-height:1.05">${fmt(LOAN_LEFT)}</span><span class="u" style="font-size:15px">so'm</span></div>
      <div class="label" style="margin-top:6px">Tugash sanasi: 20-avg 2028</div>
    </div>
    <div style="position:relative;width:84px;height:84px;flex:none">
      <svg width="84" height="84" viewBox="0 0 84 84"><circle cx="42" cy="42" r="34" fill="none" stroke="var(--track)" stroke-width="7"/>
      <circle cx="42" cy="42" r="34" fill="none" stroke="var(--accent)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(C * frac).toFixed(2)} ${C.toFixed(2)}" transform="rotate(-90 42 42)"/></svg>
      <div style="position:absolute;inset:0;display:grid;place-content:center;text-align:center"><div class="num" style="font-size:15px;font-weight:600">14/36</div><div style="font-size:10px;color:var(--muted)">to'lov</div></div>
    </div>
  </div>

  <div class="card" style="display:grid;grid-template-columns:1fr 1fr;margin-top:24px">${meta}</div>

  <div class="btn primary" style="margin-top:16px">${ic('check', 20, 1.8)}To'lov qildim</div>
  <div class="btn secondary" style="margin-top:8px">Muddatidan oldin to'lash</div>

  <div class="sec"><span class="title">To'lov jadvali</span><span class="link">Hammasini ko'rish ${ic('chevR', 14, 1.8)}</span></div>
  <div class="card" style="overflow:hidden">
    <table class="sch">
      <thead><tr><th>№</th><th>Sana</th><th class="n">Asosiy</th><th class="n">Foiz</th><th class="n">Jami</th><th class="c">Holat</th></tr></thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  </div>
  <div class="label" style="font-size:12px;margin-top:10px;padding:0 4px">To'langan: ${fmt(14 * LOAN_PAY)} so'm, shundan foiz ${fmt(sch.slice(0, 14).reduce((s, x) => s + x.i, 0))} so'm</div>
</div>
${tabbar('loan')}`;
  page('08-kredit-detail.html', 'Avtokredit', body);
}

[screen1, screen2, screen3, screen4, screen5, screen6, screen7, screen8].forEach(f => f());
console.log('built', fs.readdirSync(OUT));
