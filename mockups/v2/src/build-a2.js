// Direction A — screens 03–08 (Tarix, Kalendar, Qarzlar, Qarz detail, Kreditlar, Kredit detail)
const { ic, fmt, MINUS, statusBar, page } = require('./shared');
const { css, tabbar, edge, swatch } = require('./build-a');

const EXTRA = `
.it{font-style:italic}
.mast .ptitle{font-size:36px;line-height:1;flex:1;padding-left:12px}
.mast .dtitle{font-size:24px;line-height:1.1;flex:1;text-align:center}
.mast .ibtn{color:var(--ink)}
.types{margin-top:14px}
.sumline{display:flex;justify-content:space-between;align-items:baseline;margin-top:16px;font-size:13.5px}
.strip{margin:30px 6px 0;padding:18px 18px 20px}
.dh{display:flex;justify-content:space-between;align-items:baseline}
.dh .serif{font-size:21px;font-style:italic}
.li{display:flex;gap:10px;padding:11px 0;min-height:54px;align-items:flex-start}
.li .mk{width:14px;padding-top:4px;flex:none;color:var(--muted)}
.li .bd{flex:1;min-width:0}
.ln{display:flex;align-items:baseline;gap:6px}
.ln .t{font-size:15.5px;font-weight:500;white-space:nowrap}
.lead{flex:1;border-bottom:1.5px dotted var(--rule);transform:translateY(-4px);min-width:10px}
.ln .a{font-size:15.5px}
.li .s{font-size:12.5px;color:var(--muted);margin-top:1px}
.totrow{display:flex;justify-content:space-between;align-items:baseline;padding:9px 0 0;font-size:14px}
.cal-wd{display:grid;grid-template-columns:repeat(7,1fr);font-size:12px;color:var(--muted);text-align:center;padding:14px 0 6px}
.cal{display:grid;grid-template-columns:repeat(7,1fr);border-top:1px solid var(--ink);border-left:1px solid var(--rule)}
.cal>div{border-right:1px solid var(--rule);border-bottom:1px solid var(--rule);height:60px;padding:5px 5px 4px 6px;display:flex;flex-direction:column;justify-content:space-between;position:relative}
.cal .d{font-size:13px}
.cal .v{font-size:11px;text-align:right}
.cal .fut .d{color:var(--muted)}
.l1{background:color-mix(in srgb,var(--ink) 9%,transparent)}
.l2{background:color-mix(in srgb,var(--ink) 26%,transparent)}
.l3{background:color-mix(in srgb,var(--ink) 72%,transparent);color:var(--bg)}
.l4{background:var(--ink);color:var(--bg)}
.cal .sel{box-shadow:inset 0 0 0 3px var(--sig)}
.cal .today:before{content:"";position:absolute;left:0;right:0;top:0;height:4px;background:var(--sig)}
.cal .today .d{font-weight:700}
.scale{display:flex;align-items:center;gap:5px;margin-top:12px;font-size:12px;color:var(--muted)}
.scale i{width:18px;height:14px;border:1px solid var(--rule);display:block}
.big2{font-size:64px;line-height:.95;letter-spacing:-.03em;display:flex;align-items:baseline;gap:10px;margin-top:8px;white-space:nowrap}
.big2 .u{font-family:"LM Roman 12",serif;font-size:24px;font-style:italic;color:var(--muted);letter-spacing:0}
.daftar{position:relative;margin-top:16px;border-top:1px solid var(--ink)}
.daftar:before{content:"";position:absolute;top:0;bottom:0;left:42px;width:1px;background:var(--sig);opacity:.5}
.dsub{padding:16px 0 6px 56px;font-family:"LM Roman 12",serif;font-style:italic;font-size:18px;border-bottom:1px solid var(--rule)}
.dsub .mono{font-family:"Latin Modern Mono",monospace;font-style:normal;font-size:12.5px;color:var(--muted);margin-left:6px}
.drow{display:flex;border-bottom:1px solid var(--rule);min-height:80px;padding:13px 0 12px}
.drow .ini{width:42px;font-size:13px;color:var(--muted);padding-top:2px}
.drow .bd{flex:1;padding-left:14px;min-width:0}
.drow .ln .t{font-size:16px}
.drow .ln .a{font-size:16px}
.drow .meta{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12.5px;color:var(--muted);margin-top:4px}
.btn{min-height:54px;border-radius:6px;display:flex;align-items:center;justify-content:center;gap:8px;font-size:16px;font-weight:600}
.btn.pri{background:var(--sig);color:var(--sig-ink)}
.btn.ghost{border:1.5px solid var(--ink);color:var(--ink)}
.linkrow{display:flex;align-items:center;gap:10px;min-height:52px;color:var(--ink2);font-size:14.5px;border-bottom:1px dashed var(--rule)}
.led{width:100%;border-collapse:collapse;font-size:12.5px}
.led th{font-weight:500;font-size:11.5px;color:var(--muted);text-align:left;padding:0 3px 8px;border-bottom:1px solid var(--ink);white-space:nowrap}
.led td{padding:10px 3px;border-bottom:1px dashed var(--rule);vertical-align:top;white-space:nowrap}
.led .r{text-align:right}
.led td.mono{font-size:13px}
.led tfoot td{border-bottom:0;border-top:3px double var(--ink);padding-top:10px;font-weight:700}
.led .sub{display:block;font-size:11.5px;color:var(--muted);font-family:Inter,sans-serif;word-spacing:0}
.handnote{font-family:"LM Roman 12",serif;font-style:italic;font-size:18px;line-height:1.5;color:var(--ink2);padding:14px 0 0;background:repeating-linear-gradient(to bottom,transparent 0 26px,var(--rule2) 26px 27px);background-position:0 14px}
.contract{border:1px solid var(--ink);padding:3px;margin-top:18px;background:var(--paper2)}
.contract>.in{border:1px solid var(--rule);padding:16px 16px 0}
.ctop{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
.ctop .serif{font-size:24px;line-height:1.1}
.terms{display:grid;grid-template-columns:repeat(3,1fr);margin-top:14px;border-top:1px solid var(--rule);border-bottom:1px solid var(--rule)}
.terms>div{padding:8px 0 8px 10px;font-size:11.5px;color:var(--muted)}
.terms>div:first-child{padding-left:0}
.terms>div+div{border-left:1px solid var(--rule)}
.terms .mono{display:block;font-size:13.5px;color:var(--ink);margin-top:1px}
.cfoot{display:flex;justify-content:space-between;align-items:center;border-top:1px dashed var(--rule);margin:14px -16px 0;padding:12px 16px;min-height:52px;font-size:13.5px}
.dl{display:grid;grid-template-columns:1fr}
.dl>div{display:flex;align-items:baseline;gap:6px;padding:10px 0;border-bottom:1px dashed var(--rule);font-size:13px;color:var(--muted);white-space:nowrap}
.dl .mono{color:var(--ink);font-size:13.5px}
.sch td,.sch th{padding-left:2px;padding-right:2px}
.sch td.mono{font-size:12.5px}

.sch tr.paid td{color:var(--muted)}
.sch tr.paid .jt{text-decoration:line-through;text-decoration-thickness:1px}
.sch tr.next td{background:var(--sig);color:var(--sig-ink);border-bottom-color:transparent;font-weight:700}
.sch tr.next td:first-child{box-shadow:-6px 0 0 var(--sig)}
.sch tr.next td:last-child{box-shadow:6px 0 0 var(--sig)}
.mini-stamp{display:inline-block;border:1.4px solid currentColor;border-radius:3px;padding:0 3px;font-family:"Latin Modern Mono Caps","Latin Modern Mono",monospace;font-size:9.5px;letter-spacing:.04em;color:var(--pos);transform:rotate(-5deg)}
`;
const CSS = m => css(m) + EXTRA;

