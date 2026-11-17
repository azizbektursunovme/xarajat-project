// Instagram launch posts for Xarajat, drawn in the app's "A — Daftar" style.
// Run: node marketing/instagram/build.js   → marketing/instagram/posts/*.png (1080×1350) + profil-korinishi.png
// Uses the same Playwright/Chrome paths as the app tests (on Windows: node -r <win-shim.js> …).
const path = require('path');
const fs = require('fs');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');

const OUT = path.join(__dirname, 'posts');
const BOT = '@xarajatttbot';

const LOGO = (size, rx = 112) => `<svg width="${size}" height="${size}" viewBox="0 0 512 512"><rect width="512" height="512" rx="${rx}" fill="#2436C9"/><g transform="rotate(-6 256 256) translate(256 256) scale(1.06) translate(-256 -256)"><polygon points="160,108 173.71,92 187.43,108 201.14,92 214.86,108 228.57,92 242.29,108 256,92 269.71,108 283.43,92 297.14,108 310.86,92 324.57,108 338.29,92 352,108 352,404 338.29,420 324.57,404 310.86,420 297.14,404 283.43,420 269.71,404 256,420 242.29,404 228.57,420 214.86,404 201.14,420 187.43,404 173.71,420 160,404" fill="#FBF8F1"/><rect x="188" y="162" width="56" height="20" fill="#2436C9"/><rect x="206" y="144" width="20" height="56" fill="#2436C9"/><rect x="262" y="162" width="62" height="20" fill="#1C1A16"/><rect x="188" y="230" width="56" height="20" fill="#B8301C"/><rect x="262" y="230" width="62" height="20" fill="#1C1A16"/><rect x="188" y="282" width="136" height="10" fill="#1C1A16"/><rect x="188" y="300" width="136" height="4" fill="#1C1A16"/><rect x="236" y="330" width="88" height="30" fill="#1C1A16"/></g></svg>`;

const EDGE = c => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='26' height='13'><polygon points='0,13 13,0 26,13' fill='${c}'/></svg>`)}")`;

const CSS = `
:root{--bg:#F1ECE1;--paper:#FBF8F1;--ink:#1C1A16;--ink2:#47423A;--muted:#5F584C;--rule:#CBC2AF;--rule2:#DDD5C4;
  --sig:#2436C9;--exp:#B3261E;--inc:#1B7A3B;--dng:#B8301C}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1080px;height:1350px;background:var(--bg);color:var(--ink);font-family:Inter,sans-serif;-webkit-font-smoothing:antialiased}
.page{position:relative;width:1080px;height:1350px;padding:78px 84px 0;display:flex;flex-direction:column;overflow:hidden}
.top{display:flex;justify-content:space-between;align-items:baseline;font:500 24px/1 'JetBrains Mono',monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--muted)}
.rules{margin:22px 0 0;border-top:3px solid var(--ink);padding-top:5px}.rules::after{content:'';display:block;border-top:1.5px solid var(--ink)}
.serif{font-family:Newsreader,serif;font-optical-sizing:auto}
h1{font:400 120px/1.0 Newsreader,serif;letter-spacing:-.025em;margin-top:48px}
h1 i,.it{font-style:italic}
.lead{font:400 40px/1.38 Inter,sans-serif;color:var(--ink2);margin-top:30px}
.lead b{color:var(--ink);font-weight:600}
.foot{position:absolute;left:84px;right:84px;bottom:66px;display:flex;align-items:center;gap:22px;border-top:1.5px solid var(--rule);padding-top:30px}
.foot .name{font:400 44px/1 Newsreader,serif}
.foot .cta{margin-left:auto;font:600 30px/1 'JetBrains Mono',monospace;color:var(--sig)}
.mono{font-family:'JetBrains Mono',monospace}
.num{font-variant-numeric:tabular-nums}
.exp{color:var(--exp)}.inc{color:var(--inc)}.sig{color:var(--sig)}
.receipt{position:relative;background:var(--paper);filter:drop-shadow(0 22px 34px rgba(28,26,22,.13))}
.receipt::before,.receipt::after{content:'';position:absolute;left:0;right:0;height:13px;background:${EDGE('#FBF8F1')} repeat-x;background-size:26px 13px}
.receipt::before{top:-13px}.receipt::after{bottom:-13px;transform:scaleY(-1)}
.row{display:flex;justify-content:space-between;align-items:center;padding:17px 0;border-bottom:2px dashed var(--rule2)}
.row .t{font:500 38px/1.15 Inter}.row .s{font:400 28px/1.3 Inter;color:var(--muted);margin-top:6px}
.row .a{font:500 40px/1 Inter}
.stamp{display:inline-block;border:3px solid currentColor;border-radius:8px;padding:9px 16px 7px;font:700 22px/1 'JetBrains Mono',monospace;letter-spacing:.16em;text-transform:uppercase;transform:rotate(-2.5deg)}
.tag{display:inline-block;background:var(--sig);color:var(--paper);font:700 22px/1 'JetBrains Mono',monospace;letter-spacing:.18em;padding:12px 18px 10px;border-radius:6px}
`;

