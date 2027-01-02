// 官網線上課：結帳、付款通知、我的課程、看課權限、咪卡選課（2026-12-05 立）｜Cloudflare Pages Functions
// 江江：「學員先登入官網會員，在官網按購買，跳傳送門付款，付完回官網課程就開好」「登入會員就看得到買過哪些單元」
// 架構討論：主庫 `_agent/tmp/2026-12-05 會員課程串接架構/`（Codex、氖哥、Claude）。
//
// 路由（都在 /member/course/ 底下）：
//   GET  /member/course/catalog?topic=line-ai  → 在賣的方案＋單元；有登入就標出已擁有
//   GET  /member/course/tips?topic=line-ai     → 公開日期與標題；依主題權益標出可讀全文
//   GET  /member/course/tip?id=<id> 或 /member/course/tip-img?id=<id> → 有主題權益才讀 R2
//   POST /member/course/checkout {offerId, agree}  → 要登入；建待付款紀錄，向傳送門開結帳，回 checkoutUrl
//   POST /member/course/portaly-callback        → 傳送門付款通知；驗章後寫訂單與權益
//   GET  /member/course/status?id=<intent>      → 付款返回頁查狀態（只能查自己的）；還在等就主動向傳送門補查
//   GET  /member/course/my                      → 我買過的＋會員權限解鎖的單元（/member/my 也會帶 courses）
//   GET  /member/course/play?unit=<unit>        → 有權益才給播放位址（2026-12-06 改 R2）
//   GET  /member/course/video?unit=<unit>       → 有權益才從 R2 串影片（支援拖拉進度的 Range）
//   GET  /member/course/advisor?topic=line-ai   → 咪卡三題；POST 同路徑 {topic, answers} → 規則式推薦，已買過的不推
//
// 身分歸屬：訂單綁官網 Google 登入的 sub，不用 email 比對，所以付款 email 跟登入 email 不同也能開課。
// 付款證明只認驗過章的 callback，或伺服器主動向傳送門查到 completed；返回網址、截圖都不算。
// 開關（預設全關）：COURSE_ENABLED=1、綁 D1 COURSE_DB、PORTALY_API_KEY、PORTALY_CALLBACK_SECRET 都在才開；
//   缺一個所有路由回 503（catalog 與 advisor 只要 D1 就能看）。看課另外要 R2 綁定 MEMBER_FILES（影片放 _course/）。

import { memberConfig, redisClient, currentUser, headersBase } from './member.mjs';
import { verifyCallback, portalyClient, keyMode } from './portaly.mjs';
import * as CATALOG from './course-catalog.mjs';
import { memberTags } from './member-access.mjs';

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...headersBase(), 'Content-Type': 'application/json; charset=utf-8' } });
const ID_RE = /^jyc_[A-Za-z0-9_-]{20,40}$/;
const UNIT_RE = /^[a-z0-9][a-z0-9-]{1,80}$/;
const OFFER_RE = /^((unit|combo):)?[a-z0-9][a-z0-9-]{1,80}$/;
const RECHECK_AFTER = 15_000;
const INTENT_TTL = 35 * 60_000; // 傳送門 session 30 分鐘過期，多留 5 分鐘
const REUSE_WITHIN = 27 * 60_000; // 沿用待付款結帳頁的期限（傳送門 30 分鐘過期，留 3 分鐘給學員付完）
const SESSION_LIFE = 31 * 60_000; // 傳送門付款頁 30 分鐘到期，多 1 分鐘保險
// 傳送門回這些狀態＝確定還沒付（checkout_ready 是付款頁開著還沒送出）。其他沒見過的狀態一律當「可能在付」，不放行（2026-12-06 Fable 審：改白名單）
const UNPAID_ST = new Set(['checkout_ready', 'created', 'pending', 'open', 'expired', 'abandoned']);
// 沒見過的狀態、或傳送門查不到這筆：不靠時間放行（Codex 12-06 審 P1），請學員聯絡江江，江江在後台核實後人工解鎖（做法見 migrations/course/0002_unit_holds.sql 檔尾）
const ASK_JIANG = '這筆付款的狀態需要人工確認，請聯絡江江並附上購買時間，確認後就能再買';
// 解除「學員＋單元」預留：只刪 pending 的鎖，而且只在那筆單已經是失敗／過期／退款時才刪（放進同一個 batch，條件式，不會誤刪付款中的鎖）
const releaseHolds = (db, intentId) => db.prepare(`DELETE FROM unit_holds WHERE intent_id = ? AND state = 'pending'
  AND EXISTS (SELECT 1 FROM purchase_intents WHERE id = ? AND status IN ('failed','expired','refunded'))`).bind(intentId, intentId);
const RECHECK_EXPIRED_SLOW = 10 * 60_000; // 過期超過一小時的單仍可補查（付了錢但通知漏接的救援路徑），只是 10 分鐘才查一次
const PORTALY_CHECKOUT_RE = /^https:\/\/([a-z0-9-]+\.)*portaly\.(ai|cc)\//;
const EV_COMPLETED = 'creator_subscription.checkout.completed';
const EV_REFUNDED = 'creator_subscription.payment.refunded';

const b64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const newIntentId = () => 'jyc_' + b64url(crypto.getRandomValues(new Uint8Array(18)));

export function courseConfig(env) {
  const db = env.COURSE_DB && typeof env.COURSE_DB.prepare === 'function' ? env.COURSE_DB : null;
  const apiKey = String(env.PORTALY_API_KEY || '');
  const mode = keyMode(apiKey);
  return {
    db,
    apiKey, mode,
    callbackSecret: String(env.PORTALY_CALLBACK_SECRET || ''),
    browse: env.COURSE_ENABLED === '1' && !!db,
    // 收通知、補查、退款：有金鑰就要照常處理
    pay: env.COURSE_ENABLED === '1' && !!db && !!mode && !!env.PORTALY_CALLBACK_SECRET,
    // 賣不賣另外看（2027-01-02）：月費跟線上課共用同一把金鑰，正式金鑰要再加 COURSE_SELL_ENABLED="1" 才開賣課；測試金鑰照舊可買
    sell: env.COURSE_ENABLED === '1' && !!db && !!mode && !!env.PORTALY_CALLBACK_SECRET && (mode === 'test' || env.COURSE_SELL_ENABLED === '1'),
  };
}

// ── 目錄工具 ──
export function catalogTools(cat = CATALOG) {
  const units = new Map(cat.UNITS.map(u => [u.id, u]));
  const offers = new Map(cat.OFFERS.map(o => [o.id, o]));
  const sellable = (o, mode) => o && o.status === 'live' && Number.isInteger(o.price) && o.price > 0 && !!(o.portalyPlanId && o.portalyPlanId[mode])
    && o.units.length > 0 && o.units.every(id => units.has(id) && units.get(id).status === 'live');
  return { cat, units, offers, sellable };
}

// ── 權益 ──
export async function ownedUnits(db, sub) {
  if (!sub) return new Set();
  const { results } = await db.prepare("SELECT DISTINCT unit_id FROM entitlements WHERE member_sub = ? AND status = 'active'").bind(sub).all();
  return new Set((results || []).map(r => r.unit_id));
}