const mastList = (title, right = '') => `
${statusBar()}
<div class="mast"><h1 class="serif ptitle">${title}</h1>${right}</div>
<hr class="rule2">`;
const mastDetail = (title) => `
${statusBar()}
<div class="mast"><div class="ibtn">${ic('back', 22)}</div><h1 class="serif dtitle">${title}</h1><div class="ibtn">${ic('dots', 22)}</div></div>
<hr class="rule2">`;

/* ---------------- data (v1) ---------------- */
const DAYS = [
  { h: 'Bugun', d: '16-noyabr, dushanba', rows: [
    ['food', 'Korzinka', 'Humo karta, 14:20', -186000], ['transport', 'Yandex Go', 'Humo karta, 09:05', -32000], ['cafe', 'Kofe', 'Naqd, 08:40', -38000]] },
  { h: 'Kecha', d: '15-noyabr, yakshanba', rows: [
    ['income', 'Frilans loyiha', 'Uzcard, 18:12', 2500000], ['cafe', 'Choyxona', 'Naqd', -120000], ['comm', 'Beeline', 'Uzcard', -89000]] },
  { h: 'Shanba', d: '14-noyabr', rows: [
    ['food', 'Makro', 'Humo karta', -312000], ['transport', 'Benzin AI-92', 'Humo karta', -250000], ['home', 'Elektr energiya', 'Uzcard', -180000]] },
  { h: 'Juma', d: '13-noyabr', rows: [['transfer', 'Humo karta → Naqd', "O'tkazma", 500000]] },
  { h: 'Payshanba', d: '12-noyabr', rows: [
    ['food', 'Korzinka', 'Humo karta', -299000], ['comm', 'Uzonline internet', 'Uzcard', -221000], ['health', 'Dorixona', 'Naqd', -95000]] },
];

