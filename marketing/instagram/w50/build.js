// Feed posts for 9, 11, 13 Dec (1080×1350 JPEG): one photo-metaphor from Google Flow (flow/*.jpg), a two-line
// headline with one coloured word, one line of context, a small Xarajat mark. Light posts: indigo italic accent.
// Dark posts: condensed capitals, gold accent.
// Run from the project root: node -r <win-shim.js> marketing/instagram/w50/build.js
const path = require('path'), fs = require('fs');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const OUT = path.join(__dirname, 'out');
const b64 = f => 'data:image/' + (f.endsWith('.png') ? 'png' : 'jpeg') + ';base64,' + fs.readFileSync(f).toString('base64');
const LOGO = b64(path.join(ROOT, 'brand', 'xarajat-640.png'));
const PHOTO = n => b64(path.join(__dirname, 'flow', n + '.jpg'));

const FONTS = '<link href="https://fonts.googleapis.com/css2?family=Onest:ital,wght@0,400;0,500;0,700;0,800&family=Oswald:wght@600;700&display=swap" rel="stylesheet">';
const base = `*{box-sizing:border-box;margin:0;padding:0}body{width:1080px;height:1350px;overflow:hidden;position:relative;font-family:Onest,sans-serif}
.ph{position:absolute;inset:0;background-size:cover;background-position:center bottom}`;

// light: brand on top, centred headline, accent word in indigo italic, photo below
const light = ({ photo, pos = 'center bottom', h1, h2, sub }) => `<!doctype html><html><head><meta charset="utf-8">${FONTS}<style>${base}
body{background:#fff;color:#14172B}
.brand{position:absolute;top:56px;left:0;right:0;display:flex;justify-content:center;align-items:center;gap:12px;font-size:26px;font-weight:700;color:#14172B}
.brand img{width:40px;height:40px;border-radius:11px}
.hd{position:absolute;top:128px;left:60px;right:60px;text-align:center;font-weight:800;font-size:92px;line-height:1.04;letter-spacing:-.035em}
.hd em{color:#4F5BD5;font-style:italic;font-weight:800}
.sub{position:absolute;top:356px;left:110px;right:110px;text-align:center;font-size:33px;line-height:1.35;color:#5C6285}
.sub b{color:#4F5BD5;font-weight:700}
.handle{position:absolute;bottom:44px;left:0;right:0;text-align:center;font-size:26px;font-weight:600;color:#8A90B0}
</style></head><body>
<div class="ph" style="background-image:url(${photo});background-position:${pos}"></div>
<div class="brand"><img src="${LOGO}">Xarajat</div>
<div class="hd">${h1}<br>${h2}</div>
<div class="sub">${sub}</div>
<div class="handle">@xarajatttbot</div>
</body></html>`;

// dark: big condensed capitals top-left, gold accent, rule, context, brand bottom-left
const dark = ({ photo, pos = 'center bottom', lines, sub }) => `<!doctype html><html><head><meta charset="utf-8">${FONTS}<style>${base}
body{background:#05070F;color:#fff}
.ph::after{content:"";position:absolute;inset:0;background:linear-gradient(to bottom,rgba(3,5,12,.55),rgba(3,5,12,0) 45%,rgba(3,5,12,0) 80%,rgba(3,5,12,.6))}
.hd{position:absolute;top:96px;left:76px;right:60px;font-family:Oswald,sans-serif;font-weight:700;font-size:118px;line-height:1.0;text-transform:uppercase;letter-spacing:.005em}
.hd .g{color:#FFC24B}
.rule{position:absolute;left:78px;width:72px;height:5px;background:#FFC24B;border-radius:3px}
.sub{position:absolute;left:78px;right:120px;font-size:33px;line-height:1.38;color:rgba(255,255,255,.86)}
.sub b{color:#FFC24B;font-weight:700}
.foot{position:absolute;left:78px;right:78px;bottom:52px;display:flex;align-items:center;gap:12px;font-size:26px;font-weight:700}
.foot img{width:40px;height:40px;border-radius:11px}.foot span{margin-left:auto;color:rgba(255,255,255,.7);font-weight:600}
</style></head><body>
<div class="ph" style="background-image:url(${photo});background-position:${pos}"></div>
<div class="hd" id="hd">${lines.join('<br>')}</div>
<div class="rule" id="rule"></div>
<div class="sub" id="sub">${sub}</div>
<div class="foot"><img src="${LOGO}">Xarajat<span>@xarajatttbot</span></div>
<script>const h=document.getElementById('hd').getBoundingClientRect();document.getElementById('rule').style.top=(h.bottom+34)+'px';document.getElementById('sub').style.top=(h.bottom+66)+'px';</script>
</body></html>`;

const POSTS = [
  ['p9-chek', light({ photo: PHOTO('p9-chek'), h1: 'Mayda xarajat.', h2: '<em>Uzun</em> chek.', sub: 'Kofe, taksi, non… Yozib borsangiz, oy oxirida <b>pul qayerga ketgani</b> ko‘rinadi.' })],
  ['p11-ip', dark({ photo: PHOTO('p11-ip'), pos: 'center top', lines: ['Ip bog‘landi.', 'Nima uchun —', '<span class="g">unutildi.</span>'], sub: 'Kredit to‘lovi va qarz muddati yaqinlashsa, Xarajat <b>o‘zi eslatadi.</b>' })],
  ['p13-konvert', light({ photo: PHOTO('p13-konvert'), h1: 'Har bir so‘mga', h2: '<em>ism</em> bering.', sub: 'Kategoriyaga oylik limit qo‘ying: yozayotganda <b>qancha qolgani</b> darhol ko‘rinadi.' })],
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  for (const [n, html] of POSTS) {
    await p.setContent(html, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(OUT, n + '.jpg'), type: 'jpeg', quality: 92 });
    console.log('ok', n);
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
