// Tests for server/worker.js on Miniflare 3 (local workerd + in-memory D1).
// Run: node server/test/worker.test.js
// Miniflare is not a project dependency: it is required by absolute path (override with MINIFLARE_PATH).
// Every outbound request is mocked (Telegram + Anthropic); anything else gets a 599 so nothing leaks to the network.
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const MF_PATH = process.env.MINIFLARE_PATH
  || 'C:/Users/group/AppData/Local/Temp/claude/6fa01babe0fa894b/97fc56d3-bd9c-40bf-954c-c35fb8b8dca9/scratchpad/mf/node_modules/miniflare';
const { Miniflare } = require(MF_PATH);

const SERVER = path.resolve(__dirname, '..');
process.chdir(SERVER); // workerd rejects script paths that climb out of the cwd with ".."
const BOT_TOKEN = '123456:TEST-not-a-real-token';
const ENV = {
  BOT_TOKEN, WEBHOOK_SECRET: 'test-webhook-secret', SETUP_KEY: 'test-setup-key', ANTHROPIC_API_KEY: 'test-anthropic-key',
  APP_URL: 'https://example.github.io/xarajat/', ALLOWED_ORIGIN: 'https://example.github.io', OWNER_USERNAMES: 'boss_owner',
};
const BASE = 'https://worker.test';

/* ---------- reporting ---------- */
const fails = [];
let passes = 0;
function check(name, cond, extra = '') {
  console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond || !extra ? '' : '  ' + extra));
  if (cond) passes++; else fails.push(name);
}
const J = v => JSON.stringify(v);

/* ---------- dates (same rules as the worker) ---------- */
const TZ = 5 * 3600e3;
const dayOf = ms => new Date(ms + TZ).toISOString().slice(0, 10);
const TODAY = dayOf(Date.now());
const TOMORROW = dayOf(Date.now() + 86400e3);
const YESTERDAY = dayOf(Date.now() - 86400e3);
function addMonths(day, n) {
  const [y, m, d] = day.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1 + n, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(d, last));
  return first.toISOString().slice(0, 10);
}

/* ---------- outbound mocks ---------- */
const calls = []; // Telegram: { method, body }
const tgOverride = {}; // method -> body => response | null
const ai = { calls: [], reply: null };
let messageId = 100;

function tgDefault(method) {
  if (method === 'getMe') return { id: 999, is_bot: true, first_name: 'Xarajat', username: 'xarajattt_bot' };
  if (method === 'createInvoiceLink') return 'https://t.me/$TESTINVOICE';
  if (/^send/.test(method)) return { message_id: ++messageId };
  return true;
}
const aiText = obj => ({ status: 200, json: { id: 'msg_test', type: 'message', role: 'assistant', stop_reason: 'end_turn',
  content: [{ type: 'thinking', thinking: '', signature: 'x' }, { type: 'text', text: JSON.stringify(obj) }] } });
const BLANK = { type: null, amount: null, currency: 'UZS', date: '', note: '', catHint: null, accHint: '', loanType: null, name: '', lender: '',
  person: '', dir: null, total: null, markupPct: null, ratePct: null, termMonths: null, scheme: null, paidMonths: null, payDay: null,
  issued: '', limit: null, used: null, due: '' };
const TX_REPLY = { ...BLANK, kind: 'tx', type: 'exp', amount: 45000, note: 'Korzinka', catHint: 'food', accHint: '1234' };

async function outbound(req) {
  const url = new URL(req.url);
  const text = await req.text();
  if (url.hostname === 'api.telegram.org') {
    const [, bot, method] = url.pathname.split('/');
    const body = text ? JSON.parse(text) : {};
    calls.push({ method, body, token: bot.slice(3) });
    const custom = tgOverride[method] && tgOverride[method](body);
    if (custom) return Response.json(custom, { status: custom.ok ? 200 : custom.error_code || 400 });
    return Response.json({ ok: true, result: tgDefault(method) });
  }
  if (url.hostname === 'api.anthropic.com') {
    const body = JSON.parse(text);
    ai.calls.push({ body, headers: Object.fromEntries(req.headers) });
    const r = (ai.reply || (() => aiText(TX_REPLY)))(body);
    return Response.json(r.json, { status: r.status });
  }
  return new Response('outbound request blocked in tests: ' + req.url, { status: 599 });
}

/* ---------- Miniflare ---------- */
async function makeMf(bindings = ENV) {
  const mf = new Miniflare({
    modules: true, scriptPath: path.join(SERVER, 'worker.js'), compatibilityDate: '2024-09-23',
    d1Databases: ['DB'], bindings, outboundService: outbound, cf: false, // cf:false = no cf.json download or cache file
  });
  const db = await mf.getD1Database('DB');
  const sql = fs.readFileSync(path.join(SERVER, 'schema.sql'), 'utf8').split('\n').filter(l => !l.trim().startsWith('--')).join('\n');
  for (const stmt of sql.split(';').map(s => s.trim()).filter(Boolean)) await db.prepare(stmt).run();
  return { mf, db };
}

/* ---------- request helpers ---------- */
const nowSec = () => Math.floor(Date.now() / 1000);
function initData(user, { authDate = nowSec(), tamper = false } = {}) {
  const fields = { auth_date: String(authDate), query_id: 'AAHtest', user: JSON.stringify(user), signature: 'test-signature' };
  const dcs = Object.keys(fields).sort().map(k => `${k}=${fields[k]}`).join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
  let hash = crypto.createHmac('sha256', secret).update(dcs).digest('hex');
  if (tamper) hash = (hash[0] === 'a' ? 'b' : 'a') + hash.slice(1);
  return new URLSearchParams({ ...fields, hash }).toString();
}

let MF;
let DB;
async function api(user, method, route, body, opts = {}) {
  const headers = { origin: 'https://example.github.io', 'content-type': 'application/json' };
  if (user) headers['x-init-data'] = initData(user, opts);
  const res = await MF.dispatchFetch(BASE + route, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* not json */ }
  return { status: res.status, json, headers: res.headers };
}
async function hook(update, secret = ENV.WEBHOOK_SECRET) {
  const res = await MF.dispatchFetch(BASE + '/tg', {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-telegram-bot-api-secret-token': secret }, body: JSON.stringify(update),
  });
  return res.status;
}
let upd = 1;
const msg = (from, text, extra = {}) => ({ update_id: upd++, message: { message_id: upd, from, chat: { id: from.id, type: 'private' }, date: nowSec(), text, ...extra } });
const cbq = (from, data) => ({ update_id: upd++, callback_query: { id: 'cq' + upd, from, data, chat_instance: 'ci', message: { message_id: 77, chat: { id: from.id, type: 'private' } } } });
const pcq = (from, payload, amount, currency = 'XTR') => ({ update_id: upd++, pre_checkout_query: { id: 'pcq' + upd, from, currency, total_amount: amount, invoice_payload: payload } });
const paid = (from, payload, amount, charge) => msg(from, undefined, { successful_payment: { currency: 'XTR', total_amount: amount, invoice_payload: payload, telegram_payment_charge_id: charge, provider_payment_charge_id: '' } });

const reset = () => { calls.length = 0; ai.calls.length = 0; ai.reply = null; for (const k of Object.keys(tgOverride)) delete tgOverride[k]; };
const called = method => calls.filter(c => c.method === method);
const sentTo = id => calls.filter(c => (c.method === 'sendMessage' || c.method === 'sendPhoto') && c.body.chat_id === id);
const textOf = c => (c && (c.body.text || c.body.caption)) || '';
const buttons = c => ((c && c.body.reply_markup && c.body.reply_markup.inline_keyboard) || []).flat();
const user = id => DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first();

