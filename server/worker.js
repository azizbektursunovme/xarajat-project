/**
 * Xarajat backend: Telegram bot + Mini App API on one Cloudflare Worker with a D1 database (binding `DB`).
 * One file, no dependencies, so it can be pasted into the Cloudflare dashboard ("Quick edit").
 * Contract: server/API.md. The user's ledger never reaches this server; it stays in Telegram CloudStorage.
 */

/* ───────────── constants ───────────── */

const PLANS = { m1: { months: 1, stars: 100 }, m6: { months: 6, stars: 350 }, y1: { months: 12, stars: 500 } };
const PLAN_LIST = Object.entries(PLANS).map(([id, p]) => ({ id, ...p }));
const LANGS = ['uz', 'uz-Cyrl', 'ru'];
const AUTH_MAX_AGE = 30 * 86400; // seconds
const DEBT_DAILY_LIMIT = 20;
const REMINDER_MAX = 100;
const REMINDER_SENDS_PER_RUN = 40; // free plan allows 50 outbound requests per invocation
const TZ_MS = 5 * 3600e3; // Asia/Tashkent: UTC+5, no DST
const DAY_MS = 86400e3;
const AI_TIMEOUT_MS = 45000;
const ALNUM = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // gift codes: no 0/O/1/I look-alikes

const ERR = {
  auth: [401, 'Telegram orqali kirish tasdiqlanmadi. Ilovani bot ichidan qayta oching.'],
  auth_expired: [401, 'Sessiya eskirgan. Ilovani yopib, qayta oching.'],
  bad_json: [400, 'Soʻrov notoʻgʻri yuborildi.'],
  bad_request: [400, 'Maʼlumotlar notoʻgʻri.'],
  premium: [403, 'Bu imkoniyat faqat Premium foydalanuvchilar uchun.'],
  owner: [403, 'Bu amal faqat ilova egasi uchun.'],
  not_found: [404, 'Topilmadi.'],
  user_404: [404, 'Bunday foydalanuvchi topilmadi. U avval botda «Start» ni bosgan boʻlishi kerak.'],
  method: [405, 'Bu usul qoʻllanmaydi.'],
  limit: [429, `Bugungi limit tugadi (${DEBT_DAILY_LIMIT} ta). Ertaga yana urinib koʻring.`],
  server: [500, 'Serverda xatolik. Birozdan keyin urinib koʻring.'],
  ai_error: [502, 'AI hozir javob bermadi. Birozdan keyin urinib koʻring.'],
  tg_error: [502, 'Telegram bilan bogʻlanib boʻlmadi. Birozdan keyin urinib koʻring.'],
  ai_off: [503, 'AI yordamchi hozircha oʻchiq.'],
};

class ApiError extends Error {
  constructor(code, message) { super(message || ERR[code][1]); this.code = code; }
}

/* ───────────── entry points ───────────── */

/** the dashboard may hold the secret as "BOT-TOKEN" (dash instead of underscore); accept either name */
function withAliases(env) {
  if (env && !env.BOT_TOKEN && env['BOT-TOKEN']) return Object.assign(Object.create(env), { BOT_TOKEN: env['BOT-TOKEN'] });
  return env;
}

export default {
  async fetch(req, env, ctx) {
    env = withAliases(env);
    const url = new URL(req.url);
    // first request on a fresh isolate: make sure Telegram points at this Worker (no SETUP_KEY needed)
    if (env.API_ORIGIN && url.pathname !== '/tg' && ctx && ctx.waitUntil) ctx.waitUntil(ensureSetup(env).catch(e => console.error('auto-setup', e && e.stack || e)));
    try {
      if (url.pathname.startsWith('/api/')) return await handleApi(req, env, url);
      if (url.pathname === '/tg' && req.method === 'POST') return await handleWebhook(req, env);
      if (url.pathname === '/setup') return await handleSetup(env, url);
      if (url.pathname === '/health') return await handleHealth(env);
      if (url.pathname === '/') return new Response('Xarajat API ishlayapti ✓');
      return json({ ok: false, error: 'not_found', message: ERR.not_found[1] }, 404);
    } catch (e) {
      console.error('fatal', e && e.stack || e);
      return json({ ok: false, error: 'server', message: ERR.server[1] }, 500);
    }
  },
  async scheduled(event, env) {
    env = withAliases(env);
    await runReminders(env, event.scheduledTime || Date.now());
  },
};

/* ───────────── small helpers ───────────── */

const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...headers } });
const nowIso = () => new Date().toISOString();
const dayOf = ms => new Date(ms + TZ_MS).toISOString().slice(0, 10);
const today = () => dayOf(Date.now());
const dayStartIso = day => new Date(Date.parse(day + 'T00:00:00Z') - TZ_MS).toISOString(); // Tashkent midnight in UTC
const isDate = v => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const ms = Date.parse(v + 'T00:00:00Z');
  return !Number.isNaN(ms) && new Date(ms).toISOString().startsWith(v); // rejects 2026-02-30 and 2026-13-40
};
const str = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().replace(/\s+/g, ' ').slice(0, max) : null);
const pick = (v, list) => (list.includes(v) ? v : null);
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const fmtNum = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

/** Number in [lo, hi] rounded to an integer; null/empty stays null. */
function int(v, lo, hi) {
  if (v == null || v === '' || typeof v === 'boolean') return null;
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= lo && n <= hi ? n : null;
}
function num(v, lo, hi) {
  if (v == null || v === '' || typeof v === 'boolean') return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= lo && n <= hi ? Math.round(n * 100) / 100 : null;
}

/** 'YYYY-MM-DD' plus n months; the day is clamped to the month's length (Jan 31 + 1 = Feb 28). */
function addMonths(day, n) {
  const [y, m, d] = day.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1 + n, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(d, last));
  return first.toISOString().slice(0, 10);
}

/** Unbiased random string (rejection sampling over crypto.getRandomValues). */
function randomId(len, abc = ALNUM) {
  const out = [];
  const limit = 256 - (256 % abc.length);
  while (out.length < len) {
    for (const b of crypto.getRandomValues(new Uint8Array(len * 2))) {
      if (b < limit && out.length < len) out.push(abc[b % abc.length]);
    }
  }
  return out.join('');
}

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let x = 0;
  for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}

const appBase = env => (env.APP_URL || '').replace(/\/?$/, '/');
function appUrl(env, params = {}) {
  const u = new URL(appBase(env));
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  return u.href;
}
const botLink = (bot, start) => (bot ? `https://t.me/${bot}?start=${start}` : null);

/* ───────────── Telegram ───────────── */

/** Calls the Bot API. Never throws: failures (e.g. 403 "bot was blocked") come back as { ok: false }. */
async function tg(env, method, params = {}) {
  try {
    const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(params),
    });
    const j = await r.json().catch(() => ({ ok: false, error_code: r.status, description: 'HTTP ' + r.status }));
    if (!j.ok) console.log('tg', method, j.error_code, j.description);
    return j;
  } catch (e) {
    console.log('tg', method, 'network', String(e));
    return { ok: false, description: String(e) };
  }
}

const send = (env, chatId, text, markup) => tg(env, 'sendMessage', {
  chat_id: chatId, text, parse_mode: 'HTML', link_preview_options: { is_disabled: true },
  ...(markup ? { reply_markup: markup } : {}),
});

let botNameCache = null;
async function botUsername(env) {
  if (env.BOT_USERNAME) return env.BOT_USERNAME;
  if (!botNameCache) {
    const r = await tg(env, 'getMe');
    if (r.ok) botNameCache = r.result.username;
  }
  return botNameCache;
}

/* ───────────── texts: uz (Latin), ru; uz-Cyrl is transliterated from uz ───────────── */

