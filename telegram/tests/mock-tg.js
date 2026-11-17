// Telegram WebApp mock for Playwright tests.
// CloudStorage lives in Node (class Cloud), so several browser contexts can act as
// several devices of the same Telegram user. Real limits are enforced:
// key 1–128 chars [A-Za-z0-9_-], value ≤ 4096 chars, ≤ 1024 keys; async callbacks with random delays.
const KEY_RE = /^[A-Za-z0-9_-]{1,128}$/;

class Cloud {
  constructor() { this.m = new Map(); this.failKeys = []; this.ops = { set: 0, get: 0, remove: 0, keys: 0 }; this.log = []; }
  clear() { this.m.clear(); }
  snapshot() { return Object.fromEntries(this.m); }
  fails(key) { return this.failKeys.some(f => (f instanceof RegExp ? f.test(key) : f === key)); }
  op(op, a, b) {
    try {
      switch (op) {
        case 'set': {
          this.ops.set++;
          if (typeof a !== 'string' || !KEY_RE.test(a)) return { err: 'KEY_INVALID' };
          if (typeof b !== 'string' || b.length > 4096) return { err: 'VALUE_INVALID' };
          if (!this.m.has(a) && this.m.size >= 1024) return { err: 'STORAGE_KEYS_LIMIT' };
          if (this.fails(a)) return { err: 'SIMULATED_FAILURE' };
          this.m.set(a, b); this.log.push('set ' + a); return { err: null, val: true };
        }
        case 'get': {
          this.ops.get++;
          if (!Array.isArray(a) || a.some(k => !KEY_RE.test(k))) return { err: 'KEY_INVALID' };
          const o = {}; for (const k of a) o[k] = this.m.has(k) ? this.m.get(k) : ''; return { err: null, val: o };
        }
        case 'getOne': {
          this.ops.get++;
          if (!KEY_RE.test(a)) return { err: 'KEY_INVALID' };
          return { err: null, val: this.m.has(a) ? this.m.get(a) : '' };
        }
        case 'keys': this.ops.keys++; return { err: null, val: [...this.m.keys()] };
        case 'remove': {
          this.ops.remove++;
          const ks = Array.isArray(a) ? a : [a];
          if (ks.some(k => !KEY_RE.test(k))) return { err: 'KEY_INVALID' };
          for (const k of ks) { this.m.delete(k); this.log.push('del ' + k); }
          return { err: null, val: true };
        }
      }
      return { err: 'UNKNOWN_METHOD' };
    } catch (e) { return { err: String(e) }; }
  }
}

// Runs in the page before any script.
function pageMock(opts) {
  const log = window.__tglog = [];
  const rnd = () => 2 + Math.floor(Math.random() * 12);
  const call = (op, a, b, cb, map) => {
    window.__cloudOp(op, a, b).then(r => setTimeout(() => { if (cb) cb(r.err || null, r.err ? undefined : (map ? map(r.val) : r.val)); }, rnd()));
  };
  const handlers = {};
  const cmp = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };
  const back = { isVisible: false, _h: [], show() { this.isVisible = true; log.push('back.show'); }, hide() { this.isVisible = false; log.push('back.hide'); }, onClick(f) { this._h.push(f); }, offClick(f) { this._h = this._h.filter(x => x !== f); }, _click() { this._h.forEach(f => f()); } };
  const WA = {
    initData: opts.inTg ? 'query_id=AAA&user=%7B%22id%22%3A' + opts.uid + '%7D&auth_date=1&hash=abc' : '',
    initDataUnsafe: opts.inTg ? { user: Object.assign({ id: opts.uid, first_name: 'Sardor' }, opts.username ? { username: opts.username } : {}) } : {},
    version: opts.version || '8.0', platform: opts.inTg ? 'android' : 'unknown',
    colorScheme: opts.scheme || 'light', themeParams: {}, isExpanded: false, isClosingConfirmationEnabled: false, isVerticalSwipesEnabled: true,
    isVersionAtLeast(v) { return cmp(this.version, v) >= 0; },
    ready() { log.push('ready'); }, expand() { this.isExpanded = true; log.push('expand'); },
    disableVerticalSwipes() { this.isVerticalSwipesEnabled = false; log.push('disableVerticalSwipes'); },
    setHeaderColor(c) { log.push('header ' + c); }, setBackgroundColor(c) { log.push('bg ' + c); }, setBottomBarColor(c) { log.push('bottombar ' + c); },
    enableClosingConfirmation() { this.isClosingConfirmationEnabled = true; }, disableClosingConfirmation() { this.isClosingConfirmationEnabled = false; },
    onEvent(n, f) { (handlers[n] = handlers[n] || []).push(f); }, offEvent(n, f) { handlers[n] = (handlers[n] || []).filter(x => x !== f); },
    _fire(n) { (handlers[n] || []).forEach(f => f()); },
    showConfirm(msg, cb) { log.push('confirm ' + msg.split('\n')[0]); setTimeout(() => cb(window.__tgConfirmAnswer !== false), 5); },
    BackButton: back,
    openInvoice(url, cb) { log.push('invoice ' + url); setTimeout(() => cb && cb(window.__tgInvoiceStatus || 'paid'), 5); },
    openTelegramLink(url) { log.push('tglink ' + url); window.__tgLinks = (window.__tgLinks || []).concat(url); },
    HapticFeedback: { impactOccurred(s) { log.push('impact ' + s); }, notificationOccurred(t) { log.push('notify ' + t); }, selectionChanged() { log.push('selection'); } },
    CloudStorage: {
      setItem(k, v, cb) { call('set', k, v, cb); return this; },
      getItem(k, cb) { call('getOne', k, null, cb); return this; },
      getItems(ks, cb) { call('get', ks, null, cb); return this; },
      getKeys(cb) { call('keys', null, null, cb); return this; },
      removeItem(k, cb) { call('remove', [k], null, cb); return this; },
      removeItems(ks, cb) { call('remove', ks, null, cb); return this; },
    },
  };
  window.Telegram = { WebApp: WA };
  // Telegram's script sets these CSS vars; emulate a phone with a status bar + Telegram header
  document.addEventListener('DOMContentLoaded', () => {
    if (!opts.inTg) return;
    const r = document.documentElement.style;
    r.setProperty('--tg-safe-area-inset-top', (opts.safeTop || 0) + 'px');
    r.setProperty('--tg-content-safe-area-inset-top', (opts.contentTop || 0) + 'px');
    r.setProperty('--tg-safe-area-inset-bottom', (opts.safeBottom || 0) + 'px');
  });
}

/** Install the mock into a browser context. opts: { inTg=true, uid=777, version='8.0', scheme, cloud (shared Cloud) } */
async function installTelegram(context, opts = {}) {
  const o = Object.assign({ inTg: true, uid: 777, version: '8.0', scheme: 'light' }, opts);
  const cloud = o.cloud || new Cloud();
  await context.route(/telegram\.org/, r => r.abort());
  await context.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await context.route(/\.workers\.dev\//, r => r.abort()); // never reach the real server from tests
  await context.addInitScript(() => { if (typeof window.__XARAJAT_API !== 'string') window.__XARAJAT_API = ''; });
  if (o.mock !== false) {
    await context.exposeBinding('__cloudOp', (src, op, a, b) => cloud.op(op, a, b));
    await context.addInitScript(pageMock, { inTg: o.inTg, uid: o.uid, version: o.version, scheme: o.scheme, safeTop: o.safeTop, contentTop: o.contentTop, safeBottom: o.safeBottom, username: o.username });
  }
  return cloud;
}

module.exports = { Cloud, installTelegram };
