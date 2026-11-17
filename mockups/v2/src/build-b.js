// Direction B — "Plitkalar / bento": tactile tiles, dark-first, electric orange
const { ic, fmt, MINUS, CATS, statusBar, page } = require('./shared');

const C = { // [bg, fill, ink] per mode
  dark: {
    food: ['#2A2213', '#4A3912', '#FFD27A'], home: ['#211D33', '#3B3170', '#CDC2FF'], transport: ['#13202F', '#1D3B5E', '#A3CFFF'],
    cafe: ['#2E1820', '#5A2438', '#FFB8CC'], comm: ['#102827', '#154947', '#8DECE2'], other: ['#22221F', '#37372F', '#DAD8CE'],
    health: ['#2B1B1B', '#4A2626', '#FFB9AE'], clothes: ['#1E2414', '#34431C', '#CFE896'],
  },
  light: {
    food: ['#FBEBC4', '#F3CB6C', '#3F2B00'], home: ['#E9E3FB', '#CABBF5', '#2C1F63'], transport: ['#DDEBFA', '#ADCDF2', '#0F355C'],
    cafe: ['#FBE0E8', '#F2B0C3', '#5C1129'], comm: ['#D7F2ED', '#A0DED3', '#0A423C'], other: ['#E8E8E2', '#D0D0C7', '#2F2F2A'],
    health: ['#FBE2DD', '#F2BBAF', '#5E190F'], clothes: ['#E9F1D5', '#CCE0A0', '#283608'],
  },
};
const THEME = {
  dark: `--bg:#0C0C0B;--s1:#181816;--s2:#24241F;--ink:#F5F4EE;--ink2:#D3D2CA;--muted:#A3A299;--line:#2A2A26;
    --acc:#FF6B1A;--acc-text:#FF8A47;--on-acc:#0C0C0B;--dng:#FF6B8A;--dng-soft:rgba(255,107,138,.14);--pos:#7FE3A6;
    --tab:#1E1E1B;--tab-on:#F5F4EE;--tab-off:#A3A299;--dim:rgba(0,0,0,.62);--plus:rgba(255,255,255,.1)`,
  light: `--bg:#EDEDE8;--s1:#FFFFFF;--s2:#E6E6E0;--ink:#121211;--ink2:#3A3A36;--muted:#62625B;--line:#E2E2DB;
    --acc:#FF6B1A;--acc-text:#B23F00;--on-acc:#121211;--dng:#C4122F;--dng-soft:#FCE4E8;--pos:#16783A;
    --tab:#121211;--tab-on:#FFFFFF;--tab-off:#A6A69E;--dim:rgba(18,18,17,.5);--plus:rgba(0,0,0,.08)`,
};