const mark = c => {
  if (c === 'income') return `<span class="pos">${ic('down', 14, 2)}</span>`;
  if (c === 'transfer') return ic('transfer', 14, 1.8);
  if (c === 'health') return `<svg width="14" height="14" viewBox="0 0 14 14"><rect x=".5" y=".5" width="13" height="13" fill="none" stroke="var(--ink)" stroke-width="1"/><path d="M7 3.5v7M3.5 7h7" stroke="var(--ink)" stroke-width="1.4"/></svg>`;
  return swatch(c);
};

const strip = (d, opt = {}) => {
  const out = d.rows.filter(r => r[0] !== 'income' && r[0] !== 'transfer').reduce((s, r) => s + r[3], 0);
  const inc = d.rows.filter(r => r[0] === 'income').reduce((s, r) => s + r[3], 0);
  const amt = r => r[0] === 'transfer' ? `<span class="a mono" style="color:var(--ink2)">${fmt(r[3])}</span>`
    : r[3] > 0 ? `<span class="a mono pos">+${fmt(r[3])}</span>` : `<span class="a mono">${MINUS}${fmt(r[3])}</span>`;
  const rows = d.rows.map(r => `<div class="li"><span class="mk">${mark(r[0])}</span><div class="bd"><div class="ln"><span class="t">${r[1]}</span><span class="lead"></span>${amt(r)}</div><div class="s">${r[2]}</div></div></div>`).join('<div class="dash"></div>');
  const tot = out ? `<div class="totrow"><span>Chiqim jami</span><span class="mono" style="font-size:16px;font-weight:700">${MINUS}${fmt(out)}</span></div>`
    : `<div class="totrow"><span>Chiqim jami</span><span class="mono" style="font-size:16px;font-weight:700">0</span></div><div class="totrow" style="padding-top:2px;font-size:12.5px;color:var(--muted)"><span>Faqat hisoblar orasida o'tkazma</span></div>`;
  return `
  <div class="receipt strip" ${opt.style ? `style="${opt.style}"` : ''}>
    ${edge('top')}
    <div class="dh"><span class="serif">${d.h}</span><span class="mono" style="font-size:12.5px;color:var(--muted);word-spacing:0">${d.d}</span></div>
    <div class="dash" style="margin-top:10px"></div>
    ${rows}
    <div style="border-top:1px solid var(--ink);margin-top:4px"></div>
    ${tot}
    ${inc ? `<div class="totrow" style="padding-top:4px"><span>Kirim</span><span class="mono pos" style="font-size:16px">+${fmt(inc)}</span></div>` : ''}
    ${edge('bot')}
  </div>`;
};

const histTop = (mode) => `
${mastList('Tarix', `<div class="ibtn">${ic('search', 22)}</div><div class="ibtn" style="margin-right:4px">${ic('filter', 22)}</div>`)}
<div class="wrap">
  <div class="types"><div class="${mode === 'list' ? 'on' : ''}">Ro'yxat</div><div class="${mode === 'cal' ? 'on' : ''}">Kalendar</div></div>
</div>`;