const TXT = {
  uz: {
    btn_open: '📒 Daftarni ochish', btn_premium: '⭐ Premium', btn_gift: '🎁 Sovgʻa qilish', btn_help: '❓ Yordam',
    btn_yes: '✅ Tasdiqlayman', btn_no: '❌ Rad etaman', btn_add: '➕ Ilovada qoʻshish', btn_share: '📤 Doʻstga yuborish',
    btn_plan: '{period} — {stars} ⭐',
    n_months: '{n} oy',
    welcome: 'Assalomu alaykum, {name}! 👋\n\n<b>Xarajat</b> — choʻntagingizdagi daftar: xarajatlar, qarzlar va kreditlar bir joyda.\n\n🔒 Yozuvlaringiz faqat Telegram hisobingizda saqlanadi.\n✦ Premium bilan bank SMS xabarini shu yerga yuboring — men uni tayyor yozuvga aylantiraman.\n\nBoshlash uchun «Daftarni ochish» tugmasini bosing.',
    help: '<b>Xarajat</b> nima qila oladi:\n\n📒 <b>Daftar</b> — xarajat, kirim, qarz va kreditlarni yozib borish. Pastdagi «Daftar» tugmasi orqali oching.\n✦ <b>AI yordamchi</b> (Premium) — bank SMS xabarini yoki «taksi 25 ming» kabi matnni yuboring, men yozuvga aylantiraman.\n🤝 <b>Qarzni ulashish</b> — ilovada qarzni ikkinchi tomonga yuboring, u tasdiqlaydi.\n⏰ <b>Eslatmalar</b> (Premium) — toʻlov kunidan oldin xabar beraman.\n\n/premium — Premium tariflari\n/gift — doʻstga Premium sovgʻa qilish\n/help — yordam',
    premium: '⭐ <b>Xarajat Premium</b>\n\n✦ AI yordamchi: SMS va matndan tayyor yozuv\n📚 Toʻliq tarix: barcha oylar ochiq\n⏰ Toʻlov eslatmalari shu botda\n{status}\nBir martalik toʻlov, avtomatik yechilmaydi. Muddatni tanlang:',
    prem_active: '\n✅ Premium faol · muddati: <b>{until}</b>\n',
    prem_owner: '\n✅ Sizda Premium doimiy ochiq.\n',
    gift_menu: '🎁 <b>Premium sovgʻa qiling</b>\n\nToʻlovdan soʻng sizga sovgʻa havolasi keladi. Uni doʻstingizga yuborasiz — u bir bosishda Premium oladi.\n\nMuddatni tanlang:',
    inv_title: 'Xarajat Premium · {n} oy', inv_title_gift: '🎁 Premium sovgʻa · {n} oy', inv_label: 'Premium · {n} oy',
    inv_desc: 'AI yordamchi, toʻliq tarix va eslatmalar — {n} oy. Bir martalik toʻlov.',
    inv_desc_gift: 'Doʻstingiz uchun {n} oylik Premium. Toʻlovdan soʻng sovgʻa havolasini olasiz.',
    pay_err_order: 'Buyurtma topilmadi. Qaytadan urinib koʻring.',
    pay_err_paid: 'Bu buyurtma allaqachon toʻlangan.',
    pay_err_user: 'Bu hisob boshqa foydalanuvchi uchun yaratilgan.',
    pay_err_amount: 'Toʻlov summasi mos kelmadi. Qaytadan urinib koʻring.',
    pay_thanks: '⭐ <b>Rahmat!</b> Premium faollashdi.\nMuddati: <b>{until}</b>\n\nIlovani oching — barcha imkoniyatlar ochiq.',
    pay_unknown: '⭐ Toʻlov qabul qilindi, lekin buyurtma topilmadi. Bu xabarni skrinshot qilib, dasturchiga yuboring.',
    gift_receipt: '🎁 <b>Sovgʻa cheki</b>\n┈┈┈┈┈┈┈┈┈┈┈┈\nXarajat Premium · <b>{period}</b>\nKod: <code>{code}</code>{note}\n┈┈┈┈┈┈┈┈┈┈┈┈\nRahmat! Endi havolani doʻstingizga yuboring — u bosishi bilan sovgʻa uning hisobiga tushadi.\n{link}',
    gift_share: '🎁 Senga Xarajat Premium sovgʻa qildim! Olish uchun havolani bos.',
    gift_404: 'Bu sovgʻa topilmadi. Havolani tekshirib koʻring.',
    gift_self: 'Bu sovgʻani oʻzingiz sotib olgansiz 🙂 Havolani doʻstingizga yuboring — u oladi.',
    gift_mine: 'Siz bu sovgʻani allaqachon olgansiz ✅',
    gift_used: 'Bu sovgʻa allaqachon olingan.',
    gift_got: '🎉 <b>Sizga sovgʻa!</b>\n{name} sizga Xarajat Premium sovgʻa qildi: <b>{period}</b>.{note}\n\nPremium muddati: <b>{until}</b>',
    gift_taken: '🎁 <b>{name}</b> sovgʻangizni oldi ({period} Premium). Rahmat!',
    debt_404: 'Qarz yozuvi topilmadi yoki havola eskirgan.',
    debt_own: 'Bu yozuvni oʻzingiz yaratgansiz. Havolani ikkinchi tomonga yuboring — u tasdiqlaydi.',
    debt_own_short: 'Oʻz yozuvingizni tasdiqlay olmaysiz.',
    debt_taken: 'Bu yozuvni boshqa foydalanuvchi ochgan.',
    debt_already: 'Siz bu yozuvga allaqachon javob bergansiz.',
    debt_card_given: '🤝 <b>Qarz yozuvi</b>\n\n<b>{owner}</b> sizga <b>{amount}</b> qarz berganini yozdi.',
    debt_card_taken: '🤝 <b>Qarz yozuvi</b>\n\n<b>{owner}</b> sizdan <b>{amount}</b> qarz olganini yozdi.',
    debt_date: '📅 Sana: {date}', debt_due: '⏳ Qaytarish muddati: {date}', debt_ask: 'Maʼlumotlar toʻgʻrimi?',
    debt_ok_yes: 'Tasdiqlandi ✅', debt_ok_no: 'Rad etildi',
    debt_after_yes: '✅ Tasdiqladingiz. Yozuv egasiga xabar berdim.',
    debt_after_no: '❌ Rad etdingiz. Yozuv egasiga xabar berdim.',
    debt_notify_yes: '✅ <b>{name}</b> qarz yozuvingizni tasdiqladi: {amount} ({dir}).',
    debt_notify_no: '❌ <b>{name}</b> qarz yozuvingizni rad etdi: {amount} ({dir}). Maʼlumotlarni tekshirib koʻring.',
    dir_given: 'siz bergan qarz', dir_taken: 'siz olgan qarz',
    note_premium: '✦ Matn va bank SMS xabaridan yozuv yaratish — <b>Premium</b> imkoniyati.\nPremium bilan xabarni shu yerga yuborasiz, men summa, sana va kategoriyani ajratib, ilovaga tayyor yozuv beraman.',
    ai_off: 'AI yordamchi hozircha oʻchiq. Keyinroq urinib koʻring.',
    ai_fail: 'AI hozir javob bermadi 😕 Birozdan keyin qayta yuboring.',
    note_long: 'Matn juda uzun. 2000 belgigacha yuboring.',
    note_unknown: 'Bu matndan yozuv topa olmadim 🤔\nMasalan: «Korzinka 85 000», «Aliga 2 mln qarz berdim» yoki bank SMS xabarini yuboring.',
    draft_ready: '{summary}\n\nIlovada tekshirib, saqlang 👇',
    tx_exp: '💸 <b>Chiqim</b>', tx_inc: '💰 <b>Kirim</b>', tx_any: '🧾 <b>Yozuv</b>', loan: '🏦 <b>Kredit</b>',
    debt_given: '🤝 <b>Qarz berdingiz</b>', debt_taken_t: '🤝 <b>Qarz oldingiz</b>', debt_any: '🤝 <b>Qarz</b>',
    remind_title: '⏰ <b>Eslatma</b>', remind_today: '<b>Bugun</b>', remind_tomorrow: '<b>Ertaga</b>',
    bot_description: 'Xarajat — choʻntagingizdagi daftar.\n\n📒 Xarajat, kirim, qarz va kreditlarni oson yozing\n🔒 Maʼlumotlar faqat Telegram hisobingizda saqlanadi\n✦ Premium: bank SMS xabaridan avtomatik yozuv, toʻliq tarix, eslatmalar\n\nBoshlash uchun «Start» tugmasini bosing 👇',
    bot_short: 'Xarajat, qarz va kreditlar daftari. Maʼlumotlar faqat sizning Telegram hisobingizda.',
    cmd_start: 'Daftarni ochish', cmd_premium: 'Premium tariflari', cmd_gift: 'Doʻstga Premium sovgʻa qilish', cmd_help: 'Yordam',
    // owner only: free Premium
    admin_usage: '👑 <b>Admin buyruqlari</b>\n\n<code>/berish @username 6</code> — Premium berish (1–36 oy, tekin)\n<code>/kod 6</code> — bepul sovgʻa havolasi\n<code>/olish @username 1</code> — Premiumdan oy olib tashlash\n\nUsername oʻrniga Telegram ID ham boʻladi. Odam avval botda «Start» ni bosgan boʻlishi kerak.',
    grant_done: '✅ {name}: {period} Premium berildi. Muddati: {until} gacha.',
    grant_got: '🎁 Sizga <b>{period}</b> Premium berildi.\nMuddati: <b>{until}</b> gacha.',
    user_404: 'Bunday foydalanuvchi topilmadi. U avval botda «Start» ni bosgan boʻlishi kerak.',
    take_done: '↩️ {name}: Premium {period} qisqartirildi. Yangi muddat: {until}.',
    take_none: '{name} da Premium yoʻq.',
    // owner only
    stats: '📊 <b>Statistika</b>\n\n👥 Foydalanuvchilar: <b>{users}</b> (7 kunda faol: {active})\n⭐ Faol Premium: <b>{premium}</b>\n💫 Stars shu oy: <b>{month}</b> · jami: <b>{total}</b>\n🧾 Toʻlovlar: {paid} (qaytarilgan: {refunded})\n🎁 Sovgʻalar: {gifts} (olingan: {redeemed})',
    refund_usage: 'Foydalanish: <code>/refund CHARGE_ID</code>\n\nOxirgi toʻlovlar:\n{list}',
    refund_404: 'Bunday toʻlov topilmadi.',
    refund_again: 'Bu toʻlov allaqachon qaytarilgan.',
    refund_fail: 'Telegram qaytarmadi: {err}',
    refund_ok: '✅ {stars} ⭐ qaytarildi.\n{effect}',
    refund_premium: 'Premium muddati qisqartirildi: {until}.',
    refund_gift_used: 'Sovgʻani olgan foydalanuvchining Premium muddati qisqartirildi.',
    refund_gift_void: 'Sovgʻa kodi bekor qilindi.',
  },
  ru: {
    btn_open: '📒 Открыть блокнот', btn_gift: '🎁 Подарить', btn_help: '❓ Помощь',
    btn_yes: '✅ Подтверждаю', btn_no: '❌ Отклоняю', btn_add: '➕ Добавить в приложении', btn_share: '📤 Отправить другу',
    welcome: 'Здравствуйте, {name}! 👋\n\n<b>Xarajat</b> — карманный блокнот: расходы, долги и кредиты в одном месте.\n\n🔒 Записи хранятся только в вашем аккаунте Telegram.\n✦ С Premium просто перешлите сюда банковское SMS — я превращу его в готовую запись.\n\nНажмите «Открыть блокнот», чтобы начать.',
    help: '<b>Xarajat</b> умеет:\n\n📒 <b>Блокнот</b> — расходы, доходы, долги и кредиты. Откройте кнопкой «Daftar» внизу.\n✦ <b>AI-помощник</b> (Premium) — перешлите банковское SMS или напишите «такси 25 тысяч», я сделаю запись.\n🤝 <b>Общий долг</b> — отправьте запись о долге второй стороне, она подтвердит.\n⏰ <b>Напоминания</b> (Premium) — напомню перед днём платежа.\n\n/premium — тарифы Premium\n/gift — подарить Premium другу\n/help — помощь',
    premium: '⭐ <b>Xarajat Premium</b>\n\n✦ AI-помощник: запись из SMS и текста\n📚 Полная история: все месяцы открыты\n⏰ Напоминания о платежах в этом боте\n{status}\nРазовый платёж, без автосписаний. Выберите срок:',
    prem_active: '\n✅ Premium активен · до <b>{until}</b>\n',
    prem_owner: '\n✅ У вас бессрочный Premium.\n',
    gift_menu: '🎁 <b>Подарите Premium</b>\n\nПосле оплаты вы получите ссылку-подарок. Отправьте её другу — он получит Premium в одно касание.\n\nВыберите срок:',
    inv_title: 'Xarajat Premium · {n} мес.', inv_title_gift: '🎁 Premium в подарок · {n} мес.', inv_label: 'Premium · {n} мес.',
    inv_desc: 'AI-помощник, полная история и напоминания на {n} мес. Разовый платёж.',
    inv_desc_gift: 'Premium на {n} мес. для друга. После оплаты вы получите ссылку-подарок.',
    pay_err_order: 'Заказ не найден. Попробуйте ещё раз.',
    pay_err_paid: 'Этот заказ уже оплачен.',
    pay_err_user: 'Этот счёт создан для другого пользователя.',
    pay_err_amount: 'Сумма не совпала. Попробуйте ещё раз.',
    pay_thanks: '⭐ <b>Спасибо!</b> Premium активирован.\nДействует до: <b>{until}</b>\n\nОткройте приложение — все возможности уже доступны.',
    pay_unknown: '⭐ Платёж получен, но заказ не найден. Сделайте скриншот этого сообщения и отправьте разработчику.',
    gift_receipt: '🎁 <b>Подарочный чек</b>\n┈┈┈┈┈┈┈┈┈┈┈┈\nXarajat Premium · <b>{period}</b>\nКод: <code>{code}</code>{note}\n┈┈┈┈┈┈┈┈┈┈┈┈\nСпасибо! Отправьте ссылку другу — подарок активируется, как только он нажмёт на неё.\n{link}',
    gift_share: '🎁 Дарю тебе Xarajat Premium! Нажми на ссылку, чтобы получить.',
    gift_404: 'Подарок не найден. Проверьте ссылку.',
    gift_self: 'Этот подарок купили вы 🙂 Отправьте ссылку другу.',
    gift_mine: 'Вы уже получили этот подарок ✅',
    gift_used: 'Этот подарок уже получен.',
    gift_got: '🎉 <b>Вам подарок!</b>\n{name} дарит вам Xarajat Premium: <b>{period}</b>.{note}\n\nPremium действует до: <b>{until}</b>',
    gift_taken: '🎁 <b>{name}</b> получил(а) ваш подарок ({period} Premium). Спасибо!',
    debt_404: 'Запись о долге не найдена или ссылка устарела.',
    debt_own: 'Эту запись создали вы. Отправьте ссылку второй стороне — она подтвердит.',
    debt_own_short: 'Нельзя подтвердить свою запись.',
    debt_taken: 'Эту запись уже открыл другой пользователь.',
    debt_already: 'Вы уже ответили на эту запись.',
    debt_card_given: '🤝 <b>Запись о долге</b>\n\n<b>{owner}</b> записал(а), что дал(а) вам в долг <b>{amount}</b>.',
    debt_card_taken: '🤝 <b>Запись о долге</b>\n\n<b>{owner}</b> записал(а), что взял(а) у вас в долг <b>{amount}</b>.',
    debt_date: '📅 Дата: {date}', debt_due: '⏳ Вернуть до: {date}', debt_ask: 'Всё верно?',
    debt_ok_yes: 'Подтверждено ✅', debt_ok_no: 'Отклонено',
    debt_after_yes: '✅ Вы подтвердили. Автор записи получил уведомление.',
    debt_after_no: '❌ Вы отклонили запись. Автор получил уведомление.',
    debt_notify_yes: '✅ <b>{name}</b> подтвердил(а) запись о долге: {amount} ({dir}).',
    debt_notify_no: '❌ <b>{name}</b> отклонил(а) запись о долге: {amount} ({dir}). Проверьте данные.',
    dir_given: 'вы дали в долг', dir_taken: 'вы взяли в долг',
    note_premium: '✦ Записи из текста и банковских SMS — функция <b>Premium</b>.\nС Premium просто перешлите сообщение сюда: я найду сумму, дату и категорию и подготовлю запись для приложения.',
    ai_off: 'AI-помощник пока выключен. Попробуйте позже.',
    ai_fail: 'AI сейчас не ответил 😕 Попробуйте чуть позже.',
    note_long: 'Слишком длинный текст. Отправьте до 2000 символов.',
    note_unknown: 'Не нашёл в тексте записи 🤔\nНапример: «Korzinka 85 000», «Дал Али в долг 2 млн» или перешлите банковское SMS.',
    draft_ready: '{summary}\n\nПроверьте и сохраните в приложении 👇',
    tx_exp: '💸 <b>Расход</b>', tx_inc: '💰 <b>Доход</b>', tx_any: '🧾 <b>Запись</b>', loan: '🏦 <b>Кредит</b>',
    debt_given: '🤝 <b>Вы дали в долг</b>', debt_taken_t: '🤝 <b>Вы взяли в долг</b>', debt_any: '🤝 <b>Долг</b>',
    remind_title: '⏰ <b>Напоминание</b>', remind_today: '<b>Сегодня</b>', remind_tomorrow: '<b>Завтра</b>',
    bot_description: 'Xarajat — карманный блокнот.\n\n📒 Расходы, доходы, долги и кредиты в одном месте\n🔒 Данные хранятся только в вашем аккаунте Telegram\n✦ Premium: записи из банковских SMS, полная история, напоминания\n\nНажмите «Start», чтобы начать 👇',
    bot_short: 'Блокнот расходов, долгов и кредитов. Данные хранятся только в вашем Telegram.',
    cmd_start: 'Открыть блокнот', cmd_premium: 'Тарифы Premium', cmd_gift: 'Подарить Premium другу', cmd_help: 'Помощь',
    admin_usage: '👑 <b>Команды админа</b>\n\n<code>/berish @username 6</code> — выдать Premium (1–36 мес., бесплатно)\n<code>/kod 6</code> — бесплатная подарочная ссылка\n<code>/olish @username 1</code> — убрать месяцы Premium\n\nВместо username можно Telegram ID. Человек должен сначала нажать «Start» в боте.',
    grant_done: '✅ {name}: выдан Premium на {period}. До {until}.',
    grant_got: '🎁 Вам выдан Premium на <b>{period}</b>.\nДействует до <b>{until}</b>.',
    user_404: 'Пользователь не найден. Он должен сначала нажать «Start» в боте.',
    take_done: '↩️ {name}: Premium сокращён на {period}. Новый срок: {until}.',
    take_none: 'У {name} нет Premium.',
  },
};