const css = (mode) => `
*{box-sizing:border-box;margin:0;padding:0}
:root{${THEME[mode]}}
html,body{background:var(--bg)}
body{width:390px;min-height:844px;display:flex;flex-direction:column;font-family:Inter,system-ui,sans-serif;color:var(--ink);font-size:15px;line-height:1.35;-webkit-font-smoothing:antialiased}
svg{display:block;flex:none}
.n{font-family:"Inter Display",Inter,sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap;letter-spacing:-.035em}
.status{height:44px;display:flex;align-items:center;justify-content:space-between;padding:0 26px 0 32px;font-size:15px;font-weight:600}
.status .sb{display:flex;gap:6px;align-items:center}
.wrap{padding:0 14px}
.top{display:flex;align-items:center;justify-content:space-between;padding:6px 14px 0}
.mpill{display:flex;align-items:center;height:48px;border-radius:999px;background:var(--s1);padding:0 4px;font-weight:700;font-size:17px}
.mpill .b{width:40px;height:40px;display:grid;place-items:center;color:var(--muted)}
.rbtn{width:48px;height:48px;border-radius:50%;background:var(--s1);display:grid;place-items:center;color:var(--ink2)}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.tile{position:relative;border-radius:28px;background:var(--s1);padding:18px;overflow:hidden}
.hero{background:var(--acc);color:var(--on-acc);padding:20px 20px 16px;margin-top:12px}
.hero .k{font-size:15px;font-weight:600}
.hero .big{font-weight:900;font-size:62px;line-height:.95;letter-spacing:-.025em;margin-top:10px;display:flex;align-items:baseline;gap:8px}
.hero .big small{font-family:Inter;font-size:20px;font-weight:700;letter-spacing:0}
.chip{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 12px;border-radius:999px;font-size:13px;font-weight:700;white-space:nowrap}
.trk{height:14px;border-radius:999px;background:rgba(0,0,0,.16);margin-top:18px;overflow:hidden;position:relative}
.trk i{position:absolute;inset:0 auto 0 0;border-radius:999px;background:var(--on-acc)}
.today{margin-top:16px;background:var(--on-acc);color:var(--ink);border-radius:22px;padding:14px 16px;display:flex;align-items:center;justify-content:space-between}
body.light .today{color:#fff}
.today .v{font-weight:800;font-size:30px;color:var(--acc)}
.sub{font-size:13px;color:var(--muted)}
.al .who{display:flex;align-items:center;gap:10px}
.av{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font-weight:700;font-size:14px;flex:none}
.al .t{font-size:14px;font-weight:600;line-height:1.2}
.al .amt{font-weight:800;font-size:24px;margin-top:14px}
.sech{display:flex;align-items:baseline;justify-content:space-between;padding:26px 6px 12px}
.sech h2{font-family:"Inter Display";font-weight:800;font-size:24px;letter-spacing:-.02em}
.bento{display:grid;grid-template-columns:repeat(6,1fr);grid-auto-rows:118px;gap:10px}
.ct{border-radius:26px;padding:14px;display:flex;flex-direction:column;position:relative;overflow:hidden}
.ct .fill{position:absolute;left:0;right:0;bottom:0}
.ct>*:not(.fill){position:relative}
.ct .hd{display:flex;justify-content:space-between;align-items:flex-start}
.ct .pl{width:36px;height:36px;border-radius:50%;background:var(--plus);display:grid;place-items:center;margin:-4px -4px 0 0}
.ct .nm{font-size:14px;font-weight:600;margin-top:auto}
.ct .sp{font-weight:800;font-size:22px;line-height:1.1;margin-top:2px}
.ct .lm{font-size:12.5px;opacity:.82;font-weight:500}
.ct.big .sp{font-size:29px}
.ct.big .nm{font-size:16px}
.ct.sm{padding:12px}
.ct.sm .sp{font-size:18px}
.ct.sm .pl{width:32px;height:32px}
.acct{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}
.acct div{background:var(--s2);border-radius:16px;padding:10px 12px;font-size:12.5px;color:var(--muted)}
.acct b{display:block;font-family:"Inter Display";font-weight:700;font-size:16px;color:var(--ink);margin-top:1px;letter-spacing:-.01em}
.list{background:var(--s1);border-radius:28px;padding:6px 16px}
.tx{display:flex;align-items:center;gap:12px;min-height:66px}
.tx+.tx{border-top:1px solid var(--line)}
.tx .ico{width:42px;height:42px;border-radius:14px;display:grid;place-items:center}
.tx .t{font-size:15.5px;font-weight:600}
.tx .a{margin-left:auto;font-weight:700;font-size:17px;text-align:right}
.pos{color:var(--pos)}
.tabwrap{margin-top:auto;padding:24px 14px 34px;position:relative}
.tabbar{height:72px;border-radius:36px;background:var(--tab);display:grid;grid-template-columns:repeat(5,1fr);align-items:center;padding:0 6px}
.tab{display:flex;flex-direction:column;align-items:center;gap:3px;font-size:11px;font-weight:600;color:var(--tab-off);min-height:52px;justify-content:center}
.tab.on{color:var(--tab-on)}
.tab.on svg{color:var(--acc)}
.fab{width:58px;height:58px;border-radius:50%;background:var(--acc);color:var(--on-acc);display:grid;place-items:center;margin:0 auto}
.homebar{height:5px;width:134px;border-radius:3px;background:var(--ink);position:absolute;left:50%;margin-left:-67px;bottom:9px}
/* sheet */
.dim{position:relative;height:150px;overflow:hidden}
.dim:after{content:"";position:absolute;inset:0;background:var(--dim)}
.sheet{flex:1;background:var(--s1);border-radius:34px 34px 0 0;margin-top:-26px;position:relative;padding:10px 16px 34px;display:flex;flex-direction:column}
.grab{width:40px;height:5px;border-radius:3px;background:var(--s2);margin:0 auto 12px}
.seg{display:grid;grid-template-columns:repeat(3,1fr);background:var(--s2);border-radius:999px;padding:4px;height:48px}
.seg div{display:grid;place-items:center;border-radius:999px;font-weight:600;font-size:15px;color:var(--muted)}
.seg .on{background:var(--ink);color:var(--s1)}
.amount{display:flex;justify-content:center;align-items:baseline;gap:8px;margin-top:22px}
.amount .v{font-weight:800;font-size:80px;line-height:.95;letter-spacing:-.015em}
.amount small{font-size:22px;font-weight:700;color:var(--muted)}
.amtmeta{display:flex;justify-content:center;align-items:center;gap:10px;margin-top:12px}
.cur{display:flex;background:var(--s2);border-radius:999px;padding:3px;height:36px;font-size:13px;font-weight:700}
.cur div{padding:0 12px;display:grid;place-items:center;border-radius:999px;color:var(--muted)}
.cur .on{background:var(--s1);color:var(--ink);box-shadow:0 0 0 1px var(--line)}
.pills{display:flex;flex-wrap:wrap;gap:8px;margin-top:20px}
.pill{display:inline-flex;align-items:center;gap:7px;height:46px;padding:0 15px 0 12px;border-radius:999px;font-weight:600;font-size:14.5px;white-space:nowrap}
.pill.on{box-shadow:0 0 0 2.5px var(--ink)}
.meta{display:grid;grid-template-columns:auto auto 1fr;gap:8px;margin-top:12px}
.meta .pill{background:var(--s2);color:var(--ink)}
.meta .pill.ph{color:var(--muted);font-weight:500}
.keys{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:16px}
.keys div{height:60px;border-radius:22px;background:var(--s2);display:grid;place-items:center;font-family:"Inter Display";font-weight:600;font-size:28px}
.save{margin-top:12px;height:66px;border-radius:999px;background:var(--acc);color:var(--on-acc);display:flex;align-items:center;justify-content:space-between;padding:0 8px 0 26px;font-weight:800;font-size:18px}
.save .ok{width:50px;height:50px;border-radius:50%;background:var(--on-acc);color:var(--acc);display:grid;place-items:center}
`;