/* ---------------- 03 Tarix ---------------- */
const tarix = (m) => {
  const body = `
${histTop('list')}
<div class="wrap">
  <div class="sumline"><span class="lbl" style="font-size:13.5px">Noyabr, 43 ta yozuv</span><span class="mono" style="font-size:14px"><span class="pos">+11 500 000</span>&nbsp;&nbsp;<span>${MINUS}6 200 000</span></span></div>
  ${DAYS.map(d => strip(d)).join('')}
  <div class="more" style="margin-top:22px">Oldingi kunlar ${ic('chevD', 16, 2)}</div>
</div>
${tabbar('hist')}`;
  page(`A-03-tarix-${m}.html`, 'Tarix', CSS(m), body);
};

/* ---------------- 04 Kalendar ---------------- */
const kalendar = (m) => {
  const tot = { 1: 85, 2: 1200, 3: 265, 4: 103, 5: 610, 6: 230, 7: 760, 8: 120, 9: 275, 10: 540, 11: 190, 12: 615, 13: 0, 14: 742, 15: 209, 16: 256 };
  const sum = Object.values(tot).reduce((a, b) => a + b, 0);
  if (sum !== 6200) throw new Error('calendar sum ' + sum);
  const lvl = v => v === 0 ? '' : v < 200 ? 'l1' : v < 500 ? 'l2' : v < 800 ? 'l3' : 'l4';
  const cells = [];
  for (let i = 0; i < 6; i++) cells.push('<div></div>'); // 1-noyabr 2026 = yakshanba
  for (let d = 1; d <= 30; d++) {
    const past = d <= 16, v = tot[d];
    const cls = [past ? lvl(v) : 'fut', d === 14 ? 'sel' : '', d === 16 ? 'today' : ''].join(' ');
    cells.push(`<div class="${cls}"><span class="d mono">${d}</span><span class="v mono">${past ? (v ? fmt(v * 1000).replace(/ 000$/, '') : '0') : ''}</span></div>`);
  }
  while (cells.length % 7) cells.push('<div></div>');
  const wd = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'].map(w => `<div>${w}</div>`).join('');
  const body = `
${histTop('cal')}
<div class="wrap">
  <div style="display:flex;align-items:center;justify-content:space-between;margin-top:12px">
    <div style="display:flex;align-items:center;margin-left:-12px"><div class="ibtn">${ic('chevL', 20)}</div><span class="serif" style="font-size:22px">Noyabr 2026</span><div class="ibtn">${ic('chevR', 20)}</div></div>
    <span class="mono" style="font-size:15px">${MINUS}6 200 000</span>
  </div>
  <div class="cal-wd">${wd}</div>
  <div class="cal">${cells.join('')}</div>
  <div class="scale"><span style="margin-right:4px">Ming so'm:</span><i></i><span class="mono">0</span><i class="l1"></i><span class="mono">1+</span><i class="l2"></i><span class="mono">200+</span><i class="l3"></i><span class="mono">500+</span><i class="l4"></i><span class="mono">800+</span></div>
  ${strip(DAYS[2], { style: 'margin-top:30px;margin-bottom:14px' })}
</div>
${tabbar('hist')}`;
  page(`A-04-kalendar-${m}.html`, 'Tarix, kalendar', CSS(m), body);
};

