-- Xarajat D1 schema. Paste the whole file into Cloudflare dashboard -> D1 -> xarajat -> Console and press Execute.
-- Safe to run again: nothing is dropped. Dates are 'YYYY-MM-DD' (Tashkent), timestamps are ISO UTC.

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  first_name TEXT,
  username TEXT,
  lang TEXT,
  premium_until TEXT,
  reminders INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  seen_at TEXT
);
CREATE INDEX IF NOT EXISTS users_premium ON users(premium_until);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  plan TEXT NOT NULL,
  months INTEGER NOT NULL,
  stars INTEGER NOT NULL,
  gift INTEGER NOT NULL DEFAULT 0,
  note TEXT,
  created_at TEXT NOT NULL,
  paid_at TEXT
);
CREATE INDEX IF NOT EXISTS orders_user ON orders(user_id);

CREATE TABLE IF NOT EXISTS payments (
  charge_id TEXT PRIMARY KEY,
  order_id TEXT,
  user_id INTEGER NOT NULL,
  stars INTEGER NOT NULL,
  months INTEGER NOT NULL,
  gift INTEGER NOT NULL DEFAULT 0,
  refunded INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS payments_user ON payments(user_id);
CREATE INDEX IF NOT EXISTS payments_created ON payments(created_at);

CREATE TABLE IF NOT EXISTS gifts (
  code TEXT PRIMARY KEY,
  order_id TEXT,
  from_user INTEGER NOT NULL,
  from_name TEXT,
  months INTEGER NOT NULL,
  note TEXT,
  redeemed_by INTEGER,
  redeemed_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS gifts_from ON gifts(from_user);
CREATE INDEX IF NOT EXISTS gifts_order ON gifts(order_id);

CREATE TABLE IF NOT EXISTS debt_shares (
  token TEXT PRIMARY KEY,
  owner_id INTEGER NOT NULL,
  owner_name TEXT,
  dir TEXT NOT NULL,
  amount INTEGER NOT NULL,
  currency TEXT NOT NULL,
  date TEXT,
  due TEXT,
  note TEXT,
  person TEXT,
  other_id INTEGER,
  other_name TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL,
  responded_at TEXT
);
CREATE INDEX IF NOT EXISTS debt_owner ON debt_shares(owner_id, created_at);
CREATE INDEX IF NOT EXISTS debt_other ON debt_shares(other_id);

CREATE TABLE IF NOT EXISTS reminders (
  user_id INTEGER NOT NULL,
  item_id TEXT NOT NULL,
  date TEXT NOT NULL,
  text TEXT,
  sent_at TEXT,
  PRIMARY KEY (user_id, item_id)
);
CREATE INDEX IF NOT EXISTS reminders_date ON reminders(date);

CREATE TABLE IF NOT EXISTS drafts (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  kind TEXT NOT NULL,
  data TEXT NOT NULL,
  text TEXT,
  created_at TEXT NOT NULL,
  used_at TEXT
);
CREATE INDEX IF NOT EXISTS drafts_user ON drafts(user_id, created_at);
