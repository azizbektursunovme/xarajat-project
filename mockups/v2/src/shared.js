// Shared helpers for v2 mockups (icons, data, page writer)
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'html');

const P = {
  chevL: '<path d="M15 6l-6 6 6 6"/>',
  chevR: '<path d="M9 6l6 6-6 6"/>',
  chevD: '<path d="M7 10l5 5 5-5"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h4M12 17h8"/><circle cx="15" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  home: '<path d="M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4.2l2.8 1.8"/>',
  users: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19.5c.6-3.1 2.8-5 5.5-5s4.9 1.9 5.5 5"/><path d="M15.5 5.6a3 3 0 0 1 0 5.8"/><path d="M17 14.8c1.8.6 3 2.2 3.4 4.7"/>',
  bank: '<path d="M3.5 9.5L12 4.5l8.5 5"/><path d="M5.5 10.5v7M10 10.5v7M14 10.5v7M18.5 10.5v7M3.5 19.5h17"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  cart: '<path d="M3 4.5h2.2l2 10a1 1 0 0 0 1 .8h8.7a1 1 0 0 0 1-.8l1.4-6.5H6"/><circle cx="9.5" cy="19" r="1.2"/><circle cx="16.5" cy="19" r="1.2"/>',
  car: '<path d="M4.5 13.5l1.7-4.4A2 2 0 0 1 8.1 7.8h7.8a2 2 0 0 1 1.9 1.3l1.7 4.4"/><rect x="3.5" y="13.5" width="17" height="4.5" rx="1.2"/><path d="M6.5 18v1.5M17.5 18v1.5"/>',
  house: '<path d="M3.5 11.5L12 5l8.5 6.5"/><path d="M6 10v9h12v-9"/><path d="M10 19v-5h4v5"/>',
  cup: '<path d="M5 9h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10.5h1.2a2.3 2.3 0 0 1 0 4.6H16"/><path d="M9 3.5v2.5M12.5 3.5v2.5"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2.2"/><path d="M11 18h2"/>',
  grid: '<rect x="4.5" y="4.5" width="6" height="6" rx="1.5"/><rect x="13.5" y="4.5" width="6" height="6" rx="1.5"/><rect x="4.5" y="13.5" width="6" height="6" rx="1.5"/><rect x="13.5" y="13.5" width="6" height="6" rx="1.5"/>',
  heart: '<path d="M12 19s-7-4.2-7-9.4A3.7 3.7 0 0 1 12 7.6a3.7 3.7 0 0 1 7 2C19 14.8 12 19 12 19z"/>',
  shirt: '<path d="M9 4.5L4.5 7l1.8 3.6L8 9.8V19.5h8V9.8l1.7.8L19.5 7 15 4.5c-.5 1.4-1.6 2.2-3 2.2s-2.5-.8-3-2.2z"/>',
  card: '<rect x="3.5" y="6" width="17" height="12.5" rx="2"/><path d="M3.5 10h17M7 15h3"/>',
  calendar: '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  pen: '<path d="M4.5 19.5h4l10-10-4-4-10 10z"/><path d="M13 7l4 4"/>',
  bksp: '<path d="M9 5.5h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9L3.5 12z"/><path d="M12 9.5l5 5M17 9.5l-5 5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  arrowUR: '<path d="M7 17L17 7M9 7h8v8"/>',
  repeat: '<path d="M16.5 3.5l3 3-3 3"/><path d="M4.5 11V9.5a3 3 0 0 1 3-3h12"/><path d="M7.5 20.5l-3-3 3-3"/><path d="M19.5 13v1.5a3 3 0 0 1-3 3h-12"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  dots: '<circle cx="5.5" cy="12" r="1.1"/><circle cx="12" cy="12" r="1.1"/><circle cx="18.5" cy="12" r="1.1"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
  filter: '<path d="M4 7h16M7 12h10M10 17h4"/>',
  bell: '<path d="M6.5 16V11a5.5 5.5 0 0 1 11 0v5l1.5 2H5z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  gift: '<rect x="4" y="9" width="16" height="4" rx="1"/><path d="M5.5 13v6.5h13V13M12 9v10.5"/><path d="M12 9c-2.6 0-4.2-.9-4.2-2.3S9.6 4.2 12 9c2.4-4.8 4.2-3.7 4.2-2.3S14.6 9 12 9z"/>',
  transfer: '<path d="M4 8.5h15l-3.5-3.5"/><path d="M20 15.5H5l3.5 3.5"/>',
  archive: '<rect x="3.5" y="4.5" width="17" height="4" rx="1"/><path d="M5 8.5v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-10M10 12.5h4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
};
const ic = (n, s = 22, sw = 1.6, extra = '') =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${extra}>${P[n]}</svg>`;

const fmt = n => String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const MINUS = '−';

// v1 numbers (sum 6 200 000); limits sum to 9 000 000 budget
const CATS = [
  { k: 'food', n: 'Oziq-ovqat', i: 'cart', spent: 2140000, lim: 3000000, pct: 35 },
  { k: 'home', n: 'Uy/kommunal', i: 'house', spent: 1380000, lim: 1500000, pct: 22 },
  { k: 'transport', n: 'Transport', i: 'car', spent: 960000, lim: 1200000, pct: 15 },
  { k: 'cafe', n: 'Kafe', i: 'cup', spent: 820000, lim: 900000, pct: 13 },
  { k: 'other', n: 'Boshqa', i: 'grid', spent: 590000, lim: 2000000, pct: 10 },
  { k: 'comm', n: 'Aloqa', i: 'phone', spent: 310000, lim: 400000, pct: 5 },
];

const statusBar = () => `
<div class="status"><span class="clock">9:41</span><span class="sb">
  <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>
  <svg width="16" height="12" viewBox="0 0 16 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M1.5 4.2a9.5 9.5 0 0 1 13 0M4 7a6 6 0 0 1 8 0"/><circle cx="8" cy="10" r="1" fill="currentColor" stroke="none"/></svg>
  <svg width="26" height="12" viewBox="0 0 26 12" fill="none"><rect x=".5" y=".5" width="22" height="11" rx="3.5" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="17" height="8" rx="2" fill="currentColor"/><rect x="23.8" y="4" width="1.6" height="4" rx=".8" fill="currentColor" opacity=".4"/></svg>
</span></div>`;

// Uzbek Latin apostrophes: oʻ gʻ and ʼ (only in text, not inside tags/attributes)
const uz = html => html.replace(/>([^<]*)</g, (m, t) => '>' + t.replace(/([oOgG])'/g, '$1ʻ').replace(/'/g, 'ʼ') + '<');

const page = (file, title, css, body, bodyClass = '') => {
  const html = `<!DOCTYPE html>
<html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<style>${css}</style></head>
<body class="${bodyClass}">
${uz(body)}
</body></html>`;
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, file), html);
  console.log('wrote', file);
};

module.exports = { ic, fmt, MINUS, CATS, statusBar, page };
