// Xarajat brand kit v3: the agency look (3D fluffy shapes, giant words, weight contrast, highlight boxes)
// in the app's own colours (paper #F1ECE1, ink #1C1A16, signal blue #2436C9, night #121110).
// Run: node -r <win-shim.js> marketing/brand-kit/kit3.js [filter] -> marketing/brand-kit/out3/*.png
// Needs: shapes/*.png (render-fluffy.js) and screens/*.png (screens.js).
const path = require('path');
const fs = require('fs');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');

const OUT = path.join(__dirname, 'out3');
const uri = (dir, f) => 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, dir, f)).toString('base64');
const shape = n => uri('shapes', n + '.png');
const screen = n => uri('screens', n);

const C = {
  paper: '#F1ECE1', paper2: '#FBF8F1', ink: '#1C1A16', ink2: '#47423A', muted: '#5F584C', rule: '#CBC2AF',
  signal: '#2436C9', glow: '#8E9CFF', night: '#121110', night2: '#1C1A17', nightText: '#EDE7DA', nightMuted: '#AAA393',
  exp: '#B3261E', inc: '#1B7A3B', expD: '#FF7F6E', incD: '#6FD291',
};
const BOT = '@xarajatttbot';
const FONTS = `<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;800;900&family=Newsreader:ital,opsz,wght@1,6..72,500;1,6..72,600&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet">`;

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1080px;height:1350px;-webkit-font-smoothing:antialiased}
.page{position:relative;width:1080px;height:1350px;overflow:hidden;font-family:Inter,sans-serif}
.light{background:${C.paper};color:${C.ink}}
.dark{background:radial-gradient(70% 55% at var(--gx,65%) var(--gy,58%), rgba(36,54,201,.55), rgba(36,54,201,0) 70%), ${C.night};color:${C.nightText}}
.blue{background:radial-gradient(80% 60% at 70% 30%, #3B4FE0 0%, ${C.signal} 45%, #18248F 100%);color:${C.paper2}}
.grid::before{content:'';position:absolute;inset:0;background:linear-gradient(90deg, transparent calc(100% - 1px), var(--line) 0) 0 0/270px 100%, linear-gradient(180deg, transparent calc(100% - 1px), var(--line) 0) 0 0/100% 337.5px;pointer-events:none}
.light{--line:rgba(28,26,22,.07)} .dark{--line:rgba(237,231,218,.06)} .blue{--line:rgba(251,248,241,.10)}
.top{position:absolute;left:72px;right:72px;top:60px;display:flex;align-items:center;gap:14px;z-index:9}
.top .wm{font:800 30px/1 Inter;letter-spacing:-.02em}
.top .tags{margin-left:auto;text-align:right;font:500 17px/1.35 'JetBrains Mono';letter-spacing:.14em;text-transform:uppercase;opacity:.75}
.h{position:relative;z-index:6;font:300 96px/1.0 Inter;letter-spacing:-.035em}
.h b{font-weight:800}
.h i{font-family:Newsreader,serif;font-style:italic;font-weight:500;letter-spacing:-.02em;color:${C.signal}}
.dark .h i{color:${C.glow}} .blue .h i{color:${C.paper2}}
.box{display:inline-block;background:${C.signal};color:${C.paper2};padding:2px 18px 10px;margin:4px 0;font-weight:800;line-height:1}
.dark .box{background:${C.glow};color:${C.night}}
.sub{position:relative;z-index:6;font:400 30px/1.42 Inter;max-width:640px;margin-top:26px;color:${C.ink2}}
.sub u{text-decoration:none;font-weight:600;color:${C.signal};box-shadow:inset 0 -3px 0 ${C.signal}}
.dark .sub{color:${C.nightMuted}} .dark .sub u{color:${C.glow};box-shadow:inset 0 -3px 0 ${C.glow}}
.blue .sub{color:rgba(251,248,241,.85)} .blue .sub u{color:#fff;box-shadow:inset 0 -3px 0 #fff}
.giant{position:absolute;z-index:1;font:900 360px/0.8 Inter;letter-spacing:-.06em;white-space:nowrap;color:${C.signal};opacity:.1}
.dark .giant{color:transparent;-webkit-text-stroke:2px rgba(142,156,255,.35);opacity:1}
.obj{position:absolute;z-index:4;filter:drop-shadow(0 40px 50px rgba(28,26,22,.28))}
.dark .obj{filter:drop-shadow(0 40px 60px rgba(0,0,0,.55))}
.mono{font-family:'JetBrains Mono';letter-spacing:.14em;text-transform:uppercase}
.bar{position:absolute;left:0;right:0;bottom:0;height:116px;z-index:10;display:flex;align-items:center;gap:16px;padding:0 72px;font:500 22px/1.2 Inter}
.light .bar{background:${C.signal};color:${C.paper2}}
.dark .bar{background:#121110;border-top:1px solid var(--line)}
.blue .bar{border-top:1px solid var(--line)}
.bar .wm{font:800 28px/1 Inter;letter-spacing:-.02em}
.bar .mid{margin-left:auto;margin-right:40px;font:500 16px/1.3 'JetBrains Mono';letter-spacing:.1em;text-transform:uppercase;opacity:.8;text-align:right}
.bar .h2{font:700 26px/1 'JetBrains Mono'}
.glass{position:absolute;z-index:7;border-radius:26px;padding:24px 28px;background:linear-gradient(135deg, rgba(255,255,255,.14), rgba(255,255,255,.04));border:1.5px solid rgba(170,184,255,.35);backdrop-filter:blur(16px);box-shadow:0 24px 60px rgba(0,0,0,.4), inset 0 1px 0 rgba(255,255,255,.25)}
.light .glass{background:rgba(251,248,241,.82);border-color:rgba(36,54,201,.18);box-shadow:0 24px 60px rgba(28,26,22,.14), inset 0 1px 0 #fff}
.phone{position:absolute;z-index:3;width:440px;border-radius:62px;padding:58px 13px 13px;background:#0B0A09;border:1.5px solid rgba(255,255,255,.14);box-shadow:0 50px 110px rgba(36,54,201,.35), 0 30px 60px rgba(0,0,0,.55)}
.phone img{display:block;width:100%;border-radius:10px 10px 50px 50px}
.phone::after{content:'';position:absolute;top:17px;left:50%;width:110px;height:30px;margin-left:-55px;border-radius:18px;background:#0B0A09}
.stamp{display:inline-block;border:3px solid currentColor;border-radius:8px;padding:7px 12px 5px;font:700 18px/1 'JetBrains Mono';letter-spacing:.14em;text-transform:uppercase;transform:rotate(-3deg)}
`;

const LOGO = (s = 54, bg = C.signal) => `<svg width="${s}" height="${s}" viewBox="0 0 512 512"><rect width="512" height="512" rx="120" fill="${bg}"/><g transform="rotate(-6 256 256) translate(256 256) scale(1.06) translate(-256 -256)"><polygon points="160,108 173.71,92 187.43,108 201.14,92 214.86,108 228.57,92 242.29,108 256,92 269.71,108 283.43,92 297.14,108 310.86,92 324.57,108 338.29,92 352,108 352,404 338.29,420 324.57,404 310.86,420 297.14,404 283.43,420 269.71,404 256,420 242.29,404 228.57,420 214.86,404 201.14,420 187.43,404 173.71,420 160,404" fill="#FBF8F1"/><rect x="188" y="162" width="56" height="20" fill="${C.signal}"/><rect x="206" y="144" width="20" height="56" fill="${C.signal}"/><rect x="262" y="162" width="62" height="20" fill="#1C1A16"/><rect x="188" y="230" width="56" height="20" fill="#B8301C"/><rect x="262" y="230" width="62" height="20" fill="#1C1A16"/><rect x="188" y="282" width="136" height="10" fill="#1C1A16"/><rect x="188" y="300" width="136" height="4" fill="#1C1A16"/><rect x="236" y="330" width="88" height="30" fill="#1C1A16"/></g></svg>`;

const top = (tags, logoBg) => `<div class="top">${LOGO(52, logoBg)}<span class="wm">Xarajat</span><span class="tags">${tags.join('<br>')}</span></div>`;
const bar = (mid = 'Telegram ichida<br>bepul boshlang', bg) => `<div class="bar">${LOGO(48, bg)}<span class="wm">Xarajat</span><span class="mid">${mid}</span><span class="h2">${BOT}</span></div>`;
const obj = (n, w, style) => `<img class="obj" src="${shape(n)}" style="width:${w}px;${style}">`;
const phone = (n, style) => `<div class="phone" style="${style}"><img src="${screen(n)}"></div>`;

const POSTS = {};

// 1. light · giant word · 3D receipt: the hook
POSTS['01-pul-qayerga'] = () => `<div class="page light grid">
${top(['Xarajat', 'Hisobot'])}
<div style="position:absolute;left:72px;top:190px;right:72px">
  <h1 class="h"><b>Pul</b> qayerga<br><i>ketdi?</i></h1>
  <p class="sub">Har bir xarajat <u>bitta qatorda</u>. Oy oxirida javob tayyor: qaysi kategoriyaga qancha ketgani.</p>
</div>
<div class="giant" style="left:-30px;top:760px">XARAJAT</div>
${obj('receipt', 600, 'left:300px;top:560px;transform:rotate(-6deg)')}
${obj('coins', 330, 'left:40px;top:830px;transform:rotate(-10deg)')}
${obj('minus', 260, 'left:760px;top:600px;transform:rotate(14deg)')}
${bar()}
</div>`;

// 2. dark · phone with the real screen · tick · highlight box
POSTS['02-qarz'] = () => `<div class="page dark grid" style="--gx:62%;--gy:62%">
${top(['Qarz daftari', 'Tasdiq bilan'], C.signal)}
<div style="position:absolute;left:72px;top:190px;right:72px">
  <h1 class="h">Qarz <b>berdingizmi?</b><br><span class="box">Unutilmaydi.</span></h1>
  <p class="sub">Kim, qancha, qachongacha. Do‘stingiz qarzni botda <u>tasdiqlaydi</u>.</p>
</div>
${phone('dark-debts.png', 'left:520px;top:640px;transform:rotate(7deg)')}
${obj('check', 360, 'left:250px;top:700px;transform:rotate(-8deg)')}
<div class="glass" style="left:72px;top:960px;width:420px;color:${C.nightText}">
  <div style="display:flex;justify-content:space-between;align-items:center"><span style="font:600 28px/1.1 Inter">Ali Karimov</span><span style="font:700 30px/1 Inter;color:${C.incD}">+1 200 000</span></div>
  <div style="margin-top:14px;color:${C.expD}"><span class="stamp">2 kun o‘tdi</span></div>
</div>
${bar('Kim kimga qarz<br>hammasi bir joyda', C.signal)}
</div>`;

// 3. full-bleed blue · the number · coins
POSTS['03-byudjet'] = () => `<div class="page blue grid">
${top(['Oylik byudjet', 'Har kuni'], C.night)}
<div style="position:absolute;left:72px;top:200px;right:72px">
  <p class="mono" style="font-size:22px;opacity:.8">Bugun yana sarflash mumkin</p>
  <div style="display:flex;align-items:baseline;gap:18px;margin-top:18px"><span style="font:900 196px/0.9 Inter;letter-spacing:-.05em">431 500</span><span style="font:italic 500 64px/1 Newsreader">so‘m</span></div>
  <p class="sub" style="margin-top:30px">Byudjetni bir marta kiriting. Daftar qolgan pulni <u>qolgan kunlarga</u> bo‘lib beradi.</p>
</div>
${obj('coins', 520, 'left:520px;top:680px;transform:rotate(-6deg)')}
<div class="glass" style="left:72px;top:820px;padding:22px 26px;color:${C.paper2}">
  <div class="mono" style="font-size:16px;opacity:.75">Oy oxirigacha</div>
  <div style="font:800 46px/1.1 Inter;margin-top:8px">6 041 000</div>
  <div class="mono" style="font-size:16px;opacity:.75;margin-top:8px">14 kun qoldi</div>
</div>
${bar('Ko‘p sarflasangiz<br>ertangisi kamayadi', C.night)}
</div>`;

// 4. light · repeated rows · star
POSTS['04-har-kuni'] = () => {
  const rows = Array.from({ length: 7 }, (_, i) => `<div style="font:900 128px/0.92 Inter;letter-spacing:-.05em;color:${C.signal};opacity:${[1, .55, .3, .16, .3, .55, 1][i]}">TEJANG.</div>`).join('');
  return `<div class="page light grid">
${top(['Odat', '30 kun'])}
<div style="position:absolute;left:66px;top:150px">${rows}</div>
${obj('star', 470, 'left:520px;top:300px;transform:rotate(12deg)')}
<div style="position:absolute;left:72px;right:72px;top:1060px;display:flex;align-items:flex-end;justify-content:space-between">
  <p class="sub" style="margin:0;max-width:560px">Har kuni bitta yozuv. <u>30 kundan keyin</u> pulingiz qayerga ketishini aniq bilasiz.</p>
</div>
${bar()}
</div>`;
};

// 5. dark · glass checklist · arrow
POSTS['05-nima-bor'] = () => {
  const items = [['Xarajat va kirim', 'kategoriya, hisob, sana'], ['Qarzlar', 'muddat, eslatma, tasdiq'], ['Kreditlar', 'annuitet va differensial'], ['Oylik byudjet', 'kunlik raqam'], ['AI yordamchi', 'matn va bank SMS’idan · Premium']];
  return `<div class="page dark grid" style="--gx:30%;--gy:70%">
${top(['Imkoniyatlar', 'Bir joyda'], C.signal)}
<div style="position:absolute;left:72px;top:190px;right:72px"><h1 class="h">Daftarda <b>nima</b><br><i>bor?</i></h1></div>
<div class="glass" style="left:72px;right:250px;top:470px;padding:14px 30px;color:${C.nightText}">
  ${items.map(([t, s], i) => `<div style="display:flex;align-items:center;gap:20px;padding:20px 0;${i ? 'border-top:1px solid rgba(237,231,218,.1)' : ''}"><span style="flex:none;width:44px;height:44px;border-radius:50%;background:${C.glow};color:${C.night};display:grid;place-items:center;font:800 24px/1 Inter">✓</span><div><div style="font:600 32px/1.15 Inter">${t}</div><div style="font:400 22px/1.3 Inter;color:${C.nightMuted};margin-top:4px">${s}</div></div></div>`).join('')}
</div>
${obj('arrow', 330, 'left:740px;top:760px;transform:rotate(-20deg)')}
${bar('Asosiy qismi<br>bepul', C.signal)}
</div>`;
};

// 6. light · CTA · plus
POSTS['06-boshlash'] = () => `<div class="page light grid">
${top(['Boshlash', '10 soniya'])}
<div style="position:absolute;left:72px;top:190px;right:72px">
  <h1 class="h">Yuklab olish<br><span class="box">shart emas.</span></h1>
  <p class="sub">Telegramning o‘zida ochiladi. <u>Ro‘yxatdan o‘tish yo‘q.</u></p>
</div>
${obj('plus', 520, 'left:560px;top:520px;transform:rotate(10deg)')}
<div style="position:absolute;left:72px;top:640px;width:520px">
  ${[['01', `Telegramda ${BOT}`], ['02', '«Start» ni bosing'], ['03', '«Daftar» — tamom']].map(([n, t]) => `<div style="display:flex;align-items:baseline;gap:22px;padding:22px 0;border-top:1.5px solid ${C.ink}"><span class="mono" style="font-size:22px;color:${C.signal}">${n}</span><span style="font:600 34px/1.2 Inter">${t}</span></div>`).join('')}
</div>
${bar()}
</div>`;

// story 9:16 (dark)
POSTS['story-qarz'] = () => `<div class="page dark grid" style="height:1920px;--gx:60%;--gy:55%">
<div style="position:absolute;left:0;right:0;top:170px">${top(['Yangi post'], C.signal)}</div>
<div style="position:absolute;left:72px;top:340px;right:72px"><h1 class="h" style="font-size:112px">Qarz <b>berdingizmi?</b><br><span class="box">Unutilmaydi.</span></h1></div>
${phone('dark-debts.png', 'left:420px;top:760px;width:500px;transform:rotate(6deg)')}
${obj('check', 420, 'left:110px;top:900px;transform:rotate(-8deg)')}
<div style="position:absolute;left:0;right:0;bottom:250px;height:116px">${bar('Batafsil<br>profildagi postda', C.signal)}</div>
<div style="position:absolute;left:0;right:0;bottom:0;height:250px;background:${C.night};z-index:11"></div>
</div>`;

const html = body => `<!doctype html><html><head><meta charset="utf-8">${FONTS}<style>${CSS}</style></head><body>${body}</body></html>`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const only = process.argv[2];
  for (const [name, fn] of Object.entries(POSTS)) {
    if (only && !name.includes(only)) continue;
    const story = name.startsWith('story');
    const page = await b.newPage({ viewport: { width: 1080, height: story ? 1920 : 1350 } });
    await page.setContent(html(fn()), { waitUntil: 'networkidle' });
    if (story) await page.addStyleTag({ content: 'html,body{height:1920px}' });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(OUT, name + '.png') });
    await page.close();
    console.log('ok', name);
  }
  await b.close();
})();