const MONTHS = {
  uz: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'],
  'uz-Cyrl': ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'],
  ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
};

/** Latin Uzbek → Cyrillic Uzbek. HTML tags, {placeholders}, URLs, /commands and @names are left as they are. */
const CYR = {
  a: 'а', b: 'б', d: 'д', e: 'е', f: 'ф', g: 'г', h: 'ҳ', i: 'и', j: 'ж', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п',
  q: 'қ', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в', x: 'х', y: 'й', z: 'з', c: 'с', w: 'в',
  'oʻ': 'ў', 'gʻ': 'ғ', sh: 'ш', ch: 'ч', yo: 'ё', yu: 'ю', ya: 'я', ye: 'е', 'ʼ': 'ъ',
};
const KEEP_RE = /(<[^>]*>|\{\w+\}|https?:\/\/\S+|\/[a-z_]+|@\w+)/gi;
const LAT_RE = /[yY](?=[oO][ʻ‘'’])|[oOgG][ʻ‘'’]|[sScC][hH]|[yY][oOuUaAeE]|ʼ|[a-zA-Z]/g;
function toCyr(s) {
  return s.split(KEEP_RE).map((part, i) => (i % 2 ? part : part.replace(LAT_RE, (m, off, whole) => {
    const low = m.toLowerCase().replace(/[‘'’]/, 'ʻ');
    const c = low === 'e' && (off === 0 || !/[a-zʻʼ]/i.test(whole[off - 1])) ? 'э' : CYR[low] || m;
    return m[0] !== m[0].toLowerCase() ? c.toUpperCase() : c;
  }))).join('');
}

const cyrCache = new Map();
function t(lang, key, vars = {}) {
  let s = (lang === 'ru' && TXT.ru[key]) || TXT.uz[key] || key;
  if (lang === 'uz-Cyrl') {
    if (!cyrCache.has(key)) cyrCache.set(key, toCyr(s));
    s = cyrCache.get(key);
  }
  return s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] == null ? '' : vars[k]));
}

/** Stored app language first, then Telegram's language_code (ru* → ru), else uz. */
const langOf = (row, code) => (row && LANGS.includes(row.lang) ? row.lang : /^ru/i.test(code || '') ? 'ru' : 'uz');
function period(lang, n) {
  if (lang !== 'ru') return t(lang, 'n_months', { n });
  const m10 = n % 10, m100 = n % 100;
  return `${n} ${m10 === 1 && m100 !== 11 ? 'месяц' : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 'месяца' : 'месяцев'}`;
}
function fmtDate(lang, day) {
  if (!isDate(day)) return '';
  const [y, m, d] = day.split('-').map(Number);
  const name = (MONTHS[lang] || MONTHS.uz)[m - 1];
  return lang === 'ru' ? `${d} ${name} ${y}` : `${d}-${name} ${y}`;
}
function money(lang, n, currency) {
  if (n == null) return '';
  if (currency === 'USD') return '$' + fmtNum(n);
  return fmtNum(n) + ' ' + (lang === 'ru' ? 'сум' : lang === 'uz-Cyrl' ? 'сўм' : 'soʻm');
}

/* ───────────── users & premium ───────────── */

async function upsertUser(env, u, lang = null) {
  return env.DB.prepare(
    `INSERT INTO users (id, first_name, username, lang, created_at, seen_at) VALUES (?1, ?2, ?3, ?4, ?5, ?5)
     ON CONFLICT(id) DO UPDATE SET first_name = excluded.first_name, username = excluded.username,
       seen_at = excluded.seen_at, lang = COALESCE(?4, users.lang)
     RETURNING *`,
  ).bind(u.id, str(u.first_name, 64), str(u.username, 64), lang, nowIso()).first();
}

const ownerSet = env => (env.OWNER_USERNAMES || '').split(',').map(s => s.trim().replace(/^@/, '').toLowerCase()).filter(Boolean);
const isOwner = (env, username) => !!username && ownerSet(env).includes(String(username).toLowerCase());

function premiumOf(env, row, day = today()) {
  if (isOwner(env, row.username)) return { active: true, until: null, owner: true };
  const until = row.premium_until || null;
  return { active: !!until && until >= day, until, owner: false };
}

