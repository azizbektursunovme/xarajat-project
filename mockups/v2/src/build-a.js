// Direction A — "Daftar / chek": editorial ledger, paper & ink
const { ic, fmt, MINUS, CATS, statusBar, page } = require('./shared');

const THEME = {
  light: `--bg:#F1ECE1;--paper2:#FBF8F1;--ink:#1C1A16;--ink2:#47423A;--muted:#6B6457;--rule:#CBC2AF;--rule2:#DDD5C4;
    --sig:#2436C9;--sig-ink:#FBF8F1;--sig-soft:rgba(36,54,201,.09);--dng:#B8301C;--pos:#1F6B3A;--dim:rgba(28,26,22,.45);--shadow:0 1px 0 rgba(60,50,30,.08),0 8px 24px -12px rgba(60,50,30,.25)`,
  dark: `--bg:#121110;--paper2:#1C1A17;--ink:#EDE7DA;--ink2:#C9C2B3;--muted:#9C9585;--rule:#3B3731;--rule2:#2C2925;
    --sig:#8E9CFF;--sig-ink:#121110;--sig-soft:rgba(142,156,255,.12);--dng:#FF7C67;--pos:#7FD39A;--dim:rgba(0,0,0,.6);--shadow:0 0 0 1px #2A2723`,
};

