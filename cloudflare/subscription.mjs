// 付費會員付款：月費 250，每月自動續訂，隨時可以取消（2026-12-21 立）｜Cloudflare Pages Functions
// 江江 2026-12-21：「只賣月費 250」（沒有年繳）
//
// 路由：
//   GET  /member/sub/my        → 會員狀態、到期日、能不能買
//   POST /member/sub/checkout {agree:true} → 開傳送門付款頁
//   GET  /member/sub/status?id=<付款號>    → 付款返回頁查結果；還在等就主動向傳送門補查
//   POST /member/sub/cancel    → 停止下個月扣款，已付的這期看到期滿
//   POST /member/sub/resume    → 反悔，恢復續訂（這期結束前才行）
//   POST /member/sub/callback  → 傳送門通知（驗章）
//
// 權限只看「付款涵蓋到何時」，時間到自然沒有；續扣通知漏接時，到期會主動向傳送門查一次再決定。
// 多來源：付費會員標籤也可能來自陪跑、人工開通、通關密語，那些存在別處，這支只管「自己付款」這一份，退款或到期不會動到其他來源。
// 開關：MEMBER_SUB_ENABLED="1" 加上方案編號 PORTALY_PLAN_MONTHLY 才賣；關掉後通知、停訂、既有會員權限照常。

import { memberConfig, redisClient, currentUser, headersBase } from './member.mjs';
import { verifyCallback, portalyClient, keyMode } from './portaly.mjs';

export const PLAN = { price: 250, period: 'monthly' };
export const TERMS_VERSION = '2027-01-02-monthly250-refund7';
// 江江已定（2026-12-30、2027-01-02）。退費：第一次付款後 7 天內可全額退，之後取消看到期滿、不退當月；退費由江江在傳送門後台按
export const POLICY = {
  graceDays: 3,            // 扣款失敗後寬限幾天（傳送門會再試，總共三次）；0＝不寬限
  cancelKeepsPeriod: true, // 停訂後：true＝用到已付的這期期滿；false＝馬上收回
  refundRevokesNow: true,  // 退款後：true＝馬上收回；false＝用到原本期滿
};
const DAY = 86400_000;
const SESSION_LIFE = 31 * 60_000;   // 付款頁 30 分鐘到期，多 1 分鐘保險
const REUSE_WITHIN = 27 * 60_000;
const SYNC_GAP = 10 * 60_000;       // 進官網時主動查傳送門的最短間隔
const RECHECK_GAP = 15_000;
const ID_RE = /^jym_[A-Za-z0-9_-]{20,40}$/;
const CHECKOUT_RE = /^https:\/\/([a-z0-9-]+\.)*portaly\.(ai|cc)\//;
const UNPAID_ST = new Set(['checkout_ready', 'created', 'pending', 'open']);
const EV = 'creator_subscription.';

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...headersBase(), 'Content-Type': 'application/json; charset=utf-8' } });
const newId = () => 'jym_' + btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18)))).replace(/\+/g, '-').replace(/\//g, '_');
const ms = v => { const n = Date.parse(String(v || '')); return Number.isFinite(n) ? n : 0; };
const changes = r => Number(r?.meta?.changes ?? r?.changes ?? 0);

// 加 n 個月；1/31 加一個月是 2/28，不會跳到三月
export function addMonths(t, n) {
  const d = new Date(t), day = d.getUTCDate();
  d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n);
  d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
  return d.getTime();
}

export function subConfig(env) {
  const db = env.COURSE_DB && typeof env.COURSE_DB.prepare === 'function' ? env.COURSE_DB : null;
  const apiKey = String(env.PORTALY_API_KEY || '');
  const callbackSecret = String(env.PORTALY_CALLBACK_SECRET || '');
  const ready = !!db && !!keyMode(apiKey) && !!callbackSecret;
  const planId = String(env.PORTALY_PLAN_MONTHLY || '');
  // 沒有金鑰時只認正式付款的紀錄，測試付款永遠不能在正式環境換到權限
  return { db, apiKey, callbackSecret, planId, mode: keyMode(apiKey) || 'live', ready, sell: ready && env.MEMBER_SUB_ENABLED === '1' && !!planId };
}

