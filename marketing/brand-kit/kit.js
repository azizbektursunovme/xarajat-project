// Xarajat brand kit v2 ("Tungi daftar"): Instagram templates in the dark, glass, one-accent genre.
// Run: node -r <win-shim.js> marketing/brand-kit/kit.js [filter]  ->  marketing/brand-kit/out/*.png
// Real app screens come from screens.js (run it first). Every visual is drawn here in HTML/CSS: no stock art.
const path = require('path');
const fs = require('fs');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');

const OUT = path.join(__dirname, 'out');
const SCREENS = path.join(__dirname, 'screens');
const img = f => 'data:image/png;base64,' + fs.readFileSync(path.join(SCREENS, f)).toString('base64');

/* ───────── tokens ───────── */
const T = {
  night: '#0A0C14', night2: '#11152A', line: 'rgba(143,160,255,.18)',
  signal: '#3D5BFF', glow: '#8E9CFF', paper: '#F4EFE4', ink: '#15161C',
  text: '#F3F4FA', muted: '#8B91A8', inc: '#4ADE80', exp: '#FF7F6E',
};
const BOT = '@xarajatttbot';

const FONTS = `<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@600;700;800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet">`;

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1080px;height:1350px;-webkit-font-smoothing:antialiased}
.page{position:relative;width:1080px;height:1350px;overflow:hidden;font-family:Inter,sans-serif;color:${T.text};
  background:
    radial-gradient(60% 45% at var(--gx,70%) var(--gy,62%), rgba(61,91,255,.42), rgba(61,91,255,0) 70%),
    radial-gradient(circle at 1px 1px, rgba(255,255,255,.05) 1px, transparent 1.5px) 0 0/28px 28px,
    linear-gradient(180deg, #0B0E19 0%, ${T.night} 60%, #07080E 100%)}
.page.light{color:${T.ink};background:
    radial-gradient(55% 40% at var(--gx,70%) var(--gy,62%), rgba(61,91,255,.16), rgba(61,91,255,0) 70%),
    radial-gradient(circle at 1px 1px, rgba(21,22,28,.06) 1px, transparent 1.5px) 0 0/28px 28px,
    ${T.paper}}
.hd{position:absolute;left:72px;right:72px;top:64px;display:flex;align-items:center;gap:16px;z-index:5}
.hd .wm{font:800 34px/1 Manrope;letter-spacing:-.01em}
.hd .h{margin-left:auto;font:500 22px/1 'JetBrains Mono';color:${T.muted}}
.light .hd .h{color:#6B6A73}
h1{position:relative;z-index:4;font:800 92px/1.02 Manrope;letter-spacing:-.025em;text-wrap:balance}
h1 em{font-style:normal;color:${T.glow}}
.light h1 em{color:${T.signal}}
.sub{position:relative;z-index:4;font:500 32px/1.4 Inter;color:#C3C8DA;margin-top:22px;max-width:820px}
.light .sub{color:#4A4B55}
.pills{display:flex;gap:12px;flex-wrap:wrap;position:relative;z-index:4}
.pill{display:inline-flex;align-items:center;gap:10px;padding:12px 20px;border-radius:999px;border:1.5px solid rgba(143,160,255,.45);background:rgba(61,91,255,.10);font:600 22px/1 Inter;color:${T.text}}
.pill::before{content:'';width:9px;height:9px;border-radius:50%;background:${T.glow};box-shadow:0 0 12px ${T.glow}}
.light .pill{color:${T.ink};border-color:rgba(61,91,255,.4);background:rgba(61,91,255,.06)}
.light .pill::before{background:${T.signal};box-shadow:none}
.glass{position:absolute;z-index:6;border-radius:28px;padding:26px 30px;
  background:linear-gradient(135deg, rgba(255,255,255,.16), rgba(255,255,255,.04));
  border:1.5px solid rgba(170,184,255,.38);backdrop-filter:blur(18px);
  box-shadow:0 24px 60px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.28)}
.light .glass{background:linear-gradient(135deg, rgba(255,255,255,.92), rgba(255,255,255,.7));border-color:rgba(61,91,255,.25);box-shadow:0 24px 60px rgba(30,34,60,.18), inset 0 1px 0 #fff;color:${T.ink}}
.glass .k{font:500 22px/1.2 Inter;color:#AEB4C8}
.light .glass .k{color:#6B6A73}
.glass .v{font:700 40px/1.1 Inter;font-variant-numeric:tabular-nums;margin-top:6px}
.stamp{display:inline-block;border:3px solid currentColor;border-radius:8px;padding:7px 12px 5px;font:700 18px/1 'JetBrains Mono';letter-spacing:.14em;text-transform:uppercase;transform:rotate(-3deg)}
.phone{position:absolute;z-index:3;width:470px;border-radius:66px;padding:62px 14px 14px;background:#05060A;
  border:1.5px solid rgba(255,255,255,.16);box-shadow:0 50px 120px rgba(61,91,255,.35), 0 30px 60px rgba(0,0,0,.6), inset 0 0 0 2px #1A1D2B}
.phone img{display:block;width:100%;border-radius:10px 10px 54px 54px}
.phone::after{content:'';position:absolute;top:18px;left:50%;width:120px;height:34px;margin-left:-60px;border-radius:20px;background:#05060A}
.stub{position:absolute;left:0;right:0;bottom:0;height:150px;z-index:8;background:${T.paper};color:${T.ink};display:flex;align-items:center;padding:16px 72px 0;gap:22px}
.stub::before{content:'';position:absolute;left:0;right:0;top:-17px;height:18px;background:url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='36' height='18'><polygon points='0,18 18,0 36,18' fill='${T.paper}'/></svg>`)}") repeat-x;background-size:36px 18px}
.stub .l{min-width:0;font:600 24px/1.3 Inter;color:#4A4B55}
.stub .l b{display:block;font:800 36px/1.15 Manrope;color:${T.ink}}
.stub .btn{margin-left:auto;flex-shrink:0;white-space:nowrap;display:flex;align-items:center;gap:14px;background:${T.signal};color:#fff;font:700 30px/1 'JetBrains Mono';padding:24px 34px;border-radius:999px;box-shadow:0 12px 30px rgba(61,91,255,.35)}
.light .stub{background:${T.ink};color:${T.text}}
.light .stub::before{background:url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='36' height='18'><polygon points='0,18 18,0 36,18' fill='${T.ink}'/></svg>`)}") repeat-x;background-size:36px 18px}
.light .stub .l{color:#AEB4C8}.light .stub .l b{color:${T.text}}
`;

/* ───────── components ───────── */
const LOGO = (s = 60) => `<svg width="${s}" height="${s}" viewBox="0 0 512 512"><rect width="512" height="512" rx="120" fill="${T.signal}"/><g transform="rotate(-6 256 256) translate(256 256) scale(1.06) translate(-256 -256)"><polygon points="160,108 173.71,92 187.43,108 201.14,92 214.86,108 228.57,92 242.29,108 256,92 269.71,108 283.43,92 297.14,108 310.86,92 324.57,108 338.29,92 352,108 352,404 338.29,420 324.57,404 310.86,420 297.14,404 283.43,420 269.71,404 256,420 242.29,404 228.57,420 214.86,404 201.14,420 187.43,404 173.71,420 160,404" fill="#FBF8F1"/><rect x="188" y="162" width="56" height="20" fill="${T.signal}"/><rect x="206" y="144" width="20" height="56" fill="${T.signal}"/><rect x="262" y="162" width="62" height="20" fill="#1C1A16"/><rect x="188" y="230" width="56" height="20" fill="#B8301C"/><rect x="262" y="230" width="62" height="20" fill="#1C1A16"/><rect x="188" y="282" width="136" height="10" fill="#1C1A16"/><rect x="188" y="300" width="136" height="4" fill="#1C1A16"/><rect x="236" y="330" width="88" height="30" fill="#1C1A16"/></g></svg>`;

const header = () => `<div class="hd">${LOGO(58)}<span class="wm">Xarajat</span><span class="h">${BOT}</span></div>`;
const stub = (lead = 'Telegram ichida, yuklab olish shart emas', bold = 'Bepul boshlang') =>
  `<div class="stub"><div class="l"><b>${bold}</b>${lead}</div><div class="btn">${BOT} →</div></div>`;
const pills = list => `<div class="pills">${list.map(p => `<span class="pill">${p}</span>`).join('')}</div>`;
const phone = (file, style) => `<div class="phone" style="${style}"><img src="${img(file)}"></div>`;

// the brand's hero object: the torn receipt as a thick, lit glass slab (stacked layers fake the depth)
const RECEIPT_PTS = '0,12 8,0 16,12 24,0 32,12 40,0 48,12 56,0 64,12 72,0 80,12 88,0 96,12 104,0 112,12 120,0 128,12 136,0 144,12 144,268 136,280 128,268 120,280 112,268 104,280 96,268 88,280 80,268 72,280 64,268 56,280 48,268 40,280 32,268 24,280 16,268 8,280 0,268';
const glassReceipt = (w, style, light = false) => {
  const h = w * 280 / 144;
  const layers = Array.from({ length: 14 }, (_, i) => {
    const t = i / 13;
    const c = light ? `rgba(61,91,255,${0.10 + 0.25 * t})` : `rgba(${Math.round(24 + 30 * t)},${Math.round(34 + 50 * t)},${Math.round(140 + 100 * t)},${0.55 + 0.4 * t})`;
    return `<svg viewBox="-2 -2 148 284" style="position:absolute;inset:0;transform:translate(${(13 - i) * 1.6}px,${(13 - i) * 1.6}px)"><polygon points="${RECEIPT_PTS}" fill="${c}"/></svg>`;
  }).join('');
  const face = `<svg viewBox="-2 -2 148 284" style="position:absolute;inset:0;overflow:visible">
    <defs>
      <linearGradient id="gf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${light ? '#ffffff' : '#9fb0ff'}" stop-opacity="${light ? .95 : .55}"/><stop offset=".55" stop-color="${light ? '#e9edff' : '#3d5bff'}" stop-opacity="${light ? .85 : .28}"/><stop offset="1" stop-color="${light ? '#c9d2ff' : '#1a2a9a'}" stop-opacity="${light ? .9 : .45}"/></linearGradient>
      <linearGradient id="gs" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset=".45" stop-color="#b8c4ff" stop-opacity=".35"/><stop offset="1" stop-color="#8e9cff" stop-opacity=".8"/></linearGradient>
      <filter id="gl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>
    <polygon points="${RECEIPT_PTS}" fill="url(#gf)" stroke="url(#gs)" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M10 26 L60 18" stroke="#fff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>
    <g filter="url(#gl)">
      <rect x="22" y="52" width="34" height="11" rx="2.5" fill="${light ? T.signal : '#b8c4ff'}"/><rect x="33.5" y="40.5" width="11" height="34" rx="2.5" fill="${light ? T.signal : '#b8c4ff'}"/>
      <rect x="22" y="98" width="34" height="11" rx="2.5" fill="${T.exp}"/>
    </g>
    <rect x="70" y="52" width="52" height="11" rx="2.5" fill="${light ? T.ink : '#fff'}" fill-opacity=".85"/>
    <rect x="70" y="98" width="52" height="11" rx="2.5" fill="${light ? T.ink : '#fff'}" fill-opacity=".85"/>
    <rect x="22" y="134" width="100" height="6" rx="2" fill="${light ? T.ink : '#fff'}" fill-opacity=".7"/>
    <rect x="22" y="148" width="100" height="2.5" rx="1" fill="${light ? T.ink : '#fff'}" fill-opacity=".55"/>
    <rect x="62" y="176" width="60" height="18" rx="3" fill="${light ? T.ink : '#fff'}" fill-opacity=".85"/>
  </svg>`;
  return `<div style="position:absolute;z-index:4;width:${w}px;height:${h}px;${style}">
    <div style="position:absolute;inset:-30%;background:radial-gradient(closest-side, rgba(61,91,255,${light ? .25 : .55}), rgba(61,91,255,0));filter:blur(10px)"></div>
    <div style="position:absolute;inset:0;filter:drop-shadow(0 40px 50px rgba(0,0,0,${light ? .18 : .5}))">${layers}${face}</div></div>`;
};

/* ───────── posts (1080×1350) ───────── */
const POSTS = {};

POSTS['01-qarz'] = () => `<div class="page" style="--gx:68%;--gy:66%">
${header()}
<div style="position:absolute;left:72px;right:72px;top:178px">
  ${pills(['Bepul', 'Telegram ichida'])}
  <h1 style="margin-top:30px">Qarz berdingizmi?<br><em>Unutilmaydi.</em></h1>
  <p class="sub">Kim, qancha, qachongacha. Muddat o‘tsa, daftar ko‘rsatadi. Do‘stingiz qarzni tasdiqlaydi.</p>
</div>
${phone('dark-debts.png', 'left:520px;top:640px;transform:rotate(6deg)')}
<div class="glass" style="left:72px;top:780px;width:470px">
  <div style="display:flex;justify-content:space-between;align-items:center"><span style="font:600 30px/1.1 Inter">Ali Karimov</span><span class="v" style="color:${T.inc};margin:0;font-size:34px">+1 200 000</span></div>
  <div class="k" style="margin-top:10px">Qaytarishi kerak edi: 15-noyabr</div>
  <div style="margin-top:16px;color:${T.exp}"><span class="stamp">2 kun o‘tdi</span></div>
</div>
<div class="glass" style="left:120px;top:1010px;width:420px;padding:22px 28px;white-space:nowrap">
  <div class="k">Sardor · muddat 25-noyabr</div>
  <div style="display:flex;align-items:center;gap:14px;margin-top:8px"><span class="v" style="margin:0;font-size:34px">+500 000</span><span class="stamp" style="color:${T.glow};font-size:16px">8 kun qoldi</span></div>
</div>
${stub('Kim kimga qarz, hammasi bir joyda', 'Qarz daftaringiz Telegramda')}
</div>`;

POSTS['02-byudjet'] = () => `<div class="page" style="--gx:50%;--gy:52%">
${header()}
<div style="position:absolute;left:72px;right:72px;top:190px;text-align:center">
  <div style="display:flex;justify-content:center">${pills(['Oylik byudjet', 'Har kuni hisoblanadi'])}</div>
  <p style="font:600 38px/1.2 Inter;color:#C3C8DA;margin-top:56px">Bugun yana sarflash mumkin</p>
  <div style="display:flex;justify-content:center;align-items:baseline;gap:20px;margin-top:6px"><span style="font:800 210px/1 Manrope;letter-spacing:-.045em;font-variant-numeric:tabular-nums">431 500</span><span style="font:700 56px/1 Manrope;color:${T.glow}">so‘m</span></div>
</div>
<div class="glass" style="left:110px;right:110px;top:690px;padding:34px 40px">
  <div style="display:flex;justify-content:space-between" class="k"><span>Noyabr byudjeti</span><span style="font-family:'JetBrains Mono'">9 000 000</span></div>
  <div style="display:flex;height:58px;margin-top:20px;border-radius:14px;overflow:hidden;border:1.5px solid rgba(170,184,255,.38)">
    <div style="width:22%;background:${T.text}"></div>
    <div style="width:11%;background:repeating-linear-gradient(45deg,${T.text} 0 3px,transparent 3px 10px)"></div>
    <div style="flex:1;display:flex;align-items:center;justify-content:center;background:rgba(61,91,255,.35);font:700 26px/1 'JetBrains Mono';color:#fff">6 mln qoldi</div>
  </div>
  <div style="display:flex;justify-content:space-between;margin-top:22px">
    <div><div class="k">Oy oxirigacha qoldi</div><div class="v">6 041 000</div></div>
    <div style="text-align:right"><div class="k">Kun</div><div class="v">14</div></div>
  </div>
</div>
<p class="sub" style="position:absolute;left:110px;right:110px;top:1010px;text-align:center;margin:0">Byudjetni bir marta kiriting. Daftar qolgan pulni qolgan kunlarga bo‘lib beradi.</p>
${stub('Ko‘p sarflasangiz, ertangisi kamayadi', 'Har kuni aniq raqam')}
</div>`;

POSTS['03-pul-qayerga'] = () => `<div class="page" style="--gx:50%;--gy:60%">
${header()}
<div style="position:absolute;left:72px;right:72px;top:178px">
  ${pills(['Hisobot', 'Kategoriyalar'])}
  <h1 style="margin-top:30px;font-size:104px">Pul qayerga<br><em>ketdi?</em></h1>
</div>
${glassReceipt(300, 'left:390px;top:560px;transform:rotate(-8deg)')}
<div class="glass" style="left:72px;top:560px;padding:20px 26px"><div class="k">Uy/kommunal</div><div class="v">63%</div></div>
<div class="glass" style="left:96px;top:830px;padding:20px 26px"><div class="k">Oziq-ovqat</div><div class="v">35%</div></div>
<div class="glass" style="right:72px;top:640px;padding:20px 26px"><div class="k">Kafe</div><div class="v">2%</div></div>
<div class="glass" style="right:96px;top:900px;padding:20px 26px"><div class="k">Bu oy chiqim</div><div class="v" style="color:${T.exp}">−2 959 000</div></div>
${stub('Har bir so‘m o‘z kategoriyasida', 'Oy oxirida javob tayyor')}
</div>`;

// light variant for grid rhythm
POSTS['04-light-bitta-joyda'] = () => `<div class="page light" style="--gx:66%;--gy:66%">
${header()}
<div style="position:absolute;left:72px;right:72px;top:178px">
  ${pills(['Xarajat', 'Qarz', 'Kredit'])}
  <h1 style="margin-top:30px">Hammasi <em>bitta</em><br>daftarda.</h1>
  <p class="sub">Xarajat, kirim, qarz va kreditlar. Ilova yuklamasdan, Telegramning o‘zida.</p>
</div>
${phone('light-home.png', 'left:300px;top:610px;transform:rotate(-4deg)')}
${glassReceipt(150, 'left:110px;top:760px;transform:rotate(-12deg)', true)}
<div class="glass" style="right:72px;top:900px;padding:20px 26px"><div class="k">Bugun yana</div><div class="v">431 500 so‘m</div></div>
${stub('Asosiy funksiyalar bepul', 'Bitta «Start» bilan boshlang')}
</div>`;

/* ───────── story (1080×1920) ───────── */
POSTS['story-qarz'] = () => `<div class="page" style="--gx:60%;--gy:58%;height:1920px">
${header().replace('top:64px', 'top:230px')}
<div style="position:absolute;left:72px;right:72px;top:340px">
  ${pills(['Yangi post'])}
  <h1 style="margin-top:30px;font-size:110px">Qarz berdingizmi?<br><em>Unutilmaydi.</em></h1>
</div>
${phone('dark-debts.png', 'left:300px;top:760px;width:520px;transform:rotate(5deg)')}
<div class="glass" style="left:72px;top:1060px;width:440px">
  <div style="display:flex;justify-content:space-between;align-items:center"><span style="font:600 30px/1.1 Inter">Ali Karimov</span><span class="v" style="color:${T.inc};margin:0;font-size:32px">+1 200 000</span></div>
  <div style="margin-top:14px;color:${T.exp}"><span class="stamp">2 kun o‘tdi</span></div>
</div>
<div style="position:absolute;left:0;right:0;bottom:0;height:250px;background:${T.night};z-index:7"></div>
<div style="position:absolute;left:0;right:0;bottom:250px;height:150px">${stub('Telegram ichida, bepul', 'Batafsil: profildagi post')}</div>
</div>`;

const html = body => `<!doctype html><html><head><meta charset="utf-8">${FONTS}<style>${CSS}</style></head><body>${body}</body></html>`;

module.exports = { T, CSS, FONTS, LOGO, glassReceipt };

if (require.main === module) (async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const only = process.argv[2];
  for (const [name, fn] of Object.entries(POSTS)) {
    if (only && !name.includes(only)) continue;
    const story = name.startsWith('story');
    const page = await b.newPage({ viewport: { width: 1080, height: story ? 1920 : 1350 } });
    await page.setContent(html(fn()), { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    if (story) await page.addStyleTag({ content: 'html,body{height:1920px}' });
    await page.screenshot({ path: path.join(OUT, name + '.png') });
    await page.close();
    console.log('ok', name);
  }
  await b.close();
})();
