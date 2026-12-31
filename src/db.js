import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { config } from './config.js';

if (config.dbFile !== ':memory:') mkdirSync(path.dirname(config.dbFile), { recursive: true });
export let db = new DatabaseSync(config.dbFile);

db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 4000;

CREATE TABLE IF NOT EXISTS shops (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT '#9c1c12',
  menu TEXT NOT NULL DEFAULT 'Menu',
  gift TEXT NOT NULL DEFAULT 'une boisson',
  cooldown_min INTEGER NOT NULL DEFAULT 30,
  daily_limit INTEGER NOT NULL DEFAULT 150,
  absent_days INTEGER NOT NULL DEFAULT 30,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner','staff')),
  login TEXT NOT NULL COLLATE NOCASE,
  pass_hash TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  UNIQUE (shop_id, role, login)
);
CREATE UNIQUE INDEX IF NOT EXISTS owner_email ON users(login) WHERE role = 'owner';
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('admin','owner','staff')),
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS cards (
  id INTEGER PRIMARY KEY,
  shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  first TEXT NOT NULL,
  phone TEXT NOT NULL,
  consent_at INTEGER,
  stamps INTEGER NOT NULL DEFAULT 0 CHECK (stamps >= 0),
  gift_given INTEGER NOT NULL DEFAULT 0,
  nonce INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  last_visit INTEGER,
  UNIQUE (shop_id, code),
  UNIQUE (shop_id, phone)
);
CREATE TABLE IF NOT EXISTS recoveries (
  token_hash TEXT PRIMARY KEY,
  card_id INTEGER NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY,
  shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  card_id INTEGER REFERENCES cards(id) ON DELETE SET NULL,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK (type IN ('welcome','stamp','gift','menu','offer','recover')),
  qty INTEGER NOT NULL DEFAULT 1,
  method TEXT NOT NULL DEFAULT 'qr',
  at INTEGER NOT NULL,
  day TEXT NOT NULL,
  req_id TEXT UNIQUE,
  cancelled_at INTEGER
);
CREATE INDEX IF NOT EXISTS ev_card ON events(card_id, type, at);
CREATE INDEX IF NOT EXISTS ev_shop ON events(shop_id, at);
CREATE TABLE IF NOT EXISTS campaigns (
  id INTEGER PRIMARY KEY,
  shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  gift TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS targets (
  id INTEGER PRIMARY KEY,
  campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  card_id INTEGER REFERENCES cards(id) ON DELETE SET NULL,
  held INTEGER NOT NULL DEFAULT 0,
  sent_at INTEGER,
  returned_event INTEGER REFERENCES events(id) ON DELETE SET NULL,
  used_at INTEGER
);
CREATE INDEX IF NOT EXISTS tg_card ON targets(card_id);
CREATE TABLE IF NOT EXISTS alerts (
  id INTEGER PRIMARY KEY,
  shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  day TEXT NOT NULL,
  at INTEGER NOT NULL,
  UNIQUE (shop_id, text, day)
);
`);

// Added later: average price of a menu, in cents. Older databases get the column here.
if (!db.prepare("SELECT 1 FROM pragma_table_info('shops') WHERE name='price_cents'").get()) db.exec('ALTER TABLE shops ADD COLUMN price_cents INTEGER');

// Version 1: several gifts per card, and corrections made by the owner.
if (db.prepare('PRAGMA user_version').get().user_version < 1) {
  if (config.dbFile !== ':memory:' && db.prepare('SELECT 1 FROM shops').get()) {
    const copy = path.join(path.dirname(config.dbFile), 'backup-before-v1.db');
    if (!existsSync(copy)) db.prepare('VACUUM INTO ?').run(copy);
  }
  db.exec('PRAGMA foreign_keys = OFF; BEGIN IMMEDIATE');
  try {
    db.exec(`
      CREATE TABLE rewards (
        id INTEGER PRIMARY KEY,
        shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
        at INTEGER NOT NULL CHECK (at BETWEEN 2 AND 9),
        name TEXT NOT NULL,
        UNIQUE (shop_id, at)
      );
      INSERT INTO rewards (shop_id,at,name) SELECT id,5,gift FROM shops;
      -- Which gifts were given on the current card: one bit per stamp position.
      ALTER TABLE cards ADD COLUMN given INTEGER NOT NULL DEFAULT 0;
      UPDATE cards SET given=32 WHERE gift_given=1;
      CREATE TABLE events_v1 (
        id INTEGER PRIMARY KEY,
        shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
        card_id INTEGER REFERENCES cards(id) ON DELETE SET NULL,
        user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        type TEXT NOT NULL CHECK (type IN ('welcome','stamp','gift','menu','offer','recover','adjust')),
        qty INTEGER NOT NULL DEFAULT 1,
        method TEXT NOT NULL DEFAULT 'qr',
        at INTEGER NOT NULL,
        day TEXT NOT NULL,
        req_id TEXT UNIQUE,
        cancelled_at INTEGER,
        mark INTEGER,  -- gift: its stamp position; menu: the gifts already given before it
        note TEXT
      );
      INSERT INTO events_v1 (id,shop_id,card_id,user_id,type,qty,method,at,day,req_id,cancelled_at,mark)
        SELECT id,shop_id,card_id,user_id,type,qty,method,at,day,req_id,cancelled_at,CASE type WHEN 'gift' THEN 5 WHEN 'menu' THEN 32 END FROM events;
      DROP TABLE events;
      ALTER TABLE events_v1 RENAME TO events;
      CREATE INDEX ev_card ON events(card_id, type, at);
      CREATE INDEX ev_shop ON events(shop_id, at);`);
    if (db.prepare('PRAGMA foreign_key_check').all().length) throw new Error('Database upgrade check failed');
    db.exec('PRAGMA user_version = 1; COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  db.exec('PRAGMA foreign_keys = ON');
}

// Version 2: follow-up of each restaurant and its payments.
if (db.prepare('PRAGMA user_version').get().user_version < 2) {
  db.exec('BEGIN IMMEDIATE');
  try {
    db.exec(`
      ALTER TABLE shops ADD COLUMN status TEXT NOT NULL DEFAULT 'trial' CHECK (status IN ('trial','active','paused'));
      ALTER TABLE shops ADD COLUMN fee_cents INTEGER NOT NULL DEFAULT 2900;
      ALTER TABLE shops ADD COLUMN trial_end TEXT;
      ALTER TABLE shops ADD COLUMN paid_until TEXT;
      ALTER TABLE shops ADD COLUMN city TEXT;
      ALTER TABLE shops ADD COLUMN contact TEXT;
      ALTER TABLE shops ADD COLUMN memo TEXT;
      UPDATE shops SET trial_end=date('now','+30 days');
      CREATE TABLE payments (
        id INTEGER PRIMARY KEY,
        shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
        day TEXT NOT NULL,
        cents INTEGER NOT NULL,
        months INTEGER NOT NULL,
        before_until TEXT,   -- to go back if the payment was a mistake
        before_status TEXT NOT NULL
      );
      PRAGMA user_version = 2;`);
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
}

// Version 3: call-back requests from the home page.
if (db.prepare('PRAGMA user_version').get().user_version < 3) db.exec(`BEGIN IMMEDIATE;
  CREATE TABLE leads (id INTEGER PRIMARY KEY, shop TEXT NOT NULL, first TEXT NOT NULL, city TEXT NOT NULL, phone TEXT NOT NULL,
    at INTEGER NOT NULL, stage TEXT NOT NULL DEFAULT 'new' CHECK (stage IN ('new','called','won','lost')), note TEXT);
  PRAGMA user_version = 3; COMMIT`);

// Version 4: phones that accept notifications, and how each offer was sent.
if (db.prepare('PRAGMA user_version').get().user_version < 4) db.exec(`BEGIN IMMEDIATE;
  CREATE TABLE pushes (id INTEGER PRIMARY KEY, card_id INTEGER NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
    endpoint TEXT NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, at INTEGER NOT NULL, UNIQUE (card_id, endpoint));
  ALTER TABLE targets ADD COLUMN via TEXT;
  PRAGMA user_version = 4; COMMIT`);

// Version 5: messages written by the owner.
if (db.prepare('PRAGMA user_version').get().user_version < 5) db.exec(`BEGIN IMMEDIATE;
  CREATE TABLE notices (id INTEGER PRIMARY KEY, shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE, text TEXT NOT NULL, who TEXT NOT NULL,
    total INTEGER NOT NULL, sent INTEGER NOT NULL DEFAULT 0, done INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, day TEXT NOT NULL, req TEXT NOT NULL UNIQUE);
  ALTER TABLE cards ADD COLUMN notice TEXT;
  ALTER TABLE cards ADD COLUMN notice_at INTEGER;
  PRAGMA user_version = 5; COMMIT`);

// Version 6: each card keeps its messages, with or without notifications.
if (db.prepare('PRAGMA user_version').get().user_version < 6) db.exec(`BEGIN IMMEDIATE;
  CREATE TABLE inbox (id INTEGER PRIMARY KEY, card_id INTEGER NOT NULL REFERENCES cards(id) ON DELETE CASCADE, notice_id INTEGER NOT NULL REFERENCES notices(id) ON DELETE CASCADE, text TEXT NOT NULL, at INTEGER NOT NULL);
  CREATE INDEX in_card ON inbox(card_id, at);
  ALTER TABLE notices ADD COLUMN names TEXT;
  PRAGMA user_version = 6; COMMIT`);

// Version 7: Google review invitation, Apple Wallet and Google Wallet.
if (db.prepare('PRAGMA user_version').get().user_version < 7) db.exec(`BEGIN IMMEDIATE;
  ALTER TABLE shops ADD COLUMN review_url TEXT NOT NULL DEFAULT '';
  ALTER TABLE shops ADD COLUMN review_after INTEGER NOT NULL DEFAULT 3;
  ALTER TABLE cards ADD COLUMN review_asked_at INTEGER;
  ALTER TABLE cards ADD COLUMN review_done TEXT;
  CREATE TABLE wallets (card_id INTEGER PRIMARY KEY REFERENCES cards(id) ON DELETE CASCADE, serial TEXT NOT NULL UNIQUE,
    google INTEGER NOT NULL DEFAULT 0, silent INTEGER NOT NULL DEFAULT 0, note TEXT, dirty INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
  CREATE TABLE wallet_devices (device TEXT NOT NULL, card_id INTEGER NOT NULL REFERENCES wallets(card_id) ON DELETE CASCADE, token TEXT NOT NULL, PRIMARY KEY (device, card_id));
  CREATE TABLE wallet_gone (serial TEXT PRIMARY KEY);
  CREATE TRIGGER w_gone AFTER DELETE ON wallets WHEN OLD.google>0 BEGIN INSERT OR IGNORE INTO wallet_gone VALUES (OLD.serial); END;
  CREATE TRIGGER w_card AFTER UPDATE OF stamps, given, first ON cards BEGIN UPDATE wallets SET dirty=1, updated_at=MAX(updated_at+1,CAST((julianday('now')-2440587.5)*86400000 AS INTEGER)) WHERE card_id=NEW.id; END;
  CREATE TRIGGER w_shop AFTER UPDATE OF name, color, menu ON shops BEGIN UPDATE wallets SET dirty=1, updated_at=MAX(updated_at+1,CAST((julianday('now')-2440587.5)*86400000 AS INTEGER)) WHERE card_id IN (SELECT id FROM cards WHERE shop_id=NEW.id); END;
  CREATE TRIGGER w_gift1 AFTER INSERT ON rewards BEGIN UPDATE wallets SET dirty=1, updated_at=MAX(updated_at+1,CAST((julianday('now')-2440587.5)*86400000 AS INTEGER)) WHERE card_id IN (SELECT id FROM cards WHERE shop_id=NEW.shop_id); END;
  CREATE TRIGGER w_gift2 AFTER UPDATE ON rewards BEGIN UPDATE wallets SET dirty=1, updated_at=MAX(updated_at+1,CAST((julianday('now')-2440587.5)*86400000 AS INTEGER)) WHERE card_id IN (SELECT id FROM cards WHERE shop_id=NEW.shop_id); END;
  CREATE TRIGGER w_gift3 AFTER DELETE ON rewards BEGIN UPDATE wallets SET dirty=1, updated_at=MAX(updated_at+1,CAST((julianday('now')-2440587.5)*86400000 AS INTEGER)) WHERE card_id IN (SELECT id FROM cards WHERE shop_id=OLD.shop_id); END;
  CREATE VIEW phones AS SELECT card_id FROM pushes UNION SELECT card_id FROM wallets w WHERE silent=0 AND (google=2 OR EXISTS (SELECT 1 FROM wallet_devices d WHERE d.card_id=w.card_id));
  PRAGMA user_version = 7; COMMIT`);

// Version 8: the customer's language.
if (db.prepare('PRAGMA user_version').get().user_version < 8) db.exec(`BEGIN IMMEDIATE;
  ALTER TABLE cards ADD COLUMN lang TEXT NOT NULL DEFAULT 'fr';
  PRAGMA user_version = 8; COMMIT`);

// Version 9: birthdays. Only the day and the month ('MM-DD').
if (db.prepare('PRAGMA user_version').get().user_version < 9) db.exec(`BEGIN IMMEDIATE;
  ALTER TABLE shops ADD COLUMN bday_gift TEXT NOT NULL DEFAULT '';
  ALTER TABLE cards ADD COLUMN bday TEXT;
  ALTER TABLE cards ADD COLUMN bday_at INTEGER;     -- when the customer gave it; 0 when the owner did
  ALTER TABLE cards ADD COLUMN bday_asked INTEGER;  -- last time the owner asked
  ALTER TABLE cards ADD COLUMN bday_later INTEGER;  -- the customer closed the question
  ALTER TABLE cards ADD COLUMN bday_told INTEGER;   -- last birthday notification
  ALTER TABLE cards ADD COLUMN bday_used INTEGER;   -- last birthday gift given
  CREATE INDEX cd_bday ON cards(bday);
  PRAGMA user_version = 9; COMMIT`);

// Version 10: number of the code shown on the card. It goes up when the till scans the code or types the card's number.
if (db.prepare('PRAGMA user_version').get().user_version < 10) db.exec(`BEGIN IMMEDIATE;
  ALTER TABLE cards ADD COLUMN qr INTEGER NOT NULL DEFAULT 0;
  PRAGMA user_version = 10; COMMIT`);

// Version 11: the state of a restaurant (on, hold, off) is separate from its subscription. Totals of pages and buttons.
if (db.prepare('PRAGMA user_version').get().user_version < 11) db.exec(`BEGIN IMMEDIATE;
  ALTER TABLE shops ADD COLUMN access TEXT NOT NULL DEFAULT 'on' CHECK (access IN ('on','hold','off'));
  UPDATE shops SET access='off', status=CASE WHEN paid_until IS NULL THEN 'trial' ELSE 'active' END WHERE status='paused';
  UPDATE payments SET before_status=CASE WHEN before_until IS NULL THEN 'trial' ELSE 'active' END WHERE before_status='paused';
  CREATE TABLE usage (day TEXT NOT NULL, shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE, who TEXT NOT NULL, kind TEXT NOT NULL, name TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, shop_id, who, kind, name)) WITHOUT ROWID;
  PRAGMA user_version = 11; COMMIT`);

// Version 12: when the card was first opened on a phone. Empty for a card made by the owner and not opened yet.
if (db.prepare('PRAGMA user_version').get().user_version < 12) db.exec(`BEGIN IMMEDIATE;
  ALTER TABLE cards ADD COLUMN opened_at INTEGER;
  UPDATE cards SET opened_at=created_at WHERE NOT EXISTS (SELECT 1 FROM events e WHERE e.card_id=cards.id AND e.type='welcome' AND e.user_id IS NOT NULL) OR EXISTS (SELECT 1 FROM events e WHERE e.card_id=cards.id AND e.type='recover');
  PRAGMA user_version = 12; COMMIT`);

// Version 13: country of the restaurant, the first choice for phone numbers.
if (db.prepare('PRAGMA user_version').get().user_version < 13) db.exec(`BEGIN IMMEDIATE;
  ALTER TABLE shops ADD COLUMN country TEXT NOT NULL DEFAULT 'FR';
  PRAGMA user_version = 13; COMMIT`);

// Version 14: ready cases on the owner's Notifications page.
if (db.prepare('PRAGMA user_version').get().user_version < 14) db.exec(`BEGIN IMMEDIATE;
  CREATE TABLE shop_cases (shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE, kind TEXT NOT NULL, auto INTEGER NOT NULL DEFAULT 0, text TEXT, hello INTEGER NOT NULL DEFAULT 1, last_day TEXT, PRIMARY KEY (shop_id, kind));
  CREATE TABLE case_sent (card_id INTEGER NOT NULL REFERENCES cards(id) ON DELETE CASCADE, kind TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (card_id, kind));
  PRAGMA user_version = 14; COMMIT`);

// Version 15: forgotten passwords, and a small write test for the health page.
if (db.prepare('PRAGMA user_version').get().user_version < 15) db.exec(`BEGIN IMMEDIATE;
  CREATE TABLE resets (id INTEGER PRIMARY KEY, token_hash TEXT NOT NULL UNIQUE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, at INTEGER NOT NULL, sent INTEGER NOT NULL DEFAULT 0);
  CREATE TABLE health (id INTEGER PRIMARY KEY CHECK (id=1), at INTEGER NOT NULL);
  INSERT INTO health VALUES (1, 0);
  PRAGMA user_version = 15; COMMIT`);

const cache = new Map();
const q = sql => cache.get(sql) || (cache.set(sql, db.prepare(sql)), cache.get(sql));
export const one = (sql, ...a) => q(sql).get(...a);
export const all = (sql, ...a) => q(sql).all(...a);
export const run = (sql, ...a) => q(sql).run(...a);

export function tx(fn) {
  db.exec('BEGIN IMMEDIATE');
  try { const r = fn(); db.exec('COMMIT'); return r; }
  catch (e) { db.exec('ROLLBACK'); throw e; }
}

// For Vercel (cloud.js): the whole database as one file, to copy it to the storage and back.
export const dump = () => { db.exec('PRAGMA wal_checkpoint(TRUNCATE)'); return readFileSync(config.dbFile); };
export function reload(bytes) {
  db.close(); cache.clear();
  for (const end of ['-wal', '-shm']) rmSync(config.dbFile + end, { force: true });
  writeFileSync(config.dbFile, bytes); db = new DatabaseSync(config.dbFile);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 4000;');
}