/* ---------------- 05 Qarzlar ---------------- */
const qarzlar = (m) => {
  const row = p => `
    <div class="drow">
      <div class="ini mono">${p.i}</div>
      <div class="bd">
        <div class="ln"><span class="t">${p.n}</span><span class="lead"></span><span class="a mono ${p.mine ? 'pos' : ''}">${p.mine ? '+' : MINUS}${fmt(p.a)}</span></div>
        <div class="meta"><span>${p.s}, ${p.due}</span>${p.stamp ? `<span class="stamp d" style="margin-top:0">${p.stamp}</span>` : p.p ? `<span class="mono" style="font-size:12.5px">${p.p}% qaytdi</span>` : ''}</div>
      </div>
    </div>`;
  const mine = [
    { i: 'AK', n: 'Ali Karimov', s: 'Berdim 12-okt', due: 'muddat 14-noy', a: 1200000, mine: 1, p: 40, stamp: "2 kun o'tdi" },
    { i: 'S', n: 'Sardorbek', s: 'Berdim 28-okt', due: 'muddatsiz', a: 1200000, mine: 1, p: 20 },
    { i: 'V', n: 'Vali', s: 'Berdim 3-noy', due: 'muddat 30-noy', a: 800000, mine: 1 },
  ];
  const theirs = [
    { i: 'D', n: 'Dilnoza', s: 'Oldim 9-noy', due: 'muddat 1-dek', a: 500000 },
    { i: 'AJ', n: 'Akam Jasur', s: 'Oldim 1-sen', due: 'muddat 31-dek', a: 1000000, p: 33 },
  ];
  const body = `
${mastList('Qarzlar', `<div class="ibtn" style="margin-right:4px">${ic('search', 22)}</div>`)}
<div class="wrap">
  <section style="margin-top:22px">
    <div class="lbl">Sof, faqat odamlar orasidagi qarzlar</div>
    <div class="big2 disp"><span>+1 700 000</span><span class="u">so'm</span></div>
    <div class="split">
      <div><div class="lbl">Menga qarzdor, 3 kishi</div><div class="mono pos" style="font-size:20px;margin-top:2px">3 200 000</div></div>
      <div><div class="lbl">Men qarzdorman, 2</div><div class="mono" style="font-size:20px;margin-top:2px">1 500 000</div></div>
    </div>
    <div class="lbl" style="font-size:12.5px;margin-top:10px">Bank kreditlari bu hisobga kirmaydi, ular Kreditlar bo'limida.</div>
  </section>
  <div class="types" style="margin-top:24px"><div class="on">Hammasi <span class="mono" style="font-size:12px">5</span></div><div>Berganlarim <span class="mono" style="font-size:12px">3</span></div><div>Olganlarim <span class="mono" style="font-size:12px">2</span></div></div>
  <div class="daftar" style="border-top:0">
    <div class="dsub">Menga qarzdor<span class="mono">3 200 000</span></div>
    ${mine.map(row).join('')}
    <div class="dsub">Men qarzdorman<span class="mono">1 500 000</span></div>
    ${theirs.map(row).join('')}
  </div>
  <div class="linkrow" style="padding-left:56px">${ic('archive', 20, 1.5)}<span style="flex:1">Yopilgan qarzlar (4)</span>${ic('chevR', 18)}</div>
  <div class="btn pri" style="margin-top:22px">${ic('plus', 20, 2)}Qarz yozish</div>
</div>
${tabbar('debt')}`;
  page(`A-05-qarzlar-${m}.html`, 'Qarzlar', CSS(m), body);
};