const top = (left, right) => `<div class="top"><span>${left}</span><span>${right}</span></div><div class="rules"></div>`;
const foot = (cta = 'Telegramda oching →') => `<div class="foot">${LOGO(76, 140)}<span class="name">Xarajat</span><span class="cta">${cta}</span></div>`;

/* ───────── slides ───────── */
const SLIDES = {};

SLIDES['01-pul-qayerga-ketdi'] = () => `
${top('Xarajat · pul daftari', BOT)}
<h1>Pul qayerga<br><i>ketdi?</i></h1>
<div class="receipt" style="margin:40px 34px 0;padding:30px 58px 14px;transform:rotate(-2deg)">
  <div class="serif it" style="text-align:center;font-size:50px">Bugungi yozuvlar</div>
  <div class="mono" style="text-align:center;font-size:24px;color:var(--muted);letter-spacing:.12em;margin:10px 0 14px">17.11.2026</div>
  <div class="row"><div><div class="t">Korzinka</div><div class="s">Humo, 14:20</div></div><div class="a exp num">−186 000</div></div>
  <div class="row"><div><div class="t">Yandex Go</div><div class="s">Humo, 09:05</div></div><div class="a exp num">−32 000</div></div>
  <div class="row"><div><div class="t">Kofe</div><div class="s">Naqd, 08:40</div></div><div class="a exp num">−38 000</div></div>
  <div class="row" style="border-bottom:0;border-top:3px solid var(--ink);margin-top:2px"><div class="t">Bugun jami</div><div class="a num" style="font-weight:700">−256 000</div></div>
</div>
<p class="lead" style="margin-top:34px">Endi bilasiz. <b>Xarajat</b> — pul daftaringiz.</p>
${foot()}`;

SLIDES['02-bugun-qancha'] = () => {
  const seg = (w, bg) => `<div style="width:${w}%;height:100%;${bg}"></div>`;
  const hatch = a => `background:repeating-linear-gradient(${a},var(--ink) 0 3px,transparent 3px 10px)`;
  return `
${top('Oylik byudjet', '17-noyabr')}
<p class="lead" style="margin-top:64px;font-size:44px">Bugun yana sarflash mumkin</p>
<div style="display:flex;align-items:baseline;gap:26px;margin-top:10px;white-space:nowrap"><span class="serif num" style="font-size:210px;line-height:1;letter-spacing:-.035em">186 000</span><span class="serif it" style="font-size:72px;color:var(--ink2)">so‘m</span></div>
<div style="display:flex;border-top:2px solid var(--rule);margin-top:34px;padding-top:26px">
  <div style="flex:1"><div style="font-size:30px;color:var(--muted)">Oy oxirigacha qoldi</div><div class="num" style="font-size:44px;margin-top:10px">2 800 000 soʻm</div></div>
  <div style="border-left:2px solid var(--rule);padding-left:34px;text-align:right"><div style="font-size:30px;color:var(--muted)">Kun</div><div class="num" style="font-size:44px;margin-top:10px">15</div></div>
</div>
<div class="mono" style="text-align:center;font-size:24px;margin:54px 0 12px;padding-right:120px">6,2 mln sarflandi</div>
<div style="display:flex;height:66px;border:3px solid var(--ink)">
  ${seg(24, 'background:var(--ink)')}${seg(16, hatch('45deg'))}${seg(10, hatch('90deg'))}${seg(10, 'background:radial-gradient(var(--ink) 2.2px,transparent 2.6px) 0 0/11px 11px')}${seg(7, 'background:repeating-linear-gradient(45deg,var(--ink) 0 2px,transparent 2px 9px),repeating-linear-gradient(-45deg,var(--ink) 0 2px,transparent 2px 9px)')}${seg(3, 'background:#6B6559')}
  <div style="flex:1;border-left:3px solid var(--ink);background:rgba(36,54,201,.09);outline:3px solid var(--sig);outline-offset:-3px;display:flex;align-items:center;justify-content:center" class="mono sig"><b style="font-size:27px">2,8 mln qoldi</b></div>
</div>
<div class="mono num" style="display:flex;justify-content:space-between;font-size:22px;color:var(--muted);margin-top:12px"><span>0</span><span>3</span><span>6</span><span>9 mln</span></div>
<p class="lead" style="margin-top:44px;font-size:36px">Byudjetni bir marta kiriting — daftar <b>har kuni</b> qancha sarflash mumkinligini oʻzi hisoblaydi.</p>
${foot()}`;
};

