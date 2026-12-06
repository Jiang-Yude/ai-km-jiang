-- 2026-12-06 防重複付費：「學員＋單元」預留表當鎖（Fable、氖哥研究後定）
-- 主鍵（member_sub, unit_id）＝同一位學員同一張卡同時只能有一筆待付款或已付款。
-- 結帳時跟 purchase_intents 放同一個 db.batch() 寫入：兩個並發請求只有一個整批成功，另一個撞主鍵整批回滾。
-- state：pending（付款頁開著）／paid（已付，留著當第二道，擋「查已擁有之後才開課」的空窗）。
-- 解除：付款失敗、向傳送門確認未付且過期、開付款頁失敗、退款時刪；付款成功改 paid 不刪。
CREATE TABLE IF NOT EXISTS unit_holds (
  member_sub TEXT NOT NULL,
  unit_id    TEXT NOT NULL,
  intent_id  TEXT NOT NULL REFERENCES purchase_intents(id),
  state      TEXT NOT NULL DEFAULT 'pending',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (member_sub, unit_id)
);
CREATE INDEX IF NOT EXISTS idx_holds_intent ON unit_holds(intent_id);