// 會員權限（2026-12-09 江江：「應該是原本的那一頁，會員進去是會員權限」）：陪跑、江江直接認證的人掛 course:<topic> 標籤，
// 該主題所有單元都算擁有；買的照舊記在 entitlements。管理員不自動全解鎖（江江還要用買家身分實測結帳；要看課就給自己掛標籤）。
// 標籤來源＝member-access 的 grants.json（撤銷的不算）＋通關密語（到期的不算）；讀不到就當沒有，不多給。
export async function accessOf(env, cfg, user, cat = CATALOG, now = Date.now()) {
  const bought = user ? await ownedUnits(cfg.db, user.sub) : new Set();
  let tags = [];
  if (user) { try { tags = await memberTags(env.MEMBER_FILES, user, now); } catch { tags = []; } }
  // 隱藏（hidden）的單元不給（氖哥 12-09 審：還沒公開或下架的不能因標籤外流）；草稿照給，陪跑學員現在就要看
  const member = new Set(cat.UNITS.filter(u => u.status !== 'hidden' && u.topic && tags.includes('course:' + u.topic)).map(u => u.id));
  return { bought, member, owned: new Set([...bought, ...member]) };
}

export async function myCourses(env, user, cat = CATALOG, now = Date.now()) {
  const cfg = courseConfig(env);
  if (!cfg.browse || !user) return null;
  const { units } = catalogTools(cat);
  const acc = await accessOf(env, cfg, user, cat, now);
  return [...acc.owned].filter(id => units.has(id)).map(id => {
    const u = units.get(id);
    return { unit: id, title: u.title, topic: u.topic, minutes: u.minutes, playable: !!u.video, source: acc.bought.has(id) ? 'bought' : 'member' };
  });
}

// 會員專區「我的課程」（2026-12-05 江江：「他買過什麼課程、有的沒有，在會員資料這邊都看得到」）
// owned＝買過的單元（含之後下架的）；notOwned＝在賣、還沒買的單元，附可買的方案。草稿單元不列。
export async function courseOverview(env, user, cat = CATALOG, now = Date.now()) {
  const cfg = courseConfig(env);
  if (!cfg.browse || !user) return null;
  const { units, offers, sellable } = catalogTools(cat);
  const acc = await accessOf(env, cfg, user, cat, now);
  const owned = acc.owned;
  const mode = cfg.sell ? cfg.mode : '';
  const row = u => ({ unit: u.id, title: u.title, topic: u.topic, minutes: u.minutes, playable: !!u.video, source: acc.bought.has(u.id) ? 'bought' : acc.member.has(u.id) ? 'member' : '' });
  const forSale = [...offers.values()].filter(o => sellable(o, mode));
  return {
    owned: [...owned].filter(id => units.has(id)).map(id => row(units.get(id))),
    notOwned: [...units.values()].filter(u => u.status === 'live' && !owned.has(u.id)).map(u => ({
      ...row(u), offers: forSale.filter(o => o.units.includes(u.id)).map(o => ({ id: o.id, title: o.title, price: o.price })),
    })),
  };
}