const css = (mode) => `
*{box-sizing:border-box;margin:0;padding:0}
:root{${THEME[mode]}}
html,body{background:var(--bg)}
body{width:390px;min-height:844px;display:flex;flex-direction:column;font-family:Inter,system-ui,sans-serif;color:var(--ink);font-size:15px;line-height:1.4;-webkit-font-smoothing:antialiased}
svg{display:block;flex:none}
.su{font-family:Inter,sans-serif;word-spacing:0;font-size:.82em;opacity:.8}
.serif{font-family:"LM Roman 12","Latin Modern Roman",Georgia,serif;font-weight:400}
.disp{font-family:"LM Roman 17","Latin Modern Roman",Georgia,serif;font-weight:400}
.mono{font-family:"Latin Modern Mono","LM Mono 10","Courier",monospace;font-variant-numeric:tabular-nums;white-space:nowrap;word-spacing:-.32em}
.status{height:44px;display:flex;align-items:center;justify-content:space-between;padding:0 26px 0 32px;font-size:15px;font-weight:600}
.status .sb{display:flex;gap:6px;align-items:center}
.wrap{padding:0 22px}
.ibtn{width:44px;height:44px;display:grid;place-items:center;color:var(--ink2);border-radius:50%}
.mast{display:flex;align-items:center;padding:6px 10px 0 10px}
.mast h1{font-size:30px;line-height:1;letter-spacing:-.01em;flex:1;display:flex;align-items:baseline;gap:8px;padding-left:2px}
.mast h1 .y{font-size:18px;color:var(--muted)}
.rule2{border:0;border-top:1px solid var(--ink);border-bottom:1px solid var(--ink);height:4px;margin:10px 22px 0}
.dateline{display:flex;justify-content:space-between;padding:8px 22px 0;font-size:13px;color:var(--muted)}
.lbl{font-size:14px;color:var(--muted)}
h2{font-family:"LM Roman 12","Latin Modern Roman",serif;font-weight:400;font-size:23px;line-height:1.1}
.sec{margin-top:34px}
.sechead{display:flex;align-items:baseline;justify-content:space-between;gap:12px}
.hair{border-top:1px solid var(--rule)}
.dash{border-top:1px dashed var(--rule)}
.hero-n{font-size:84px;line-height:.9;letter-spacing:-.035em;display:flex;align-items:baseline;gap:10px;margin-top:10px}
.hero-n .u{font-family:"LM Roman 12",serif;font-size:26px;letter-spacing:0;color:var(--muted);font-style:italic}
.split{display:grid;grid-template-columns:1fr auto;margin-top:22px;border-top:1px solid var(--rule)}
.split>div{padding-top:12px}
.split>div+div{border-left:1px solid var(--rule);padding-left:18px}
.legend{display:grid;grid-template-columns:1fr 1fr;column-gap:24px;row-gap:10px;margin-top:16px}
.lg{display:flex;align-items:center;gap:8px;font-size:14px;min-width:0}
.lg .dots{flex:1;border-bottom:1.5px dotted var(--rule);transform:translateY(-4px);min-width:8px}
.lg .mono{font-size:14px;color:var(--ink2)}
.row{display:flex;align-items:baseline;justify-content:space-between;padding:11px 0}
.row .mono{font-size:16px}
.acct{display:grid;grid-template-columns:repeat(4,auto);justify-content:space-between;margin-top:12px}
.acct div{font-size:12.5px;color:var(--muted)}
.acct .mono{display:block;font-size:14.5px;color:var(--ink);margin-top:2px}
.note{display:flex;align-items:center;gap:14px;padding:14px 0;min-height:72px}
.note .t{font-size:16px;font-weight:500}
.note .s{font-size:13px;color:var(--muted);margin-top:2px}
.note .amt{font-size:16px;text-align:right}
.stamp{display:inline-block;border:1.6px solid currentColor;border-radius:4px;padding:2px 7px 1px;font-family:"Latin Modern Mono Caps","Latin Modern Mono",monospace;font-size:12px;letter-spacing:.06em;word-spacing:-.3em;white-space:nowrap;margin-top:6px}
.stamp.d{color:var(--dng);transform:rotate(-4deg)}
.stamp.s{color:var(--sig)}
.receipt{position:relative;margin:16px 6px 0;background:var(--paper2);box-shadow:var(--shadow);padding:22px 20px 26px}
.edge{position:absolute;left:0;width:100%;height:10px;color:var(--paper2)}
.edge.top{top:-9px}.edge.bot{bottom:-9px;transform:scaleY(-1)}
.rc-head{text-align:center}
.rc-head .serif{font-size:22px;font-style:italic}
.rc-head .mono{font-size:12px;color:var(--muted);margin-top:2px}
.tx{display:flex;align-items:center;gap:12px;padding:12px 0;min-height:56px}
.tx .t{font-size:15.5px;font-weight:500}
.tx .s{font-size:12.5px;color:var(--muted)}
.tx .a{margin-left:auto;font-size:16px}
.pos{color:var(--pos)}
.tot{display:flex;justify-content:space-between;align-items:baseline;padding:10px 0 4px;font-size:14px}
.more{display:flex;justify-content:center;align-items:center;gap:6px;color:var(--sig);font-weight:600;font-size:15px;min-height:44px;margin-top:6px}
/* tab bar pinned to page bottom */
.tabbar{margin-top:auto;padding-top:28px}
.tabbar nav{border-top:1px solid var(--ink);display:grid;grid-template-columns:repeat(5,1fr);align-items:start;padding:0 6px 30px;background:var(--bg);position:relative}
.tab{display:flex;flex-direction:column;align-items:center;gap:3px;font-size:11.5px;color:var(--muted);padding-top:10px;min-height:56px;position:relative}
.tab.on{color:var(--ink);font-weight:600}
.tab.on:before{content:"";position:absolute;top:-1px;left:22%;right:22%;height:3px;background:var(--sig)}
.fab{width:62px;height:62px;border-radius:50%;background:var(--sig);color:var(--sig-ink);display:grid;place-items:center;margin:-20px auto 0;box-shadow:0 0 0 6px var(--bg)}
.homebar{height:5px;width:134px;border-radius:3px;background:var(--ink);position:absolute;left:50%;margin-left:-67px;bottom:8px}
/* sheet */
.dimtop{position:relative;height:150px;overflow:hidden}
.dimtop:after{content:"";position:absolute;inset:0;background:var(--dim)}
.sheet{position:relative;flex:1;background:var(--paper2);margin-top:-6px;padding:18px 22px 34px;display:flex;flex-direction:column}
.sheet .edge.top{top:-9px}
.types{display:flex;align-items:flex-end;gap:24px;border-bottom:1px solid var(--rule);margin-top:4px}
.types>div{padding:10px 0 12px;font-size:16px;color:var(--muted);position:relative;min-height:44px}
.types>.on{color:var(--ink);font-weight:600}
.types>.on:after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:3px;background:var(--sig)}
.amtrow{display:flex;align-items:flex-end;justify-content:space-between;margin-top:18px}
.amt-big{white-space:nowrap;font-size:80px;line-height:.9;letter-spacing:-.035em;display:flex;align-items:baseline;gap:8px}
.amt-big .u{font-family:"LM Roman 12",serif;font-size:26px;font-style:italic;color:var(--muted);letter-spacing:0}
.amt-big .caret{width:2px;height:58px;background:var(--sig);align-self:center;margin-left:-2px}
.cur{display:flex;border:1px solid var(--ink);border-radius:999px;overflow:hidden;font-size:13px;font-weight:600}
.cur div{padding:0 12px;min-height:34px;display:grid;place-items:center;color:var(--muted)}
.cur .on{background:var(--ink);color:var(--paper2)}
.cats{display:grid;grid-template-columns:repeat(4,1fr);margin-top:16px;border-top:1px solid var(--rule);border-left:1px solid var(--rule)}
.cats div{border-right:1px solid var(--rule);border-bottom:1px solid var(--rule);min-height:64px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:12.5px;color:var(--ink2)}
.cats .on{background:var(--ink);color:var(--paper2);font-weight:600}
.fields{display:grid;grid-template-columns:1.25fr 1fr 1fr;gap:14px;margin-top:16px}
.fld{border-bottom:1.5px dotted var(--rule);padding-bottom:6px;min-height:48px}
.fld .k{font-size:12px;color:var(--muted)}
.fld .v{font-size:15px;font-weight:600;display:flex;align-items:center;gap:4px;margin-top:2px;white-space:nowrap}
.fld .v.ph{color:var(--muted);font-weight:400;font-style:italic}
.keys{display:grid;grid-template-columns:repeat(3,1fr);margin-top:18px}
.keys div{min-height:62px;display:grid;place-items:center;font-size:32px;border-bottom:1px solid var(--rule2)}
.keys div:nth-child(3n+2){border-left:1px solid var(--rule2);border-right:1px solid var(--rule2)}
.keys div:nth-last-child(-n+3){border-bottom:0}
.save{margin-top:16px;min-height:60px;border-radius:6px;background:var(--sig);color:var(--sig-ink);display:flex;align-items:center;justify-content:space-between;padding:0 22px;font-size:17px;font-weight:600}
.save .mono{font-size:17px}
`;

