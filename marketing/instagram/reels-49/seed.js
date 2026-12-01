// Example data (misol) for the 1–7 Dec screens: design 2 dark, a November with ordinary days and a few heavy ones.
// Every number shown in the Reels is what the app computes from this data.
exports.seed = async (p, sleep) => {
  await p.click('[data-act="dPick"][data-d="zamonaviy"]'); await p.click('[data-act="dGo"]');
  await p.click('[data-act="obStart"]'); await p.locator('[data-ob="uname"]').fill('Sardor'); await p.click('[data-act="obName"]');
  await p.locator('[data-ob="name"]').nth(0).fill('Naqd'); await p.locator('[data-ob="name"]').nth(1).fill('Humo');
  await p.click('[data-act="obNext"]'); await p.locator('[data-ob="budget"]').fill('9000000'); await p.click('[data-act="obFinish"]'); await sleep(3500);
  await p.evaluate(() => {
    const x = window.__xarajat, acc = x.state.settings.accounts;
    acc[0].start = 900000; acc[1].start = 6500000;
    let n = 0;
    const T = (type, amount, catId, date, note, a = 1) => x.saveTx({ id: 'e' + (++n), type, amount, currency: 'UZS', catId, accId: acc[a].id, date, time: '', note, createdAt: Date.now() + n });
    const d = k => '2026-11-' + String(k).padStart(2, '0');
    T('inc', 11000000, 'salary', d(5), 'Maosh');
    // everyday: lunch on weekdays, taxi most days, groceries twice a week
    const wd = k => new Date(2026, 10, k).getDay();
    for (let k = 1; k <= 30; k++) {
      const w = wd(k);
      if (w >= 1 && w <= 5) T('exp', 42000 + (k % 4) * 6000, 'cafe', d(k), 'Tushlik', 0);
      if (k % 7 !== 0) T('exp', 18000 + (k * 7919 % 5) * 4000, 'transport', d(k), 'Yandex Go', 1);
      if (w === 3 || w === 6) T('exp', 160000 + (k % 3) * 45000, 'food', d(k), 'Korzinka', 1);
    }
    // the heavy days
    T('exp', 1100000, 'home', d(5), 'Kommunal');
    T('exp', 2140000, 'food', d(10), 'Makro');
    T('exp', 800000, 'clothes', d(9), 'Kurtka');
    T('exp', 520000, 'transport', d(8), 'Benzin');
    T('exp', 610000, 'cafe', d(22), 'Tugʻilgan kun');
    T('exp', 340000, 'health', d(14), 'Dorixona');
    T('exp', 180000, 'comm', d(3), 'Beeline');
    window.addLoan({ id: 'lb', type: 'bank', scheme: 'annuity', name: 'Avtokredit', lender: 'Bank', principal: 30000000, rate: 24, term: 36, issued: '2025-08-20', payDay: 20, firstDue: '2025-09-20', status: 'active' }, 15);
    window.addLoan({ id: 'ld', type: 'bank', scheme: 'diff', name: 'Differensial misol', lender: 'Bank', principal: 30000000, rate: 24, term: 36, issued: '2026-11-20', payDay: 20, firstDue: '2026-12-20', status: 'active' }, 0);
    window.addLoan({ id: 'lc', type: 'card', name: 'Kredit karta', lender: 'Bank', limit: 10000000, used: 4000000, minPct: 10, grace: 50, rate: 28, payDay: 15, status: 'active', createdAt: Date.now() }, 0);
    location.hash = '#asosiy'; x.render(); window.scrollTo(0, 0);
  });
  await sleep(600);
};