const client = (cfg, fetchImpl) => portalyClient({ apiKey: cfg.apiKey, fetchImpl });
const subPath = row => '/subscriptions/' + encodeURIComponent(row.session_id);
const byId = (db, id) => db.prepare('SELECT * FROM member_subscriptions WHERE id = ?').bind(id).first();
const listRows = async (cfg, sub) => (await cfg.db.prepare("SELECT * FROM member_subscriptions WHERE member_sub = ? AND mode = ? AND status NOT IN ('failed','expired') ORDER BY created_at").bind(sub, cfg.mode).all())?.results || [];
const log = (cfg, key, event, row, sid, result, now) => cfg.db.prepare('INSERT OR REPLACE INTO payment_events (event_key, event, session_id, intent_id, result, received_at) VALUES (?, ?, ?, ?, ?, ?)')
  .bind(key, event, sid || null, row?.id || null, result, now).run();
const claim = async (db, row, now, gap) => changes(await db.prepare('UPDATE member_subscriptions SET checked_at = ? WHERE id = ? AND checked_at <= ?').bind(now, row.id, now - gap).run()) > 0;

// ── 到期日 ──
// 取消通知先到、付款通知漏接：還不知道到底有沒有付，兩個月內要繼續查付款頁（最長一期 31 天，過了也沒權限可開）
const unsure = (r, now) => r.status === 'canceled' && !r.paid_at && now - r.created_at < 62 * DAY;
// checked_at 存負數＝上次查退款沒查成，十分鐘後要再查，不等到隔天
const owed = r => r.checked_at < 0;
const isOpen = r => ['active', 'past_due'].includes(r.status);
export function coverage(rows, now) {
  const months = rows.filter(r => isOpen(r) || r.status === 'canceled' || (r.status === 'refunded' && !POLICY.refundRevokesNow));
  const member = months.some(r => {
    if (r.cancel_at_end && !POLICY.cancelKeepsPeriod) return false;
    return r.paid_until + (isOpen(r) && !r.cancel_at_end ? POLICY.graceDays * DAY : 0) > now;
  });
  return { end: Math.max(0, ...months.map(r => r.paid_until)), member };
}