SLIDES['03-qarz-unutilmaydi'] = () => `
${top('Qarzlar', BOT)}
<h1>Qarz<br><i>unutilmaydi.</i></h1>
<div style="margin-top:70px;border-top:3px solid var(--ink)">
  <div class="row" style="padding:34px 0"><div><div class="t" style="font-size:44px">Ali Karimov</div><div class="s" style="font-size:30px">Qaytarishi kerak edi: 15-noyabr</div></div>
    <div style="text-align:right"><div class="a num" style="font-size:46px">1 200 000</div><div style="margin-top:14px;color:var(--dng)"><span class="stamp">2 kun oʻtdi</span></div></div></div>
  <div class="row" style="padding:34px 0"><div><div class="t" style="font-size:44px">Sardor</div><div class="s" style="font-size:30px">Qaytarish: 25-noyabr</div></div>
    <div style="text-align:right"><div class="a num" style="font-size:46px">500 000</div><div style="margin-top:14px;color:var(--sig)"><span class="stamp">8 kun qoldi</span></div></div></div>
  <div class="row" style="border-bottom:0;padding:30px 0"><div style="font-size:32px;color:var(--muted)">Qarzlar sofi</div><div class="a inc num" style="font-size:44px">+1 700 000</div></div>
</div>
<p class="lead" style="margin-top:40px">Kim kimga qarz — hammasi bir joyda. Qarzni doʻstingizga yuborsangiz, <b>u tasdiqlaydi</b>.</p>
${foot()}`;

const bars = vals => {
  const max = Math.max(...vals);
  return `<div style="display:flex;align-items:flex-end;gap:14px;height:210px;margin-top:34px;border-bottom:3px solid var(--ink)">${vals.map((v, i) =>
    `<div style="flex:1;height:${(v / max) * 100}%;background:${i === 0 ? 'var(--sig)' : 'repeating-linear-gradient(45deg,var(--sig) 0 3px,rgba(36,54,201,.16) 3px 10px)'}"></div>`).join('')}</div>
  <div class="mono" style="display:flex;justify-content:space-between;font-size:22px;color:var(--muted);margin-top:12px"><span>1-oy</span><span>12-oy</span></div>`;
};
const ANN = Array(12).fill(1134715);
const DIF = Array.from({ length: 12 }, (_, i) => 1000000 + (12000000 - i * 1000000) * 0.02);
const example = `<div class="mono" style="font-size:25px;letter-spacing:.06em;color:var(--muted);margin-top:34px">MISOL: 12 000 000 SOʻM · 12 OY · YILLIK 24%</div>`;

// carousel cover in signal blue, so the profile grid has one strong tile
SLIDES['04-kredit-1'] = () => `
<style>.page{background:var(--sig);color:var(--paper)}.top{color:rgba(251,248,241,.78)}.rules,.rules::after{border-color:var(--paper)!important}
.lead{color:rgba(251,248,241,.86)}.lead b{color:var(--paper)}.foot{border-color:rgba(251,248,241,.35)}</style>
${top('Kredit · 1/4', 'Saqlab qoʻying')}
<h1 style="font-size:150px;margin-top:90px">Annuitet<br><span style="color:rgba(251,248,241,.55)">yoki</span><br><i>differensial?</i></h1>
<p class="lead" style="margin-top:56px;font-size:44px">Kredit olishdan oldin farqini <b>30 soniyada</b> tushuning.</p>
<div class="mono" style="position:absolute;right:84px;bottom:220px;font-size:34px;font-weight:700">Varaqlang →</div>
${foot('')}`;