const tabbar = (active) => {
  const t = (k, label, icon) => `<div class="tab ${active === k ? 'on' : ''}">${ic(icon, 24, 1.5)}<span>${label}</span></div>`;
  return `<div class="tabbar"><nav>${t('home', 'Asosiy', 'home')}${t('hist', 'Tarix', 'clock')}<div><div class="fab">${ic('plus', 28, 1.8)}</div></div>${t('debt', 'Qarzlar', 'users')}${t('loan', 'Kreditlar', 'bank')}<div class="homebar"></div></nav></div>`;
};

// torn / perforated receipt edge (zigzag), fill = currentColor
const edge = (cls, w = 390, step = 10) => {
  let d = `M0 10`;
  for (let x = 0; x < w; x += step) d += ` L${x + step / 2} 1 L${x + step} 10`;
  d += ` Z`;
  return `<svg class="edge ${cls}" viewBox="0 0 ${w} 10" preserveAspectRatio="none" width="100%" height="10"><path d="${d}" fill="currentColor"/></svg>`;
};

// Ink patterns for the ruler — one ink, six textures
const patterns = `
<defs>
  <pattern id="p-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2" height="5" fill="var(--ink)"/></pattern>
  <pattern id="p-dots" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.05" fill="var(--ink)"/></pattern>
  <pattern id="p-cross" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H6M0 0V6" stroke="var(--ink)" stroke-width="1.6"/></pattern>
  <pattern id="p-vert" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="1.6" height="4" fill="var(--ink)"/></pattern>
</defs>`;
const FILL = { food: 'var(--ink)', home: 'url(#p-hatch)', transport: 'url(#p-vert)', cafe: 'url(#p-dots)', other: 'url(#p-cross)', comm: 'var(--muted)' };
const swatch = k => `<svg width="14" height="14" viewBox="0 0 14 14">${patterns}<rect x=".5" y=".5" width="13" height="13" fill="${FILL[k]}" stroke="var(--ink)" stroke-width="1"/></svg>`;