// ── 狀態寫入（每支都可重複執行，通知重送或順序顛倒不會壞） ──
// 收到錢：期限只往後延；已取消、已退款的不會被晚到的通知打開
async function markPaid(db, row, { chargedAt, until, now }) {
  return changes(await db.prepare(`UPDATE member_subscriptions SET status = 'active', paid_at = CASE WHEN paid_at = 0 THEN ? ELSE paid_at END, paid_until = MAX(paid_until, ?), last_charged_at = MAX(last_charged_at, ?), updated_at = ?
    WHERE id = ? AND status NOT IN ('canceled','refunded')`).bind(chargedAt, until, chargedAt, now, row.id).run()) > 0;
}
// 取消只代表不再續扣，已付的這期照樣看到期滿；要提早收回，只認「錢真的退了」（退款可能失敗，取消不能當退款的證據）
const setCanceled = (db, row, now) => db.prepare("UPDATE member_subscriptions SET status = 'canceled', updated_at = ? WHERE id = ? AND status NOT IN ('canceled','refunded')").bind(now, row.id).run();
// 問傳送門：這筆訂閱最近一次扣款有沒有退成功（只看最近那期，退很久以前某一期不收回現在的權限）；有就收回
async function checkRefund(cfg, row, fetchImpl, now) {
  const from = Math.max(row.last_charged_at, row.created_at) - 3600_000;
  const q = new URLSearchParams({ planId: row.plan_id, status: 'refund', startDate: new Date(from).toISOString(), limit: '100' });
  const list = await client(cfg, fetchImpl).call('GET', '/orders?' + q);
  if (!Array.isArray(list)) throw new Error('orders format');
  if (!list.some(o => o.creatorSubscriptionId === row.session_id && ms(o.refundedAt) && (ms(o.paidAt || o.createdAt) || from) >= from)) return false;
  // 查的這段時間剛好又續扣成功：這次查到的是舊那期，不收，丟回去重查
  if (!changes(await cfg.db.prepare("UPDATE member_subscriptions SET status = 'refunded', updated_at = ? WHERE id = ? AND last_charged_at = ?").bind(now, row.id, row.last_charged_at).run())) throw new Error('charged meanwhile');
  return true;
}
async function markCanceled(cfg, row, fetchImpl, now, known) {
  await setCanceled(cfg.db, row, now); // 先記取消，後面查不到就請傳送門重送
  const s = known || await client(cfg, fetchImpl).call('GET', subPath(row));
  // 續扣通知漏接、後來又取消：傳送門記的扣款比我們新，已付的那期要補上（沒付過的走付款頁補查，不在這裡開）
  const at = ms(s?.lastChargedAt);
  if (row.paid_at > 1 && at > row.last_charged_at) await cfg.db.prepare("UPDATE member_subscriptions SET paid_until = MAX(paid_until, ?), last_charged_at = ? WHERE id = ? AND status = 'canceled' AND last_charged_at < ?").bind(addMonths(at, 1), at, row.id, at).run();
  const f = await byId(cfg.db, row.id);
  if (f.paid_until > now && f.status !== 'refunded') await checkRefund(cfg, f, fetchImpl, now);
}
const markUnpaid = (db, id, st, now) => db.prepare("UPDATE member_subscriptions SET status = ?, updated_at = ? WHERE id = ? AND status = 'pending'").bind(st, now, id).run();

// 收到錢但這個人已有另一筆在扣：立刻把後面這筆停止續扣（不讓他每月被扣兩次），記異常由江江退款
async function activate(cfg, row, pay, fetchImpl) {
  // 取消通知比第一次付款通知先到：錢有收，這期照樣給看；是不是已經退款，再問一次傳送門
  if (row.status === 'canceled' && !row.paid_at) {
    await cfg.db.prepare("UPDATE member_subscriptions SET paid_at = ?, paid_until = MAX(paid_until, ?), last_charged_at = MAX(last_charged_at, ?), updated_at = ? WHERE id = ? AND status = 'canceled' AND paid_at = 0").bind(pay.chargedAt, pay.until, pay.chargedAt, pay.now, row.id).run();
    await checkRefund(cfg, await byId(cfg.db, row.id), fetchImpl, pay.now);
    return true;
  }
  try { return await markPaid(cfg.db, row, pay); }
  catch (e) { if (!/UNIQUE|constraint/i.test(String(e?.message))) throw e; }
  await client(cfg, fetchImpl).call('POST', subPath(row) + '/cancel', { reason: 'other', reasonNote: 'duplicate subscription' });
  await setCanceled(cfg.db, row, pay.now);
  await cfg.db.prepare('UPDATE member_subscriptions SET paid_at = MAX(paid_at, 1) WHERE id = ?').bind(row.id).run(); // 記成「付過但不算」，下面的晚到付款補登不會動到它
  // 標成已取消，不留在待付款，免得日後補查時被誤開權限
  return 'double';
}

// 照傳送門目前的實際狀態對齊（通知漏接、順序顛倒時的真相來源）
async function sync(cfg, row, fetchImpl, now) {
  const s = await client(cfg, fetchImpl).call('GET', subPath(row));
  if (!s || String(s.id || s.subscriptionId || row.session_id) !== row.session_id || (s.planId && s.planId !== row.plan_id)) throw new Error('subscription mismatch');
  if (s.status === 'canceled') return markCanceled(cfg, row, fetchImpl, now, s);
  if (!['active', 'past_due'].includes(s.status)) return null;
  const cancel = s.cancelAtPeriodEnd ? 1 : 0;
  const until = s.status === 'active' ? (cancel && ms(s.cancelEffectiveAt)) || ms(s.nextBillingAt) : 0;
  return cfg.db.prepare(`UPDATE member_subscriptions SET status = ?, cancel_at_end = ?, paid_until = MAX(paid_until, ?), last_charged_at = MAX(last_charged_at, ?), updated_at = ?
    WHERE id = ? AND status IN ('active','past_due')`).bind(s.status, cancel, until, ms(s.lastChargedAt), now, row.id).run();
}