const tabbar = (active) => {
  const t = (k, label, icon) => `<div class="tab ${active === k ? 'on' : ''}">${ic(icon, 24, 1.7)}<span>${label}</span></div>`;
  return `<div class="tabwrap"><nav class="tabbar">${t('home', 'Asosiy', 'home')}${t('hist', 'Tarix', 'clock')}<div><div class="fab">${ic('plus', 28, 2.2)}</div></div>${t('debt', 'Qarzlar', 'users')}${t('loan', 'Kreditlar', 'bank')}</nav><div class="homebar"></div></div>`;
};

const header = () => `
${statusBar()}
<div class="top">
  <div class="mpill"><div class="b">${ic('chevL', 20, 2)}</div><span style="padding:0 4px">Noyabr 2026</span><div class="b">${ic('chevR', 20, 2)}</div></div>
  <div class="rbtn">${ic('sliders', 22, 1.7)}</div>
</div>`;

const heroTile = () => `
  <div class="tile hero">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <span class="k">Oy oxirigacha qoldi, so'm</span>
      <span class="chip" style="background:var(--on-acc);color:var(--acc)">15 kun</span>
    </div>
    <div class="big n">2 800 000</div>
    <div class="trk"><i style="width:68.9%"></i></div>
    <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:600;margin-top:7px"><span>6,2 mln sarflandi</span><span>9 mln byudjet</span></div>
    <div class="today">
      <div><div style="font-size:13.5px;font-weight:600;opacity:.8">Bugun yana mumkin</div></div>
      <div class="v n">186 000 <span style="font-family:Inter;font-size:15px;font-weight:700;letter-spacing:0">so'm</span></div>
    </div>
  </div>`;

