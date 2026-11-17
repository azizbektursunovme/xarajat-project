// Instagram stories (1080×1920) built from the posted posts, same "Daftar" style.
// Run: node marketing/instagram/stories.js → marketing/instagram/stories/*.png and .jpg
// Instagram covers the top ~220px (progress bar, name) and bottom ~260px (reply bar): key content stays between.
const path = require('path');
const fs = require('fs');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const { LOGO, EDGE, CSS, FONTS, BOT } = require('./build');

const OUT = path.join(__dirname, 'stories');

const STORY_CSS = `
html,body{height:1920px}
.page{height:1920px;padding:210px 84px 0}
.sfoot{position:absolute;left:84px;right:84px;bottom:236px;display:flex;align-items:center;gap:20px}
.sfoot .name{font:400 46px/1 Newsreader,serif}
.pill{margin-left:auto;font:700 34px/1 'JetBrains Mono',monospace;padding:22px 30px;border-radius:999px}
.opt{display:flex;align-items:center;gap:34px;padding:38px 44px}
.opt .k{font:700 64px/1 'JetBrains Mono',monospace;width:64px}
.opt .t{font:500 52px/1.1 Inter}.opt .s{font:400 32px/1.3 Inter;color:var(--muted);margin-top:10px}
.chat{background:#FBF8F1;border-radius:44px;overflow:hidden;filter:drop-shadow(0 26px 40px rgba(28,26,22,.16))}
.chat .hd{display:flex;align-items:center;gap:22px;padding:28px 34px;border-bottom:2px solid var(--rule2)}
.bubble{max-width:82%;font:400 34px/1.36 Inter;padding:20px 28px;border-radius:30px}
.kb{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px}
.kb span{background:rgba(36,54,201,.1);color:var(--sig);font:600 32px/1 Inter;text-align:center;padding:24px 10px;border-radius:18px}
.dark{--bg:#121110;--paper:#1C1A17;--ink:#EDE7DA;--ink2:#C9C2B3;--muted:#AAA393;--rule:#3B3731;--rule2:#2C2925;--sig:#8E9CFF;--exp:#FF7F6E;--inc:#6FD291}
.line{display:flex;justify-content:space-between;align-items:center;background:var(--paper);border-radius:18px;padding:22px 34px;border:2px dashed var(--rule)}
`;

const foot = (pillStyle = 'background:var(--sig);color:var(--paper)') =>
  `<div class="sfoot">${LOGO(80, 140)}<span class="name">Xarajat</span><span class="pill" style="${pillStyle}">${BOT}</span></div>`;

const STORIES = {};

// 1 — quiz from the credit carousel (blue)
STORIES['1-kredit-testi'] = () => `
<style>.page{background:var(--sig);color:#FBF8F1}.top{color:rgba(251,248,241,.8)}.rules,.rules::after{border-color:#FBF8F1!important}</style>
<div class="top"><span>Test · 30 soniya</span><span style="color:#FBF8F1;border:3px solid;padding:8px 14px 6px;border-radius:8px;transform:rotate(3deg);display:inline-block">Yangi post</span></div><div class="rules"></div>
<h1 style="font-size:150px;margin-top:70px">12 mln kredit.<br><i>Qaysi biri<br>arzonroq?</i></h1>
<div class="mono" style="font-size:30px;letter-spacing:.1em;margin-top:40px;color:rgba(251,248,241,.8)">12 OY · YILLIK 24%</div>
<div class="receipt opt" style="margin-top:70px;color:var(--ink);transform:rotate(-1.5deg)"><span class="k sig">A</span><div><div class="t">Annuitet</div><div class="s">har oy bir xil: 1 134 715</div></div></div>
<div class="receipt opt" style="margin-top:56px;color:var(--ink);transform:rotate(1.5deg)"><span class="k sig">B</span><div><div class="t">Differensial</div><div class="s">1 240 000 dan boshlab kamayadi</div></div></div>
<p style="font:500 44px/1.3 Inter;margin-top:84px">Javobi — profilimizdagi <b style="border-bottom:4px solid #FBF8F1">karuselda</b> 👆</p>
${foot('background:#FBF8F1;color:var(--sig)')}`;