function mismatch(row, p, cfg, first) {
  if ((p.mode || 'live') !== row.mode || row.mode !== cfg.mode) return 'mode';
  if (p.planId && p.planId !== row.plan_id) return 'plan';
  if ((p.currency || 'TWD') !== row.currency) return 'currency';
  // 會員可以在付款頁輸入折扣碼，實付可以比定價少，不能多；首次付款沒有折扣資料卻少付就不算（續扣通知不帶折扣資料，只擋多收）
  const a = p.amount, d = p.appliedDiscount;
  if (typeof a !== 'number' || !(a >= 0) || a > row.amount) return 'amount';
  if (first && a !== row.amount && !(d && Number(d.originalAmount) === row.amount && Number(d.finalAmount) === a)) return 'amount';
  return '';
}

// 付款頁的結果補查；回最新狀態
async function reconcile(cfg, row, fetchImpl, now) {
  const s = await client(cfg, fetchImpl).getSession(row.session_id);
  const st = String(s?.status || '');
  if (st === 'completed') {
    const bad = mismatch(row, { ...s, currency: s.currency || s.plan?.currency, planId: s.planId || s.plan?.id, mode: s.mode || row.mode }, cfg, true);
    // 查詢結果沒有付款時間，用開單時間當起點（付款頁只活 30 分鐘，最多差半小時），再以傳送門的下次扣款日為準
    const r = bad || await activate(cfg, row, { chargedAt: row.created_at, until: addMonths(row.created_at, 1), now }, fetchImpl);
    if (bad || r === 'double') { await log(cfg, 'sub:reconcile:' + row.session_id, 'reconcile', row, row.session_id, 'anomaly:' + (bad || 'double-subscription'), now); return 'review'; }
    await sync(cfg, row, fetchImpl, now).catch(() => {});
  } else if (st === 'failed') await markUnpaid(cfg.db, row.id, 'failed', now);
  else if (['expired', 'abandoned'].includes(st) || (UNPAID_ST.has(st) && now - row.created_at > SESSION_LIFE)) await markUnpaid(cfg.db, row.id, 'expired', now);
  // initiated（銀行確認中）和沒見過的狀態一律不動，避免放人再付一次
  return (await byId(cfg.db, row.id)).status;
}