const home = (mode) => {
  const P = C[mode];
  const ct = (c, cls, span) => {
    const [bg, fill, ink] = P[c.k];
    const pct = Math.min(100, c.spent / c.lim * 100);
    return `<div class="ct ${cls}" style="${span};background:${bg};color:${ink}">
      <div class="fill" style="height:${pct.toFixed(0)}%;background:${fill}"></div>
      <div class="hd">${ic(c.i, cls === 'big' ? 28 : 22, 1.8)}<div class="pl">${ic('plus', 18, 2.2)}</div></div>
      <div class="nm">${c.n}</div>
      <div class="sp n">${fmt(c.spent)}</div>
      <div class="lm">/ ${fmt(c.lim)}</div>
    </div>`;
  };
  const [food, home_, transport, cafe, other, comm] = CATS;
  const bento = [
    ct(food, 'big', 'grid-column:span 3;grid-row:span 2'),
    ct(home_, '', 'grid-column:span 3'),
    ct(transport, '', 'grid-column:span 3'),
    ct(cafe, 'sm', 'grid-column:span 2'),
    ct(comm, 'sm', 'grid-column:span 2'),
    ct(other, 'sm', 'grid-column:span 2'),
  ].join('');
  const tx = [
    ['cart', 'food', 'Korzinka', 'Humo, bugun 14:20', `${MINUS}186 000`],
    ['car', 'transport', 'Yandex Go', 'Humo, bugun 09:05', `${MINUS}32 000`],
    ['cup', 'cafe', 'Kofe', 'Naqd, bugun 08:40', `${MINUS}38 000`],
    ['down', 'income', 'Frilans loyiha', 'Uzcard, kecha 18:12', '+2 500 000'],
  ].map(r => {
    const col = r[1] === 'income' ? ['var(--s2)', 'var(--pos)'] : [P[r[1]][0], P[r[1]][2]];
    return `<div class="tx"><div class="ico" style="background:${col[0]};color:${col[1]}">${ic(r[0], 21, 1.8)}</div><div><div class="t">${r[2]}</div><div class="sub">${r[3]}</div></div><div class="a n ${r[4][0] === '+' ? 'pos' : ''}">${r[4]}</div></div>`;
  }).join('');

  const body = `
${header()}
<div class="wrap">
  ${heroTile()}

  <div class="grid" style="margin-top:10px">
    <div class="tile al" style="box-shadow:inset 0 0 0 2px var(--dng)">
      <div class="who"><div class="av" style="background:var(--dng-soft);color:var(--dng)">AK</div><div class="t">Ali Karimov<div class="sub" style="font-weight:500">14-noyabr edi</div></div></div>
      <div class="amt n">1 200 000</div>
      <span class="chip" style="background:var(--dng);color:${mode === 'dark' ? '#0C0C0B' : '#fff'};margin-top:8px">2 kun o'tdi</span>
    </div>
    <div class="tile al">
      <div class="who"><div class="av" style="background:var(--s2);color:var(--ink)">${ic('bank', 20, 1.7)}</div><div class="t">Avtokredit<div class="sub" style="font-weight:500">20-noyabr</div></div></div>
      <div class="amt n">1 176 986</div>
      <span class="chip" style="background:var(--s2);color:var(--ink);margin-top:8px">4 kun qoldi</span>
    </div>
  </div>
  <div class="tile" style="margin-top:10px;border-radius:999px;padding:0 10px 0 20px;height:56px;display:flex;align-items:center;justify-content:space-between">
    <span style="font-weight:600">Qarzlar sofi <span class="sub" style="font-weight:500">faqat odamlar</span></span>
    <span style="display:flex;align-items:center;gap:6px"><span class="n pos" style="font-weight:800;font-size:18px">+1 700 000</span><span style="color:var(--muted)">${ic('chevR', 18, 2)}</span></span>
  </div>

  <div class="sech"><h2>Kategoriyalar</h2><span class="sub">bosing va xarajat qo'shing</span></div>
  <div class="bento">${bento}</div>

  <div class="grid" style="margin-top:10px">
    <div class="tile" style="padding:16px 18px"><div class="sub">Kirim</div><div class="n pos" style="font-weight:800;font-size:23px;margin-top:4px">+11 500 000</div></div>
    <div class="tile" style="padding:16px 18px"><div class="sub">Chiqim</div><div class="n" style="font-weight:800;font-size:23px;margin-top:4px">${MINUS}6 200 000</div></div>
  </div>
  <div class="tile" style="margin-top:10px">
    <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="sub" style="font-size:14px">Umumiy balans</span><span class="n" style="font-weight:900;font-size:32px">8 740 000</span></div>
    <div class="acct"><div>Naqd<b>1 250 000</b></div><div>Humo karta<b>4 120 000</b></div><div>Uzcard<b>1 840 000</b></div><div>Dollar<b>$120</b></div></div>
  </div>

  <div class="sech"><h2>So'nggi</h2><span style="color:var(--acc-text);font-weight:700;font-size:15px">Barchasi</span></div>
  <div class="list">${tx}</div>
</div>
${tabbar('home')}`;
  page(`B-asosiy-${mode}.html`, 'Asosiy', css(mode), body, mode);
};