// 2 — "one Start" Telegram chat (paper)
STORIES['2-bitta-start'] = () => `
<div class="top"><span>Boshlash</span><span>10 soniya</span></div><div class="rules"></div>
<h1 style="font-size:124px;margin-top:52px">Bitta «Start» —<br><i>daftar tayyor.</i></h1>
<div class="chat" style="margin-top:50px">
  <div class="hd">${LOGO(76, 512)}<div><div style="font:600 36px/1.1 Inter">Xarajat</div><div style="font:400 28px/1.2 Inter;color:var(--muted)">bot</div></div></div>
  <div style="padding:34px;display:flex;flex-direction:column;gap:22px;background:#EFE9DC">
    <div class="bubble" style="align-self:flex-end;background:var(--sig);color:#FBF8F1">/start</div>
    <div>
      <div class="bubble" style="background:#FBF8F1">Assalomu alaykum, Dilnoza! 👋<br><br><b>Xarajat</b> — choʻntagingizdagi daftar: xarajatlar, qarzlar va kreditlar bir joyda.</div>
      <div class="kb" style="max-width:82%"><span style="grid-column:1/3">📒 Daftarni ochish</span><span>⭐ Premium</span><span>🎁 Sovgʻa qilish</span></div>
    </div>
  </div>
</div>
<p class="lead" style="font-size:38px;margin-top:40px">Roʻyxatdan oʻtish yoʻq. Ilova yuklash yoʻq.</p>
${foot()}`;

// 3 — "you write, it understands" in the app's dark theme
STORIES['3-siz-yozasiz'] = () => {
  const pair = (label, msg, title, sub, amt, cls) => `
  <div class="mono" style="font-size:24px;letter-spacing:.14em;color:var(--muted);margin-top:30px">${label}</div>
  <div style="display:flex;justify-content:flex-end;margin-top:14px"><div class="bubble" style="background:#2436C9;color:#FBF8F1">${msg}</div></div>
  <div class="line" style="margin-top:16px"><div><div style="font:500 40px/1.1 Inter">${title}</div><div style="font:400 28px/1.3 Inter;color:var(--muted);margin-top:6px">${sub}</div></div><div class="num ${cls}" style="font:500 44px/1 Inter">${amt}</div></div>`;
  return `
<style>.page{background:var(--bg);color:var(--ink)}</style>
<div class="top"><span>AI yordamchi</span><span class="tag" style="background:var(--sig);color:#121110">✦ Premium</span></div><div class="rules"></div>
<h1 style="font-size:112px;margin-top:48px">Siz yozasiz.<br><i>Daftar tushunadi.</i></h1>
${pair('MATN', 'Korzinka 85 000', 'Korzinka', 'Oziq-ovqat', '−85 000', 'exp')}
${pair('MATN', 'Aliga 2 mln qarz berdim', 'Ali', 'Qarz berdingiz', '2 000 000', '')}
${pair('BANK SMS', 'HUMO: −32 000 UZS · YANDEX GO', 'Yandex Go', 'Transport', '−32 000', 'exp')}
${foot('background:var(--sig);color:#121110')}`;
};

const html = (body, cls = '') => `<!doctype html><html><head><meta charset="utf-8">${FONTS}<style>${CSS}${STORY_CSS}</style></head><body><div class="page ${cls}">${body}</div></body></html>`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const page = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  for (const [name, fn] of Object.entries(STORIES)) {
    await page.setContent(html(fn(), name.startsWith('3-') ? 'dark' : ''), { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    // anything important below the reply-bar line (1920 − 260) or touching the footer?
    const low = await page.evaluate(() => { const f = document.querySelector('.sfoot');
      const els = [...document.querySelector('.page').children].filter(e => e !== f && e.tagName !== 'STYLE' && getComputedStyle(e).position !== 'absolute');
      return Math.round(Math.max(...els.map(e => e.getBoundingClientRect().bottom)) - f.getBoundingClientRect().top + 24); });
    if (low > 0) console.log(`WARN ${name}: content runs ${low}px into the footer`);
    await page.screenshot({ path: path.join(OUT, name + '.png') });
    await page.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 92 });
    console.log('ok', name);
  }
  await b.close();
})();