// ── 權限 ──
// 順便補查（每筆 10 分鐘最多一次）：付了錢但通知遺失的待付款、過了扣款日還沒收到續扣通知的；查不到就照手上資料
async function load(cfg, sub, fetchImpl, now) {
  let rows = await listRows(cfg, sub);
  const due = !cfg.ready ? [] : rows.filter(r => r.session_id && now - Math.abs(r.checked_at) >= SYNC_GAP && ((r.status === 'pending' && now - r.created_at >= 60_000) || unsure(r, now) || (owed(r) && r.status !== 'refunded') || (isOpen(r) && r.paid_until <= now)));
  const later = r => cfg.db.prepare("UPDATE member_subscriptions SET checked_at = ? WHERE id = ? AND status <> 'pending'").bind(-now, r.id).run().catch(() => {});
  for (const r of due) if (await claim(cfg.db, r, now, SYNC_GAP)) {
    try {
      await (r.status === 'pending' || unsure(r, now) ? reconcile : sync)(cfg, r, fetchImpl, now);
      const f = await byId(cfg.db, r.id);
      if (f.paid_until > now && f.status !== 'refunded') await checkRefund(cfg, f, fetchImpl, now);
    } catch { await later(r); /* 先照手上資料 */ }
  }
  // 還在有效期的，每天最多對一次帳：取消、退款通知都漏接時，靠這裡發現
  const audit = !cfg.ready ? [] : rows.filter(r => r.session_id && !due.includes(r) && (isOpen(r) || r.status === 'canceled') && r.paid_until > now && now - Math.max(Math.abs(r.checked_at), r.updated_at) >= DAY);
  for (const r of audit) if (await claim(cfg.db, r, now, DAY)) { try { if (isOpen(r)) await sync(cfg, r, fetchImpl, now); await checkRefund(cfg, await byId(cfg.db, r.id), fetchImpl, now); } catch { await later(r); } }
  if (due.length || audit.length) rows = await listRows(cfg, sub);
  return rows;
}
// 會員頁要不要顯示「我的訂閱」：停賣後，已經訂的人仍要看得到、停得了
export async function hasSubscription(env, sub) {
  const cfg = subConfig(env);
  if (!cfg.ready || !sub) return false;
  try { return (await listRows(cfg, sub)).some(r => r.status !== 'pending'); } catch { return false; }
}
export async function paidMember(env, sub, { fetchImpl = fetch, now = Date.now() } = {}) {
  if (env.MEMBER_SUB_ENABLED === undefined) return false; // 這個站還沒啟用過月費，不多查一次資料庫；停賣是設 "0"，已訂的人照常
  const cfg = subConfig(env);
  return !!cfg.db && !!sub && coverage(await load(cfg, sub, fetchImpl, now), now).member;
}

// 現在能不能買；回空字串＝可以，否則回給會員看的原因
function blocked(rows) {
  const m = rows.find(isOpen);
  return !m ? '' : m.cancel_at_end ? '你這期還沒結束，按「恢復續訂」就好，不用重新付款' : '你已經是付費會員了';
}
function view(rows, now, cfg) {
  const c = coverage(rows, now), m = rows.find(isOpen), reason = blocked(rows);
  return { member: c.member, paidUntil: c.end || null, price: PLAN.price, canBuy: cfg.sell && !reason, reason,
    monthly: m ? { status: m.status, nextCharge: m.cancel_at_end ? null : m.paid_until, cancelAtPeriodEnd: !!m.cancel_at_end, price: m.amount } : null };
}