/* ---------------- 06 Qarz detail ---------------- */
const debtRuler = () => {
  const W = 346, H = 22, Y = 4, x = W * 0.4;
  let t = '';
  for (let i = 0; i <= 20; i++) {
    const tx = Math.min(Math.max((i / 20) * W, .75), W - .75);
    t += `<path d="M${tx.toFixed(1)} ${Y + H + 4}v${i % 10 === 0 ? 9 : i % 5 === 0 ? 6 : 3}" stroke="var(--ink2)"/>`;
  }
  const lab = (v, s, a) => `<text x="${v}" y="${Y + H + 26}" text-anchor="${a}" font-family="Latin Modern Mono" word-spacing="-2.5" font-size="12" fill="var(--muted)">${s}</text>`;
  return `<svg width="${W}" height="${Y + H + 30}" style="margin-top:18px;display:block">
    <rect x="0" y="${Y}" width="${x - 1}" height="${H}" fill="var(--ink)"/>
    <rect x="${x + .75}" y="${Y + .75}" width="${W - x - 1.5}" height="${H - 1.5}" fill="var(--sig-soft)" stroke="var(--sig)" stroke-width="1.5"/>
    <text x="${(x + W) / 2}" y="${Y + 15.5}" text-anchor="middle" font-family="Latin Modern Mono" word-spacing="-2.5" font-size="12.5" font-weight="700" fill="var(--sig)">1 200 000 qoldi</text>
    <text x="${x / 2}" y="${Y + 15.5}" text-anchor="middle" font-family="Latin Modern Mono" word-spacing="-2.5" font-size="12.5" fill="var(--bg)">800 000 qaytdi</text>
    ${t}${lab(0, '0', 'start')}${lab(W / 2, '1 mln', 'middle')}${lab(W, '2 mln', 'end')}
  </svg>`;
};
const qarzDetail = (m) => {
  const L = [
    ['12-okt', 'Qarz berdim', 'Humo karta', 2000000, 0, 2000000],
    ['1-noy', 'Qaytardi', 'Humo karta', 0, 500000, 1500000],
    ['10-noy', 'Qaytardi', 'Naqd', 0, 300000, 1200000],
  ];
  const tr = L.map(r => `<tr><td class="mono" style="font-size:12.5px">${r[0]}</td><td>${r[1]}<span class="sub">${r[2]}</span></td><td class="r mono">${r[3] ? fmt(r[3]) : '<span style="color:var(--muted)">–</span>'}</td><td class="r mono pos">${r[4] ? fmt(r[4]) : '<span style="color:var(--muted)">–</span>'}</td><td class="r mono">${fmt(r[5])}</td></tr>`).join('');
  const body = `
${mastDetail('Ali Karimov')}
<div class="dateline"><span>Qarz berilgan, 12-oktabr</span><span class="mono" style="word-spacing:-.25em">+998 90 123 45 67</span></div>
<div class="wrap">
  <section style="margin-top:24px">
    <div class="lbl">Sizga qaytarishi kerak</div>
    <div class="big2 disp"><span>1 200 000</span><span class="u">so'm</span></div>
    <div style="display:flex;align-items:center;gap:12px;margin-top:12px;font-size:14px"><span>Muddat: 14-noyabr</span><span class="stamp d" style="margin-top:0">2 kun o'tdi</span></div>
    ${debtRuler()}
  </section>
  <section class="sec">
    <div class="sechead"><h2>Hisob-kitob</h2><span class="lbl">3 ta yozuv</span></div>
    <table class="led" style="margin-top:12px">
      <thead><tr><th>Sana</th><th>Yozuv</th><th class="r">Berildi</th><th class="r">Qaytdi</th><th class="r">Qoldiq</th></tr></thead>
      <tbody>${tr}</tbody>
      <tfoot><tr><td colspan="2">Jami</td><td class="r mono">2 000 000</td><td class="r mono pos">800 000</td><td class="r mono">1 200 000</td></tr></tfoot>
    </table>
  </section>
  <section class="sec">
    <div class="sechead"><h2>Izoh</h2></div>
    <div class="handnote">Mashina ta'miri uchun oldi. Oylikdan keyin qolganini bir yo'la qaytaraman dedi.</div>
  </section>
  <div class="btn pri" style="margin-top:30px">${ic('plus', 20, 2)}Qaytgan pulni yozish</div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px">
    <div class="btn ghost">${ic('bell', 19, 1.6)}Eslatish</div>
    <div class="btn ghost">${ic('gift', 19, 1.6)}Kechirish</div>
  </div>
</div>
${tabbar('debt')}`;
  page(`A-06-qarz-detail-${m}.html`, 'Ali Karimov', CSS(m), body);
};

/* ---------------- 07 Kreditlar ---------------- */
const LOAN_PAY = 1176986, LOAN_LEFT = 20783260, NASIYA_LEFT = 5040000, CARD_USED = 2300000;
const LOANS_TOTAL = LOAN_LEFT + NASIYA_LEFT + CARD_USED, LOANS_MONTHLY = LOAN_PAY + 630000 + 300000;