// 付款確認後寫入：intent 改 paid、建訂單、發權益、記事件，一次 batch 全成或全不成
// 2026-12-05 氖哥審：退款通知先到時 intent 會先標 refunded，這裡每一步都帶條件，batch 內競態也不會把退款的單開回來
async function grant(db, intent, { sessionId, paymentReference, paidAmount, eventKey, event, now }) {
  const units = JSON.parse(intent.units_json);
  const stmts = [
    db.prepare("UPDATE purchase_intents SET status = 'paid', updated_at = ? WHERE id = ? AND status IN ('pending','expired','failed')").bind(now, intent.id),
    db.prepare(`INSERT OR IGNORE INTO orders (id, intent_id, member_sub, offer_id, session_id, amount, currency, mode, payment_reference, status, paid_at, created_at)
      SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid', ?, ? WHERE EXISTS (SELECT 1 FROM purchase_intents WHERE id = ? AND status = 'paid')`)
      .bind(intent.id, intent.id, intent.member_sub, intent.offer_id, sessionId, Number.isInteger(paidAmount) ? paidAmount : intent.amount, intent.currency, intent.mode, paymentReference || null, now, now, intent.id),
    ...units.map(u => db.prepare(`INSERT OR IGNORE INTO entitlements (member_sub, unit_id, source, status, granted_at)
      SELECT ?, ?, ?, 'active', ? WHERE EXISTS (SELECT 1 FROM orders WHERE id = ? AND status = 'paid')`)
      .bind(intent.member_sub, u, 'order:' + intent.id, now, intent.id)),
    // 預留改 paid（不刪，當第二道鎖）；預留之前被放掉的（晚到的付款），能補就補
    db.prepare("UPDATE unit_holds SET state = 'paid', updated_at = ? WHERE intent_id = ? AND EXISTS (SELECT 1 FROM orders WHERE id = ? AND status = 'paid')").bind(now, intent.id, intent.id),
    ...units.map(u => db.prepare(`INSERT OR IGNORE INTO unit_holds (member_sub, unit_id, intent_id, state, created_at, updated_at)
      SELECT ?, ?, ?, 'paid', ?, ? WHERE EXISTS (SELECT 1 FROM orders WHERE id = ? AND status = 'paid')`).bind(intent.member_sub, u, intent.id, now, now, intent.id)),
  ];
  if (eventKey) stmts.push(db.prepare('INSERT OR REPLACE INTO payment_events (event_key, event, session_id, intent_id, result, received_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(eventKey, event, sessionId, intent.id, 'granted', now));
  await db.batch(stmts);
  await flagDoublePaid(db, intent, units, sessionId, now);
}

// 最後防線：同一張卡被兩筆付款開通、或付款時另一筆單還佔著這張卡，記異常（照樣開課，他付了錢；交江江到傳送門後台退款）
// 用 INSERT OR IGNORE，之後的事件不會蓋掉這筆紀錄
async function flagDoublePaid(db, intent, units, sessionId, now) {
  const paid = await db.prepare("SELECT 1 FROM orders WHERE id = ? AND status = 'paid'").bind(intent.id).first();
  if (!paid) return;
  const ph = units.map(() => '?').join(',');
  const ent = (await db.prepare(`SELECT DISTINCT unit_id FROM entitlements WHERE member_sub = ? AND status = 'active' AND source != ? AND source LIKE 'order:%' AND unit_id IN (${ph})`)
    .bind(intent.member_sub, 'order:' + intent.id, ...units).all())?.results || [];
  const hold = (await db.prepare(`SELECT DISTINCT unit_id FROM unit_holds WHERE member_sub = ? AND intent_id != ? AND unit_id IN (${ph})`)
    .bind(intent.member_sub, intent.id, ...units).all())?.results || [];
  if (!ent.length && !hold.length) return;
  const note = (ent.length ? 'double-paid:' + ent.map(r => r.unit_id).join('+') : '') + (hold.length ? (ent.length ? ';' : '') + 'other-hold:' + hold.map(r => r.unit_id).join('+') : '');
  await db.prepare('INSERT OR IGNORE INTO payment_events (event_key, event, session_id, intent_id, result, received_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind('dup:' + intent.id, 'duplicate', sessionId || null, intent.id, 'anomaly:' + note, now).run();
}

async function logEvent(db, key, event, sessionId, intentId, result, now) {
  await db.prepare('INSERT OR REPLACE INTO payment_events (event_key, event, session_id, intent_id, result, received_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(key, event, sessionId || null, intentId || null, result, now).run();
}

// 核對付款內容跟官網訂單一致；回傳空字串＝一致，否則回原因
function mismatch(intent, p) {
  if (!intent) return 'unknown-order';
  if (typeof p.sessionId !== 'string' || !p.sessionId) return 'session';
  if (intent.session_id && p.sessionId !== intent.session_id) return 'session';
  // 學員可以在傳送門結帳頁自己輸入折扣碼：付款通知裡的 appliedDiscount 也在簽章範圍內，原價要對得上、實付不能比原價高
  const d = p.appliedDiscount;
  const amountOk = Number(p.amount) === intent.amount
    || (d && Number(d.originalAmount) === intent.amount && Number(d.finalAmount) === Number(p.amount) && Number(p.amount) >= 0 && Number(p.amount) < intent.amount);
  if (!amountOk) return 'amount';
  if ((p.currency || 'TWD') !== intent.currency) return 'currency';
  // 文件說 live 可能不帶 mode：有帶才比；沒帶時只有 live 金鑰的單算數（測試單一定要帶 test）
  if (p.mode ? p.mode !== intent.mode : intent.mode !== 'live') return 'mode';
  return '';
}

export async function handleCallback(request, cfg, now) {
  const bodyText = await request.text();
  if (bodyText.length > 32_000) return json({ error: 'too large' }, 413);
  let p;
  try { p = await verifyCallback({ secret: cfg.callbackSecret, headers: request.headers, bodyText, now }); }
  catch { return json({ error: 'invalid signature' }, 401); }
  const db = cfg.db;
  if (p.event === EV_COMPLETED) {
    const key = EV_COMPLETED + ':' + p.sessionId;
    const seen = await db.prepare('SELECT result FROM payment_events WHERE event_key = ?').bind(key).first();
    if (seen && (seen.result === 'granted' || seen.result.startsWith('ignored:'))) return json({ ok: true, duplicate: true });
    const intentId = String(p.merchantOrderNumber || '');
    const intent = ID_RE.test(intentId) ? await db.prepare('SELECT * FROM purchase_intents WHERE id = ?').bind(intentId).first() : null;
    if (p.status && p.status !== 'completed') { await logEvent(db, key, p.event, p.sessionId, intent?.id, 'ignored:status-' + p.status, now); return json({ ok: true }); }
    const bad = mismatch(intent, p);
    if (bad) { await logEvent(db, key, p.event, p.sessionId, intent?.id, 'anomaly:' + bad, now); return json({ ok: true, held: true }); }
    // 已退款的訂單（含退款通知比付款通知先到），晚到或重送的付款通知不能再開課
    const refunded = intent.status === 'refunded' || await db.prepare("SELECT 1 FROM orders WHERE intent_id = ? AND status = 'refunded'").bind(intent.id).first();
    if (refunded) { await logEvent(db, key, p.event, p.sessionId, intent.id, 'ignored:already-refunded', now); return json({ ok: true }); }
    await grant(db, intent, { sessionId: p.sessionId, paymentReference: p.paymentReference, paidAmount: Number(p.amount), eventKey: key, event: p.event, now });
    return json({ ok: true });
  }
  if (p.event === EV_REFUNDED) {
    // 退款通知的欄位文件只保證 orderId；有 merchantOrderNumber 或 sessionId 才對得到官網訂單，對不到就記異常交江江
    // 官方退款欄位：orderId（去重鍵）、subscriptionId（＝結帳 sessionId）、orderMerchantOrderNumber（＝我們的訂單號）
    const sid = String(p.subscriptionId || p.sessionId || '');
    const monRaw = String(p.orderMerchantOrderNumber || p.merchantOrderNumber || '');
    const ref = String(p.orderId || sid || monRaw);
    if (!ref) return json({ ok: true, ignored: true });
    const key = EV_REFUNDED + ':' + ref;
    const seen = await db.prepare('SELECT result FROM payment_events WHERE event_key = ?').bind(key).first();
    if (seen && seen.result === 'revoked') return json({ ok: true, duplicate: true });
    const mon = ID_RE.test(monRaw) ? monRaw : '';
    const intent = (mon && await db.prepare('SELECT * FROM purchase_intents WHERE id = ?').bind(mon).first())
      || (sid && await db.prepare('SELECT * FROM purchase_intents WHERE session_id = ?').bind(sid).first()) || null;
    if (!intent) { await logEvent(db, key, p.event, sid, null, 'anomaly:refund-unmatched', now); return json({ ok: true, held: true }); }
    // 先把 intent 標 refunded（就算付款通知還沒到），之後的付款通知、補查都不會再開課
    await db.batch([
      db.prepare("UPDATE purchase_intents SET status = 'refunded', updated_at = ? WHERE id = ?").bind(now, intent.id),
      db.prepare("UPDATE orders SET status = 'refunded', refunded_at = ? WHERE intent_id = ? AND status != 'refunded'").bind(now, intent.id),
      db.prepare("UPDATE entitlements SET status = 'revoked', revoked_at = ?, note = 'refund' WHERE source = ? AND status = 'active'").bind(now, 'order:' + intent.id),
      db.prepare('DELETE FROM unit_holds WHERE intent_id = ?').bind(intent.id),
      db.prepare('INSERT OR REPLACE INTO payment_events (event_key, event, session_id, intent_id, result, received_at) VALUES (?, ?, ?, ?, ?, ?)')
        .bind(key, p.event, intent.session_id, intent.id, 'revoked', now),
    ]);
    return json({ ok: true });
  }
  return json({ ok: true, ignored: true });
}

// 補查資格：同一筆單 15 秒內只放一個請求去問傳送門（條件式 UPDATE 原子搶，並行請求也只會打一次；失敗也算查過，自然退避）
export async function claimRecheck(db, intent, now) {
  const gap = intent.status === 'expired' && now - intent.created_at > 3600_000 ? RECHECK_EXPIRED_SLOW : RECHECK_AFTER;
  const r = await db.prepare("UPDATE purchase_intents SET updated_at = ? WHERE id = ? AND status IN ('pending','expired') AND updated_at <= ?")
    .bind(now, intent.id, now - gap).run();
  return Number(r?.meta?.changes ?? r?.changes ?? 0) > 0;
}

// 主動向傳送門補查（返回頁、結帳前都用這支）。回傳 intent 最新狀態（讀資料庫的最後結果，不憑呼叫成功與否猜）
// session：呼叫端剛查過就帶進來共用，不再打第二次（Codex 複審：第二次沒經節流，逾時還會讓已付的單卡在 pending）
export async function reconcileIntent(cfg, intent, { fetchImpl, now, session }) {
  if (!intent || !['pending', 'expired'].includes(intent.status) || !intent.session_id) return intent?.status || 'unknown';
  const s = session || await portalyClient({ apiKey: cfg.apiKey, fetchImpl }).getSession(intent.session_id);
  const st = String(s?.status || '');
  const current = async () => (await cfg.db.prepare('SELECT status FROM purchase_intents WHERE id = ?').bind(intent.id).first())?.status || 'unknown';
  if (st === 'completed') {
    const bad = mismatch(intent, { sessionId: String(s.sessionId || intent.session_id), amount: s.amount, currency: s.currency || s.plan?.currency, mode: s.mode || intent.mode, appliedDiscount: s.appliedDiscount });
    if (bad) { await logEvent(cfg.db, 'reconcile:' + intent.session_id, 'reconcile', intent.session_id, intent.id, 'anomaly:' + bad, now); return intent.status; }
    await grant(cfg.db, intent, { sessionId: intent.session_id, paymentReference: s.paymentReference, paidAmount: Number(s.amount), eventKey: 'reconcile:' + intent.session_id, event: 'reconcile', now });
    return current();
  }
  if (st === 'failed') {
    await cfg.db.batch([
      cfg.db.prepare("UPDATE purchase_intents SET status = 'failed', updated_at = ? WHERE id = ? AND status IN ('pending','expired')").bind(now, intent.id),
      releaseHolds(cfg.db, intent.id)]);
    return current();
  }
  // initiated＝學員已送出付款、等銀行回覆：不論多久都不標過期（標了就可能讓他再買一次、付兩次錢），等傳送門給 completed 或 failed
  if (st === 'initiated') return intent.status;
  const age = now - intent.created_at;
  if (intent.status === 'pending' && UNPAID_ST.has(st) && age > INTENT_TTL) {
    await cfg.db.batch([
      cfg.db.prepare("UPDATE purchase_intents SET status = 'expired', updated_at = ? WHERE id = ? AND status = 'pending'").bind(now, intent.id),
      releaseHolds(cfg.db, intent.id)]);
    return current();
  }
  return intent.status;
}

// ── 咪卡選課（規則式） ──
export function advise(topic, answers, owned, cat = CATALOG) {
  // 2026-12-05 按需購買版：題目可帶 when（前一題選到才問）；選項帶 wants（目標技能）、knows（已會）、prefer（同技能多版本時選哪張）
  const spec = cat.ADVISOR[topic];
  if (!spec) return null;
  const vals = k => { const v = answers?.[k]; return Array.isArray(v) ? v.slice(0, 10).map(String) : v == null ? [] : [String(v)]; };
  const asked = q => !q.when || Object.entries(q.when).every(([k, vs]) => vals(k).some(v => vs.includes(v)));
  const picked = [];
  for (const q of spec.questions) {
    if (!asked(q)) continue;
    const vs = vals(q.id);
    if (!vs.length || (!q.multi && vs.length > 1)) return null;
    for (const v of vs) { const o = q.options.find(x => x.value === v); if (!o) return null; picked.push(o); }
  }
  const { units } = catalogTools(cat);
  const wants = new Set(picked.flatMap(o => o.wants || []));
  const knows = new Set(picked.flatMap(o => o.knows || []));
  const prefer = picked.filter(o => o.prefer);
  const topicUnits = cat.UNITS.filter(u => u.topic === topic && u.status !== 'hidden');
  let targets = topicUnits.filter(u => u.skills.some(s => wants.has(s)));
  // 同一個技能有多個版本（02 Gemini／03 ChatGPT），照 prefer 只留一張
  if (prefer.length) targets = targets.filter(u => !targets.some(v => v !== u && v.skills.some(s => u.skills.includes(s))) || prefer.some(o => o.prefer === u.id));
  const need = new Set();
  const add = id => { if (need.has(id) || !units.has(id)) return; need.add(id); (units.get(id).prereq || []).forEach(add); };
  targets.forEach(u => add(u.id));
  const path = topicUnits.filter(u => need.has(u.id)).sort((a, b) => a.level - b.level);
  const why = Object.fromEntries(prefer.filter(o => o.why).map(o => [o.prefer, o.why]));
  const generalWhy = picked.filter(o => o.why && !o.prefer).map(o => o.why);
  const notes = picked.filter(o => o.note).map(o => o.note);
  const item = (u, status, reason) => ({ unit: u.id, no: u.no || '', title: u.title, status, reason, needs: u.needs || '', forSale: u.status === 'live' });
  const out = path.map(u => owned.has(u.id) ? item(u, 'owned', '你已經買過，可以直接看')
    : u.skills.every(s => knows.has(s)) ? item(u, 'skip', '你說已經做到這一步，可以跳過；想複習再買')
      : item(u, 'recommend', why[u.id] || (targets.includes(u) ? '這堂就是你要的' : generalWhy[0] || '這是前一步，先把 LINE 接好')));
  // 建議買的卡剛好等於某個方案（情境組合或單張）就直接推那個方案
  const buy = out.filter(p => p.status === 'recommend').map(p => p.unit).sort();
  const match = buy.length ? cat.OFFERS.find(o => o.units.length === buy.length && [...o.units].sort().every((id, i) => id === buy[i])) : null;
  const offer = match ? { id: match.id, kind: match.kind || 'unit', title: match.title, price: match.price, forSale: match.status === 'live' } : null;
  const tip = !buy.length ? '你要的課都已經有了，直接去「我的課程」看。'
    : out.some(p => p.status === 'skip') ? '已經會的那堂不用買，只買你缺的。' : '照順序看，每堂做完再往下。';
  return { topic, title: spec.title, path: out, offer, tip, notes };
}

// ── 主入口 ──
export async function handleCourse(context, deps = {}) {
  const { request, env } = context;
  const fetchImpl = deps.fetch || fetch;
  const now = deps.now ? deps.now() : Date.now();
  const cat = deps.catalog || CATALOG;
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '');
  const method = request.method;
  const cfg = courseConfig(env);
  // 單篇文章解鎖（cloudflare/article-unlock.mjs）共用這支：換目錄、開關與付款後回到哪一頁
  if (deps.sell !== undefined) cfg.sell = deps.sell;
  const back = deps.returnPath || '/online-course/', okParam = deps.returnParam || 'paid', noParam = deps.returnParam ? deps.returnParam + 'cancel' : 'canceled';
  if (!cfg.browse) return json({ error: '線上課尚未開放' }, 503);
  const tools = catalogTools(cat);

  try {
    if (path === '/member/course/portaly-callback') {
      if (method !== 'POST') return json({ error: 'method not allowed' }, 405);
      if (!cfg.pay) return json({ error: '線上課尚未開賣' }, 503);
      return await handleCallback(request, cfg, now);
    }

    const mcfg = memberConfig(env, url.hostname);
    const user = mcfg.enabled ? await currentUser(request, redisClient(mcfg, fetchImpl)) : null;

    const tips = cat.TIPS || [];
    const canReadTips = async topic => {
      if (!user) return false;
      const { owned } = await accessOf(env, cfg, user, cat, now);
      return [...owned].some(id => tools.units.get(id)?.topic === topic);
    };
    if (path === '/member/course/tips' && method === 'GET') {
      const topic = url.searchParams.get('topic');
      const rows = tips.filter(tip => tip.topic === topic).sort((a, b) => b.date.localeCompare(a.date));
      const unlocked = rows.length > 0 && await canReadTips(topic);
      return json({ tips: rows.map(({ id, date, title }) => ({ id, date, title, unlocked })) });
    }

    if (path === '/member/course/catalog' && method === 'GET') {
      // 按需購買版：列出主題下所有卡與方案（草稿也列，標 forSale:false＋價格暫定），讓學員先看懂架構；能不能買只看 sellable
      const topic = url.searchParams.get('topic') || '';
      const acc = await accessOf(env, cfg, user, cat, now);
      const owned = acc.owned;
      const inTopic = id => !topic || tools.units.get(id)?.topic === topic;
      const units = cat.UNITS.filter(u => u.status !== 'hidden' && inTopic(u.id)).map(u => ({ id: u.id, no: u.no || '', title: u.title,
        outcome: u.outcome || '', check: u.check || '', needs: u.needs || '', format: u.format || '', minutes: u.minutes || 0, prereq: u.prereq || [], owned: owned.has(u.id), member: acc.member.has(u.id), live: u.status === 'live' }));
      const offers = cat.OFFERS.filter(o => o.status !== 'hidden' && o.units.some(inTopic))
        .map(o => ({ id: o.id, kind: o.kind || 'unit', listed: o.listed !== false, title: o.title, scenario: o.scenario || '', price: o.price, forSale: cfg.sell && tools.sellable(o, cfg.mode),
          units: o.units.map(id => ({ id, no: tools.units.get(id).no || '', title: tools.units.get(id).title, owned: owned.has(id) })),
          ownedAll: o.units.every(id => owned.has(id)) }));
      const future = (cat.FUTURE || []).filter(f => !f.hide).map(f => ({ id: f.id, title: f.title, outcome: f.outcome }));
      const names = new Map([...tools.units.values()].map(u => [u.id, u.title]).concat((cat.FUTURE || []).map(f => [f.id, f.title])));
      const cross = (cat.CROSS_EXAMPLES || []).map(x => ({ title: x.title, note: x.note || '',
        cards: x.cards.map(id => ({ id, title: names.get(id) || id, ready: tools.units.has(id) })) }));
      return json({ loggedIn: !!user, member: units.some(u => u.member), units, offers, future, cross, terms: cat.TERMS_VERSION });
    }

    if (path === '/member/course/advisor') {
      const topic = method === 'GET' ? url.searchParams.get('topic') : null;
      if (method === 'GET') {
        const spec = cat.ADVISOR[topic];
        if (!spec) return json({ error: 'unknown topic' }, 404);
        return json({ topic, title: spec.title, questions: spec.questions.map(q => ({ id: q.id, text: q.text, multi: !!q.multi, when: q.when || null, options: q.options.map(o => ({ value: o.value, label: o.label })) })) });
      }
      if (method !== 'POST') return json({ error: 'method not allowed' }, 405);
      const body = await readJson(request);
      const owned = (await accessOf(env, cfg, user, cat, now)).owned;
      const r = advise(String(body.topic || ''), body.answers || {}, owned, cat);
      if (!r) return json({ error: '題目還沒選完' }, 400);
      return json({ ...r, loggedIn: !!user });
    }

    // 交給 AI 的私人連結：AI 不帶登入，憑連結讀（所以放在登入關卡前面）
    const am = url.pathname.match(/^\/member\/course\/agent\/(jya_[A-Za-z0-9_-]{30,40})(\/.*)?$/);
    if (am && method !== 'GET' && method !== 'HEAD') return json({ error: 'method not allowed' }, 405);
    if (am) {
      const [, token, restRaw] = am;
      const rest = restRaw || '';
      if (rest.includes('..') || rest.includes('//')) return json({ error: 'not found' }, 404);
      if (!mcfg.enabled) return json({ error: '會員功能暫停中' }, 503);
      const redis = redisClient(mcfg, fetchImpl);
      const th = await sha256hex(token);
      const [raw] = await redis(['GET', 'course:agent:' + th]);
      const rec = raw ? JSON.parse(raw) : null;
      const [cur] = rec && rec.sub ? await redis(['GET', 'course:agentptr:' + rec.sub + ':' + rec.topic]) : [null];
      if (!rec || !rec.sub || !(rec.exp > now) || cur !== th) return text('這個連結已經失效或過期。請學員登入 jiangyude.com/online-course/ 在「我的課程」重新按「交給 AI」產生新連結。\n', 410);
      const [uraw] = await redis(['GET', 'member:user:' + rec.sub]);
      if (!uraw) return text('找不到這位學員的會員資料，請學員重新登入官網後再產生連結。\n', 410);
      const owner = JSON.parse(uraw);
      const acc = await accessOf(env, cfg, { ...owner, sub: rec.sub }, cat, now);
      const mine = agentUnits(tools, acc.owned, rec.topic);
      if (!mine.length) return text('這位學員目前沒有這個主題的觀看權。\n', 403);
      const base = url.origin + '/member/course/agent/' + token;
      if (rest === '' || rest === '/' || rest === '/index.md') return text(agentIndex(mine, base, url.origin, rec.exp), 200, 'text/markdown; charset=utf-8');
      const fm = rest.match(/^\/(guide|kit|deck)\/([a-z0-9][a-z0-9-]{1,80})(\.md|\.zip)?(\/[A-Za-z0-9._\/-]*)?$/);
      if (!fm) return json({ error: 'not found' }, 404);
      const [, kind, unit, ext, deckRest] = fm;
      const u = mine.find(x => x.id === unit);
      if (!u) return json({ error: '還沒有這個單元的觀看權' }, 403);
      if (!env.MEMBER_FILES) return json({ error: '檔案服務尚未設定' }, 503);
      const pre = '_course/' + u.topic + '/';
      let key;
      if (kind === 'guide' && ext === '.md' && !deckRest) key = pre + 'agent/' + unit + '.md';
      else if (kind === 'kit' && ext === '.zip' && !deckRest) key = pre + 'kit/' + unit + '.zip';
      else if (kind === 'deck' && !ext) {
        if (!deckRest) return new Response(null, { status: 301, headers: { Location: base + '/deck/' + unit + '/', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
        key = pre + 'deck/' + unit + (deckRest === '/' ? '/index.html' : deckRest);
      } else return json({ error: 'not found' }, 404);
      return await serveR2(env.MEMBER_FILES, key, kind === 'kit' ? unit + '.zip' : '', kind === 'deck');
    }

    if (!user) return json({ error: '請先登入', login: '/member/login?return=' + encodeURIComponent('/members/') }, 401);

    if (method === 'GET' && (path === '/member/course/tip' || path === '/member/course/tip-img')) {
      const tip = tips.find(tip => tip.id === url.searchParams.get('id'));
      if (!tip) return json({ error: 'not found' }, 404);
      if (!await canReadTips(tip.topic)) return json({ error: '還沒有這個主題的課程權益' }, 403);
      if (!env.MEMBER_FILES) return json({ error: '檔案服務尚未設定' }, 503);
      const { id, date, title } = tip;
      const image = path === '/member/course/tip-img';
      const obj = await env.MEMBER_FILES.get('_course/' + tip.topic + '/tips/' + id + (image ? '.png' : '.json'));
      if (!obj) return json({ error: '還在準備中' }, 404);
      if (image) return new Response(obj.body, { headers: { ...headersBase(), 'Content-Type': 'image/png' } });
      let content;
      try { content = JSON.parse(await obj.text()); } catch { return json({ error: '內容格式有誤，請稍後再試' }, 500); }
      return json({ ...content, id, date, title, image: '/member/course/tip-img?id=' + id });
    }

    // 付了錢但通知漏接、返回頁又沒查成的人：打開「我的課程」時，把一天內還沒結果的單補查一次（每筆照 claimRecheck 節流）
    if (path === '/member/course/my' && method === 'GET' && cfg.pay) {
      const open = (await cfg.db.prepare("SELECT * FROM purchase_intents WHERE member_sub = ? AND mode = ? AND status IN ('pending','expired') AND session_id IS NOT NULL AND created_at BETWEEN ? AND ? ORDER BY created_at DESC LIMIT 3")
        .bind(user.sub, cfg.mode, now - 24 * 3600_000, now - 60_000).all())?.results || [];
      for (const it of open) if (await claimRecheck(cfg.db, it, now)) await reconcileIntent(cfg, it, { fetchImpl, now }).catch(() => {});
    }
    if (path === '/member/course/my' && method === 'GET') return json({ courses: await myCourses(env, user, cat, now) });

    if (path === '/member/course/checkout') {
      if (method !== 'POST') return json({ error: 'method not allowed' }, 405);
      if (!cfg.sell) return json({ error: '線上課尚未開賣' }, 503);
      const guard = writeGuard(request, url);
      if (guard) return json({ error: 'forbidden' }, 403);
      const body = await readJson(request);
      const offerId = String(body.offerId || '');
      if (!OFFER_RE.test(offerId)) return json({ error: 'bad offer' }, 400);
      const offer = tools.offers.get(offerId);
      if (!tools.sellable(offer, cfg.mode)) return json({ error: '這個方案尚未開賣' }, 404);
      if (body.agree !== true) return json({ error: '請先閱讀並同意購買說明' }, 400);
      const acc = await accessOf(env, cfg, user, cat, now);
      const owned = acc.owned;
      const viaMember = offer.units.filter(id => acc.member.has(id));
      if (viaMember.length) return json({ error: '你已有會員權限，「' + viaMember.map(id => tools.units.get(id).title).join('、') + '」可以直接看，不用再買', owned: viaMember, member: true }, 409);
      if (offer.units.every(id => owned.has(id))) return json({ error: '你已經擁有這個方案的全部單元', owned: true }, 409);
      // 組合裡有已經買過的卡，就不讓買組合（避免重複付費），請改買剩下的單張
      const have = offer.units.filter(id => owned.has(id));
      if (have.length) return json({ error: '你已經有「' + have.map(id => tools.units.get(id).title).join('、') + '」，改買剩下的單堂就好', owned: have }, 409);
      // 2026-12-06 防重複付費（Fable＋氖哥研究）：「學員＋單元」預留表當鎖。
      // 先查這些卡上擋路的舊單，逐筆向傳送門確認；確定沒付、也不會再付才解鎖。查詢只為給友善訊息，真正的保證是下面 batch 的主鍵。
      const ph = offer.units.map(() => '?').join(',');
      const held = (await cfg.db.prepare(`SELECT h.unit_id AS hold_unit, h.state AS hold_state, i.* FROM unit_holds h JOIN purchase_intents i ON i.id = h.intent_id
        WHERE h.member_sub = ? AND h.unit_id IN (${ph})`).bind(user.sub, ...offer.units).all())?.results || [];
      const setSt = (id, st, extra = '') => cfg.db.prepare(`UPDATE purchase_intents SET status = ?, updated_at = ? WHERE id = ? AND status IN ('pending','expired')${extra}`).bind(st, now, id);
      const UNPAID_MSG = '你有一筆還沒付完的訂單包含同一堂課。先把那筆付完，或等它過期（約 30 分鐘）再買，避免重複付款';
      const settleOld = async old => {
        const age = now - old.created_at;
        const same = old.offer_id === offer.id;
        if (old.hold_state === 'paid' || old.status === 'paid') return json({ error: '你已經買過「' + (tools.units.get(old.hold_unit)?.title || old.hold_unit) + '」了，到「我的課程」直接看', owned: [old.hold_unit] }, 409);
        if (!['pending', 'expired'].includes(old.status)) { // 失敗、退款留下的殘鎖
          await cfg.db.prepare("DELETE FROM unit_holds WHERE intent_id = ? AND state = 'pending'").bind(old.id).run(); return null;
        }
        // 同人同方案 27 分鐘內已有待付款，就沿用那筆結帳網址，避免開兩張單重複扣款
        if (same && old.status === 'pending' && old.checkout_url && age < REUSE_WITHIN) return json({ intent: old.id, checkoutUrl: old.checkout_url, reused: true });
        if (!old.session_id) { // 付款頁沒開成，網址沒交給學員，付不了
          if (age < 60_000) return json({ error: '付款頁正在建立，請過幾秒再按一次' }, 409);
          await cfg.db.batch([setSt(old.id, 'failed', ' AND session_id IS NULL'), releaseHolds(cfg.db, old.id)]); return null;
        }
        const busy = () => age < SESSION_LIFE
          ? json(same ? { error: '上一張付款頁快到期了，請等一兩分鐘再按購買', intent: old.id } : { error: UNPAID_MSG, intent: old.id, checkoutUrl: old.checkout_url || undefined }, 409)
          : json({ error: '正在確認上一筆付款，請過幾秒再按一次', intent: old.id }, 409);
        if (!await claimRecheck(cfg.db, old, now)) return busy();
        let sess;
        try { sess = await portalyClient({ apiKey: cfg.apiKey, fetchImpl }).getSession(old.session_id); }
        catch { return json({ error: age < SESSION_LIFE + 10 * 60_000 ? '暫時確認不了上一筆付款，請稍後再試' : ASK_JIANG, intent: old.id }, 503); }
        const st = String(sess?.status || '');
        if (st === 'completed') {
          const r = await reconcileIntent(cfg, old, { fetchImpl, now, session: sess });
          return json({ error: r === 'paid' ? '上一筆已經付款成功，課程已開通' : '上一筆付款正在確認中，請稍後再看', intent: old.id }, 409);
        }
        if (st === 'initiated') return json({ error: '上一筆付款還在處理中（銀行確認中），請稍後再看，不要重複付款', intent: old.id }, 409);
        if (st === 'failed') { await cfg.db.batch([setSt(old.id, 'failed'), releaseHolds(cfg.db, old.id)]); return null; }
        if (age < SESSION_LIFE) return busy();
        if (UNPAID_ST.has(st)) { await cfg.db.batch([setSt(old.id, 'expired'), releaseHolds(cfg.db, old.id)]); return null; }
        return json({ error: ASK_JIANG, intent: old.id }, 409);
      };
      // Codex 12-06 複審：套 0002 前就存在、同一張卡重疊的舊待付款單，回填時只有第一筆拿得到鎖；沒有鎖的待付款單也當擋路的單處理
      // Codex 終審：只拿到部分卡鎖的舊組合單也要算，所以這位學員所有待付款單都比對 units_json，不看有沒有鎖
      const seen = new Set(held.map(r => r.id));
      const legacy = (await cfg.db.prepare("SELECT * FROM purchase_intents WHERE member_sub = ? AND status = 'pending'").bind(user.sub).all())?.results || [];
      for (const r of legacy) {
        if (seen.has(r.id)) continue;
        let us = []; try { us = JSON.parse(r.units_json); } catch {}
        const hit = us.find(id => offer.units.includes(id));
        if (hit) held.push({ ...r, hold_unit: hit, hold_state: 'pending' });
      }
      for (const old of new Map(held.map(r => [r.id, r])).values()) {
        const r = await settleOld(old);
        if (r) return r;
      }
      const client = portalyClient({ apiKey: cfg.apiKey, fetchImpl });
      // 傳送門方案要是「單次付款、上架中、新台幣、價格跟官網目錄一樣」才賣，避免誤填月繳方案變成每月扣款
      let plan;
      try { plan = await client.getPlan(offer.portalyPlanId[cfg.mode]); } catch { return json({ error: '付款頁暫時開不起來，請稍後再試' }, 502); }
      if (!plan || plan.billingPeriod !== 'one-time' || plan.status !== 'active' || Number(plan.amount) !== offer.price || (plan.currency || 'TWD') !== 'TWD') {
        return json({ error: '這個方案的付款設定還沒對好，暫時不能購買' }, 503);
      }
      const id = newIntentId();
      // 建單＋鎖卡放同一個 batch（D1 的 batch 是一個交易）：兩個並發請求搶同一張卡，只有一個整批成功，另一個撞主鍵整批回滾
      try {
        await cfg.db.batch([
          cfg.db.prepare(`INSERT INTO purchase_intents (id, member_sub, offer_id, offer_version, amount, currency, units_json, terms_version, agreed_at, mode, status, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, 'TWD', ?, ?, ?, ?, 'pending', ?, ?)`).bind(id, user.sub, offer.id, offer.version, offer.price, JSON.stringify(offer.units), cat.TERMS_VERSION, now, cfg.mode, now, now),
          ...offer.units.map(u => cfg.db.prepare("INSERT INTO unit_holds (member_sub, unit_id, intent_id, state, created_at, updated_at) VALUES (?, ?, ?, 'pending', ?, ?)").bind(user.sub, u, id, now, now)),
        ]);
      } catch (e) {
        if (/UNIQUE|PRIMARY KEY|constraint/i.test(String(e && e.message))) return json({ error: '你有另一筆購買正在處理同一堂課，請過幾秒再按一次，避免重複付款' }, 409);
        throw e;
      }
      let s;
      try {
        s = await client.createSession({
          planId: offer.portalyPlanId[cfg.mode],
          successRedirectUrl: `${url.origin}${back}?${okParam}=${id}`,
          cancelRedirectUrl: `${url.origin}${back}?${noParam}=${id}`,
          callbackUrl: `${url.origin}/member/course/portaly-callback`,
          merchantOrderNumber: id,
          metadata: { tracking: JSON.stringify({ i: id }) },
        });
      } catch {
        await cfg.db.batch([setSt(id, 'failed'), releaseHolds(cfg.db, id)]);
        return json({ error: '付款頁暫時開不起來，請稍後再試' }, 502);
      }
      // 沒帶折扣碼開單，傳送門回的金額一定要等於目錄價，不然先收錯錢（Codex 審 #3）
      if (!s || !s.sessionId || !PORTALY_CHECKOUT_RE.test(String(s.checkoutUrl || '')) || Number(s.amount) !== offer.price) {
        await cfg.db.batch([setSt(id, 'failed'), releaseHolds(cfg.db, id)]);
        return json({ error: '付款頁暫時開不起來，請稍後再試' }, 502);
      }
      // 寫回付款頁要「這筆還是待付款、還沒寫過」才算數（Codex 12-06 審 P1）：寫回太慢、這筆已被別的請求判失敗放鎖時，
      // 不把網址交給學員（交了就可能兩張都付）。傳送門那張沒人拿到網址，付不了，自然過期。
      const w = await cfg.db.prepare("UPDATE purchase_intents SET session_id = ?, checkout_url = ?, updated_at = ? WHERE id = ? AND status = 'pending' AND session_id IS NULL")
        .bind(String(s.sessionId), String(s.checkoutUrl), now, id).run();
      if (Number(w?.meta?.changes ?? w?.changes ?? 0) !== 1) return json({ error: '付款頁建立太久，這次先取消了，請再按一次購買' }, 409);
      return json({ intent: id, checkoutUrl: s.checkoutUrl });
    }

    if (path === '/member/course/status' && method === 'GET') {
      const id = url.searchParams.get('id') || '';
      if (!ID_RE.test(id)) return json({ error: 'bad id' }, 400);
      const intent = await cfg.db.prepare('SELECT * FROM purchase_intents WHERE id = ? AND member_sub = ?').bind(id, user.sub).first();
      if (!intent) return json({ error: 'not found' }, 404);
      let status = intent.status;
      // 待付款、或過期但 24 小時內的單，都會向傳送門補查（晚回來的人付了錢也拿得到課）
      if ((status === 'pending' || status === 'expired') && cfg.pay && now - intent.updated_at >= RECHECK_AFTER && await claimRecheck(cfg.db, intent, now)) {
        status = await reconcileIntent(cfg, intent, { fetchImpl, now }).catch(() => status);
      }
      const units = status === 'paid' ? JSON.parse(intent.units_json) : [];
      return json({ status, units });
    }

    if ((path === '/member/course/play' || path === '/member/course/video') && method === 'GET') {
      const unit = url.searchParams.get('unit') || '';
      if (!UNIT_RE.test(unit) || !tools.units.has(unit)) return json({ error: 'not found' }, 404);
      const owned = (await accessOf(env, cfg, user, cat, now)).owned;
      if (!owned.has(unit)) return json({ error: '還沒有這個單元的觀看權' }, 403);
      const u = tools.units.get(unit);
      if (!u.video || !String(u.video).startsWith('_course/')) return json({ error: '影片還在準備中' }, 404);
      if (!env.MEMBER_FILES) return json({ error: '影片服務尚未設定' }, 503);
      if (path === '/member/course/play') return json({ src: '/member/course/video?unit=' + encodeURIComponent(unit) });
      return await streamVideo(env.MEMBER_FILES, u.video, request);
    }

    // ── 交給 AI（2026-12-16 江江：「Vicky 只要登錄 Google…它的 Codex 就可以讀這一頁，然後把它的所有東西都裝好」）──
    // 登入的學員按一下，產生一年有效的私人連結（12-16 由 7 天改），貼給自己的 AI（Codex、Claude Code、Gemini）就能讀說明、下載技能包、看簡報。
    // 學員不用管鑰匙（12-09 江江否決發 agent 鑰匙）；連結只綁「這個人＋這個主題」，每次讀都重算權限（退費、撤標籤立刻失效）；
    // 重產一次舊的就作廢。Redis 只存連結的雜湊，原文不落地。影片 AI 看不到，操作說明就是影片的文字版。
    if (path === '/member/course/agent-link' && method === 'POST') {
      if (writeGuard(request, url)) return json({ error: 'forbidden' }, 403);
      if (!user) return json({ error: '請先登入' }, 401);
      const body = await readJson(request);
      const topic = String(body.topic || '');
      if (!TOPIC_RE.test(topic)) return json({ error: 'bad topic' }, 400);
      const acc = await accessOf(env, cfg, user, cat, now);
      if (!agentUnits(tools, acc.owned, topic).length) return json({ error: '你還沒有這個主題的課' }, 403);
      const redis = redisClient(mcfg, fetchImpl);
      const token = 'jya_' + b64url(crypto.getRandomValues(new Uint8Array(24)));
      const h = await sha256hex(token);
      const exp = now + AGENT_TTL * 1000;
      const ptr = 'course:agentptr:' + user.sub + ':' + topic;
      const [old] = await redis(['GET', ptr]);
      const cmds = [];
      if (old) cmds.push(['DEL', 'course:agent:' + old]);
      cmds.push(['SET', 'course:agent:' + h, JSON.stringify({ sub: user.sub, topic, exp }), 'EX', AGENT_TTL], ['SET', ptr, h, 'EX', AGENT_TTL]);
      await redis(...cmds);
      return json({ url: url.origin + '/member/course/agent/' + token + '/', expiresAt: exp });
    }

    // 2026-12-13 江江「简报现在立刻就可以补上…请你把技能包都补上…你先放 R2 空间看看」：
    // 買了該單元才看得到的網頁簡報（含圖）與提示詞技能包 zip，檔案放 R2 _course/<topic>/deck/<unit>/、_course/<topic>/kit/<unit>.zip。
    const dm = url.pathname.match(/^\/member\/course\/(deck|kit)\/([a-z0-9][a-z0-9-]{1,80})(\/[A-Za-z0-9._\/-]*)?$/);
    if (dm && method === 'GET') {
      const [, kind, unit, restRaw] = dm;
      if (!tools.units.has(unit)) return json({ error: 'not found' }, 404);
      const rest = restRaw || '';
      if (rest.includes('..') || rest.includes('//')) return json({ error: 'not found' }, 404);
      const owned = (await accessOf(env, cfg, user, cat, now)).owned;
      if (!owned.has(unit)) return json({ error: '還沒有這個單元的觀看權' }, 403);
      if (!env.MEMBER_FILES) return json({ error: '檔案服務尚未設定' }, 503);
      const u = tools.units.get(unit);
      const base = '_course/' + u.topic + '/';
      if (kind === 'deck' && rest === '') return new Response(null, { status: 301, headers: { Location: '/member/course/deck/' + unit + '/', 'Cache-Control': 'no-store' } });
      const key = kind === 'kit' ? base + 'kit/' + unit + '.zip' : base + 'deck/' + unit + (rest === '/' ? '/index.html' : rest);
      const obj = await env.MEMBER_FILES.get(key);
      if (!obj) return json({ error: '檔案還在準備中' }, 404);
      const ext = (key.split('.').pop() || '').toLowerCase();
      const type = { html: 'text/html; charset=utf-8', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', zip: 'application/zip', css: 'text/css', js: 'text/javascript' }[ext] || 'application/octet-stream';
      const h = new Headers({ 'Content-Type': type, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex' });
      if (kind === 'kit') h.set('Content-Disposition', "attachment; filename=\"" + unit + ".zip\"");
      return new Response(obj.body, { status: 200, headers: h });
    }

    return json({ error: 'not found' }, 404);
  } catch (e) {
    if (e instanceof RangeError || e instanceof SyntaxError) return json({ error: 'bad request' }, 400);
    return json({ error: 'service temporarily unavailable' }, 503);
  }
}

// R2 影片串流：支援 Range（拖拉進度），不給快取、不給下載檔名
async function streamVideo(bucket, key, request) {
  const hasRange = request.headers.has('range');
  const obj = await bucket.get(key, hasRange ? { range: request.headers } : undefined);
  if (!obj) return json({ error: '影片還在準備中' }, 404);
  const h = new Headers({ 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff', 'Content-Disposition': 'inline' });
  const size = obj.size;
  if (hasRange && obj.range) {
    const r = obj.range;
    const offset = 'suffix' in r ? size - r.suffix : (r.offset || 0);
    const length = 'suffix' in r ? r.suffix : (r.length ?? size - offset);
    h.set('Content-Range', `bytes ${offset}-${offset + length - 1}/${size}`);
    h.set('Content-Length', String(length));
    return new Response(obj.body, { status: 206, headers: h });
  }
  h.set('Content-Length', String(size));
  return new Response(obj.body, { status: 200, headers: h });
}

// ── 交給 AI 的工具 ──
const TOPIC_RE = /^[a-z0-9][a-z0-9-]{0,40}$/;
// 2026-12-16 江江：「能不能更聰明一點…直接設一年就好了」。改一年；權限每次讀都重算，會員到期或撤銷照樣立刻失效
export const AGENT_TTL = 365 * 24 * 3600; // 秒；一年
const AGENT_TOPIC_NAME = { 'line-ai': 'LINE 接 AI 應用' };
const text = (body, status = 200, type = 'text/plain; charset=utf-8') =>
  new Response(body, { status, headers: { ...headersBase(), 'Content-Type': type, 'Referrer-Policy': 'no-referrer' } });
async function sha256hex(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}
// 學員在這個主題擁有、而且沒隱藏的單元，照課號排
export function agentUnits(tools, owned, topic) {
  return [...owned].map(id => tools.units.get(id)).filter(u => u && u.topic === topic && u.status !== 'hidden')
    .sort((a, b) => String(a.no).localeCompare(String(b.no)));
}
// 給 AI 讀的總說明（markdown）。不放學員姓名、Email。
export function agentIndex(units, base, origin, exp) {
  const topic = units[0].topic;
  const name = AGENT_TOPIC_NAME[topic] || topic;
  const until = new Date(exp + 8 * 3600_000).toISOString().slice(0, 16).replace('T', ' ');
  const L = [];
  L.push('# ' + name + '｜給 AI 的課程包', '');
  L.push('這是江江教練官網（' + origin + '）線上課「' + name + '」的學員私人連結，給學員自己的 AI 代理（Codex、Claude Code、Gemini 等）讀。');
  L.push('連結到 ' + until + '（台灣時間）失效。這是學員本人的權限，請不要轉給別人或貼到公開的地方。', '');
  L.push('## 給 AI：請這樣做', '');
  L.push('1. 先把下面每一堂的「操作說明」全部讀完，再開始動手。影片你看不到，操作說明就是影片內容的文字版。');
  L.push('2. 下載每一堂的技能包（zip，裡面是 SKILL.md 與提示詞原文），解壓到你的技能資料夾：Codex 放 `~/.codex/skills/`，Claude Code 放 `~/.claude/skills/`，其他 AI 放目前的工作資料夾。');
  L.push('3. 照課號順序做；每堂的「先完成」寫了前置課，前置課不在這份清單裡的，代表學員沒有那堂，先問學員是否已經做好。' + (units.filter(u => (u.skills || []).includes('secretary')).length > 1 ? '02（Gemini 版）和 03（ChatGPT 版）是同一個小秘書，先問學員用哪個 AI，只做其中一個。' : ''));
  L.push('4. 登入、輸入密碼、複製權杖或金鑰、按授權同意、付款，一律請學員本人在自己的畫面上做。你不要索取帳密，也不要把權杖寫進對話、程式碼或檔案。');
  L.push('5. 每做完一步，照操作說明的「驗收」確認成功再往下。畫面跟說明不一樣時，以學員畫面為準，請學員截圖給你看。');
  L.push('6. 你的沙盒如果擋了網路下載或寫入技能資料夾，請學員放行，或改解壓到目前的工作資料夾。');
  L.push('7. 網頁簡報可以給學員對照畫面；學員想看影片，請他登入 ' + origin + '/online-course/ 的「我的課程」。', '');
  L.push('一次下載全部技能包（macOS／Linux，Codex 用；已經有同名技能資料夾的不會覆蓋，要更新先問學員）：', '', '```bash', 'mkdir -p ~/.codex/skills && T=$(mktemp -d)');
  for (const u of units) L.push('curl -fsSL "' + base + '/kit/' + u.id + '.zip" -o "$T/' + u.id + '.zip" && unzip -nq "$T/' + u.id + '.zip" -d ~/.codex/skills');
  L.push('```', '', 'Windows 用 PowerShell 的 `Invoke-WebRequest` 下載、`Expand-Archive` 解壓，做法相同。', '');
  L.push('## 課程清單（這位學員有的 ' + units.length + ' 堂）', '');
  for (const u of units) {
    L.push('### ' + (u.no ? u.no + ' ' : '') + u.title, '');
    if (u.outcome) L.push('- 這堂做完：' + u.outcome);
    if (u.needs) L.push('- 需要：' + u.needs);
    if (u.prereq && u.prereq.length) L.push('- 先完成：' + u.prereq.map(p => { const x = units.find(y => y.id === p); return x ? (x.no || '') + ' ' + x.title : p + '（學員沒有這堂，先問他是否已完成）'; }).join('、'));
    L.push('- 操作說明（先讀）：' + base + '/guide/' + u.id + '.md');
    L.push('- 技能包：' + base + '/kit/' + u.id + '.zip');
    L.push('- 網頁簡報（給學員對照畫面）：' + base + '/deck/' + u.id + '/', '');
  }
  return L.join('\n') + '\n';
}
const FILE_TYPES = { html: 'text/html; charset=utf-8', md: 'text/markdown; charset=utf-8', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', zip: 'application/zip', css: 'text/css', js: 'text/javascript' };
async function serveR2(bucket, key, downloadName, sandbox = false) {
  const obj = await bucket.get(key);
  if (!obj) return json({ error: '檔案還在準備中' }, 404);
  const ext = (key.split('.').pop() || '').toLowerCase();
  const h = new Headers({ 'Content-Type': FILE_TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer' });
  if (downloadName) h.set('Content-Disposition', 'attachment; filename="' + downloadName + '"');
  if (sandbox && /^(html|svg)$/.test(ext)) h.set('Content-Security-Policy', 'sandbox allow-scripts allow-popups');
  return new Response(obj.body, { status: 200, headers: h });
}

async function readJson(request, max = 4096) {
  const text = await request.text();
  if (text.length > max) throw new RangeError('too large');
  return text ? JSON.parse(text) : {};
}

function writeGuard(request, url) {
  if (request.headers.get('Origin') !== url.origin) return 'origin';
  if (request.headers.get('X-JY-Member') !== '1') return 'header';
  return '';
}