// ── 傳送門通知 ──
async function handleCallback(request, cfg, fetchImpl, now) {
  const bodyText = await request.text();
  if (bodyText.length > 32_000) return json({ error: 'too large' }, 413);
  let p;
  try { p = await verifyCallback({ secret: cfg.callbackSecret, headers: request.headers, bodyText, now }); }
  catch { return json({ error: 'invalid signature' }, 401); }
  const { db } = cfg;
  const ev = String(p.event).startsWith(EV) ? p.event.slice(EV.length) : '';
  const sid = String(p.subscriptionId || p.sessionId || '');
  const mon = String(p.merchantOrderNumber || p.orderMerchantOrderNumber || '');
  const row = (sid && await db.prepare('SELECT * FROM member_subscriptions WHERE session_id = ?').bind(sid).first())
    || (!sid && ID_RE.test(mon) && await byId(db, mon)) || null;
  const stamp = String({ 'payment.succeeded': p.chargedAt, 'payment.failed': p.failedAt, 'payment.refunded': p.orderId, 'payment.refund_failed': p.orderId }[ev] || (ev.startsWith('checkout.') ? '' : request.headers.get('x-portaly-timestamp')) || '');
  const key = ['sub', ev || 'other', sid || mon, stamp].join(':');
  const done = async (result, held) => { await log(cfg, key, p.event, row, sid, result, now); return json({ ok: true, ...(held ? { held: true } : {}) }); };
  const retry = () => json({ error: 'sync failed' }, 503); // 不記成處理完，等傳送門重送
  if (!row) return done('anomaly:unknown-subscription', true);
  if ((p.mode || 'live') !== row.mode || row.mode !== cfg.mode) return done('anomaly:mode', true);

  if (ev === 'checkout.completed' || ev === 'payment.succeeded') {
    if (p.status && !['completed', 'active'].includes(p.status)) return done('ignored:status-' + p.status);
    const seen = await db.prepare('SELECT result FROM payment_events WHERE event_key = ?').bind(key).first();
    if (seen?.result === 'granted') return json({ ok: true, duplicate: true });
    const first = ev === 'checkout.completed';
    const bad = mismatch(row, p, cfg, first) || (first && mon !== row.id ? 'order' : '');
    if (bad) return done('anomaly:' + bad, true);
    const chargedAt = ms(p.chargedAt || p.completedAt) || now;
    let ok; try { ok = await activate(cfg, row, { chargedAt, until: ms(p.nextBillingAt) || addMonths(chargedAt, 1), now }, fetchImpl); } catch { return retry(); }
    if (ok === 'double') return done('anomaly:double-subscription', true);
    // 停訂後又被扣款＝可能恢復過續訂，照傳送門的狀態顯示
    if (ok && row.cancel_at_end) { try { await sync(cfg, row, fetchImpl, now); } catch { return retry(); } }
    return done(ok ? 'granted' : 'anomaly:paid-after-' + row.status, !ok); // 已取消或退款後又收到付款：不自動開，留給江江看
  }
  if (ev === 'checkout.failed') { await markUnpaid(db, row.id, 'failed', now); return done('failed'); }
  if (ev === 'payment.refund_failed') return done('anomaly:refund-failed', true);
  if (ev === 'payment.refunded') {
    if (p.subscriptionCanceledByRefund === false) {
      // 這次退款沒有連帶取消訂閱：退的可能是以前某一期。先對齊現況，再看最近這期有沒有退；不是這期就不收，記異常由江江決定
      try {
        if (row.status === 'pending' || unsure(row, now)) await reconcile(cfg, row, fetchImpl, now); else await sync(cfg, row, fetchImpl, now);
        const f = await byId(db, row.id);
        if (isOpen(f) && !f.cancel_at_end) return done('anomaly:refund-but-still-active', true); // 還在續訂：不自動收
        if (f.status !== 'refunded' && !(await checkRefund(cfg, f, fetchImpl, now))) return done('anomaly:refund-not-current-period', true);
      } catch { return retry(); }
      return done('revoked');
    }
    // 退款通知可能比付款通知先到，所以不管現在什麼狀態都標退款，之後的付款通知開不回來
    await db.prepare("UPDATE member_subscriptions SET status = 'refunded', updated_at = ? WHERE id = ?").bind(now, row.id).run();
    return done('revoked');
  }
  if (ev === 'payment.failed') {
    const at = ms(p.failedAt) || now;
    if ((p.willCancel === true || p.status === 'canceled') && row.last_charged_at < at) { await setCanceled(db, row, now); return done('canceled'); }
    // 舊的失敗通知晚到、後來已經扣成功的，不倒退
    await db.prepare("UPDATE member_subscriptions SET status = 'past_due', updated_at = ? WHERE id = ? AND status = 'active' AND last_charged_at < ?").bind(now, row.id, at).run();
    return done('past-due');
  }
  if (ev === 'canceled') { try { await markCanceled(cfg, row, fetchImpl, now); } catch { return retry(); } return done('canceled'); }
  if (ev === 'active' || ev === 'cancel_requested') {
    // 這兩種可能重複、順序顛倒，不信通知內容，直接問傳送門現在的狀態；還沒收到付款通知的，先查那張付款頁是不是真的付了
    try {
      if (row.status === 'pending' && (await reconcile(cfg, row, fetchImpl, now)) !== 'active') return done('ignored:not-paid-yet');
      await sync(cfg, row, fetchImpl, now);
    } catch { return retry(); }
    return done('synced');
  }
  return done('ignored:event');
}