/* ---------- people ---------- */
const OWNER = { id: 1001, first_name: 'Azizbek', username: 'boss_owner', language_code: 'uz' };
const BOBUR = { id: 1002, first_name: 'Bobur', username: 'bobur', language_code: 'uz' };
const SARDOR = { id: 1003, first_name: 'Sardor', username: 'sardor', language_code: 'ru' };
const DILNOZA = { id: 1004, first_name: 'Dilnoza', username: 'dilnoza', language_code: 'uz' };
const ELYOR = { id: 1005, first_name: 'Elyor', username: 'elyor', language_code: 'uz' };
const FARRUX = { id: 1006, first_name: 'Farrux', language_code: 'uz' };
const HILOLA = { id: 1008, first_name: 'Hilola', language_code: 'uz' };
const ISLOM = { id: 1009, first_name: 'Islom', language_code: 'uz' };
const KAMOLA = { id: 1010, first_name: 'Kamola', language_code: 'uz' };

(async () => {
  ({ mf: MF, db: DB } = await makeMf());
  try {
    await run();
  } finally {
    await MF.dispose();
  }
  console.log(`\n${passes} passed, ${fails.length} failed`);
  if (fails.length) { console.log('Failed:\n - ' + fails.join('\n - ')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });

async function run() {
  let r;

  console.log('\n# health, auth, CORS');
  r = await MF.dispatchFetch(BASE + '/');
  check('GET / answers', r.status === 200 && /ishlayapti/.test(await r.text()));
  r = await api(BOBUR, 'GET', '/api/me');
  check('valid initData → 200', r.status === 200 && r.json.ok === true && r.json.user.id === 1002, J(r.json));
  r = await api(BOBUR, 'GET', '/api/me', undefined, { tamper: true });
  check('bad hash → 401 auth', r.status === 401 && r.json.error === 'auth' && r.json.ok === false && /Telegram/.test(r.json.message), J(r.json));
  check('error responses carry CORS', r.headers.get('access-control-allow-origin') === 'https://example.github.io');
  r = await api(BOBUR, 'GET', '/api/me', undefined, { authDate: nowSec() - 31 * 86400 });
  check('auth_date older than 30 days → 401', r.status === 401 && r.json.error === 'auth_expired', J(r.json));
  r = await api(BOBUR, 'GET', '/api/me', undefined, { authDate: nowSec() - 29 * 86400 });
  check('auth_date 29 days old still accepted', r.status === 200);
  r = await api(null, 'GET', '/api/me');
  check('missing X-Init-Data → 401', r.status === 401 && r.json.error === 'auth');
  const pre = await MF.dispatchFetch(BASE + '/api/invoice', {
    method: 'OPTIONS', headers: { origin: 'https://example.github.io', 'access-control-request-method': 'POST', 'access-control-request-headers': 'content-type, x-init-data' },
  });
  check('CORS preflight → 204', pre.status === 204);
  check('preflight allow-origin', pre.headers.get('access-control-allow-origin') === 'https://example.github.io');
  check('preflight allow-headers', /x-init-data/.test(pre.headers.get('access-control-allow-headers')) && /content-type/.test(pre.headers.get('access-control-allow-headers')));
  check('preflight allow-methods', ['GET', 'POST', 'OPTIONS'].every(m => pre.headers.get('access-control-allow-methods').includes(m)));
  r = await api(BOBUR, 'GET', '/api/nope');
  check('unknown /api route → 404 JSON', r.status === 404 && r.json.error === 'not_found');
  r = await api(BOBUR, 'GET', '/api/invoice');
  check('wrong method → 405', r.status === 405 && r.json.error === 'method');
  r = await MF.dispatchFetch(BASE + '/api/invoice', { method: 'POST', headers: { 'x-init-data': initData(BOBUR) }, body: '{oops' });
  check('broken JSON body → 400 bad_json', r.status === 400 && (await r.json()).error === 'bad_json');

  console.log('\n# /api/me');
  reset();
  r = await api(BOBUR, 'GET', '/api/me');
  let row = await user(1002);
  check('user upserted', row && row.first_name === 'Bobur' && row.username === 'bobur' && !!row.created_at && !!row.seen_at, J(row));
  check('free user premium inactive', r.json.premium.active === false && r.json.premium.until === null && r.json.premium.owner === false, J(r.json.premium));
  check('bot username from getMe', r.json.bot.username === 'xarajattt_bot');
  check('plans', J(r.json.plans) === J([{ id: 'm1', months: 1, stars: 100 }, { id: 'm6', months: 6, stars: 350 }, { id: 'y1', months: 12, stars: 500 }]));
  check('reminders + gifts defaults', r.json.reminders.enabled === false && Array.isArray(r.json.gifts) && r.json.gifts.length === 0);
  await api({ ...BOBUR, first_name: 'Bobur2' }, 'GET', '/api/me');
  check('upsert updates first_name', (await user(1002)).first_name === 'Bobur2');
  await api(BOBUR, 'GET', '/api/me');
  r = await api(OWNER, 'GET', '/api/me');
  check('owner premium forever', J(r.json.premium) === J({ active: true, until: null, owner: true }), J(r.json.premium));
  r = await api(SARDOR, 'GET', '/api/me?lang=ru');
  check('lang stored', (await user(1003)).lang === 'ru');
  await api(SARDOR, 'GET', '/api/me');
  check('lang kept when not sent', (await user(1003)).lang === 'ru');
  await api(SARDOR, 'GET', '/api/me?lang=xx');
  check('unknown lang ignored', (await user(1003)).lang === 'ru');
  await api(KAMOLA, 'GET', '/api/me?lang=uz-Cyrl');
  check('uz-Cyrl stored', (await user(1010)).lang === 'uz-Cyrl');

  console.log('\n# invoices');
  reset();
  r = await api(BOBUR, 'POST', '/api/invoice', { plan: 'm1', gift: false });
  const order1 = r.json.order;
  const inv = called('createInvoiceLink')[0];
  check('invoice link returned', r.status === 200 && r.json.link === 'https://t.me/$TESTINVOICE' && typeof order1 === 'string' && order1.length === 16, J(r.json));
  check('createInvoiceLink uses XTR, one price, payload = order id', inv && inv.body.currency === 'XTR' && inv.body.prices.length === 1
    && inv.body.prices[0].amount === 100 && inv.body.payload === order1 && inv.body.provider_token === '', J(inv && inv.body));
  check('invoice title ≤32 chars', inv && inv.body.title.length <= 32 && inv.body.title.length > 0, inv && inv.body.title);
  check('bot token used only in API path', inv && inv.token === BOT_TOKEN);
  let ord = await DB.prepare('SELECT * FROM orders WHERE id = ?').bind(order1).first();
  check('order stored', ord && ord.user_id === 1002 && ord.plan === 'm1' && ord.months === 1 && ord.stars === 100 && ord.gift === 0 && !ord.paid_at, J(ord));
  r = await api(BOBUR, 'POST', '/api/invoice', { plan: 'm6' });
  const order2 = r.json.order;
  check('second invoice (m6, 350 stars)', called('createInvoiceLink')[1].body.prices[0].amount === 350);
  r = await api(BOBUR, 'POST', '/api/invoice', { plan: 'x9' });
  check('bad plan → 400', r.status === 400 && r.json.error === 'bad_request');
  tgOverride.createInvoiceLink = () => ({ ok: false, error_code: 400, description: 'Bad Request' });
  r = await api(BOBUR, 'POST', '/api/invoice', { plan: 'm1' });
  check('Telegram failure → 502 tg_error', r.status === 502 && r.json.error === 'tg_error');
  delete tgOverride.createInvoiceLink;
  r = await api(SARDOR, 'POST', '/api/invoice', { plan: 'm1', gift: false });
  check('ru user gets Russian invoice title', /мес\./.test(called('createInvoiceLink').pop().body.title));

  console.log('\n# pre_checkout');
  reset();
  await hook(pcq(BOBUR, order1, 100));
  let a = called('answerPreCheckoutQuery')[0];
  check('pre_checkout ok', a && a.body.ok === true && !a.body.error_message, J(a && a.body));
  await hook(pcq(BOBUR, order1, 50));
  a = called('answerPreCheckoutQuery')[1];
  check('pre_checkout amount mismatch → ok:false + message', a && a.body.ok === false && /summa/i.test(a.body.error_message), J(a && a.body));
  await hook(pcq(BOBUR, order1, 100, 'USD'));
  check('pre_checkout wrong currency → ok:false', called('answerPreCheckoutQuery')[2].body.ok === false);
  await hook(pcq(BOBUR, 'no-such-order', 100));
  check('pre_checkout unknown order → ok:false', called('answerPreCheckoutQuery')[3].body.ok === false);
  await hook(pcq(DILNOZA, order1, 100));
  check('pre_checkout by another user → ok:false', called('answerPreCheckoutQuery')[4].body.ok === false);

  console.log('\n# successful_payment');
  reset();
  await hook(paid(BOBUR, order1, 100, 'charge-b1'));
  const until1 = addMonths(TODAY, 1);
  check('premium = today + 1 month', (await user(1002)).premium_until === until1, (await user(1002)).premium_until);
  check('order closed', !!(await DB.prepare('SELECT paid_at FROM orders WHERE id = ?').bind(order1).first()).paid_at);
  let pay = await DB.prepare('SELECT * FROM payments WHERE charge_id = ?').bind('charge-b1').first();
  check('payment stored', pay && pay.user_id === 1002 && pay.stars === 100 && pay.months === 1 && pay.gift === 0 && pay.refunded === 0 && pay.order_id === order1, J(pay));
  check('thank-you message', sentTo(1002).length === 1 && /Rahmat/.test(textOf(sentTo(1002)[0])) && buttons(sentTo(1002)[0]).some(b => b.web_app));
  await hook(paid(BOBUR, order2, 350, 'charge-b2'));
  const until2 = addMonths(until1, 6);
  check('months stack: +6 from previous end', (await user(1002)).premium_until === until2, (await user(1002)).premium_until);
  await hook(paid(BOBUR, order2, 350, 'charge-b2'));
  check('duplicate charge ignored (premium unchanged)', (await user(1002)).premium_until === until2);
  check('duplicate charge: one payment row', (await DB.prepare('SELECT COUNT(*) AS n FROM payments WHERE charge_id = ?').bind('charge-b2').first()).n === 1);
  check('duplicate charge: no second message', sentTo(1002).length === 2);
  await hook(pcq(BOBUR, order1, 100));
  check('pre_checkout for a paid order → ok:false', called('answerPreCheckoutQuery').pop().body.ok === false);
  r = await api(BOBUR, 'GET', '/api/me');
  check('/api/me shows premium', r.json.premium.active === true && r.json.premium.until === until2);

  console.log('\n# gifts');
  reset();
  r = await api(SARDOR, 'POST', '/api/invoice', { plan: 'm1', gift: true, note: 'Tugʻilgan kuning bilan!' });
  const giftOrder = r.json.order;
  check('gift invoice title marked as gift', /🎁/.test(called('createInvoiceLink')[0].body.title));
  ord = await DB.prepare('SELECT * FROM orders WHERE id = ?').bind(giftOrder).first();
  check('gift order stored with note', ord.gift === 1 && ord.note === 'Tugʻilgan kuning bilan!');
  await hook(paid(SARDOR, giftOrder, 100, 'charge-gift'));
  const gift = await DB.prepare('SELECT * FROM gifts WHERE order_id = ?').bind(giftOrder).first();
  check('gift code created', gift && /^[A-Z2-9]{8}$/.test(gift.code) && gift.from_user === 1003 && gift.months === 1 && gift.redeemed_by === null, J(gift));
  check('buyer premium not extended by a gift', !(await user(1003)).premium_until);
  const receipt = sentTo(1003)[0];
  const share = buttons(receipt).find(b => b.url);
  check('gift receipt with share button', receipt && /<code>/.test(textOf(receipt)) && share && share.url.startsWith('https://t.me/share/url?url=')
    && decodeURIComponent(share.url).includes(`https://t.me/xarajattt_bot?start=gift_${gift.code}`), J(receipt && receipt.body));
  check('receipt in buyer language (ru)', /Подарочный чек/.test(textOf(receipt)));
  r = await api(SARDOR, 'GET', '/api/me');
  check('/api/me lists the gift', r.json.gifts.length === 1 && r.json.gifts[0].code === gift.code && r.json.gifts[0].redeemed === false
    && r.json.gifts[0].link === `https://t.me/xarajattt_bot?start=gift_${gift.code}` && r.json.gifts[0].note === 'Tugʻilgan kuning bilan!', J(r.json.gifts));
  reset();
  await hook(msg(SARDOR, `/start gift_${gift.code}`));
  check('self-redeem refused', (await DB.prepare('SELECT redeemed_by FROM gifts WHERE code = ?').bind(gift.code).first()).redeemed_by === null
    && /купили вы/.test(textOf(sentTo(1003)[0])), textOf(sentTo(1003)[0]));
  await hook(msg(DILNOZA, `/start gift_${gift.code}`));
  check('redeemed by another user', (await DB.prepare('SELECT redeemed_by FROM gifts WHERE code = ?').bind(gift.code).first()).redeemed_by === 1004);
  check('redeemer premium = today + 1 month', (await user(1004)).premium_until === addMonths(TODAY, 1));
  check('redeemer told', /sovgʻa/i.test(textOf(sentTo(1004)[0])) && textOf(sentTo(1004)[0]).includes('Sardor'), textOf(sentTo(1004)[0]));
  check('giver told (in Russian)', sentTo(1003).length === 2 && /Dilnoza/.test(textOf(sentTo(1003)[1])) && /получил/.test(textOf(sentTo(1003)[1])));
  await hook(msg(ELYOR, `/start gift_${gift.code}`));
  check('double redeem refused', !(await user(1005)).premium_until && /allaqachon olingan/.test(textOf(sentTo(1005)[0])));
  await hook(msg(DILNOZA, `/start gift_${gift.code.toLowerCase()}`));
  check('same user again → "already yours"', (await user(1004)).premium_until === addMonths(TODAY, 1) && /allaqachon olgansiz/.test(textOf(sentTo(1004).pop())));
  await hook(msg(ELYOR, '/start gift_NOPE1234'));
  check('unknown gift code', /topilmadi/.test(textOf(sentTo(1005).pop())));
  r = await api(SARDOR, 'GET', '/api/me');
  check('/api/me shows redeemed + to_name', r.json.gifts[0].redeemed === true && r.json.gifts[0].to_name === 'Dilnoza');

  console.log('\n# debt shares');
  reset();
  r = await api(BOBUR, 'POST', '/api/debt-share', { dir: 'given', amount: 2000000, currency: 'UZS', date: TODAY, due: null, note: 'Ijara uchun', person: 'Dilnoza' });
  const tok = r.json.token;
  check('share created', r.status === 200 && /^[A-Za-z0-9]{10}$/.test(tok) && r.json.link === `https://t.me/xarajattt_bot?start=debt_${tok}`, J(r.json));
  r = await api(BOBUR, 'POST', '/api/debt-share', { dir: 'lent', amount: 5, currency: 'UZS', date: TODAY, person: 'X' });
  check('invalid dir → 400', r.status === 400 && r.json.error === 'bad_request');
  r = await api(BOBUR, 'POST', '/api/debt-share', { dir: 'given', amount: -5, currency: 'UZS', date: TODAY });
  check('invalid amount → 400', r.status === 400);
  r = await api(BOBUR, 'POST', '/api/debt-share', { dir: 'given', amount: 5, currency: 'EUR', date: TODAY });
  check('invalid currency → 400', r.status === 400);
  await hook(msg(BOBUR, `/start debt_${tok}`));
  check('creator cannot confirm own record', /oʻzingiz yaratgansiz/.test(textOf(sentTo(1002)[0])) && buttons(sentTo(1002)[0]).length === 0);
  await hook(msg(DILNOZA, `/start debt_${tok}`));
  const card = sentTo(1004)[0];
  const cb = buttons(card).map(b => b.callback_data);
  check('debt card with yes/no buttons', J(cb) === J([`debt:${tok}:yes`, `debt:${tok}:no`]), J(card && card.body));
  check('card text: who, how much, note', /Bobur/.test(textOf(card)) && textOf(card).includes('2 000 000 soʻm') && /Ijara uchun/.test(textOf(card)) && /qarz berganini/.test(textOf(card)), textOf(card));
  await hook(msg(ELYOR, `/start debt_${tok}`));
  check('third person cannot take it', /boshqa foydalanuvchi/.test(textOf(sentTo(1005)[0])) && buttons(sentTo(1005)[0]).length === 0);
  r = await api(DILNOZA, 'GET', '/api/debt-shares');
  check('pending record already in toMe', r.json.toMe.length === 1 && r.json.toMe[0].status === 'pending');
  reset();
  await hook(cbq(BOBUR, `debt:${tok}:yes`));
  check('creator callback refused', called('answerCallbackQuery')[0] && /tasdiqlay olmaysiz/.test(called('answerCallbackQuery')[0].body.text)
    && (await DB.prepare('SELECT status FROM debt_shares WHERE token = ?').bind(tok).first()).status === 'pending');
  reset();
  await hook(cbq(DILNOZA, `debt:${tok}:yes`));
  let share1 = await DB.prepare('SELECT * FROM debt_shares WHERE token = ?').bind(tok).first();
  check('accepted', share1.status === 'accepted' && share1.other_id === 1004 && share1.other_name === 'Dilnoza' && !!share1.responded_at, J(share1));
  check('callback answered', called('answerCallbackQuery').length === 1 && /Tasdiqlandi/.test(called('answerCallbackQuery')[0].body.text));
  const edit = called('editMessageReplyMarkup')[0];
  check('buttons removed', edit && edit.body.message_id === 77 && J(edit.body.reply_markup) === J({ inline_keyboard: [] }));
  check('creator notified', sentTo(1002).length === 1 && /Dilnoza/.test(textOf(sentTo(1002)[0])) && /tasdiqladi/.test(textOf(sentTo(1002)[0])) && /siz bergan qarz/.test(textOf(sentTo(1002)[0])));
  reset();
  await hook(cbq(DILNOZA, `debt:${tok}:no`));
  check('second answer ignored', (await DB.prepare('SELECT status FROM debt_shares WHERE token = ?').bind(tok).first()).status === 'accepted'
    && sentTo(1002).length === 0 && /allaqachon/.test(called('answerCallbackQuery')[0].body.text));
  // a creditor who blocked the bot: the reply still works
  r = await api(BOBUR, 'POST', '/api/debt-share', { dir: 'taken', amount: 300, currency: 'USD', date: TODAY, due: TOMORROW, person: 'Dilnoza' });
  const tok2 = r.json.token;
  await hook(msg(DILNOZA, `/start debt_${tok2}`));
  check('"taken" card reads from the viewer side', /qarz olganini/.test(textOf(sentTo(1004).pop())) && textOf(sentTo(1004).pop()).includes('$300'));
  reset();
  tgOverride.sendMessage = body => (body.chat_id === 1002 ? { ok: false, error_code: 403, description: 'Forbidden: bot was blocked by the user' } : null);
  const st = await hook(cbq(DILNOZA, `debt:${tok2}:no`));
  check('blocked creator: webhook still 200', st === 200);
  check('blocked creator: rejection saved', (await DB.prepare('SELECT status FROM debt_shares WHERE token = ?').bind(tok2).first()).status === 'rejected');
  check('blocked creator: callback answered + notify attempted', called('answerCallbackQuery').length === 1 && sentTo(1002).length === 1);
  delete tgOverride.sendMessage;
  r = await api(BOBUR, 'GET', '/api/debt-shares');
  const mine = Object.fromEntries(r.json.mine.map(x => [x.token, x]));
  check('mine lists both with statuses', r.json.mine.length === 2 && mine[tok].status === 'accepted' && mine[tok2].status === 'rejected' && mine[tok].other_name === 'Dilnoza', J(r.json.mine));
  check('mine fields', ['token', 'status', 'other_name', 'amount', 'currency', 'dir', 'due', 'created_at', 'responded_at'].every(k => k in r.json.mine[0]));
  check('creator toMe empty', r.json.toMe.length === 0);
  r = await api(DILNOZA, 'GET', '/api/debt-shares');
  const toMe = Object.fromEntries(r.json.toMe.map(x => [x.token, x]));
  check('toMe for the other side', r.json.toMe.length === 2 && toMe[tok].owner_name === 'Bobur' && toMe[tok].status === 'accepted' && toMe[tok2].status === 'rejected', J(r.json.toMe));
  check('toMe keeps creator dir + fields', toMe[tok].dir === 'given' && toMe[tok2].dir === 'taken' && toMe[tok2].currency === 'USD' && toMe[tok2].due === TOMORROW
    && toMe[tok].note === 'Ijara uchun' && ['token', 'owner_name', 'amount', 'currency', 'dir', 'date', 'due', 'note', 'status'].every(k => k in toMe[tok]));
  await hook(msg(ELYOR, '/start debt_doesnotexist'));
  check('unknown debt token', /topilmadi/.test(textOf(sentTo(1005).pop())));

  console.log('\n# daily share limit');
  let codes = [];
  for (let i = 0; i < 21; i++) {
    r = await api(FARRUX, 'POST', '/api/debt-share', { dir: 'given', amount: 1000 + i, currency: 'UZS', date: TODAY, person: 'Test' });
    codes.push(r.status);
  }
  check('20 shares allowed per day', codes.slice(0, 20).every(s => s === 200), J(codes));
  check('21st → 429 limit', codes[20] === 429 && r.json.error === 'limit' && /20/.test(r.json.message), J(r.json));

  console.log('\n# reminders');
  reset();
  r = await api(ELYOR, 'POST', '/api/reminders', { enabled: true, items: [{ id: 'x', date: TODAY, text: 'x' }] });
  check('non-premium cannot enable → 403', r.status === 403 && r.json.error === 'premium');
  r = await api(ELYOR, 'POST', '/api/reminders', { enabled: false });
  check('anyone can disable', r.status === 200 && r.json.enabled === false && r.json.count === 0);
  r = await api(BOBUR, 'POST', '/api/reminders', { enabled: 'yes' });
  check('enabled must be boolean', r.status === 400);
  const longText = 'Juda uzun matn '.repeat(20);
  r = await api(BOBUR, 'POST', '/api/reminders', { enabled: true, items: [
    { id: 'loan-lb-7', date: TODAY, text: 'TBC krediti: 1 404 454 soʻm' },
    { id: 'debt-ali', date: TOMORROW, text: 'Aliga <qarz> qaytarish' },
    { id: 'later', date: addMonths(TODAY, 1), text: 'Keyinroq' },
    { id: 'bad', date: '2026-13-40', text: 'notoʻgʻri sana' },
    { id: 'long', date: addMonths(TODAY, 2), text: longText },
  ] });
  check('premium user enables', r.status === 200 && r.json.enabled === true && r.json.count === 4, J(r.json));
  check('text cut to 120', (await DB.prepare('SELECT text FROM reminders WHERE user_id = 1002 AND item_id = ?').bind('long').first()).text.length === 120);
  check('reminders flag stored', (await user(1002)).reminders === 1);
  r = await api(BOBUR, 'GET', '/api/me');
  check('/api/me reminders.enabled', r.json.reminders.enabled === true);
  const many = Array.from({ length: 130 }, (_, i) => ({ id: 'm' + i, date: addMonths(TODAY, 3), text: 't' + i }));
  r = await api(KAMOLA, 'POST', '/api/reminders', { enabled: true, items: many });
  check('Kamola (no premium) refused', r.status === 403);
  await DB.prepare('UPDATE users SET premium_until = ? WHERE id = 1010').bind(addMonths(TODAY, 1)).run();
  r = await api(KAMOLA, 'POST', '/api/reminders', { enabled: true, items: many });
  check('max 100 items kept', r.json.count === 100 && (await DB.prepare('SELECT COUNT(*) AS n FROM reminders WHERE user_id = 1010').first()).n === 100);
  r = await api(OWNER, 'POST', '/api/reminders', { enabled: true, items: [{ id: 'own', date: TOMORROW, text: 'Egasi uchun' }] });
  check('owner may enable without paying', r.status === 200 && r.json.count === 1);
  // Hilola: premium when enabling, expired by cron time
  await api(HILOLA, 'GET', '/api/me');
  await DB.prepare('UPDATE users SET premium_until = ? WHERE id = 1008').bind(addMonths(TODAY, 1)).run();
  await api(HILOLA, 'POST', '/api/reminders', { enabled: true, items: [{ id: 'h', date: TODAY, text: 'Hilola' }] });
  await DB.prepare('UPDATE users SET premium_until = ? WHERE id = 1008').bind(YESTERDAY).run();
  // Islom: premium but has blocked the bot
  await api(ISLOM, 'GET', '/api/me');
  await DB.prepare('UPDATE users SET premium_until = ? WHERE id = 1009').bind(addMonths(TODAY, 1)).run();
  await api(ISLOM, 'POST', '/api/reminders', { enabled: true, items: [{ id: 'i', date: TODAY, text: 'Islom' }] });
  reset();
  tgOverride.sendMessage = body => (body.chat_id === 1009 ? { ok: false, error_code: 403, description: 'Forbidden: bot was blocked by the user' } : null);
  const worker = await MF.getWorker();
  await worker.scheduled({ cron: '0 4 * * *', scheduledTime: new Date() });
  delete tgOverride.sendMessage;
  const rem = sentTo(1002)[0];
  check('cron: one message for Bobur', sentTo(1002).length === 1, J(sentTo(1002)));
  check('cron: today + tomorrow sections', /Bugun/.test(textOf(rem)) && /Ertaga/.test(textOf(rem)) && textOf(rem).includes('TBC krediti: 1 404 454 soʻm'), textOf(rem));
  check('cron: item text escaped', textOf(rem).includes('Aliga &lt;qarz&gt; qaytarish'));
  check('cron: later items not sent', !/Keyinroq/.test(textOf(rem)));
  check('cron: open-app button', buttons(rem).some(b => b.web_app && b.web_app.url === ENV.APP_URL));
  check('cron: owner reminded', sentTo(1001).length === 1 && /Egasi uchun/.test(textOf(sentTo(1001)[0])));
  check('cron: expired premium skipped', sentTo(1008).length === 0);
  const marks = (await DB.prepare("SELECT item_id, sent_at FROM reminders WHERE user_id = 1002 ORDER BY item_id").all()).results;
  const markOf = id => marks.find(m => m.item_id === id).sent_at;
  check('cron: due items marked sent', !!markOf('loan-lb-7') && !!markOf('debt-ali') && !markOf('later'), J(marks));
  check('cron: blocked user → reminders off', (await user(1009)).reminders === 0);
  reset();
  await worker.scheduled({ cron: '0 4 * * *', scheduledTime: new Date() });
  check('cron again same day: nothing re-sent', sentTo(1002).length === 0 && sentTo(1001).length === 0, J(calls.map(c => c.body.chat_id)));
  await api(BOBUR, 'POST', '/api/reminders', { enabled: true, items: [
    { id: 'loan-lb-7', date: TODAY, text: 'TBC krediti: 1 404 454 soʻm' },
    { id: 'debt-ali', date: TOMORROW, text: 'Aliga qarz qaytarish' },
    { id: 'new-one', date: TODAY, text: 'Yangi' },
  ] });
  reset();
  await worker.scheduled({ cron: '0 4 * * *', scheduledTime: new Date() });
  check('re-sync keeps sent marks; only the new item goes out', sentTo(1002).length === 1 && /Yangi/.test(textOf(sentTo(1002)[0])) && !/TBC/.test(textOf(sentTo(1002)[0])), textOf(sentTo(1002)[0]));
  reset();
  await worker.scheduled({ cron: '0 4 * * *', scheduledTime: new Date(Date.now() + 86400e3) });
  check('next day: tomorrow\'s item already sent as "Ertaga" → not repeated', sentTo(1002).length === 0);
  r = await api(BOBUR, 'POST', '/api/reminders', { enabled: false });
  check('disable clears items', (await DB.prepare('SELECT COUNT(*) AS n FROM reminders WHERE user_id = 1002').first()).n === 0 && (await user(1002)).reminders === 0);

  console.log('\n# /api/parse (Claude mocked)');
  reset();
  r = await api(ELYOR, 'POST', '/api/parse', { text: 'Korzinka 45000' });
  check('non-premium → 403 premium', r.status === 403 && r.json.error === 'premium' && ai.calls.length === 0);
  r = await api(BOBUR, 'POST', '/api/parse', { text: 'Pokupka 45 000 UZS KORZINKA karta *1234' });
  check('tx parsed', r.status === 200 && r.json.kind === 'tx', J(r.json));
  check('tx data shape', J(r.json.data) === J({ type: 'exp', amount: 45000, currency: 'UZS', date: null, note: 'Korzinka', catHint: 'food', accHint: '1234' }), J(r.json.data));
  const call = ai.calls[0];
  check('Anthropic headers', call.headers['x-api-key'] === 'test-anthropic-key' && call.headers['anthropic-version'] === '2026-10-21'
    && call.headers['anthropic-beta'] === 'server-side-fallback-2026-07-01' && /application\/json/.test(call.headers['content-type']), J(call.headers));
  const b = call.body;
  check('Anthropic body: model, max_tokens, fallbacks, effort', b.model === 'claude-opus-5-5' && b.max_tokens === 16000 && b.fallbacks === 'default'
    && b.output_config.effort === 'low' && b.output_config.format.type === 'json_schema');
  check('no thinking / temperature / top_p / prefill', !('thinking' in b) && !('temperature' in b) && !('top_p' in b) && !('top_k' in b)
    && b.messages.length === 1 && b.messages[0].role === 'user' && b.messages[0].content === 'Pokupka 45 000 UZS KORZINKA karta *1234');
  check('system prompt has today + bank SMS hints', b.system.includes(TODAY) && /Humo/.test(b.system) && /Списание/.test(b.system) && /Пополнение/.test(b.system));
  const schemaIssues = [];
  let unions = 0;
  (function walk(s, at) {
    if (!s || typeof s !== 'object') return;
    for (const bad of ['minimum', 'maximum', 'minLength', 'maxLength', 'multipleOf']) if (bad in s) schemaIssues.push(at + ' has ' + bad);
    if (s.type === 'object') {
      if (s.additionalProperties !== false) schemaIssues.push(at + ' additionalProperties');
      const keys = Object.keys(s.properties || {});
      if (J([...(s.required || [])].sort()) !== J([...keys].sort())) schemaIssues.push(at + ' required != properties');
      for (const k of keys) { const p = s.properties[k]; if (p.anyOf || Array.isArray(p.type)) unions++; walk(p, at + '.' + k); }
    }
    for (const x of s.anyOf || []) walk(x, at + '|');
  })(b.output_config.format.schema, '$');
  check('schema: additionalProperties false, all required, no numeric/length limits', schemaIssues.length === 0, J(schemaIssues));
  check('schema: ≤16 union-typed parameters (API limit)', unions > 0 && unions <= 16, String(unions));
  check('schema: kind enum', J(b.output_config.format.schema.properties.kind.enum) === J(['tx', 'loan', 'debt', 'unknown']));
  ai.reply = () => aiText({ ...BLANK, kind: 'loan', loanType: 'installment', name: 'Telefon', lender: 'Uzum Nasiya', amount: 6000000, markupPct: 49,
    termMonths: 12, paidMonths: 3, payDay: 15, note: 'Jami narxni tekshiring' });
  r = await api(BOBUR, 'POST', '/api/parse', { text: 'Uzum nasiyadan 12 oyga 49% ustama bilan telefon oldim, narxi 6 mln. 3 oyi tolangan, tolov 15-sanada' });
  const AI_FIELDS = ['kind', 'loanType', 'name', 'lender', 'person', 'dir', 'amount', 'total', 'markupPct', 'ratePct', 'termMonths', 'scheme', 'paidMonths', 'payDay', 'issued', 'limit', 'used', 'currency', 'due', 'note'];
  check('loan parsed with AI_FIELDS keys', r.json.kind === 'loan' && J(Object.keys(r.json.data)) === J(AI_FIELDS), J(r.json));
  check('loan values', r.json.data.amount === 6000000 && r.json.data.markupPct === 49 && r.json.data.termMonths === 12 && r.json.data.payDay === 15 && r.json.data.lender === 'Uzum Nasiya');
  check('null stays null (not 0)', r.json.data.total === null && r.json.data.ratePct === null && r.json.data.limit === null && r.json.data.used === null && r.json.data.person === null && r.json.data.due === null);
  ai.reply = () => aiText({ ...BLANK, kind: 'debt', dir: 'given', person: 'Ali', amount: '2000000.4', due: '2026-12-01', payDay: 45, markupPct: 'abc' });
  r = await api(BOBUR, 'POST', '/api/parse', { text: 'Aliga 2 mln qarz berdim, 1-dekabrgacha qaytaradi' });
  check('debt parsed + sanitized', r.json.kind === 'debt' && r.json.data.dir === 'given' && r.json.data.person === 'Ali' && r.json.data.amount === 2000000
    && r.json.data.due === '2026-12-01' && r.json.data.payDay === null && r.json.data.markupPct === null, J(r.json.data));
  ai.reply = () => ({ status: 200, json: { stop_reason: 'refusal', content: [] } });
  r = await api(BOBUR, 'POST', '/api/parse', { text: 'salom' });
  check('refusal → kind unknown', r.status === 200 && r.json.kind === 'unknown');
  ai.reply = () => ({ status: 200, json: { stop_reason: 'max_tokens', content: [{ type: 'text', text: '{"kind":' }] } });
  r = await api(BOBUR, 'POST', '/api/parse', { text: 'salom' });
  check('max_tokens → 502 ai_error', r.status === 502 && r.json.error === 'ai_error');
  ai.reply = () => ({ status: 529, json: { type: 'error', error: { type: 'overloaded_error', message: 'Overloaded' } } });
  r = await api(BOBUR, 'POST', '/api/parse', { text: 'salom' });
  check('Anthropic error → 502 ai_error', r.status === 502 && r.json.error === 'ai_error');
  r = await api(BOBUR, 'POST', '/api/parse', { text: '   ' });
  check('empty text → 400', r.status === 400);
  r = await api(OWNER, 'POST', '/api/parse', { text: 'x'.repeat(2001) });
  check('too long → 400', r.status === 400);

  console.log('\n# bot text → draft');
  reset();
  await hook(msg(BOBUR, 'Pokupka 45 000 UZS KORZINKA karta *1234'));
  const draftMsg = sentTo(1002).pop();
  const addBtn = buttons(draftMsg).find(x => x.web_app);
  const draftId = addBtn && new URL(addBtn.web_app.url).searchParams.get('draft');
  check('typing action sent', called('sendChatAction').length === 1);
  check('draft reply with web_app ?draft=', !!draftId && addBtn.web_app.url.startsWith(ENV.APP_URL + '?draft='), J(draftMsg && draftMsg.body));
  check('draft summary', /Chiqim/.test(textOf(draftMsg)) && textOf(draftMsg).includes('45 000 soʻm') && /Korzinka/.test(textOf(draftMsg)), textOf(draftMsg));
  r = await api(BOBUR, 'GET', '/api/draft?id=' + draftId);
  check('GET /api/draft', r.status === 200 && r.json.draft.id === draftId && r.json.draft.kind === 'tx' && r.json.draft.data.amount === 45000
    && r.json.draft.text === 'Pokupka 45 000 UZS KORZINKA karta *1234' && !!r.json.draft.created_at, J(r.json));
  r = await api(DILNOZA, 'GET', '/api/draft?id=' + draftId);
  check('draft only for its owner', r.status === 404 && r.json.error === 'not_found');
  r = await api(DILNOZA, 'POST', '/api/draft/done', { id: draftId });
  check('done by someone else → 404', r.status === 404);
  r = await api(BOBUR, 'POST', '/api/draft/done', { id: draftId });
  check('POST /api/draft/done', r.status === 200 && r.json.ok === true);
  check('used_at set', !!(await DB.prepare('SELECT used_at FROM drafts WHERE id = ?').bind(draftId).first()).used_at);
  reset();
  await hook(msg(ELYOR, 'Taksi 25 ming'));
  check('non-premium text → Premium offer, no AI call', ai.calls.length === 0 && /Premium/.test(textOf(sentTo(1005)[0]))
    && buttons(sentTo(1005)[0]).some(x => x.callback_data === 'menu:premium'));
  ai.reply = () => aiText({ ...BLANK, kind: 'unknown' });
  await hook(msg(BOBUR, 'Kod: 123456'));
  check('unknown note → hint, no draft', /topa olmadim/.test(textOf(sentTo(1002).pop())));
  ai.reply = () => ({ status: 500, json: { error: { message: 'boom' } } });
  await hook(msg(BOBUR, 'Taksi 25 ming'));
  check('AI failure → friendly message', /javob bermadi/.test(textOf(sentTo(1002).pop())));

  console.log('\n# bot menus, invoices, languages');
  reset();
  await hook(msg(BOBUR, '/start'));
  const photo = called('sendPhoto')[0];
  check('welcome photo', photo && photo.body.photo === ENV.APP_URL + 'brand/xarajat-640.png' && photo.body.parse_mode === 'HTML' && /Xarajat/.test(photo.body.caption));
  const wb = buttons(photo);
  check('welcome buttons', wb[0].web_app && wb[0].web_app.url === ENV.APP_URL && /Daftarni ochish/.test(wb[0].text)
    && J(wb.slice(1).map(x => x.callback_data)) === J(['menu:premium', 'menu:gift', 'menu:help']), J(wb));
  reset();
  tgOverride.sendPhoto = () => ({ ok: false, error_code: 400, description: 'Bad Request: wrong file identifier/HTTP URL specified' });
  await hook(msg(BOBUR, '/start'));
  check('welcome falls back to text if the photo fails', sentTo(1002).length === 2 && called('sendMessage').length === 1 && /Xarajat/.test(called('sendMessage')[0].body.text));
  delete tgOverride.sendPhoto;
  reset();
  await hook(msg(ELYOR, '/premium'));
  check('/premium shows 3 plans', J(buttons(sentTo(1005)[0]).map(x => x.callback_data)) === J(['buy:m1', 'buy:m6', 'buy:y1']));
  await hook(cbq(ELYOR, 'buy:m6'));
  const si = called('sendInvoice')[0];
  check('buy callback → sendInvoice (XTR, 350)', si && si.body.chat_id === 1005 && si.body.currency === 'XTR' && si.body.prices[0].amount === 350 && si.body.prices.length === 1, J(si && si.body));
  check('callback answered', called('answerCallbackQuery').length === 1);
  const so = await DB.prepare('SELECT * FROM orders WHERE id = ?').bind(si.body.payload).first();
  check('bot order stored', so && so.user_id === 1005 && so.months === 6 && so.gift === 0);
  await hook(msg(ELYOR, '/gift'));
  check('/gift shows gift plans', J(buttons(sentTo(1005).pop()).map(x => x.callback_data)) === J(['gift:m1', 'gift:m6', 'gift:y1']));
  await hook(cbq(ELYOR, 'gift:y1'));
  const gi = called('sendInvoice')[1];
  check('gift callback → gift order', gi && gi.body.prices[0].amount === 500 && (await DB.prepare('SELECT gift FROM orders WHERE id = ?').bind(gi.body.payload).first()).gift === 1);
  await hook(cbq(ELYOR, 'menu:help'));
  check('menu:help', /\/premium/.test(textOf(sentTo(1005).pop())));
  reset();
  await hook(msg(SARDOR, '/help'));
  check('ru user gets Russian help', /умеет/.test(textOf(sentTo(1003)[0])));
  await hook(msg(KAMOLA, '/help'));
  const cyr = textOf(sentTo(1010)[0]);
  check('uz-Cyrl help is transliterated', /нима қила олади/.test(cyr) && /Ёрдам|ёрдам/.test(cyr) && cyr.includes('/premium') && cyr.includes('<b>') && !/[a-z]{4,}/.test(cyr.replace(/\/[a-z_]+|<\/?b>/g, '')), cyr);
  check('uz-Cyrl button', /Дафтарни очиш/.test(buttons(sentTo(1010)[0])[0].text), J(buttons(sentTo(1010)[0])));
  await hook(msg(SARDOR, '/stats'));
  check('non-owner /stats → help', !/Statistika/.test(textOf(sentTo(1003).pop())));
  reset();
  const groupMsg = msg(BOBUR, '/start');
  groupMsg.message.chat = { id: -100, type: 'group' };
  await hook(groupMsg);
  check('group chats ignored', calls.length === 0);

  console.log('\n# webhook secret + /setup');
  reset();
  check('wrong webhook secret → 403', (await hook(msg(BOBUR, '/start'), 'wrong')) === 403 && calls.length === 0);
  r = await MF.dispatchFetch(BASE + '/setup?key=wrong');
  check('/setup wrong key → 403', r.status === 403 && calls.length === 0);
  r = await MF.dispatchFetch(BASE + '/setup?key=' + ENV.SETUP_KEY);
  const setup = await r.json();
  check('/setup ok', r.status === 200 && setup.ok === true && setup.webhook === BASE + '/tg', J(setup));
  const wh = called('setWebhook')[0];
  check('setWebhook params', wh && wh.body.url === BASE + '/tg' && wh.body.secret_token === ENV.WEBHOOK_SECRET
    && J(wh.body.allowed_updates) === J(['message', 'callback_query', 'pre_checkout_query']), J(wh && wh.body));
  check('getMe called', called('getMe').length === 1);
  const cmds = called('setMyCommands');
  check('setMyCommands uz + ru', cmds.length === 2 && J(cmds[0].body.commands.map(c => c.command)) === J(['start', 'premium', 'gift', 'help']) && cmds[1].body.language_code === 'ru');
  const desc = called('setMyDescription');
  const sdesc = called('setMyShortDescription');
  check('descriptions within Telegram limits', desc.length === 2 && sdesc.length === 2 && desc.every(d => d.body.description.length <= 512) && sdesc.every(d => d.body.short_description.length <= 120),
    J(sdesc.map(d => d.body.short_description.length)));
  const mb = called('setChatMenuButton')[0];
  check('menu button → web_app Daftar', mb && J(mb.body.menu_button) === J({ type: 'web_app', text: 'Daftar', web_app: { url: ENV.APP_URL } }));

  console.log('\n# auto-setup (API_ORIGIN) + /health');
  {
    const settle = () => new Promise(res => setTimeout(res, 300));
    reset();
    tgOverride.getWebhookInfo = () => ({ ok: true, result: { url: '', pending_update_count: 0 } });
    const { mf: mfA } = await makeMf({ ...ENV, API_ORIGIN: BASE + '/' });
    await mfA.dispatchFetch(BASE + '/'); await settle();
    const whA = called('setWebhook');
    check('auto-setup: webhook not set → full setup to API_ORIGIN/tg', whA.length === 1 && whA[0].body.url === BASE + '/tg' && called('setChatMenuButton').length === 1, J(whA.map(c => c.body.url)));
    await mfA.dispatchFetch(BASE + '/'); await settle();
    check('auto-setup runs once per isolate', called('setWebhook').length === 1);
    reset();
    await mfA.dispatchFetch(BASE + '/tg', { method: 'POST', headers: { 'x-telegram-bot-api-secret-token': 'nope' }, body: '{}' }); await settle();
    check('webhook requests never trigger setup', called('getWebhookInfo').length === 0);
    await mfA.dispose();

    reset();
    tgOverride.getWebhookInfo = () => ({ ok: true, result: { url: BASE + '/tg', pending_update_count: 2, last_error_message: 'Read timeout expired' } });
    const { mf: mfB } = await makeMf({ ...ENV, API_ORIGIN: BASE });
    await mfB.dispatchFetch(BASE + '/'); await settle();
    check('auto-setup: webhook already ours → nothing changed', called('getWebhookInfo').length === 1 && called('setWebhook').length === 0);
    const h = await (await mfB.dispatchFetch(BASE + '/health')).json();
    check('/health: config flags, bot, webhook status, no secrets', h.ok && h.config.bot_token && h.config.webhook_secret && h.config.db === true && h.bot === 'xarajattt_bot'
      && h.webhook.set === true && h.webhook.pending === 2 && h.webhook.last_error === 'Read timeout expired' && !J(h).includes(ENV.BOT_TOKEN) && !J(h).includes(ENV.WEBHOOK_SECRET), J(h));
    await mfB.dispose();

    reset();
    await MF.dispatchFetch(BASE + '/'); await settle();
    check('no API_ORIGIN → no auto-setup', called('getWebhookInfo').length === 0);

    // the dashboard secret was saved as "BOT-TOKEN" (dash): the worker must still find it
    reset();
    tgOverride.getWebhookInfo = () => ({ ok: true, result: { url: '', pending_update_count: 0 } });
    const { BOT_TOKEN: _drop, ...noUnderscore } = ENV;
    const { mf: mfC } = await makeMf({ ...noUnderscore, 'BOT-TOKEN': BOT_TOKEN, API_ORIGIN: BASE });
    const hC = await (await mfC.dispatchFetch(BASE + '/health')).json(); await settle();
    check('"BOT-TOKEN" secret: /health sees the token and the bot', hC.config.bot_token === true && hC.bot === 'xarajattt_bot', J(hC));
    check('"BOT-TOKEN" secret: auto-setup runs with it', called('setWebhook').length === 1 && called('setWebhook')[0].token === BOT_TOKEN);
    const meC = await mfC.dispatchFetch(BASE + '/api/me', { method: 'GET', headers: { origin: 'https://example.github.io', 'x-init-data': initData({ id: 4242, first_name: 'Dash' }) } });
    check('"BOT-TOKEN" secret: initData still verifies (/api/me 200)', meC.status === 200, String(meC.status));
    await mfC.dispose();
  }

  console.log('\n# owner /stats and /refund');
  reset();
  await hook(msg(OWNER, '/stats'));
  const statsText = textOf(sentTo(1001)[0]);
  const nUsers = (await DB.prepare('SELECT COUNT(*) AS n FROM users').first()).n;
  const stars = (await DB.prepare('SELECT SUM(stars) AS s FROM payments WHERE refunded = 0').first()).s;
  const nPrem = (await DB.prepare('SELECT COUNT(*) AS n FROM users WHERE premium_until >= ?').bind(TODAY).first()).n;
  check('/stats numbers', /Statistika/.test(statsText) && statsText.includes(`Foydalanuvchilar: <b>${nUsers}</b>`) && statsText.includes(`jami: <b>${stars}</b>`)
    && statsText.includes(`shu oy: <b>${stars}</b>`) && statsText.includes(`Faol Premium: <b>${nPrem}</b>`) && statsText.includes('Sovgʻalar: 1 (olingan: 1)'), statsText);
  await hook(msg(OWNER, '/refund'));
  check('/refund without id lists payments', /charge-b2/.test(textOf(sentTo(1001).pop())));
  reset();
  await hook(msg(BOBUR, '/refund charge-b2'));
  check('non-owner /refund does nothing', called('refundStarPayment').length === 0);
  await hook(msg(OWNER, '/refund charge-b2'));
  const rf = called('refundStarPayment')[0];
  check('refundStarPayment called', rf && rf.body.user_id === 1002 && rf.body.telegram_payment_charge_id === 'charge-b2');
  check('payment marked refunded', (await DB.prepare('SELECT refunded FROM payments WHERE charge_id = ?').bind('charge-b2').first()).refunded === 1);
  check('premium reverted by 6 months', (await user(1002)).premium_until === addMonths(until2, -6), (await user(1002)).premium_until);
  check('owner gets confirmation', /qaytarildi/.test(textOf(sentTo(1001).pop())));
  await hook(msg(OWNER, '/refund charge-b2'));
  check('second refund refused', called('refundStarPayment').length === 1 && /allaqachon/.test(textOf(sentTo(1001).pop())));
  await hook(msg(OWNER, '/refund nope'));
  check('unknown charge', /topilmadi/.test(textOf(sentTo(1001).pop())));
  const dilBefore = (await user(1004)).premium_until;
  await hook(msg(OWNER, '/refund charge-gift'));
  check('gift refund shortens the redeemer\'s premium', (await user(1004)).premium_until === addMonths(dilBefore, -1), (await user(1004)).premium_until);
  tgOverride.refundStarPayment = () => ({ ok: false, error_code: 400, description: 'Bad Request: CHARGE_ALREADY_REFUNDED' });
  await hook(msg(OWNER, '/refund charge-b1'));
  check('Telegram refusal reported, nothing changed', /CHARGE_ALREADY_REFUNDED/.test(textOf(sentTo(1001).pop()))
    && (await DB.prepare('SELECT refunded FROM payments WHERE charge_id = ?').bind('charge-b1').first()).refunded === 0);
  delete tgOverride.refundStarPayment;
  // unredeemed gift → code voided
  reset();
  r = await api(ELYOR, 'POST', '/api/invoice', { plan: 'm6', gift: true });
  await hook(paid(ELYOR, r.json.order, 350, 'charge-gift2'));
  const g2 = await DB.prepare('SELECT code FROM gifts WHERE order_id = ?').bind(r.json.order).first();
  await hook(msg(OWNER, '/refund charge-gift2'));
  check('unredeemed gift refund voids the code', !(await DB.prepare('SELECT 1 FROM gifts WHERE code = ?').bind(g2.code).first()));

  console.log('\n# owner: free Premium (API + bot)');
  {
    const NODIRA = { id: 1050, first_name: 'Nodira', username: 'Nodira_X', language_code: 'ru' };
    const UMID = { id: 1051, first_name: 'Umid', language_code: 'uz' };
    const VALI = { id: 1052, first_name: 'Vali', username: 'vali', language_code: 'uz' };
    await hook(msg(NODIRA, '/start')); await hook(msg(UMID, '/start')); await hook(msg(VALI, '/start'));
    await api(NODIRA, 'GET', '/api/me?lang=ru'); // her app language is stored; bot messages follow it
    const n3 = addMonths(TODAY, 3), n5 = addMonths(n3, 2), n6 = addMonths(n5, 1);
    reset();
    r = await api(BOBUR, 'POST', '/api/admin/premium', { user: '@nodira_x', months: 3 });
    check('admin grant: non-owner → 403 owner', r.status === 403 && r.json.error === 'owner', J(r.json));
    r = await api(BOBUR, 'POST', '/api/admin/gift', { months: 1 });
    check('admin gift: non-owner → 403 owner', r.status === 403 && r.json.error === 'owner', J(r.json));
    check('non-owner attempts change nothing', !(await user(1050)).premium_until && !(await DB.prepare('SELECT 1 FROM gifts WHERE from_user = 1002 AND order_id IS NULL').first()));
    r = await api(OWNER, 'POST', '/api/admin/premium', { user: '@nobody_here', months: 1 });
    check('admin grant: unknown user → 404 user_404', r.status === 404 && r.json.error === 'user_404', J(r.json));
    const badStatuses = [];
    for (const bad of [0, 37, 1.5, 'x']) badStatuses.push((await api(OWNER, 'POST', '/api/admin/premium', { user: '@nodira_x', months: bad })).status);
    check('admin grant: months outside whole 1..36 → 400', badStatuses.every(s => s === 400), J(badStatuses));
    reset();
    r = await api(OWNER, 'POST', '/api/admin/premium', { user: '@NODIRA_x', months: 3 });
    check('admin grant: by username (any case) → Premium for 3 months', r.status === 200 && r.json.until === n3 && (await user(1050)).premium_until === n3 && r.json.user.name === '@Nodira_X', J(r.json));
    const told = sentTo(1050)[0];
    check('admin grant: the person is told in the bot, in their language, with an open button', /3 месяца/.test(textOf(told)) && buttons(told).some(b => b.web_app), textOf(told));
    check('admin grant: no payment or order recorded', !(await DB.prepare('SELECT 1 FROM payments WHERE user_id = 1050').first()) && !(await DB.prepare('SELECT 1 FROM orders WHERE user_id = 1050').first()));
    r = await api(OWNER, 'POST', '/api/admin/premium', { user: '1051', months: 1 });
    check('admin grant: by numeric id', r.status === 200 && (await user(1051)).premium_until === addMonths(TODAY, 1), J(r.json));
    r = await api(OWNER, 'POST', '/api/admin/premium', { user: 1050, months: 2 });
    check('admin grant: a second grant extends from the current end', (await user(1050)).premium_until === n5, (await user(1050)).premium_until);
    reset();
    r = await api(OWNER, 'POST', '/api/admin/gift', { months: 6 });
    const fg = r.json && r.json.code ? await DB.prepare('SELECT * FROM gifts WHERE code = ?').bind(r.json.code).first() : null;
    check('admin gift: link + stored code with no order', r.status === 200 && /^https:\/\/t\.me\/xarajattt_bot\?start=gift_[A-Z2-9]{8}$/.test(r.json.link) && fg && fg.order_id === null && fg.months === 6 && fg.from_user === 1001, J(r.json));
    await hook(msg(UMID, '/start gift_' + r.json.code));
    check('admin gift: redeemed through /start, Premium +6 months', (await user(1051)).premium_until === addMonths(addMonths(TODAY, 1), 6), (await user(1051)).premium_until);
    reset();
    await hook(msg(BOBUR, '/berish @nodira_x 12'));
    check('bot /berish from a non-owner does nothing', (await user(1050)).premium_until === n5 && sentTo(1050).length === 0);
    reset();
    await hook(msg(OWNER, '/berish'));
    check('bot /berish without arguments → admin help', /Admin buyruqlari/.test(textOf(sentTo(1001)[0])), textOf(sentTo(1001)[0]));
    reset();
    await hook(msg(OWNER, '/berish @nodira_x 1'));
    check('bot /berish → done for the owner, message to the person', /berildi/.test(textOf(sentTo(1001)[0])) && sentTo(1050).length === 1 && (await user(1050)).premium_until === n6, textOf(sentTo(1001)[0]));
    reset();
    await hook(msg(OWNER, '/berish @nobody_here 1'));
    check('bot /berish unknown person → not found', /topilmadi/.test(textOf(sentTo(1001)[0])));
    reset();
    await hook(msg(OWNER, '/kod 2'));
    const kod = sentTo(1001)[0];
    check('bot /kod → gift receipt with a share link', /gift_[A-Z2-9]{8}/.test(textOf(kod) + J(buttons(kod))), textOf(kod));
    reset();
    await hook(msg(OWNER, '/olish @nodira_x 1'));
    check('bot /olish → shortened by a month', /qisqartirildi/.test(textOf(sentTo(1001)[0])) && (await user(1050)).premium_until === n5, textOf(sentTo(1001)[0]));
    reset();
    await hook(msg(OWNER, '/olish @vali 1'));
    check('bot /olish on someone without Premium → says so, changes nothing', /Premium yoʻq/.test(textOf(sentTo(1001)[0])) && !(await user(1052)).premium_until, textOf(sentTo(1001)[0]));
    reset();
    await hook(msg(OWNER, '/admin'));
    check('bot /admin → the command list', /\/berish/.test(textOf(sentTo(1001)[0])) && /\/kod/.test(textOf(sentTo(1001)[0])));
  }

  console.log('\n# AI switched off');
  const { ANTHROPIC_API_KEY, ...noKey } = ENV;
  const off = await makeMf(noKey);
  const saved = { MF, DB };
  ({ mf: MF, db: DB } = off);
  try {
    r = await api(OWNER, 'POST', '/api/parse', { text: 'Taksi 25 ming' });
    check('no ANTHROPIC_API_KEY → 503 ai_off', r.status === 503 && r.json.error === 'ai_off', J(r.json));
    r = await api(BOBUR, 'POST', '/api/parse', { text: 'Taksi 25 ming' });
    check('non-premium still gets 403 first', r.status === 403);
    reset();
    await hook(msg(OWNER, 'Taksi 25 ming'));
    check('bot: AI off message', /oʻchiq/.test(textOf(sentTo(1001)[0])) && ai.calls.length === 0);
  } finally {
    await off.mf.dispose();
    ({ MF, DB } = saved);
  }
}
