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

-- Codex 12-06 審 P1：套這個 migration 之前就存在、還可能被付款的單，也要補上鎖（不然新表是空的，舊單擋不住）。
-- 已付款的補 paid 鎖；待付款與過期（晚到的付款仍會開課）補 pending 鎖。同一張卡多筆時 OR IGNORE 只留第一筆，其餘靠重複付款異常紀錄兜底。
INSERT OR IGNORE INTO unit_holds (member_sub, unit_id, intent_id, state, created_at, updated_at)
  SELECT i.member_sub, j.value, i.id, CASE WHEN i.status = 'paid' THEN 'paid' ELSE 'pending' END, i.created_at, i.updated_at
  FROM purchase_intents i, json_each(i.units_json) j
  WHERE i.status IN ('pending', 'expired', 'paid')
  ORDER BY CASE i.status WHEN 'paid' THEN 0 ELSE 1 END, i.created_at;

-- 人工解鎖（只在江江到傳送門後台確認那筆付款頁確定不會再被付款之後，才手動跑；程式不會靠時間自動解）：
--   UPDATE purchase_intents SET status = 'expired', updated_at = <毫秒時間> WHERE id = '<訂單號>' AND status = 'pending';
--   DELETE FROM unit_holds WHERE intent_id = '<訂單號>' AND state = 'pending';