const payRuler = (n, paid, W = 304) => {
  const g = 2, w = (W - g * (n - 1)) / n; let r = '';
  for (let i = 0; i < n; i++) {
    const x = i * (w + g);
    if (i < paid) r += `<rect x="${x.toFixed(2)}" y="0" width="${w.toFixed(2)}" height="16" fill="var(--ink)"/>`;
    else if (i === paid) r += `<rect x="${x.toFixed(2)}" y="0" width="${w.toFixed(2)}" height="16" fill="var(--sig)"/>`;
    else r += `<rect x="${(x + .5).toFixed(2)}" y=".5" width="${(w - 1).toFixed(2)}" height="15" fill="none" stroke="var(--rule)" stroke-width="1"/>`;
  }
  return `<svg width="${W}" height="16" style="margin-top:12px">${r}</svg>`;
};
const contBar = (frac, W = 304) => {
  let t = '';
  for (let i = 0; i <= 10; i++) { const x = Math.min(Math.max(i / 10 * W, .5), W - .5); t += `<path d="M${x.toFixed(1)} 18v${i % 5 ? 4 : 7}" stroke="var(--ink2)"/>`; }
  return `<svg width="${W}" height="26" style="margin-top:12px"><rect x=".5" y=".5" width="${W - 1}" height="15" fill="none" stroke="var(--rule)"/><rect x="0" y="0" width="${(W * frac).toFixed(1)}" height="16" fill="url(#p-hatch-c)"/>
  <defs><pattern id="p-hatch-c" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2" height="5" fill="var(--ink)"/></pattern></defs>${t}</svg>`;
};
const contract = o => `
  <div class="contract"><div class="in">
    <div class="ctop"><div><div class="serif">${o.t}</div><div class="lbl" style="font-size:13px;margin-top:2px">${o.s}</div></div><span style="color:var(--muted);padding-top:4px">${ic('chevR', 20)}</span></div>
    <div class="terms">${o.terms.map(([k, v]) => `<div>${k}<span class="mono">${v}</span></div>`).join('')}</div>
    <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:14px"><span class="lbl">${o.ll}</span><span class="mono" style="font-size:22px">${fmt(o.left)}</span></div>
    ${o.ruler}
    <div style="display:flex;justify-content:space-between;margin-top:7px;font-size:12.5px;color:var(--muted)"><span>${o.pl}</span><span class="mono" style="word-spacing:-.25em">${o.pr}</span></div>
    <div class="cfoot"><span><span class="lbl" style="font-size:13.5px">${o.nl}</span> <b style="font-weight:600">${o.nd}</b>${o.stamp ? ` <span class="stamp s" style="margin:0 0 0 4px;font-size:11px">${o.stamp}</span>` : ''}</span><span class="mono" style="font-size:16px;font-weight:700">${fmt(o.na)}</span></div>
  </div></div>`;
const kreditlar = (m) => {
  const body = `
${mastList('Kreditlar')}
<div class="wrap">
  <section style="margin-top:22px">
    <div class="lbl">Jami qolgan qarz</div>
    <div class="big2 disp" style="font-size:60px"><span>${fmt(LOANS_TOTAL)}</span><span class="u">so'm</span></div>
    <div class="split">
      <div><div class="lbl">Oylik to'lov jami</div><div class="mono" style="font-size:20px;margin-top:2px">${fmt(LOANS_MONTHLY)}</div></div>
      <div><div class="lbl">Keyingi to'lov</div><div style="font-size:17px;font-weight:600;margin-top:3px">20-noyabr</div></div>
    </div>
  </section>
  ${contract({ t: 'Avtokredit', s: 'Kapitalbank, bank krediti', terms: [['Sxema', 'Annuitet'], ['Foiz', '24% yillik'], ['Muddat', '36 oy']], ll: 'Qolgan qarz', left: LOAN_LEFT, ruler: payRuler(36, 14), pl: "14 / 36 to'langan", pr: '39%', nl: 'Keyingi:', nd: '20-noyabr', stamp: '4 kun', na: LOAN_PAY })}
  ${contract({ t: 'Telefon', s: 'Uzum Nasiya', terms: [['Sxema', 'Flat'], ['Ustama', '26%'], ['Muddat', '12 oy']], ll: 'Qolgan qarz', left: NASIYA_LEFT, ruler: payRuler(12, 4), pl: "4 / 12 to'langan", pr: 'Jami narx 7 560 000', nl: 'Keyingi:', nd: '25-noyabr', na: 630000 })}
  ${contract({ t: 'Humo kredit karta', s: 'Kredit karta', terms: [['Limit', '10 mln'], ['Imtiyoz', '50 kun'], ['Foiz', '0%']], ll: 'Ishlatilgan', left: CARD_USED, ruler: contBar(0.23), pl: 'Limit 10 000 000', pr: 'Mavjud 7 700 000', nl: "Minimal to'lov:", nd: '28-noyabr', na: 300000 })}
  <div class="btn ghost" style="margin-top:22px">${ic('plus', 20, 2)}Kredit qo'shish</div>
</div>
${tabbar('loan')}`;
  page(`A-07-kreditlar-${m}.html`, 'Kreditlar', CSS(m), body);
};