const ruler = () => {
  const W = 346, B = 9000000, X0 = 0, H = 26, Y = 22;
  let x = X0, segs = '';
  for (const c of CATS) {
    const w = (c.spent / B) * W;
    segs += `<rect x="${x.toFixed(1)}" y="${Y}" width="${(w - 1.5).toFixed(1)}" height="${H}" fill="${FILL[c.k]}"/>`;
    x += w;
  }
  const spentX = x;
  // remaining budget: outlined in signal colour
  segs += `<rect x="${(spentX + .75).toFixed(1)}" y="${Y + .75}" width="${(W - spentX - 1.5).toFixed(1)}" height="${H - 1.5}" fill="var(--sig-soft)" stroke="var(--sig)" stroke-width="1.5"/>`;
  segs += `<text x="${(spentX + (W - spentX) / 2).toFixed(1)}" y="${Y + 17.5}" text-anchor="middle" font-family="Latin Modern Mono" word-spacing="-2.5" font-size="12.5" font-weight="700" fill="var(--sig)">2,8 mln qoldi</text>`;
  // today marker (spent so far) above the bar
  segs += `<path d="M${spentX.toFixed(1)} ${Y - 7}V${Y + H + 3}" stroke="var(--ink)" stroke-width="1.5"/>`;
  segs += `<text x="${(spentX - 4).toFixed(1)}" y="${Y - 9}" text-anchor="end" font-family="Latin Modern Mono" word-spacing="-2.5" font-size="12.5" fill="var(--ink)">6,2 mln sarflandi</text>`;
  // ruler ticks
  let ticks = '';
  for (let i = 0; i <= 18; i++) {
    const tx = X0 + (i / 18) * W, major = i % 2 === 0;
    ticks += `<path d="M${Math.min(Math.max(tx, .75), W - .75).toFixed(1)} ${Y + H + 4}v${major ? 8 : 4}" stroke="var(--ink2)" stroke-width="1"/>`;
    if (i % 6 === 0) ticks += `<text x="${tx.toFixed(1)}" y="${Y + H + 25}" text-anchor="${i === 0 ? 'start' : i === 18 ? 'end' : 'middle'}" font-family="Latin Modern Mono" word-spacing="-2.5" font-size="12" fill="var(--muted)">${i / 2}${i === 18 ? ' mln' : ''}</text>`;
  }
  return `<svg width="${W}" height="${Y + H + 30}" viewBox="0 0 ${W} ${Y + H + 30}" style="margin-top:16px;overflow:visible">${patterns}${segs}${ticks}</svg>`;
};

const home = (mode) => {
  const legend = CATS.map(c => `<div class="lg">${swatch(c.k)}<span>${c.n}</span><span class="dots"></span><span class="mono">${c.pct}%</span></div>`).join('');
  const body = `
${statusBar()}
<div class="mast">
  <div class="ibtn">${ic('chevL', 20)}</div>
  <h1 class="serif"><span>Noyabr</span><span class="y">2026</span></h1>
  <div class="ibtn">${ic('chevR', 20)}</div>
  <div class="ibtn">${ic('sliders', 20)}</div>
</div>
<hr class="rule2">
<div class="dateline"><span>16-noyabr, dushanba</span><span>Oy tugashiga 15 kun</span></div>

<div class="wrap">
  <section style="margin-top:26px">
    <div class="lbl">Bugun yana sarflash mumkin</div>
    <div class="hero-n disp"><span>186 000</span><span class="u">so'm</span></div>
    <div class="split">
      <div><div class="lbl">Oy oxirigacha qoldi</div><div class="mono" style="font-size:22px;margin-top:2px">2 800 000 <span class="su">so'm</span></div></div>
      <div><div class="lbl">Kun</div><div class="mono" style="font-size:22px;margin-top:2px">15</div></div>
    </div>
  </section>

  <section class="sec">
    <div class="sechead"><h2>Oylik byudjet</h2><span class="mono" style="font-size:13.5px;color:var(--muted)">9 000 000 <span class="su">so'm</span></span></div>
    ${ruler()}
    <div class="legend">${legend}</div>
  </section>

  <section class="sec">
    <div class="sechead"><h2>Eslatmalar</h2><span class="lbl">2 ta</span></div>
    <div class="hair" style="margin-top:10px"></div>
    <div class="note">
      <div style="flex:1;min-width:0"><div class="t">Ali Karimov</div><div class="s">Qaytarishi kerak edi: 14-noyabr</div></div>
      <div style="text-align:right"><div class="amt mono">1 200 000</div><span class="stamp d">2 kun o'tdi</span></div>
    </div>
    <div class="dash"></div>
    <div class="note">
      <div style="flex:1;min-width:0"><div class="t">Avtokredit</div><div class="s">Kredit to'lovi: 20-noyabr</div></div>
      <div style="text-align:right"><div class="amt mono">1 176 986</div><span class="stamp s">4 kun qoldi</span></div>
    </div>
    <div class="hair"></div>
    <div class="row" style="padding:12px 0 0"><span class="lbl">Qarzlar sofi <span style="font-size:12.5px">(faqat odamlar bilan)</span></span><span class="mono pos" style="font-size:15px">+1 700 000</span></div>
  </section>

  <section class="sec">
    <div class="sechead"><h2>Hisoblar</h2><span class="mono" style="font-size:20px">8 740 000</span></div>
    <div class="acct">
      <div>Naqd<span class="mono">1 250 000</span></div>
      <div>Humo<span class="mono">4 120 000</span></div>
      <div>Uzcard<span class="mono">1 840 000</span></div>
      <div>Dollar<span class="mono">$120</span></div>
    </div>
    <div class="hair" style="margin-top:14px"></div>
    <div class="row"><span>Noyabr kirimi</span><span class="mono pos">+11 500 000</span></div>
    <div class="dash"></div>
    <div class="row"><span>Noyabr chiqimi</span><span class="mono">${MINUS}6 200 000</span></div>
  </section>

  <section class="sec">
    <div class="receipt">
      ${edge('top')}
      <div class="rc-head"><div class="serif">So'nggi yozuvlar</div><div class="mono">16.11.2026</div></div>
      <div class="dash" style="margin-top:14px"></div>
      ${[
        ['Korzinka', 'Humo, 14:20', -186000],
        ['Yandex Go', 'Humo, 09:05', -32000],
        ['Kofe', 'Naqd, 08:40', -38000],
      ].map(r => `<div class="tx"><div><div class="t">${r[0]}</div><div class="s">${r[1]}</div></div><div class="a mono">${MINUS}${fmt(r[2])}</div></div>`).join('<div class="dash"></div>')}
      <div class="tot" style="border-top:1px solid var(--ink)"><span>Bugun jami</span><span class="mono" style="font-size:16px;font-weight:700">${MINUS}256 000</span></div>
      <div class="dash" style="margin-top:12px"></div>
      <div class="tx"><div><div class="t">Frilans loyiha</div><div class="s">Uzcard, kecha 18:12</div></div><div class="a mono pos">+2 500 000</div></div>
      <div class="dash"></div>
      <div class="more">Barcha yozuvlar ${ic('chevR', 16, 2)}</div>
      ${edge('bot')}
    </div>
  </section>
</div>
${tabbar('home')}`;
  page(`A-asosiy-${mode}.html`, 'Asosiy', css(mode), body);
};

