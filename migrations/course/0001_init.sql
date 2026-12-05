-- 官網線上課：訂單與權益（2026-12-05 立）｜Cloudflare D1（綁定名 COURSE_DB）
-- 單元（unit）是最小授權單位；方案（offer）是賣法，一個方案含一到多個單元。
-- 課程目錄（單元、方案、選課題目）放 cloudflare/course-catalog.mjs，跟程式一起審、一起上線；D1 只放會變的交易資料。
-- 會員身分沿用官網 Google 登入的 sub（Upstash 的 member:user:<sub>），D1 不存 email 明文。

-- 待付款紀錄：官網先建這筆，再去傳送門開結帳；id 就是傳給傳送門的 merchantOrderNumber
CREATE TABLE IF NOT EXISTS purchase_intents (
  id            TEXT PRIMARY KEY,              -- jyc_<隨機>
  member_sub    TEXT NOT NULL,
  offer_id      TEXT NOT NULL,
  offer_version INTEGER NOT NULL,
  amount        INTEGER NOT NULL,              -- 新台幣整數，伺服器依目錄決定，不收前端金額
  currency      TEXT NOT NULL DEFAULT 'TWD',
  units_json    TEXT NOT NULL,                 -- 購買當下的單元快照，之後改方案不影響已買的人
  terms_version TEXT NOT NULL,                 -- 結帳頁條款版本（數位內容、退款說明）
  agreed_at     INTEGER NOT NULL,              -- 學員勾選同意的時間（毫秒）
  mode          TEXT NOT NULL,                 -- test／live，跟金鑰模式一致
  session_id    TEXT UNIQUE,                   -- 傳送門 checkout session
  checkout_url  TEXT,                          -- 傳送門付款頁網址（30 分鐘內同方案再按購買就沿用，避免開兩張單）
  status        TEXT NOT NULL DEFAULT 'pending', -- pending／paid／failed／expired／refunded（退款通知比付款通知先到時先標 refunded）
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_intents_member ON purchase_intents(member_sub, created_at);
CREATE INDEX IF NOT EXISTS idx_intents_pending ON purchase_intents(status, created_at);
-- 同人同方案只能有一筆待付款，擋兩個分頁同時按購買開出兩張單（2026-12-05 氖哥審）
CREATE UNIQUE INDEX IF NOT EXISTS uq_intents_one_pending ON purchase_intents(member_sub, offer_id) WHERE status = 'pending';

-- 已付款訂單：一筆 intent 最多一筆訂單
CREATE TABLE IF NOT EXISTS orders (
  id                TEXT PRIMARY KEY,          -- 同 intent id
  intent_id         TEXT NOT NULL UNIQUE REFERENCES purchase_intents(id),
  member_sub        TEXT NOT NULL,
  offer_id          TEXT NOT NULL,
  session_id        TEXT NOT NULL UNIQUE,
  amount            INTEGER NOT NULL,
  currency          TEXT NOT NULL,
  mode              TEXT NOT NULL,
  payment_reference TEXT,                      -- 傳送門 paymentReference
  status            TEXT NOT NULL DEFAULT 'paid', -- paid／refunded
  paid_at           INTEGER NOT NULL,
  refunded_at       INTEGER,
  created_at        INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_member ON orders(member_sub);

-- 權益：誰可以看哪個單元；看課只查這張表。同一單元可以有多筆來源（不同訂單、贈課），退一筆不影響其他筆
CREATE TABLE IF NOT EXISTS entitlements (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  member_sub  TEXT NOT NULL,
  unit_id     TEXT NOT NULL,
  source      TEXT NOT NULL,                   -- order:<id>／grant:<說明>
  status      TEXT NOT NULL DEFAULT 'active',  -- active／revoked
  granted_at  INTEGER NOT NULL,
  revoked_at  INTEGER,
  note        TEXT,
  UNIQUE (member_sub, unit_id, source)
);
CREATE INDEX IF NOT EXISTS idx_ent_member ON entitlements(member_sub, status);

-- 傳送門通知紀錄：同一事件重送只處理一次；驗章失敗的不記（避免被灌爆）
CREATE TABLE IF NOT EXISTS payment_events (
  event_key   TEXT PRIMARY KEY,                -- <event>:<sessionId 或 orderId>
  event       TEXT NOT NULL,
  session_id  TEXT,
  intent_id   TEXT,
  result      TEXT NOT NULL,                   -- granted／ignored:<原因>／anomaly:<原因>
  received_at INTEGER NOT NULL
);