SLIDES['04-kredit-2'] = () => `
${top('Kredit · 2/4', 'Annuitet')}
<h1 style="font-size:104px">Annuitet:<br><i>har oy bir xil.</i></h1>
${example}
${bars(ANN)}
<div style="display:flex;gap:28px;margin-top:44px">
  <div class="receipt" style="flex:1;padding:26px 34px"><div style="font-size:28px;color:var(--muted)">Har oy</div><div class="num" style="font-size:52px;margin-top:8px">1 134 715</div></div>
  <div class="receipt" style="flex:1;padding:26px 34px"><div style="font-size:28px;color:var(--muted)">Ustama (jami foiz)</div><div class="num exp" style="font-size:52px;margin-top:8px">1 616 580</div></div>
</div>
<p class="lead" style="font-size:34px;margin-top:38px">Rejalashtirish oson. Lekin boshida toʻlovning koʻp qismi foizga ketadi.</p>
${foot('')}`;

SLIDES['04-kredit-3'] = () => `
${top('Kredit · 3/4', 'Differensial')}
<h1 style="font-size:104px">Differensial:<br><i>kamayib boradi.</i></h1>
${example}
${bars(DIF)}
<div style="display:flex;gap:28px;margin-top:44px">
  <div class="receipt" style="flex:1;padding:26px 34px"><div style="font-size:28px;color:var(--muted)">1-oy toʻlovi</div><div class="num" style="font-size:52px;margin-top:8px">1 240 000</div><div class="num" style="font-size:28px;color:var(--muted);margin-top:6px">12-oyda: 1 020 000</div></div>
  <div class="receipt" style="flex:1;padding:26px 34px"><div style="font-size:28px;color:var(--muted)">Ustama (jami foiz)</div><div class="num exp" style="font-size:52px;margin-top:8px">1 560 000</div></div>
</div>
<p class="lead" style="font-size:34px;margin-top:38px">Asosiy qarz teng boʻlinadi, foiz esa qolgan qarzga hisoblanadi.</p>
${foot('')}`;

SLIDES['04-kredit-4'] = () => {
  const r = (k, a, d, last) => `<div style="display:grid;grid-template-columns:1.05fr 1fr 1fr;gap:20px;padding:30px 0;${last ? '' : 'border-bottom:2px dashed var(--rule2)'};font-size:34px;align-items:baseline"><div style="color:var(--muted);font-size:30px">${k}</div><div>${a}</div><div>${d}</div></div>`;
  return `
${top('Kredit · 4/4', 'Xulosa')}
<h1 style="font-size:116px">Qaysi biri<br><i>sizga mos?</i></h1>
<div style="margin-top:60px;border-top:3px solid var(--ink)">
  <div style="display:grid;grid-template-columns:1.05fr 1fr 1fr;gap:20px;padding:24px 0;border-bottom:1.5px solid var(--ink)" class="mono"><span></span><b style="font-size:26px;letter-spacing:.08em">ANNUITET</b><b style="font-size:26px;letter-spacing:.08em">DIFFERENSIAL</b></div>
  ${r('Oylik toʻlov', 'bir xil', 'kamayib boradi')}
  ${r('Boshidagi yuk', 'yengilroq', 'ogʻirroq')}
  ${r('Jami ustama', '<span class="num">1 616 580</span>', '<span class="num inc"><b>1 560 000</b></span>', true)}
</div>
<p class="lead" style="font-size:38px;margin-top:44px"><b>Xarajat</b> kreditingiz jadvalini ikkala usulda ham hisoblaydi va toʻlov kunini eslatadi.</p>
${foot()}`;
};

SLIDES['05-yozing-tushunadi'] = () => `
${top('AI yordamchi', '<span class="tag">✦ Premium</span>')}
<h1 style="font-size:120px">Yozing —<br><i>daftar tushunadi.</i></h1>
<div style="margin-top:64px;display:flex;justify-content:flex-end"><div style="background:var(--sig);color:var(--paper);font-size:40px;padding:26px 34px;border-radius:30px 30px 8px 30px">Aliga 2 mln qarz berdim</div></div>
<div class="mono" style="text-align:center;font-size:44px;color:var(--muted);margin:22px 0">↓</div>
<div class="receipt" style="padding:34px 44px">
  <div class="mono" style="font-size:22px;letter-spacing:.14em;color:var(--muted)">QARZ BERDINGIZ</div>
  <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:14px"><span style="font-size:46px;font-weight:500">Ali</span><span class="num" style="font-size:52px">2 000 000</span></div>
  <div style="margin-top:24px;display:flex;justify-content:flex-end"><span style="background:var(--ink);color:var(--paper);font-size:30px;font-weight:600;padding:16px 30px;border-radius:12px">Saqlash</span></div>
</div>
<p class="lead" style="font-size:38px;margin-top:48px">Bank SMS’ini botga yuboring — xarajat yozuvi tayyor, siz faqat <b>tasdiqlaysiz</b>.</p>
${foot()}`;

