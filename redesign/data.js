// Shared content for the three redesign variants: the same real app data, so only the design differs.
window.D = {
  name: 'Sardor', month: 'Noyabr', date: '18-noyabr, chorshanba',
  budget: 9000000, spent: 5420000, left: 3580000, days: 13, daily: 275000, today: 86000, income: 12500000,
  cats: [
    { id: 'food', n: 'Oziq-ovqat', ic: 'shopping-basket', v: 1840000 },
    { id: 'home', n: 'Uy', ic: 'house', v: 1100000 },
    { id: 'other', n: 'Boshqa', ic: 'shapes', v: 800000 },
    { id: 'transport', n: 'Transport', ic: 'bus', v: 620000 },
    { id: 'cafe', n: 'Kafe', ic: 'coffee', v: 540000 },
    { id: 'health', n: 'Sogʻliq', ic: 'heart-pulse', v: 340000 },
    { id: 'comm', n: 'Aloqa', ic: 'smartphone', v: 180000 },
  ],
  tx: [
    { day: 'Bugun', t: 'Korzinka', c: 'food', acc: 'Humo', a: -62000 },
    { day: 'Bugun', t: 'Yandex Go', c: 'transport', acc: 'Uzcard', a: -24000 },
    { day: 'Kecha', t: 'Evos', c: 'cafe', acc: 'Naqd', a: -58000 },
    { day: 'Kecha', t: 'Frilans', c: 'income', acc: 'Humo', a: 1500000 },
  ],
  pays: [
    { kind: 'loan', t: 'Avtokredit', sub: 'Kapitalbank, 20-noyabr', a: 1176986, chip: '2 kun qoldi', late: false },
    { kind: 'debt', t: 'Abdullajon qaytarishi kerak', sub: 'Muddat 10-noyabr edi', a: 2500000, chip: '8 kun oʻtdi', late: true, ini: 'A' },
  ],
  accounts: [{ n: 'Humo', v: 4210000 }, { n: 'Uzcard', v: 1050000 }, { n: 'Naqd', v: 640000 }],
  debts: {
    owe: 6340000, oweN: 2, iowe: 1000000, ioweN: 1, net: 5340000,
    list: [
      { g: 'owe', n: 'Abdullajon Rahmatullayev', ini: 'AR', sub: 'Berdim 1-noyabr, muddat 10-noyabr', a: 2500000, st: 'ok', late: '8 kun oʻtdi' },
      { g: 'owe', n: 'Jasur', ini: 'J', sub: 'Berdim 2-noyabr, muddatsiz', a: 3840000, st: 'wait' },
      { g: 'iowe', n: 'Onam', ini: 'O', sub: 'Oldim 12-noyabr, muddat 30-noyabr', a: 1000000, st: 'ok' },
    ],
  },
};
window.fmt = n => String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
window.ic = (name, size = 20, extra = '') => `<i data-lucide="${name}" style="width:${size}px;height:${size}px;${extra}"></i>`;
window.catOf = id => D.cats.find(c => c.id === id) || { id: 'income', n: 'Kirim', ic: 'arrow-down-left' };
window.pct = (v, t) => Math.round(v / t * 100);
window.statusBar = (color = 'currentColor') => `<div class="sb" style="color:${color}"><span>9:41</span><span class="sbi">${ic('signal', 15)}${ic('wifi', 15)}${ic('battery-full', 22)}</span></div>`;
window.whenReady = () => { lucide.createIcons({ attrs: { 'stroke-width': 1.9 } }); document.fonts.ready.then(() => setTimeout(() => { window.__ready = true; }, 300)); };