export async function handleSubscription(context, deps = {}) {
  const { request, env } = context;
  const fetchImpl = deps.fetch || fetch;
  const now = deps.now ? deps.now() : Date.now();
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '').replace('/member/sub/', '');
  const post = request.method === 'POST';
  const cfg = subConfig(env);
  if (!cfg.ready) return json({ error: '付費會員尚未開放' }, 503);
  const wantPost = ['callback', 'checkout', 'cancel', 'resume'].includes(path);
  if (!wantPost && !['my', 'status'].includes(path)) return json({ error: 'not found' }, 404);
  if (wantPost !== post) return json({ error: 'method not allowed' }, 405);
  try {
    if (path === 'callback') return await handleCallback(request, cfg, fetchImpl, now);
    const mcfg = memberConfig(env, url.hostname);
    const user = mcfg.enabled ? await currentUser(request, redisClient(mcfg, fetchImpl)) : null;
    if (!user) return json({ error: '請先登入', login: '/member/login?return=' + encodeURIComponent('/members/plus/') }, 401);
    if (post && (request.headers.get('Origin') !== url.origin || request.headers.get('X-JY-Member') !== '1')) return json({ error: 'forbidden' }, 403);
    const mine = async () => view(await listRows(cfg, user.sub), now, cfg);

    if (path === 'my') return json(view(await load(cfg, user.sub, fetchImpl, now), now, cfg));
    if (path === 'status') {
      const id = url.searchParams.get('id') || '';
      const row = ID_RE.test(id) ? await byId(cfg.db, id) : null;
      if (!row || row.member_sub !== user.sub) return json({ error: 'not found' }, 404);
      if (row.status === 'pending' && row.session_id && await claim(cfg.db, row, now, RECHECK_GAP)) await reconcile(cfg, row, fetchImpl, now).catch(() => {});
      return json({ id, payment: (await byId(cfg.db, id)).status, ...await mine() });
    }
    if (path === 'cancel' || path === 'resume') {
      const rows = await listRows(cfg, user.sub), row = rows.find(isOpen);
      if (!row) return json({ error: '你目前沒有進行中的訂閱' }, 404);
      // 回應斷掉也可能其實成功，所以不看這次回應，用下面查到的實際狀態決定要回什麼
      try { await client(cfg, fetchImpl).call('POST', subPath(row) + '/' + path, path === 'cancel' ? { reason: 'customer_requested' } : {}); } catch { /* 往下查 */ }
      try { await sync(cfg, row, fetchImpl, now); } catch { return json({ error: '暫時確認不了結果，請稍後重新整理再看一次' }, 502); }
      const after = await byId(cfg.db, row.id);
      const ok = path === 'cancel' ? !!after.cancel_at_end || after.status === 'canceled' : after.status !== 'canceled' && !after.cancel_at_end;
      return ok ? json(await mine()) : json({ error: path === 'cancel' ? '還沒停成功，請再試一次或私訊江江' : '沒有恢復成功，請再試一次或私訊江江' }, 502);
    }

    // checkout
    const text = await request.text();
    if (text.length > 2048) return json({ error: 'bad request' }, 400);
    const body = (text ? JSON.parse(text) : {}) || {};
    if (!cfg.sell) return json({ error: '付費會員尚未開賣' }, 503);
    if (body.agree !== true) return json({ error: '請先閱讀並同意購買說明' }, 400);
    let rows = await listRows(cfg, user.sub);
    const old = rows.find(r => r.status === 'pending');
    if (old) {
      const age = now - old.created_at;
      let st = 'pending';
      if (!old.session_id) {
        if (age < 60_000) return json({ error: '付款頁正在建立，請過幾秒再按一次' }, 409);
        // 沒拿到網址，沒人付得了
        await cfg.db.prepare("UPDATE member_subscriptions SET status = 'failed', updated_at = ? WHERE id = ? AND status = 'pending' AND session_id IS NULL").bind(now, old.id).run();
        st = 'failed';
      } else {
        if (await claim(cfg.db, old, now, RECHECK_GAP)) { try { st = await reconcile(cfg, old, fetchImpl, now); } catch { if (age >= REUSE_WITHIN) return json({ error: '暫時確認不了上一筆付款，請稍後再試' }, 503); } }
        else st = (await byId(cfg.db, old.id)).status; // 剛剛才查過，用最新結果，不把已失效的付款頁再給一次
        if (st === 'pending' && age < REUSE_WITHIN) return json({ id: old.id, checkoutUrl: old.checkout_url, reused: true });
      }
      if (['pending', 'review'].includes(st)) return json({ error: '上一筆付款還在確認中，請稍後再看，不要重複付款', id: old.id }, 409);
      rows = await listRows(cfg, user.sub);
    }
    // 到期卻還掛著進行中（取消通知漏接）：先對齊再判斷，不然會卡住不能重新加入
    const m = rows.find(isOpen);
    if (m && m.paid_until <= now) {
      try { await sync(cfg, m, fetchImpl, now); } catch { return json({ error: '暫時確認不了你訂閱的狀態，請稍後再試' }, 503); }
      rows = await listRows(cfg, user.sub);
    }
    const why = blocked(rows);
    if (why) return json({ error: why, ...view(rows, now, cfg) }, 409);

    // 每次都核對傳送門方案的收費方式與價格，不對就不開付款頁
    const { planId } = cfg, api = client(cfg, fetchImpl);
    let plan;
    try { plan = await api.getPlan(planId); } catch { return json({ error: '付款頁暫時開不起來，請稍後再試' }, 502); }
    if (!plan || plan.status !== 'active' || plan.billingPeriod !== PLAN.period || (plan.pricingType && plan.pricingType !== 'fixed') || Number(plan.amount) !== PLAN.price || (plan.currency || 'TWD') !== 'TWD') return json({ error: '付費會員尚未開賣' }, 503);
    const id = newId();
    try {
      // 寫入的同時再確認一次沒有進行中的訂閱：查方案那段時間，另一個分頁可能剛付完
      const ins = await cfg.db.prepare(`INSERT INTO member_subscriptions (id, member_sub, plan_id, amount, mode, terms_version, agreed_at, created_at, updated_at) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?
        WHERE NOT EXISTS (SELECT 1 FROM member_subscriptions WHERE member_sub = ? AND mode = ? AND status IN ('pending','active','past_due'))`)
        .bind(id, user.sub, planId, PLAN.price, cfg.mode, TERMS_VERSION, now, now, now, user.sub, cfg.mode).run();
      if (changes(ins) !== 1) return json({ error: '你已經有一筆訂閱或付款正在處理，請重新整理這一頁再看' }, 409);
    } catch (e) {
      if (/UNIQUE|constraint/i.test(String(e?.message))) return json({ error: '你有另一筆正在處理，請過幾秒再按一次' }, 409);
      throw e;
    }
    let s;
    try {
      s = await api.createSession({ planId, merchantOrderNumber: id, metadata: { tracking: JSON.stringify({ i: id }) },
        successRedirectUrl: `${url.origin}/members/plus/?sub=${id}`, cancelRedirectUrl: `${url.origin}/members/plus/?subcancel=1`,
        callbackUrl: `${url.origin}/member/sub/callback` });
    } catch { s = null; }
    if (!s?.sessionId || !CHECKOUT_RE.test(String(s.checkoutUrl || '')) || Number(s.amount) !== PLAN.price) {
      await markUnpaid(cfg.db, id, 'failed', now);
      return json({ error: '付款頁暫時開不起來，請稍後再試' }, 502);
    }
    // 寫不回去（這筆已被判失敗）就不把網址交出去
    const w = await cfg.db.prepare("UPDATE member_subscriptions SET session_id = ?, checkout_url = ? WHERE id = ? AND status = 'pending' AND session_id IS NULL").bind(String(s.sessionId), String(s.checkoutUrl), id).run();
    if (changes(w) !== 1) return json({ error: '付款頁建立太久，這次先取消了，請再按一次' }, 409);
    return json({ id, checkoutUrl: s.checkoutUrl });
  } catch (e) {
    if (e instanceof SyntaxError) return json({ error: 'bad request' }, 400);
    return json({ error: 'service temporarily unavailable' }, 503);
  }
}