SLIDES['06-boshlash'] = () => {
  const step = (n, t, s) => `<div style="display:flex;gap:40px;align-items:flex-start;padding:26px 0;border-bottom:2px dashed var(--rule2)"><span class="serif it sig" style="font-size:88px;line-height:.9;width:70px">${n}</span><div><div style="font-size:44px;font-weight:500">${t}</div><div style="font-size:30px;color:var(--muted);margin-top:8px">${s}</div></div></div>`;
  return `
${top('Boshlash · 10 soniya', BOT)}
<h1>Yuklab olish<br><i>shart emas.</i></h1>
<div style="margin-top:58px;border-top:3px solid var(--ink)">
  ${step(1, 'Telegramda ' + BOT, 'qidiruvga yozing yoki profildagi havolani bosing')}
  ${step(2, '«Start» ni bosing', 'bot salom beradi')}
  ${step(3, '«Daftar» tugmasi', 'daftar ochiladi — tamom')}
</div>
<p class="lead" style="font-size:36px;margin-top:36px">Roʻyxatdan oʻtish yoʻq. Daftaringiz Telegram hisobingizda. Asosiy qismi — <b>tekin</b>.</p>
${foot()}`;
};

/* ───────── profile preview (how the account will look) ───────── */
const PROFILE = require('./profile.json');
const GRID = ['01-pul-qayerga-ketdi', '02-bugun-qancha', '03-qarz-unutilmaydi', '04-kredit-1', '05-yozing-tushunadi', '06-boshlash'];
const profilePage = () => `<!doctype html><html><head><meta charset="utf-8">${FONTS}<style>${CSS}
html,body{height:auto;background:#fff;color:#000;font-family:Inter,sans-serif}
.wrap{width:1080px;padding:54px 40px 0}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-top:40px}
.grid div{aspect-ratio:3/4;background-size:cover;background-position:center}
</style></head><body><div class="wrap">
<div style="display:flex;align-items:center;gap:56px"><div style="width:220px;height:220px;border-radius:50%;overflow:hidden">${LOGO(220, 0)}</div>
<div style="font-size:34px"><div style="font-size:40px;font-weight:600">${PROFILE.username}</div><div style="display:flex;gap:44px;margin-top:22px"><span><b>6</b> posts</span><span><b>0</b> followers</span></div></div></div>
<div style="margin-top:30px;font-size:32px;line-height:1.42"><b>${PROFILE.name}</b><div style="color:#737373">${PROFILE.category}</div><div style="white-space:pre-line">${PROFILE.bio}</div><div style="color:#00376B;font-weight:600">🔗 ${PROFILE.link.replace('https://', '')}</div></div>
<div class="grid">${GRID.map(g => `<div style="background-image:url('posts/${g}.png')"></div>`).join('')}</div>
</div></body></html>`;

const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,400&display=swap" rel="stylesheet">`;
const html = body => `<!doctype html><html><head><meta charset="utf-8">${FONTS}<style>${CSS}</style></head><body><div class="page">${body}</div></body></html>`;

module.exports = { LOGO, EDGE, CSS, FONTS, BOT };

if (require.main === module) (async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const page = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  const only = process.argv[2];
  for (const [name, fn] of Object.entries(SLIDES)) {
    if (only && !name.includes(only)) continue;
    await page.setContent(html(fn()), { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    const over = await page.evaluate(() => { const p = document.querySelector('.page'), f = document.querySelector('.foot');
      const last = [...p.children].filter(e => e !== f && getComputedStyle(e).position !== 'absolute').pop();
      return last && f ? Math.round(last.getBoundingClientRect().bottom - f.getBoundingClientRect().top + 10) : 0; });
    if (over > 0) console.log(`WARN ${name}: content runs ${over}px into the footer`);
    await page.screenshot({ path: path.join(OUT, name + '.png') });
    console.log('ok', name);
  }
  if (!only) {
    fs.writeFileSync(path.join(__dirname, '_profile.html'), profilePage());
    const p2 = await b.newPage({ viewport: { width: 1080, height: 800 } });
    await p2.goto('file:///' + path.join(__dirname, '_profile.html').replace(/\\/g, '/'), { waitUntil: 'networkidle' });
    await p2.evaluate(() => document.fonts.ready);
    await p2.screenshot({ path: path.join(__dirname, 'profil-korinishi.png'), fullPage: true });
    fs.unlinkSync(path.join(__dirname, '_profile.html'));
    console.log('ok profile preview');
  }
  await b.close();
})();