/* ---------------- 08 Kredit detail ---------------- */
const kreditDetail = (m) => {
  const P0 = 30000000, r = 0.02, n = 36, A = LOAN_PAY;
  let b = P0; const sch = [];
  const mon = ['yan', 'fev', 'mar', 'apr', 'may', 'iyun', 'iyul', 'avg', 'sen', 'okt', 'noy', 'dek'];
  for (let k = 1; k <= n; k++) {
    const i = Math.round(b * r); let p = A - i; if (k === n) p = b; b -= p;
    const mm = (8 + k - 1) % 12, y = 2025 + Math.floor((8 + k - 1) / 12);
    sch.push({ k, d: `20-${mon[mm]}`, y, p, i, t: p + i, b });
  }
  if (sch[13].b !== LOAN_LEFT) throw new Error('schedule mismatch ' + sch[13].b);
  const paidInt = sch.slice(0, 14).reduce((s, x) => s + x.i, 0);
  const rows = sch.slice(12, 18).map(s => {
    const paid = s.k <= 14, next = s.k === 15;
    const st = paid ? `<span class="mini-stamp">to'landi</span>` : next ? 'keyingi' : `<span style="color:var(--muted)">–</span>`;
    return `<tr class="${paid ? 'paid' : next ? 'next' : ''}"><td class="mono">${s.k}</td><td class="mono" style="word-spacing:0">${s.d}${s.y !== 2026 ? `'${String(s.y).slice(2)}` : ''}</td><td class="r mono">${fmt(s.p)}</td><td class="r mono">${fmt(s.i)}</td><td class="r mono jt">${fmt(s.t)}</td><td class="r" style="font-size:12px">${st}</td></tr>`;
  }).join('');
  const body = `
${mastDetail('Avtokredit')}
<div class="dateline"><span>Kapitalbank, bank krediti</span><span>Annuitet</span></div>
<div class="wrap">
  <section style="margin-top:24px">
    <div class="lbl">Qolgan asosiy qarz</div>
    <div class="big2 disp" style="font-size:60px"><span>${fmt(LOAN_LEFT)}</span><span class="u">so'm</span></div>
    <div style="margin-top:20px">${payRuler(36, 14, 346)}</div>
    <div style="display:flex;justify-content:space-between;margin-top:7px;font-size:13px;color:var(--muted)"><span>14 / 36 to'lov</span><span>Tugaydi: 20-avg 2028</span></div>
  </section>
  <section class="sec">
    <div class="dl" style="border-top:1px solid var(--ink)">
      <div>Asosiy summa<span class="lead"></span><span class="mono">30 000 000</span></div>
      <div>Foiz<span class="lead"></span><span class="mono">24% yillik</span></div>
      <div>Muddat<span class="lead"></span><span class="mono">36 oy</span></div>
      <div>Boshlangan<span class="lead"></span><span class="mono">20-avg 2025</span></div>
      <div>Oylik to'lov<span class="lead"></span><span class="mono" style="font-size:15px;font-weight:700">${fmt(LOAN_PAY)}</span></div>
    </div>
  </section>
  <section class="sec">
    <div class="sechead"><h2>To'lov jadvali</h2><span class="lbl">13–18 / 36</span></div>
    <table class="led sch" style="margin-top:12px;table-layout:fixed">
      <colgroup><col style="width:24px"><col style="width:64px"><col style="width:64px"><col style="width:58px"><col style="width:72px"><col style="width:64px"></colgroup>
      <thead><tr><th>№</th><th>Sana</th><th class="r">Asosiy</th><th class="r">Foiz</th><th class="r">Jami</th><th class="r">Holat</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="lbl" style="font-size:12.5px;margin-top:12px">To'langan: <span class="mono" style="color:var(--ink)">${fmt(14 * LOAN_PAY)}</span> so'm, shundan foiz <span class="mono" style="color:var(--ink)">${fmt(paidInt)}</span> so'm</div>
    <div class="more" style="margin-top:4px">Butun jadval (36) ${ic('chevR', 16, 2)}</div>
  </section>
  <div class="btn pri" style="margin-top:20px">${ic('check', 20, 2)}20-noyabr to'lovini qildim</div>
  <div class="btn ghost" style="margin-top:10px">Muddatidan oldin to'lash</div>
</div>
${tabbar('loan')}`;
  page(`A-08-kredit-detail-${m}.html`, 'Avtokredit', CSS(m), body);
};

for (const m of ['light', 'dark']) { tarix(m); kalendar(m); qarzlar(m); qarzDetail(m); kreditlar(m); kreditDetail(m); }