const add = (mode) => {
  const P = C[mode];
  const cats = [['cafe', 'Kafe', 'cup', 1], ['food', 'Oziq-ovqat', 'cart'], ['transport', 'Transport', 'car'], ['home', 'Uy', 'house'],
    ['comm', 'Aloqa', 'phone'], ['health', "Sog'liq", 'heart'], ['clothes', 'Kiyim', 'shirt'], ['other', 'Boshqa', 'grid']]
    .map(c => `<div class="pill ${c[3] ? 'on' : ''}" style="background:${P[c[0]][c[3] ? 1 : 0]};color:${P[c[0]][2]}">${c[3] ? ic('check', 18, 2.4) : ic(c[2], 19, 1.8)}${c[1]}</div>`).join('');
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', ic('bksp', 26, 1.7)].map(k => `<div>${k}</div>`).join('');
  const body = `
<div class="dim">
  ${header()}
  <div class="wrap">${heroTile()}</div>
</div>
<div class="sheet">
  <div class="grab"></div>
  <div class="seg"><div class="on">Chiqim</div><div>Kirim</div><div>O'tkazma</div></div>
  <div class="amount"><span class="v n">45 000</span><small>so'm</small></div>
  <div class="amtmeta"><div class="cur"><div class="on">UZS</div><div>USD</div></div><span class="sub">Kafe limitidan 35 000 qoladi</span></div>
  <div class="pills">${cats}</div>
  <div class="meta">
    <div class="pill">${ic('card', 19, 1.7)}Humo karta</div>
    <div class="pill">${ic('calendar', 19, 1.7)}Bugun</div>
    <div class="pill ph">${ic('pen', 18, 1.7)}Izoh</div>
  </div>
  <div class="keys">${keys}</div>
  <div class="save"><span>Saqlash</span><div class="ok">${ic('check', 26, 2.6)}</div></div>
  <div class="homebar" style="position:relative;left:auto;bottom:auto;margin:22px auto 0"></div>
</div>`;
  page(`B-qoshish-${mode}.html`, 'Tez kiritish', css(mode), body, mode);
};

for (const m of ['light', 'dark']) { home(m); add(m); }
