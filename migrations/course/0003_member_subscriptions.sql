-- 付費會員付款（2026-12-21 江江定：只賣月費 250，每月自動續訂，隨時可取消）｜D1 綁定名 COURSE_DB
-- 一列＝一次訂閱。權限看 paid_until（傳送門扣到哪天）。不存 email。
CREATE TABLE IF NOT EXISTS member_subscriptions (
  id              TEXT PRIMARY KEY,              -- jym_<隨機>，也是傳給傳送門的 merchantOrderNumber
  member_sub      TEXT NOT NULL,                 -- 官網 Google 登入的 sub
  plan_id         TEXT NOT NULL,
  amount          INTEGER NOT NULL,
  currency        TEXT NOT NULL DEFAULT 'TWD',
  mode            TEXT NOT NULL,                 -- test／live
  terms_version   TEXT NOT NULL,
  agreed_at       INTEGER NOT NULL,
  session_id      TEXT UNIQUE,                   -- 傳送門 sessionId，也就是 subscriptionId
  checkout_url    TEXT,
  status          TEXT NOT NULL DEFAULT 'pending', -- pending／active／past_due／canceled／failed／expired／refunded
  paid_at         INTEGER NOT NULL DEFAULT 0,    -- 毫秒；第一次付款時間
  paid_until      INTEGER NOT NULL DEFAULT 0,    -- 毫秒；付款涵蓋到何時
  cancel_at_end   INTEGER NOT NULL DEFAULT 0,    -- 1＝已停止續扣，這期用完就結束
  last_charged_at INTEGER NOT NULL DEFAULT 0,
  checked_at      INTEGER NOT NULL DEFAULT 0,    -- 上次主動向傳送門查的時間（節流用）
  created_at      INTEGER NOT NULL,
  updated_at      INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_subs_member ON member_subscriptions(member_sub, mode, status);
-- 同一個人同時只能有一張待付款的付款頁、一筆進行中的訂閱，擋兩個分頁同時按、每月被扣兩次
CREATE UNIQUE INDEX IF NOT EXISTS uq_subs_one_pending ON member_subscriptions(member_sub, mode) WHERE status = 'pending';
CREATE UNIQUE INDEX IF NOT EXISTS uq_subs_one_active ON member_subscriptions(member_sub, mode) WHERE status IN ('active', 'past_due');