const add = (mode) => {
  const cats = [['Oziq-ovqat', 'cart'], ['Kafe', 'cup', 1], ['Transport', 'car'], ['Uy', 'house'], ['Aloqa', 'phone'], ["Sog'liq", 'heart'], ['Kiyim', 'shirt'], ['Boshqa', 'grid']]
    .map(c => `<div class="${c[2] ? 'on' : ''}">${ic(c[1], 22, 1.5)}<span>${c[0]}</span></div>`).join('');
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', ic('bksp', 28, 1.5)]
    .map(k => `<div class="${k.length < 4 ? 'serif' : k === '000' ? 'serif' : ''}">${k}</div>`).join('');
  const body = `
<div class="dimtop">
  ${statusBar()}
  <div class="mast">
    <div class="ibtn">${ic('chevL', 20)}</div>
    <h1 class="serif"><span>Noyabr</span><span class="y">2026</span></h1>
    <div class="ibtn">${ic('chevR', 20)}</div>
    <div class="ibtn">${ic('sliders', 20)}</div>
  </div>
  <hr class="rule2">
</div>
<div class="sheet">
  ${edge('top')}
  <div class="types"><div class="on">Chiqim</div><div>Kirim</div><div>O'tkazma</div><div class="cur" style="margin:0 0 8px auto;padding:0;min-height:0"><div class="on">UZS</div><div>USD</div></div></div>
  <div class="amtrow">
    <div class="amt-big disp"><span>45 000</span><span class="caret"></span><span class="u">so'm</span></div>
  </div>
  <div style="font-size:13.5px;color:var(--muted);margin-top:10px">Kafe limitidan <span class="mono" style="color:var(--ink)">35 000</span> so'm qoladi</div>
  <div class="cats">${cats}</div>
  <div class="fields">
    <div class="fld"><div class="k">Hisob</div><div class="v">Humo karta ${ic('chevD', 16, 1.8)}</div></div>
    <div class="fld"><div class="k">Sana</div><div class="v">Bugun ${ic('chevD', 16, 1.8)}</div></div>
    <div class="fld"><div class="k">Izoh</div><div class="v ph">yozish</div></div>
  </div>
  <div class="keys">${keys}</div>
  <div class="save"><span>Saqlash</span><span class="mono">${MINUS}45 000 <span class="su">so'm</span></span></div>
  <div class="homebar" style="position:relative;left:auto;margin:22px auto 0;bottom:auto"></div>
</div>`;
  page(`A-qoshish-${mode}.html`, 'Tez kiritish', css(mode), body);
};

if (require.main === module) for (const m of ['light', 'dark']) { home(m); add(m); }
module.exports = { css, tabbar, edge, patterns, FILL, swatch };