/** premium_until = max(today, premium_until) + months, with a compare-and-set so concurrent updates don't overwrite each other. */
async function extendPremium(env, userId, months) {
  for (let i = 0; i < 3; i++) {
    const row = await env.DB.prepare('SELECT premium_until FROM users WHERE id = ?').bind(userId).first();
    const old = row ? row.premium_until : null;
    const until = addMonths(old && old > today() ? old : today(), months);
    const r = await env.DB.prepare('UPDATE users SET premium_until = ?1 WHERE id = ?2 AND premium_until IS ?3').bind(until, userId, old).run();
    if (r.meta.changes) return until;
  }
  throw new Error('extendPremium: too many concurrent updates');
}

async function shortenPremium(env, userId, months) {
  const row = await env.DB.prepare('SELECT premium_until FROM users WHERE id = ?').bind(userId).first();
  if (!row || !row.premium_until) return null;
  const until = addMonths(row.premium_until, -months);
  await env.DB.prepare('UPDATE users SET premium_until = ? WHERE id = ?').bind(until, userId).run();
  return until;
}

/* ───────────── owner: free Premium ───────────── */

/** '@name', 'name' or a numeric Telegram id → the users row; the person must have opened the bot or the app once. */
async function findUser(env, ref) {
  const s = String(ref == null ? '' : ref).trim().replace(/^@/, '');
  if (/^\d{3,15}$/.test(s)) return env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(Number(s)).first();
  if (!/^[A-Za-z0-9_]{3,32}$/.test(s)) return null;
  return env.DB.prepare('SELECT * FROM users WHERE lower(username) = lower(?) ORDER BY seen_at DESC LIMIT 1').bind(s).first();
}
/** months for a free grant: 1 by default, whole 1..36 */
const grantMonths = v => { const n = v == null || v === '' ? 1 : Number(v); return Number.isInteger(n) && n >= 1 && n <= 36 ? n : null; };
const userLabel = u => (u.username ? '@' + u.username : u.first_name || String(u.id));

/** Free Premium from the owner: extend it, then tell the person in the bot (a failed message doesn't undo the grant). */
async function grantPremium(env, target, months) {
  const until = await extendPremium(env, target.id, months);
  const tl = langOf(target, null);
  try {
    await send(env, target.id, t(tl, 'grant_got', { period: period(tl, months), until: fmtDate(tl, until) }),
      { inline_keyboard: [[openAppButton({ env, lang: tl })]] });
  } catch (e) { console.error('grant notify', e && e.stack || e); }
  return until;
}

/** A gift code nobody paid for (no order): redeemed through the normal /start gift_CODE flow. */
async function createFreeGift(env, owner, months) {
  for (let i = 0; i < 5; i++) {
    const code = randomId(8, CODE_ABC);
    const r = await env.DB.prepare('INSERT OR IGNORE INTO gifts (code, order_id, from_user, from_name, months, note, created_at) VALUES (?, NULL, ?, ?, ?, NULL, ?)')
      .bind(code, owner.id, owner.first_name, months, nowIso()).run();
    if (r.meta.changes) return code;
  }
  throw new Error('createFreeGift: no unused code');
}

/** POST /api/admin/premium {user: '@name' | id, months}: owner only */
async function apiAdminPremium({ env, body, user }) {
  if (!isOwner(env, user.username)) throw new ApiError('owner');
  const months = grantMonths(body.months);
  if (!months) throw new ApiError('bad_request');
  const target = await findUser(env, body.user);
  if (!target) throw new ApiError('user_404');
  const until = await grantPremium(env, target, months);
  return { user: { id: target.id, name: userLabel(target) }, months, until };
}

/** POST /api/admin/gift {months}: owner only; a free gift link to send to anyone */
async function apiAdminGift({ env, body, user }) {
  if (!isOwner(env, user.username)) throw new ApiError('owner');
  const months = grantMonths(body.months);
  if (!months) throw new ApiError('bad_request');
  const code = await createFreeGift(env, user, months);
  return { code, months, link: botLink(await botUsername(env), 'gift_' + code) };
}

// bot: /berish @username 6 · /kod 6 · /olish @username 1 (owner only)
async function ownerGrant(c, arg) {
  const [ref, m] = arg.split(/\s+/);
  const months = grantMonths(m);
  if (!ref || !months) return send(c.env, c.chatId, t(c.lang, 'admin_usage'));
  const target = await findUser(c.env, ref);
  if (!target) return send(c.env, c.chatId, t(c.lang, 'user_404'));
  const until = await grantPremium(c.env, target, months);
  return send(c.env, c.chatId, t(c.lang, 'grant_done', { name: esc(userLabel(target)), period: period(c.lang, months), until: fmtDate(c.lang, until) }));
}
async function ownerCode(c, arg) {
  const months = grantMonths(arg.split(/\s+/)[0]);
  if (!months) return send(c.env, c.chatId, t(c.lang, 'admin_usage'));
  const code = await createFreeGift(c.env, c.user, months);
  return sendGiftReceipt(c, code, { months, note: null });
}
async function ownerTake(c, arg) {
  const [ref, m] = arg.split(/\s+/);
  const months = grantMonths(m);
  if (!ref || !months) return send(c.env, c.chatId, t(c.lang, 'admin_usage'));
  const target = await findUser(c.env, ref);
  if (!target) return send(c.env, c.chatId, t(c.lang, 'user_404'));
  const name = esc(userLabel(target));
  const until = target.premium_until && target.premium_until >= today() ? await shortenPremium(c.env, target.id, months) : null;
  if (!until) return send(c.env, c.chatId, t(c.lang, 'take_none', { name }));
  return send(c.env, c.chatId, t(c.lang, 'take_done', { name, period: period(c.lang, months), until: fmtDate(c.lang, until) }));
}

/* ───────────── Mini App API ───────────── */

async function verifyInitData(initData, botToken) {
  if (!initData || !botToken) throw new ApiError('auth');
  const params = new URLSearchParams(initData);
  const hash = (params.get('hash') || '').toLowerCase();
  params.delete('hash');
  const check = [...params].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, v]) => `${k}=${v}`).join('\n');
  const enc = new TextEncoder();
  const secret = await hmac(enc.encode('WebAppData'), enc.encode(botToken));
  const expected = [...await hmac(secret, enc.encode(check))].map(b => b.toString(16).padStart(2, '0')).join('');
  if (!safeEqual(expected, hash)) throw new ApiError('auth');
  const authDate = Number(params.get('auth_date'));
  if (!(authDate > 0) || Date.now() / 1000 - authDate > AUTH_MAX_AGE) throw new ApiError('auth_expired');
  let user = null;
  try { user = JSON.parse(params.get('user') || 'null'); } catch (e) { /* handled below */ }
  if (!user || !Number.isSafeInteger(user.id)) throw new ApiError('auth');
  return user;
}

async function hmac(key, data) {
  const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, data));
}

function corsHeaders(env, req) {
  const allowed = (env.ALLOWED_ORIGIN || '*').split(',').map(s => s.trim()).filter(Boolean);
  const origin = req.headers.get('origin');
  return {
    'access-control-allow-origin': allowed.includes(origin) ? origin : allowed[0],
    'access-control-allow-headers': 'content-type, x-init-data',
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-max-age': '86400',
    vary: 'Origin',
  };
}

const ROUTES = {
  'GET /api/me': apiMe,
  'POST /api/invoice': apiInvoice,
  'GET /api/draft': apiDraft,
  'POST /api/draft/done': apiDraftDone,
  'POST /api/parse': apiParse,
  'POST /api/debt-share': apiDebtShare,
  'GET /api/debt-shares': apiDebtShares,
  'POST /api/reminders': apiReminders,
  'POST /api/admin/premium': apiAdminPremium,
  'POST /api/admin/gift': apiAdminGift,
};

async function handleApi(req, env, url) {
  const cors = corsHeaders(env, req);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  try {
    const route = ROUTES[`${req.method} ${url.pathname}`];
    if (!route) throw new ApiError(Object.keys(ROUTES).some(k => k.endsWith(' ' + url.pathname)) ? 'method' : 'not_found');
    const tgUser = await verifyInitData(req.headers.get('x-init-data'), env.BOT_TOKEN);
    let body = {};
    if (req.method === 'POST') {
      try { body = await req.json(); } catch (e) { throw new ApiError('bad_json'); }
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw new ApiError('bad_json');
    }
    const lang = url.pathname === '/api/me' ? pick(url.searchParams.get('lang'), LANGS) : null;
    const user = await upsertUser(env, tgUser, lang);
    return json({ ok: true, ...await route({ env, url, body, user, lang: langOf(user, tgUser.language_code) }) }, 200, cors);
  } catch (e) {
    const err = e instanceof ApiError ? e : new ApiError('server');
    if (!(e instanceof ApiError)) console.error('api', url.pathname, e && e.stack || e);
    return json({ ok: false, error: err.code, message: err.message }, ERR[err.code][0], cors);
  }
}

async function apiMe({ env, user }) {
  const premium = premiumOf(env, user);
  const bot = await botUsername(env);
  const { results } = await env.DB.prepare(
    `SELECT g.code, g.months, g.note, g.redeemed_by, g.created_at, u.first_name AS to_name
     FROM gifts g LEFT JOIN users u ON u.id = g.redeemed_by WHERE g.from_user = ? ORDER BY g.created_at DESC LIMIT 50`,
  ).bind(user.id).all();
  return {
    user: { id: user.id, first_name: user.first_name, username: user.username },
    premium,
    bot: { username: bot },
    plans: PLAN_LIST,
    reminders: { enabled: !!user.reminders && premium.active },
    gifts: results.map(g => ({
      code: g.code, months: g.months, note: g.note, redeemed: g.redeemed_by != null, to_name: g.to_name || null,
      link: botLink(bot, 'gift_' + g.code), created_at: g.created_at,
    })),
  };
}

async function createOrder(env, userId, plan, gift, note) {
  const o = { id: randomId(16), plan, ...PLANS[plan], gift: gift ? 1 : 0, note: gift ? note : null };
  await env.DB.prepare('INSERT INTO orders (id, user_id, plan, months, stars, gift, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(o.id, userId, plan, o.months, o.stars, o.gift, o.note, nowIso()).run();
  return o;
}

/** Stars invoice: currency XTR, one price, empty provider_token, payload = order id (Telegram allows 1–128 bytes). */
function invoiceParams(lang, o) {
  const n = o.months;
  return {
    title: t(lang, o.gift ? 'inv_title_gift' : 'inv_title', { n }),
    description: t(lang, o.gift ? 'inv_desc_gift' : 'inv_desc', { n }),
    payload: o.id, provider_token: '', currency: 'XTR',
    prices: [{ label: t(lang, 'inv_label', { n }), amount: o.stars }],
  };
}

async function apiInvoice({ env, body, user, lang }) {
  if (!PLANS[body.plan]) throw new ApiError('bad_request', 'Tarif notoʻgʻri tanlangan.');
  const order = await createOrder(env, user.id, body.plan, body.gift === true, str(body.note, 140));
  const r = await tg(env, 'createInvoiceLink', invoiceParams(lang, order));
  if (!r.ok) throw new ApiError('tg_error');
  return { link: r.result, order: order.id };
}

async function apiDraft({ env, url, user }) {
  const d = await env.DB.prepare('SELECT * FROM drafts WHERE id = ? AND user_id = ?').bind(url.searchParams.get('id') || '', user.id).first();
  if (!d) throw new ApiError('not_found', 'Qoralama topilmadi.');
  return { draft: { id: d.id, kind: d.kind, data: JSON.parse(d.data), text: d.text, created_at: d.created_at, used_at: d.used_at } };
}

async function apiDraftDone({ env, body, user }) {
  const r = await env.DB.prepare('UPDATE drafts SET used_at = COALESCE(used_at, ?) WHERE id = ? AND user_id = ?')
    .bind(nowIso(), String(body.id || ''), user.id).run();
  if (!r.meta.changes) throw new ApiError('not_found', 'Qoralama topilmadi.');
  return {};
}

async function apiParse({ env, body, user }) {
  if (!premiumOf(env, user).active) throw new ApiError('premium');
  if (!env.ANTHROPIC_API_KEY) throw new ApiError('ai_off');
  const text = typeof body.text === 'string' ? body.text.trim() : '';
  if (!text) throw new ApiError('bad_request', 'Matn boʻsh.');
  if (text.length > 2000) throw new ApiError('bad_request', 'Matn juda uzun (2000 belgigacha).');
  try {
    return await aiParse(env, text);
  } catch (e) {
    console.error('ai', e && e.message);
    throw new ApiError('ai_error');
  }
}

async function apiDebtShare({ env, body, user }) {
  const dir = pick(body.dir, ['given', 'taken']);
  const amount = int(body.amount, 1, 1e13);
  const currency = pick(body.currency, ['UZS', 'USD']);
  const date = body.date == null ? today() : body.date;
  const due = body.due == null || body.due === '' ? null : body.due;
  if (!dir || !amount || !currency || !isDate(date) || (due && !isDate(due))) {
    throw new ApiError('bad_request', 'Qarz maʼlumotlari toʻliq emas.');
  }
  const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM debt_shares WHERE owner_id = ? AND created_at >= ?')
    .bind(user.id, dayStartIso(today())).first();
  if (n >= DEBT_DAILY_LIMIT) throw new ApiError('limit');
  const token = randomId(10);
  await env.DB.prepare(
    `INSERT INTO debt_shares (token, owner_id, owner_name, dir, amount, currency, date, due, note, person, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
  ).bind(token, user.id, user.first_name, dir, amount, currency, date, due, str(body.note, 140), str(body.person, 40), nowIso()).run();
  return { token, link: botLink(await botUsername(env), 'debt_' + token) };
}

async function apiDebtShares({ env, user }) {
  const [mine, toMe] = await env.DB.batch([
    env.DB.prepare(`SELECT token, status, other_name, amount, currency, dir, person, date, due, note, created_at, responded_at
      FROM debt_shares WHERE owner_id = ? ORDER BY created_at DESC LIMIT 200`).bind(user.id),
    env.DB.prepare(`SELECT token, owner_name, amount, currency, dir, date, due, note, status, created_at, responded_at
      FROM debt_shares WHERE other_id = ? ORDER BY created_at DESC LIMIT 200`).bind(user.id),
  ]);
  return { mine: mine.results, toMe: toMe.results };
}

async function apiReminders({ env, body, user }) {
  if (typeof body.enabled !== 'boolean') throw new ApiError('bad_request', '«enabled» true yoki false boʻlishi kerak.');
  if (!body.enabled) {
    await env.DB.batch([
      env.DB.prepare('UPDATE users SET reminders = 0 WHERE id = ?').bind(user.id),
      env.DB.prepare('DELETE FROM reminders WHERE user_id = ?').bind(user.id),
    ]);
    return { enabled: false, count: 0 };
  }
  if (!premiumOf(env, user).active) throw new ApiError('premium');
  const items = [];
  const seen = new Set();
  for (const it of Array.isArray(body.items) ? body.items : []) {
    const id = str(it && it.id, 64);
    if (!id || seen.has(id) || !isDate(it.date)) continue;
    seen.add(id);
    items.push({ id, date: it.date, text: str(it.text, 120) || '' });
    if (items.length === REMINDER_MAX) break;
  }
  // Keep sent_at for items whose date did not change, so a re-sync never repeats a reminder.
  const { results: old } = await env.DB.prepare('SELECT item_id, date, sent_at FROM reminders WHERE user_id = ?').bind(user.id).all();
  const sent = new Map(old.map(r => [r.item_id + '|' + r.date, r.sent_at]));
  const ins = env.DB.prepare('INSERT INTO reminders (user_id, item_id, date, text, sent_at) VALUES (?, ?, ?, ?, ?)');
  await env.DB.batch([
    env.DB.prepare('DELETE FROM reminders WHERE user_id = ?').bind(user.id),
    ...items.map(i => ins.bind(user.id, i.id, i.date, i.text, sent.get(i.id + '|' + i.date) || null)),
    env.DB.prepare('UPDATE users SET reminders = 1 WHERE id = ?').bind(user.id),
  ]);
  return { enabled: true, count: items.length };
}

/* ───────────── Claude (raw HTTP: the Worker has no npm dependencies) ───────────── */

const CATS = ['food', 'transport', 'home', 'cafe', 'comm', 'health', 'clothes', 'other', 'salary', 'freelance', 'other-inc', 'credit'];
const nullable = s => ({ anyOf: [s, { type: 'null' }] });
const oneOf = (...v) => ({ type: 'string', enum: v });
const INT = nullable({ type: 'integer' });
const NUM = nullable({ type: 'number' });
const TEXT = d => ({ type: 'string', description: d + ' Empty string if not stated.' });
// Every field is required. Numbers and enums are nullable via anyOf; free text uses "" for "not stated" because the API
// allows at most 16 union-typed parameters per request (this schema has 14). "" becomes null when cleaned.
const AI_PROPS = {
  kind: oneOf('tx', 'loan', 'debt', 'unknown'),
  type: nullable(oneOf('exp', 'inc')),
  amount: INT,
  currency: oneOf('UZS', 'USD'),
  date: TEXT('tx date, YYYY-MM-DD.'),
  note: TEXT('tx: merchant or short description. loan/debt: one short Uzbek sentence about anything to double-check.'),
  catHint: nullable(oneOf(...CATS)),
  accHint: TEXT('tx: card last 4 digits or card/account name.'),
  loanType: nullable(oneOf('bank', 'installment', 'card')),
  name: TEXT('loan: short label, e.g. the item bought on nasiya.'),
  lender: TEXT('loan: bank or shop.'),
  person: TEXT('debt: the other person\'s name without suffixes.'),
  dir: nullable(oneOf('given', 'taken')),
  total: INT, markupPct: NUM, ratePct: NUM, termMonths: INT,
  scheme: nullable(oneOf('annuity', 'diff')),
  paidMonths: INT, payDay: INT,
  issued: TEXT('loan issue date, YYYY-MM-DD.'),
  limit: INT, used: INT,
  due: TEXT('debt return date or loan end date, YYYY-MM-DD.'),
};
const AI_SCHEMA = { type: 'object', additionalProperties: false, required: Object.keys(AI_PROPS), properties: AI_PROPS };
const AI_FIELDS = ['kind', 'loanType', 'name', 'lender', 'person', 'dir', 'amount', 'total', 'markupPct', 'ratePct', 'termMonths',
  'scheme', 'paidMonths', 'payDay', 'issued', 'limit', 'used', 'currency', 'due', 'note'];

const aiSystem = day => `You turn one short note into JSON for "Xarajat", a personal finance notebook inside Telegram. Today is ${day}.
Users are in Uzbekistan and type on phones in Uzbek (Latin or Cyrillic) or Russian. Many notes are forwarded bank SMS or app notifications (Humo, Uzcard, Visa, Mastercard, Click, Payme). Expect typos, missing apostrophes (tolov = toʻlov), merged words (3oy = 3 oy) and read them generously.

kind:
- "tx": one expense or income: a purchase, payment, transfer, salary, card top-up.
- "loan": bank credit, nasiya / instalment purchase (muddatli toʻlov, rassrochka), or a credit card.
- "debt": money lent to or borrowed from a person.
- "unknown": anything else (balance-only notices, one-time codes, ads, chat).

tx fields (leave loan/debt fields null or ""):
- type: "exp" or "inc". Списание, Pokupka, Покупка, Toʻlov, Oplata, Оплата, Perevod (sent), Yechildi = exp. Пополнение, Zachislenie, Зачисление, Kirim, Popolnenie, Поступление, Tushdi = inc.
- amount: the transaction amount, never the balance (Balans, Ostatok, Остаток, Qoldiq, Mavjud).
- date: only if the note states it.
- note: merchant or what it was for, short ("Korzinka", "Taksi").
- catHint: food, transport, home, cafe, comm (phone, internet), health, clothes or other for expenses; salary, freelance or other-inc for income; credit for loan repayments; null if unsure.
- accHint: card's last 4 digits (from *1234 or ****1234) or the card/account name.

loan and debt fields (leave tx-only fields null or ""):
- loanType: "installment" for nasiya / muddatli toʻlov / rassrochka (Uzum Nasiya, Alif Nasiya, shop instalments); "card" for a kredit karta or revolving card limit; otherwise "bank". A bank "kredit limiti" that is not a card is a bank loan: its sum is amount, not limit.
- For nasiya the percent is the total markup (ustama) for the whole term: markupPct. For bank loans and cards the percent is yearly: ratePct.
- amount: loan principal, goods price or debt amount. total: the full sum to repay (nasiya price with markup, or "jami"/"umumiy" after a bank loan) only if stated; then leave ratePct null unless a percent is stated. limit and used: credit card limit and current balance.
- termMonths: total term in months (years × 12). paidMonths: instalments already paid ("3 oyi toʻlangan"). payDay: day of month of the payment ("15-sanada").
- issued and due: only if stated or clearly implied; "1-dekabrgacha" means the next 1 December.
- dir: "given" when the user lent money (berdim, menga qarzdor), "taken" when the user borrowed (oldim, qarzdorman). person: the other person's name without suffixes (-ga, -dan, -ning).
- name: short label, e.g. the item bought on nasiya ("Telefon") or the loan purpose ("Avtokredit"). lender: bank or shop, properly capitalised ("Uzum Nasiya", "TBC Bank").

Amounts are whole numbers in the note's currency: "UZS" (soʻm, sum, сум) unless the note uses $ or USD. mln/млн = million, mlrd = billion, ming/тыс/k = thousand, "1,5 mln" = 1500000.
Never invent numbers, dates or names: use null (numbers, enums) or "" (text) when the note does not say.`;

/** Returns { kind, data } with sane values only; null stays null. */
function cleanAi(o) {
  o = o && typeof o === 'object' ? o : {};
  const kind = pick(o.kind, ['tx', 'loan', 'debt']) || 'unknown';
  if (kind === 'unknown') return { kind, data: {} };
  const currency = o.currency === 'USD' ? 'USD' : 'UZS';
  const day = v => (isDate(v) ? v : null);
  if (kind === 'tx') {
    return {
      kind,
      data: {
        type: pick(o.type, ['exp', 'inc']), amount: int(o.amount, 1, 1e13), currency, date: day(o.date),
        note: str(o.note, 60), catHint: pick(o.catHint, CATS), accHint: str(o.accHint, 40),
      },
    };
  }
  const d = {
    kind, loanType: pick(o.loanType, ['bank', 'installment', 'card']), name: str(o.name, 40), lender: str(o.lender, 40),
    person: str(o.person, 40), dir: pick(o.dir, ['given', 'taken']), amount: int(o.amount, 1, 1e13), total: int(o.total, 1, 1e13),
    markupPct: num(o.markupPct, 0, 500), ratePct: num(o.ratePct, 0, 200), termMonths: int(o.termMonths, 1, 600),
    scheme: pick(o.scheme, ['annuity', 'diff']), paidMonths: int(o.paidMonths, 0, 600), payDay: int(o.payDay, 1, 31),
    issued: day(o.issued), limit: int(o.limit, 1, 1e13), used: int(o.used, 0, 1e13), currency, due: day(o.due), note: str(o.note, 200),
  };
  if (kind === 'loan' && !d.loanType) d.loanType = 'bank';
  return { kind, data: Object.fromEntries(AI_FIELDS.map(k => [k, d[k]])) };
}

async function aiParse(env, text) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), AI_TIMEOUT_MS);
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal: ctl.signal,
      headers: {
        'x-api-key': env.ANTHROPIC_API_KEY,
        'content-type': 'application/json',
        'anthropic-version': '2026-10-21',
        'anthropic-beta': 'server-side-fallback-2026-07-01',
      },
      body: JSON.stringify({
        model: 'claude-opus-5-5',
        max_tokens: 16000,
        fallbacks: 'default',
        output_config: { effort: 'low', format: { type: 'json_schema', schema: AI_SCHEMA } },
        system: aiSystem(today()),
        messages: [{ role: 'user', content: text }],
      }),
    });
    if (!r.ok) throw new Error('anthropic HTTP ' + r.status);
    const j = await r.json();
    if (j.stop_reason === 'refusal') return { kind: 'unknown', data: {} };
    if (j.stop_reason === 'max_tokens') throw new Error('anthropic: max_tokens');
    const block = (j.content || []).find(b => b.type === 'text');
    if (!block) throw new Error('anthropic: no text block');
    return cleanAi(JSON.parse(block.text));
  } finally {
    clearTimeout(timer);
  }
}

/* ───────────── bot webhook ───────────── */

async function handleWebhook(req, env) {
  const secret = req.headers.get('x-telegram-bot-api-secret-token') || '';
  if (!env.WEBHOOK_SECRET || !safeEqual(secret, env.WEBHOOK_SECRET)) return new Response('forbidden', { status: 403 });
  let update;
  try { update = await req.json(); } catch (e) { return new Response('bad request', { status: 400 }); }
  try {
    await onUpdate(env, update);
  } catch (e) {
    console.error('update', update && update.update_id, e && e.stack || e); // answer 200 anyway: a retry would fail the same way
  }
  return new Response('ok');
}

async function onUpdate(env, u) {
  if (u.pre_checkout_query) return onPreCheckout(env, u.pre_checkout_query);
  const msg = u.message;
  const cq = u.callback_query;
  const from = (msg && msg.from) || (cq && cq.from);
  if (!from || from.is_bot) return;
  const chat = (msg && msg.chat) || (cq && cq.message && cq.message.chat);
  if (chat && chat.type !== 'private') return;
  const user = await upsertUser(env, from);
  const c = { env, user, lang: langOf(user, from.language_code), chatId: chat ? chat.id : from.id, owner: isOwner(env, from.username) };
  if (cq) return onCallback(c, cq);
  if (msg.successful_payment) return onPayment(c, msg.successful_payment);
  if (typeof msg.text === 'string' && msg.text.trim()) return onText(c, msg.text.trim());
}

async function onText(c, text) {
  const m = text.match(/^\/([a-z_]+)(?:@\w+)?(?:\s+([\s\S]*))?$/i);
  if (!m) return onNote(c, text);
  const arg = (m[2] || '').trim();
  switch (m[1].toLowerCase()) {
    case 'start': return onStart(c, arg);
    case 'premium': return showPremium(c);
    case 'gift': return showGiftMenu(c);
    case 'stats': if (c.owner) return ownerStats(c); break;
    case 'refund': if (c.owner) return ownerRefund(c, arg); break;
    case 'admin': if (c.owner) return send(c.env, c.chatId, t(c.lang, 'admin_usage')); break;
    case 'berish': if (c.owner) return ownerGrant(c, arg); break;
    case 'kod': if (c.owner) return ownerCode(c, arg); break;
    case 'olish': if (c.owner) return ownerTake(c, arg); break;
  }
  return showHelp(c);
}

async function onStart(c, arg) {
  if (arg.startsWith('gift_')) return redeemGift(c, arg.slice(5));
  if (arg.startsWith('debt_')) return openDebt(c, arg.slice(5));
  if (arg === 'premium') return showPremium(c);
  if (arg === 'gift') return showGiftMenu(c);
  return showWelcome(c);
}

async function onCallback(c, cq) {
  const [kind, a, b] = String(cq.data || '').split(':');
  if (kind === 'debt') return answerDebt(c, cq, a, b === 'yes');
  await tg(c.env, 'answerCallbackQuery', { callback_query_id: cq.id });
  if ((kind === 'buy' || kind === 'gift') && PLANS[a]) return sendPlanInvoice(c, a, kind === 'gift');
  if (kind === 'menu') return a === 'premium' ? showPremium(c) : a === 'gift' ? showGiftMenu(c) : showHelp(c);
}

const openAppButton = c => ({ text: t(c.lang, 'btn_open'), web_app: { url: appUrl(c.env) } });

async function showWelcome(c) {
  const caption = t(c.lang, 'welcome', { name: esc(c.user.first_name || '') });
  const markup = {
    inline_keyboard: [
      [openAppButton(c)],
      [{ text: t(c.lang, 'btn_premium'), callback_data: 'menu:premium' }, { text: t(c.lang, 'btn_gift'), callback_data: 'menu:gift' }],
      [{ text: t(c.lang, 'btn_help'), callback_data: 'menu:help' }],
    ],
  };
  const photo = appBase(c.env) + 'brand/xarajat-640.png';
  const r = await tg(c.env, 'sendPhoto', { chat_id: c.chatId, photo, caption, parse_mode: 'HTML', reply_markup: markup });
  if (!r.ok) await send(c.env, c.chatId, caption, markup); // e.g. the logo is not uploaded yet
}

const showHelp = c => send(c.env, c.chatId, t(c.lang, 'help'), { inline_keyboard: [[openAppButton(c)]] });

const planButtons = (c, prefix) => ({
  inline_keyboard: PLAN_LIST.map(p => [{ text: t(c.lang, 'btn_plan', { period: period(c.lang, p.months), stars: p.stars }), callback_data: prefix + p.id }]),
});

function showPremium(c) {
  const p = premiumOf(c.env, c.user);
  const status = p.owner ? t(c.lang, 'prem_owner') : p.active ? t(c.lang, 'prem_active', { until: fmtDate(c.lang, p.until) }) : '';
  return send(c.env, c.chatId, t(c.lang, 'premium', { status }), planButtons(c, 'buy:'));
}

const showGiftMenu = c => send(c.env, c.chatId, t(c.lang, 'gift_menu'), planButtons(c, 'gift:'));

async function sendPlanInvoice(c, plan, gift) {
  const order = await createOrder(c.env, c.user.id, plan, gift, null);
  await tg(c.env, 'sendInvoice', { chat_id: c.chatId, ...invoiceParams(c.lang, order) });
}

/* ───────────── payments ───────────── */

async function onPreCheckout(env, q) {
  const o = await env.DB.prepare('SELECT o.*, u.lang FROM orders o LEFT JOIN users u ON u.id = ?2 WHERE o.id = ?1')
    .bind(q.invoice_payload, q.from.id).first();
  const lang = langOf(o, q.from.language_code);
  const error = !o ? 'pay_err_order'
    : o.paid_at ? 'pay_err_paid'
    : o.user_id !== q.from.id ? 'pay_err_user'
    : q.currency !== 'XTR' || q.total_amount !== o.stars ? 'pay_err_amount'
    : null;
  await tg(env, 'answerPreCheckoutQuery', error
    ? { pre_checkout_query_id: q.id, ok: false, error_message: t(lang, error) }
    : { pre_checkout_query_id: q.id, ok: true });
}

/** Runs statements as one D1 transaction. Returns false if a UNIQUE constraint rejected it (e.g. duplicate charge). */
async function batchOnce(env, stmts) {
  try {
    await env.DB.batch(stmts);
    return true;
  } catch (e) {
    if (/UNIQUE|constraint/i.test(String(e && e.message))) return false;
    throw e;
  }
}

async function onPayment(c, sp) {
  const { env, user } = c;
  const charge = sp.telegram_payment_charge_id;
  const paid = env.DB.prepare('SELECT 1 FROM payments WHERE charge_id = ?').bind(charge);
  if (await paid.first()) return; // Telegram re-delivered the update
  const o = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(sp.invoice_payload).first();
  const now = nowIso();
  const payment = env.DB.prepare('INSERT INTO payments (charge_id, order_id, user_id, stars, months, gift, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(charge, sp.invoice_payload, user.id, sp.total_amount, o ? o.months : 0, o ? o.gift : 0, now);
  if (!o) {
    if (await batchOnce(env, [payment])) await send(env, c.chatId, t(c.lang, 'pay_unknown'));
    return;
  }
  const closeOrder = env.DB.prepare('UPDATE orders SET paid_at = ? WHERE id = ?').bind(now, o.id);
  if (!o.gift) {
    const base = user.premium_until && user.premium_until > today() ? user.premium_until : today();
    const until = addMonths(base, o.months);
    const setUntil = env.DB.prepare('UPDATE users SET premium_until = ? WHERE id = ?').bind(until, user.id);
    if (!await batchOnce(env, [payment, closeOrder, setUntil])) return;
    return send(env, c.chatId, t(c.lang, 'pay_thanks', { until: fmtDate(c.lang, until) }), { inline_keyboard: [[openAppButton(c)]] });
  }
  for (let i = 0; i < 3; i++) { // retry only on the (astronomically rare) gift-code collision
    const code = randomId(8, CODE_ABC);
    const gift = env.DB.prepare('INSERT INTO gifts (code, order_id, from_user, from_name, months, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(code, o.id, user.id, user.first_name, o.months, o.note, now);
    if (await batchOnce(env, [payment, closeOrder, gift])) return sendGiftReceipt(c, code, o);
    if (await paid.first()) return;
  }
  throw new Error('could not store gift for charge ' + charge);
}

async function sendGiftReceipt(c, code, o) {
  const link = botLink(await botUsername(c.env), 'gift_' + code) || '';
  const share = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(t(c.lang, 'gift_share'))}`;
  const text = t(c.lang, 'gift_receipt', {
    period: period(c.lang, o.months), code, note: o.note ? `\n«${esc(o.note)}»` : '', link: esc(link),
  });
  await send(c.env, c.chatId, text, { inline_keyboard: [[{ text: t(c.lang, 'btn_share'), url: share }]] });
}

async function redeemGift(c, rawCode) {
  const { env, user, lang } = c;
  const g = await env.DB.prepare('SELECT * FROM gifts WHERE code = ?').bind(rawCode.toUpperCase()).first();
  if (!g) return send(env, c.chatId, t(lang, 'gift_404'));
  if (g.from_user === user.id) return send(env, c.chatId, t(lang, 'gift_self'));
  if (g.redeemed_by != null) return send(env, c.chatId, t(lang, g.redeemed_by === user.id ? 'gift_mine' : 'gift_used'));
  const claim = await env.DB.prepare('UPDATE gifts SET redeemed_by = ?, redeemed_at = ? WHERE code = ? AND redeemed_by IS NULL')
    .bind(user.id, nowIso(), g.code).run();
  if (!claim.meta.changes) return send(env, c.chatId, t(lang, 'gift_used'));
  const until = await extendPremium(env, user.id, g.months);
  await send(env, c.chatId, t(lang, 'gift_got', {
    name: esc(g.from_name || '🎁'), period: period(lang, g.months), note: g.note ? `\n«${esc(g.note)}»` : '', until: fmtDate(lang, until),
  }), { inline_keyboard: [[openAppButton(c)]] });
  const giver = await env.DB.prepare('SELECT lang FROM users WHERE id = ?').bind(g.from_user).first();
  const gl = langOf(giver, null);
  await send(env, g.from_user, t(gl, 'gift_taken', { name: esc(user.first_name), period: period(gl, g.months) }));
}

/* ───────────── shared debts ───────────── */

function debtCard(lang, d) {
  const lines = [t(lang, d.dir === 'given' ? 'debt_card_given' : 'debt_card_taken', { owner: esc(d.owner_name || '—'), amount: money(lang, d.amount, d.currency) }), ''];
  if (d.date) lines.push(t(lang, 'debt_date', { date: fmtDate(lang, d.date) }));
  if (d.due) lines.push(t(lang, 'debt_due', { date: fmtDate(lang, d.due) }));
  if (d.note) lines.push('💬 ' + esc(d.note));
  lines.push('', t(lang, 'debt_ask'));
  return lines.join('\n').replace(/\n{3,}/g, '\n\n');
}

async function openDebt(c, token) {
  const { env, user, lang } = c;
  const d = await env.DB.prepare('SELECT * FROM debt_shares WHERE token = ?').bind(token).first();
  if (!d) return send(env, c.chatId, t(lang, 'debt_404'));
  if (d.owner_id === user.id) return send(env, c.chatId, t(lang, 'debt_own'));
  if (d.other_id != null && d.other_id !== user.id) return send(env, c.chatId, t(lang, 'debt_taken'));
  if (d.status !== 'pending') return send(env, c.chatId, t(lang, 'debt_already'));
  // The first person to open the link becomes the other side; from now on it shows in their "toMe" list.
  const claim = await env.DB.prepare('UPDATE debt_shares SET other_id = ?1, other_name = ?2 WHERE token = ?3 AND (other_id IS NULL OR other_id = ?1)')
    .bind(user.id, user.first_name, token).run();
  if (!claim.meta.changes) return send(env, c.chatId, t(lang, 'debt_taken'));
  await send(env, c.chatId, debtCard(lang, d), {
    inline_keyboard: [[
      { text: t(lang, 'btn_yes'), callback_data: `debt:${token}:yes` },
      { text: t(lang, 'btn_no'), callback_data: `debt:${token}:no` },
    ]],
  });
}

async function answerDebt(c, cq, token, yes) {
  const { env, user, lang } = c;
  const ack = key => tg(env, 'answerCallbackQuery', { callback_query_id: cq.id, text: t(lang, key) });
  const removeButtons = () => cq.message && tg(env, 'editMessageReplyMarkup', {
    chat_id: cq.message.chat.id, message_id: cq.message.message_id, reply_markup: { inline_keyboard: [] },
  });
  const d = await env.DB.prepare('SELECT * FROM debt_shares WHERE token = ?').bind(token || '').first();
  if (!d) return ack('debt_404');
  if (d.owner_id === user.id) return ack('debt_own_short');
  const r = await env.DB.prepare(
    `UPDATE debt_shares SET status = ?1, other_id = ?2, other_name = ?3, responded_at = ?4
     WHERE token = ?5 AND status = 'pending' AND (other_id IS NULL OR other_id = ?2)`,
  ).bind(yes ? 'accepted' : 'rejected', user.id, user.first_name, nowIso(), token).run();
  if (!r.meta.changes) {
    await ack(d.other_id === user.id ? 'debt_already' : 'debt_taken');
    return removeButtons();
  }
  await ack(yes ? 'debt_ok_yes' : 'debt_ok_no');
  await removeButtons();
  await send(env, c.chatId, t(lang, yes ? 'debt_after_yes' : 'debt_after_no'), yes ? { inline_keyboard: [[openAppButton(c)]] } : undefined);
  // The creator may have blocked the bot (403); tg() reports that without throwing.
  const owner = await env.DB.prepare('SELECT lang FROM users WHERE id = ?').bind(d.owner_id).first();
  const ol = langOf(owner, null);
  await send(env, d.owner_id, t(ol, yes ? 'debt_notify_yes' : 'debt_notify_no', {
    name: esc(user.first_name), amount: money(ol, d.amount, d.currency), dir: t(ol, d.dir === 'given' ? 'dir_given' : 'dir_taken'),
  }));
}

/* ───────────── AI drafts from chat messages ───────────── */

function draftSummary(lang, { kind, data: d }) {
  const amount = money(lang, d.amount, d.currency);
  let head;
  let parts;
  if (kind === 'tx') {
    head = t(lang, d.type === 'exp' ? 'tx_exp' : d.type === 'inc' ? 'tx_inc' : 'tx_any');
    parts = [amount, d.note && esc(d.note), d.date && fmtDate(lang, d.date), d.accHint && '💳 ' + esc(d.accHint)];
  } else if (kind === 'loan') {
    head = t(lang, 'loan');
    parts = [esc(d.lender || d.name || ''), amount, d.termMonths && period(lang, d.termMonths)];
  } else {
    head = t(lang, d.dir === 'given' ? 'debt_given' : d.dir === 'taken' ? 'debt_taken_t' : 'debt_any');
    parts = [esc(d.person || ''), amount, d.due && '⏳ ' + fmtDate(lang, d.due)];
  }
  return [head, parts.filter(Boolean).join(' · ')].filter(Boolean).join('\n');
}

async function onNote(c, text) {
  const { env, lang } = c;
  if (!premiumOf(env, c.user).active) {
    return send(env, c.chatId, t(lang, 'note_premium'), { inline_keyboard: [[{ text: t(lang, 'btn_premium'), callback_data: 'menu:premium' }]] });
  }
  if (!env.ANTHROPIC_API_KEY) return send(env, c.chatId, t(lang, 'ai_off'));
  if (text.length > 2000) return send(env, c.chatId, t(lang, 'note_long'));
  await tg(env, 'sendChatAction', { chat_id: c.chatId, action: 'typing' });
  let parsed;
  try {
    parsed = await aiParse(env, text);
  } catch (e) {
    console.error('ai', e && e.message);
    return send(env, c.chatId, t(lang, 'ai_fail'));
  }
  if (parsed.kind === 'unknown') return send(env, c.chatId, t(lang, 'note_unknown'));
  const id = randomId(12);
  await env.DB.prepare('INSERT INTO drafts (id, user_id, kind, data, text, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(id, c.user.id, parsed.kind, JSON.stringify(parsed.data), text, nowIso()).run();
  await send(env, c.chatId, t(lang, 'draft_ready', { summary: draftSummary(lang, parsed) }), {
    inline_keyboard: [[{ text: t(lang, 'btn_add'), web_app: { url: appUrl(env, { draft: id }) } }]],
  });
}

/* ───────────── owner commands ───────────── */

async function ownerStats(c) {
  const { env } = c;
  const day = today();
  const rows = await env.DB.batch([
    env.DB.prepare('SELECT COUNT(*) AS users, COALESCE(SUM(seen_at >= ?), 0) AS active FROM users').bind(new Date(Date.now() - 7 * DAY_MS).toISOString()),
    env.DB.prepare('SELECT COUNT(*) AS premium FROM users WHERE premium_until >= ?').bind(day),
    env.DB.prepare(`SELECT COALESCE(SUM(CASE WHEN refunded = 0 THEN stars END), 0) AS total,
        COALESCE(SUM(CASE WHEN refunded = 0 AND created_at >= ? THEN stars END), 0) AS month,
        COALESCE(SUM(refunded = 0), 0) AS paid, COALESCE(SUM(refunded), 0) AS refunded FROM payments`).bind(dayStartIso(day.slice(0, 8) + '01')),
    env.DB.prepare('SELECT COUNT(*) AS gifts, COALESCE(SUM(redeemed_by IS NOT NULL), 0) AS redeemed FROM gifts'),
  ]);
  const v = Object.assign({}, ...rows.map(r => r.results[0]));
  for (const k of ['total', 'month']) v[k] = fmtNum(v[k]);
  return send(env, c.chatId, t(c.lang, 'stats', v));
}

async function ownerRefund(c, chargeId) {
  const { env } = c;
  if (!chargeId) {
    const { results } = await env.DB.prepare(
      `SELECT p.charge_id, p.stars, p.refunded, p.created_at, u.first_name FROM payments p LEFT JOIN users u ON u.id = p.user_id
       ORDER BY p.created_at DESC LIMIT 5`,
    ).all();
    const list = results.map(p => `<code>${esc(p.charge_id)}</code> · ${p.stars} ⭐ · ${esc(p.first_name || '')} · ${p.created_at.slice(0, 10)}${p.refunded ? ' ↩️' : ''}`).join('\n');
    return send(env, c.chatId, t(c.lang, 'refund_usage', { list: list || '—' }));
  }
  const p = await env.DB.prepare('SELECT * FROM payments WHERE charge_id = ?').bind(chargeId).first();
  if (!p) return send(env, c.chatId, t(c.lang, 'refund_404'));
  if (p.refunded) return send(env, c.chatId, t(c.lang, 'refund_again'));
  const r = await tg(env, 'refundStarPayment', { user_id: p.user_id, telegram_payment_charge_id: chargeId });
  if (!r.ok) return send(env, c.chatId, t(c.lang, 'refund_fail', { err: esc(r.description || 'error') }));
  await env.DB.prepare('UPDATE payments SET refunded = 1 WHERE charge_id = ?').bind(chargeId).run();
  let effect = '';
  if (p.gift) {
    const g = await env.DB.prepare('SELECT * FROM gifts WHERE order_id = ?').bind(p.order_id).first();
    if (g && g.redeemed_by != null) {
      await shortenPremium(env, g.redeemed_by, g.months);
      effect = t(c.lang, 'refund_gift_used');
    } else if (g) {
      await env.DB.prepare('DELETE FROM gifts WHERE code = ?').bind(g.code).run();
      effect = t(c.lang, 'refund_gift_void');
    }
  } else if (p.months) {
    const until = await shortenPremium(env, p.user_id, p.months);
    if (until) effect = t(c.lang, 'refund_premium', { until: fmtDate(c.lang, until) });
  }
  return send(env, c.chatId, t(c.lang, 'refund_ok', { stars: p.stars, effect }));
}

/* ───────────── /setup ───────────── */

async function handleSetup(env, url) {
  if (!env.SETUP_KEY || !safeEqual(url.searchParams.get('key') || '', env.SETUP_KEY)) {
    return json({ ok: false, error: 'forbidden', message: 'Kalit notoʻgʻri.' }, 403);
  }
  const missing = ['DB', 'BOT_TOKEN', 'WEBHOOK_SECRET', 'APP_URL'].filter(k => !env[k]);
  if (missing.length) return json({ ok: false, error: 'config', message: 'Sozlanmagan: ' + missing.join(', ') }, 500);
  const { ok, results } = await runSetup(env, url.origin);
  return json({ ok, webhook: url.origin + '/tg', results });
}

/** webhook, commands, descriptions and the menu button; safe to repeat */
async function runSetup(env, origin) {
  const results = {};
  const call = async (name, method, params) => {
    const r = await tg(env, method, params);
    results[name] = r.ok ? (r.result === undefined ? true : r.result) : 'XATO: ' + (r.description || 'nomaʼlum');
    return r.ok;
  };
  let ok = await call('getMe', 'getMe');
  ok = await call('setWebhook', 'setWebhook', {
    url: origin + '/tg', secret_token: env.WEBHOOK_SECRET, allowed_updates: ['message', 'callback_query', 'pre_checkout_query'],
  }) && ok;
  for (const lang of ['uz', 'ru']) {
    const scope = lang === 'ru' ? { language_code: 'ru' } : {};
    const commands = ['start', 'premium', 'gift', 'help'].map(command => ({ command, description: t(lang, 'cmd_' + command) }));
    ok = await call(`setMyCommands_${lang}`, 'setMyCommands', { commands, ...scope }) && ok;
    ok = await call(`setMyDescription_${lang}`, 'setMyDescription', { description: t(lang, 'bot_description'), ...scope }) && ok;
    ok = await call(`setMyShortDescription_${lang}`, 'setMyShortDescription', { short_description: t(lang, 'bot_short'), ...scope }) && ok;
  }
  ok = await call('setChatMenuButton', 'setChatMenuButton', { menu_button: { type: 'web_app', text: 'Daftar', web_app: { url: appUrl(env) } } }) && ok;
  return { ok, results };
}

let setupChecked = false; // once per isolate
/** if Telegram's webhook is not this Worker's API_ORIGIN yet, run the full setup (the fixed origin keeps preview URLs from taking it) */
async function ensureSetup(env) {
  if (setupChecked || !env.BOT_TOKEN || !env.WEBHOOK_SECRET || !env.APP_URL) return;
  setupChecked = true;
  const origin = env.API_ORIGIN.replace(/\/+$/, '');
  const info = await tg(env, 'getWebhookInfo');
  if (info.ok && info.result && info.result.url === origin + '/tg') return;
  const { ok, results } = await runSetup(env, origin);
  if (!ok) { setupChecked = false; console.error('auto-setup failed', JSON.stringify(results)); }
}

/** public status for the developer: what is configured and whether Telegram reaches us (no secrets in the answer) */
async function handleHealth(env) {
  const want = (env.API_ORIGIN || '').replace(/\/+$/, '') + '/tg';
  const me = env.BOT_TOKEN ? await tg(env, 'getMe') : null;
  const info = env.BOT_TOKEN ? await tg(env, 'getWebhookInfo') : null;
  let db = false;
  try { db = !!env.DB && !!(await env.DB.prepare('SELECT COUNT(*) AS n FROM users').first()); } catch (e) { db = false; }
  const w = info && info.ok ? info.result : null;
  return json({
    ok: true,
    config: { bot_token: !!env.BOT_TOKEN, webhook_secret: !!env.WEBHOOK_SECRET, setup_key: !!env.SETUP_KEY, ai: !!env.ANTHROPIC_API_KEY, app_url: env.APP_URL || null, db },
    bot: me && me.ok ? me.result.username : null,
    webhook: w ? { set: w.url === want, pending: w.pending_update_count || 0, last_error: w.last_error_message || null } : null,
  });
}

/* ───────────── daily reminders (cron) ───────────── */

async function runReminders(env, at) {
  const d0 = dayOf(at);
  const d1 = dayOf(at + DAY_MS);
  // Each item is sent once: the day before ("Ertaga"), or on the day if it was added too late for that.
  const { results } = await env.DB.prepare(
    `SELECT r.user_id, r.item_id, r.date, r.text, u.lang, u.username, u.premium_until
     FROM reminders r JOIN users u ON u.id = r.user_id
     WHERE u.reminders = 1 AND r.sent_at IS NULL AND r.date IN (?1, ?2)
     ORDER BY r.user_id, r.date, r.item_id`,
  ).bind(d0, d1).all();
  const byUser = new Map();
  for (const r of results) {
    if (!premiumOf(env, r, d0).active) continue;
    if (!byUser.has(r.user_id)) byUser.set(r.user_id, []);
    byUser.get(r.user_id).push(r);
  }
  const done = [];
  const blocked = [];
  for (const [userId, items] of [...byUser].slice(0, REMINDER_SENDS_PER_RUN)) { // the rest wait for an extra cron trigger
    const lang = langOf(items[0], null);
    const lines = [t(lang, 'remind_title')];
    for (const [day, key] of [[d0, 'remind_today'], [d1, 'remind_tomorrow']]) {
      const list = items.filter(i => i.date === day);
      if (list.length) lines.push('', t(lang, key), ...list.map(i => '• ' + esc(i.text || '—')));
    }
    const r = await send(env, userId, lines.join('\n'), { inline_keyboard: [[{ text: t(lang, 'btn_open'), web_app: { url: appUrl(env) } }]] });
    if (r.ok) done.push(userId);
    else if (r.error_code === 403) blocked.push(userId); // the user blocked the bot: stop trying
  }
  // Few statements on purpose: the free plan also limits D1 queries per invocation.
  const ids = list => list.map(() => '?').join(',');
  const stmts = [
    env.DB.prepare('DELETE FROM reminders WHERE date < ?').bind(d0),
    env.DB.prepare('DELETE FROM drafts WHERE created_at < ?').bind(new Date(at - 30 * DAY_MS).toISOString()),
  ];
  if (done.length) {
    stmts.push(env.DB.prepare(`UPDATE reminders SET sent_at = ? WHERE sent_at IS NULL AND date IN (?, ?) AND user_id IN (${ids(done)})`)
      .bind(nowIso(), d0, d1, ...done));
  }
  if (blocked.length) stmts.push(env.DB.prepare(`UPDATE users SET reminders = 0 WHERE id IN (${ids(blocked)})`).bind(...blocked));
  await env.DB.batch(stmts);
}
