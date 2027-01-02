// 付費會員付款測試：月費 250 每月自動續訂、隨時取消、退款、通知漏接、權限
// 用法：node tests/subscription.test.mjs（D1 用 node:sqlite 跑真的 SQL；傳送門、Upstash 是假的，不會真的扣款）
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { signCallback } from '../cloudflare/portaly.mjs';
import { handleSubscription, paidMember, addMonths, coverage, PLAN, POLICY } from '../cloudflare/subscription.mjs';
import { resolveIdentity, areaConfig, handleMembers, OPEN_TEXT } from '../cloudflare/member-access.mjs';
import { redisClient } from '../cloudflare/member.mjs';
import { courseConfig, handleCourse } from '../cloudflare/course.mjs';

const ORIGIN = 'https://jiangyude.com', DAY = 86400_000, SECRET = 'pcs_cb_unit_test_only', T0 = Date.parse('2027-01-10T04:00:00Z');
const PM = 'plan_month', M = t => addMonths(t, 1);
let clock = T0, pass = 0;
const iso = n => new Date(n).toISOString();
const raw = new DatabaseSync(':memory:');
for (const f of ['0001_init', '0002_unit_holds', '0003_member_subscriptions']) raw.exec(readFileSync(new URL(`../migrations/course/${f}.sql`, import.meta.url), 'utf8'));
const stmt = (sql, a = []) => ({ bind: (...b) => stmt(sql, b), first: async () => raw.prepare(sql).get(...a) ?? null, all: async () => ({ results: raw.prepare(sql).all(...a) }),
  run: async () => ({ meta: { changes: raw.prepare(sql).run(...a).changes } }) });
const D1 = { prepare: q => stmt(q) };
const kv = new Map();
const goodPlans = () => ({ [PM]: { status: 'active', billingPeriod: 'monthly', amount: 250, currency: 'TWD' } });
const P = { plans: {}, sessions: new Map(), subs: new Map(), created: [], refunds: [], calls: 0, down: false, cancelNoop: false, ordersDown: false };
const fetchImpl = async (u, o = {}) => {
  u = String(u);
  if (u === 'https://redis.test/pipeline') return Response.json(JSON.parse(o.body).map(([c, k]) => ({ result: c === 'GET' ? kv.get(k) ?? null : 1 })));
  P.calls++;
  const p = u.replace('https://portaly.ai/api/creator-subscription', '');
  if (P.hook) await P.hook(p);
  if (P.down) return Response.json({}, { status: 500 });
  if (p.startsWith('/orders?')) { P.duringOrders?.(); if (P.ordersDown) return new Response('x', { status: 503 }); const q = new URLSearchParams(p.slice(8)); assert.equal(q.get('status'), 'refund'); return Response.json({ data: P.refunds }); }
  if (p.startsWith('/plans/')) return Response.json({ data: P.plans[p.slice(7)] });
  if (p === '/checkout-sessions') { const b = JSON.parse(o.body); P.created.push(b); const sessionId = 's' + P.created.length, amount = P.plans[b.planId].amount;
    P.sessions.set(sessionId, { sessionId, status: 'checkout_ready', amount, currency: 'TWD', mode: 'test' });
    return Response.json({ data: { sessionId, checkoutUrl: 'https://portaly.ai/checkout/' + sessionId, amount } }); }
  let m = p.match(/^\/checkout-sessions\/(.+)$/); if (m) return Response.json({ data: P.sessions.get(m[1]) });
  m = p.match(/^\/subscriptions\/([^/]+)(\/\w+)?$/); const s = P.subs.get(m[1]);
  if (!s) return Response.json({}, { status: 404 });
  if (m[2] === '/cancel' && !P.cancelNoop) Object.assign(s, { cancelAtPeriodEnd: true, cancelEffectiveAt: s.nextBillingAt });
  if (m[2] === '/resume') Object.assign(s, { cancelAtPeriodEnd: false, cancelEffectiveAt: null });
  return Response.json({ data: s });
};
const env = { MEMBER_ENABLED: '1', GOOGLE_CLIENT_ID: 'c', GOOGLE_CLIENT_SECRET: 's', UPSTASH_REDIS_REST_URL: 'https://redis.test', UPSTASH_REDIS_REST_TOKEN: 't', CF_SITE_MODE: 'production', CF_PROD_KEYS: 'original',
  MEMBERS_AREA_ENABLED: '1', ACCESS_SECRET: 'x'.repeat(40), MEMBER_FILES: { get: async () => null },
  MEMBER_SUB_ENABLED: '1', PORTALY_PLAN_MONTHLY: PM, COURSE_DB: D1, PORTALY_API_KEY: 'pcs_test_fake', PORTALY_CALLBACK_SECRET: SECRET };
const login = sub => { const sid = ('S' + sub).padEnd(44, 'x'); kv.set('member:sess:' + sid, sub); kv.set('member:user:' + sub, JSON.stringify({ sub, name: sub, ak: 'ak-' + sub })); return '__Host-jy_sess=' + sid; };
const call = async (path, { cookie = '', body, headers, e = env } = {}) => {
  const post = body !== undefined;
  const r = await handleSubscription({ env: e, request: new Request(ORIGIN + '/member/sub/' + path, { method: post ? 'POST' : 'GET',
    headers: headers || { Cookie: cookie, ...(post ? { Origin: ORIGIN, 'X-JY-Member': '1' } : {}) }, body: post ? JSON.stringify(body) : undefined }) }, { fetch: fetchImpl, now: () => clock });
  return { ...(await r.json()), status: r.status };
};
const hook = async (type, body, { secret = SECRET, e = env } = {}) => {
  const p = { event: 'creator_subscription.' + type, mode: 'test', planId: PM, currency: 'TWD', amount: 250, ...body }, ts = iso(clock);
  return call('callback', { body: p, e, headers: { 'x-portaly-event': p.event, 'x-portaly-timestamp': ts, 'x-portaly-signature': await signCallback(secret, ts, p) } });
};
const row = id => raw.prepare('SELECT * FROM member_subscriptions WHERE id = ?').get(id);
const paid = (sub, e = env) => paidMember(e, sub, { fetchImpl, now: clock });
const results = () => raw.prepare('SELECT result FROM payment_events').all().map(r => r.result);
const t = async (name, fn) => { clock = T0; P.down = P.cancelNoop = P.ordersDown = false; P.refunds = []; P.plans = goodPlans(); await fn(); pass++; console.log('  ✅', name); };
// 開單並付第一期
async function join(sub) {
  const cookie = login(sub), o = await call('checkout', { cookie, body: { agree: true } });
  assert.equal(o.status, 200, JSON.stringify(o));
  const sid = row(o.id).session_id;
  P.subs.set(sid, { id: sid, planId: PM, status: 'active', cancelAtPeriodEnd: false, nextBillingAt: iso(M(clock)), lastChargedAt: iso(clock) });
  assert.equal((await hook('checkout.completed', { sessionId: sid, subscriptionId: sid, merchantOrderNumber: o.id, status: 'completed', completedAt: iso(clock) })).ok, true);
  return { cookie, id: o.id, sid };
}
console.log('付費會員付款測試');

await t('沒開賣、方案停用、價格不對、沒同意、沒登入、跨站都開不了單', async () => {
  const cookie = login('gate'), body = { agree: true };
  assert.equal((await call('checkout', { cookie, body, e: { ...env, MEMBER_SUB_ENABLED: '' } })).status, 503);
  assert.equal((await call('checkout', { cookie, body: {} })).status, 400);
  assert.equal((await call('checkout', { body })).status, 401);
  assert.equal((await call('checkout', { cookie, body, headers: { Cookie: cookie, Origin: 'https://evil.test', 'X-JY-Member': '1' } })).status, 403);
  assert.equal((await call('checkout', { cookie, body, e: { ...env, PORTALY_PLAN_MONTHLY: '' } })).status, 503);
  for (const bad of [{ status: 'inactive' }, { amount: 300 }, { billingPeriod: 'yearly' }, { billingPeriod: 'one-time' }]) { P.plans = goodPlans(); Object.assign(P.plans[PM], bad); assert.equal((await call('checkout', { cookie, body })).status, 503, JSON.stringify(bad)); }
  assert.equal(P.created.length, 0);
});
await t('付第一期就有付費會員權限（真的走官網權限判斷）', async () => {
  const cookie = login('amy');
  const req = new Request(ORIGIN + '/members/', { headers: { Cookie: cookie } }), cfg = areaConfig(env, 'jiangyude.com');
  const tags = async () => (await resolveIdentity(req, redisClient(cfg, fetchImpl), { ...cfg, fetchImpl }, clock)).tags;
  assert.deepEqual(await tags(), []);
  const a = await join('amy');
  assert.deepEqual(await tags(), ['role:member:p3000']);
  assert.equal(row(a.id).paid_until, M(T0));
  assert.equal((await call('checkout', { cookie, body: { agree: true } })).status, 409, '已是會員不能再訂一次');
  assert.equal(await paid('somebody-else'), false);
});
await t('每月續扣延長；同一通知重送不會多給', async () => {
  const a = await join('bob'), next = M(T0);
  clock = next;
  const n = { subscriptionId: a.sid, status: 'active', chargedAt: iso(clock), nextBillingAt: iso(M(next)) };
  await hook('payment.succeeded', n); assert.equal((await hook('payment.succeeded', n)).duplicate, true);
  assert.equal(row(a.id).paid_until, M(next));
  clock = next + 20 * DAY; assert.equal(await paid('bob'), true);
});
await t('扣款失敗先寬限，第三次失敗取消就收回；晚到的失敗通知不倒退', async () => {
  const a = await join('cat'), end = M(T0);
  clock = end; await hook('payment.failed', { subscriptionId: a.sid, status: 'past_due', failedAt: iso(clock) });
  Object.assign(P.subs.get(a.sid), { status: 'past_due' });
  clock = end + DAY; assert.equal(await paid('cat'), true);
  clock = end + 2 * DAY; await hook('canceled', { subscriptionId: a.sid, status: 'canceled', canceledAt: iso(clock) });
  assert.equal(await paid('cat'), false);
  const b = await join('dan'); clock = end + DAY;
  await hook('payment.succeeded', { subscriptionId: b.sid, status: 'active', chargedAt: iso(clock), nextBillingAt: iso(M(clock)) });
  await hook('payment.failed', { subscriptionId: b.sid, status: 'past_due', failedAt: iso(end) });
  assert.equal(row(b.id).status, 'active');
});
await t('停止續訂：看到這期期滿、期滿沒有寬限；可以恢復；傳送門沒停成功不說停好了', async () => {
  const a = await join('eve');
  P.cancelNoop = true; assert.equal((await call('cancel', { cookie: a.cookie, body: {} })).status, 502); P.cancelNoop = false;
  const c = await call('cancel', { cookie: a.cookie, body: {} });
  assert.equal(c.monthly.cancelAtPeriodEnd, true); assert.equal(c.monthly.nextCharge, null); assert.equal(c.member, true);
  assert.equal((await call('resume', { cookie: a.cookie, body: {} })).monthly.cancelAtPeriodEnd, false);
  await call('cancel', { cookie: a.cookie, body: {} });
  clock = M(T0) - 1; assert.equal(await paid('eve'), true);
  clock = M(T0) + 1; P.down = true; assert.equal(await paid('eve'), false);
  assert.equal((await call('cancel', { cookie: login('nobody'), body: {} })).status, 404);
});
await t('退款立刻收回；之後晚到的付款通知開不回來；仍續訂的退款不收回但記異常', async () => {
  const a = await join('fay');
  await hook('payment.refunded', { subscriptionId: a.sid, orderId: 'o1', subscriptionCanceledByRefund: true });
  assert.equal(await paid('fay'), false);
  assert.equal((await hook('payment.succeeded', { subscriptionId: a.sid, status: 'active', chargedAt: iso(clock), nextBillingAt: iso(M(clock)) })).held, true);
  assert.equal(await paid('fay'), false);
  const b = await join('gus'); await hook('payment.refunded', { subscriptionId: b.sid, orderId: 'o2', subscriptionCanceledByRefund: false });
  assert.equal(await paid('gus'), true); assert.ok(results().includes('anomaly:refund-but-still-active'));
});
await t('沙盒退款只送取消通知，也會立刻收回', async () => {
  const a = await join('hal'); clock += DAY;
  P.refunds = [{ creatorSubscriptionId: a.sid, refundedAt: iso(clock) }];
  await hook('canceled', { subscriptionId: a.sid, status: 'canceled', canceledAt: iso(clock) }); assert.equal(await paid('hal'), false);
});
await t('提早取消但錢沒退（退款失敗也算）：這期照樣看到期滿；查不到訂單就等傳送門重送', async () => {
  const a = await join('hana'); clock += DAY;
  P.down = true; assert.equal((await hook('canceled', { subscriptionId: a.sid, status: 'canceled', canceledAt: iso(clock) })).status, 503); P.down = false;
  P.refunds = [{ creatorSubscriptionId: a.sid, refundedAt: null, refundFailedAt: iso(clock) }, { creatorSubscriptionId: 'other', refundedAt: iso(clock) }];
  assert.equal((await hook('canceled', { subscriptionId: a.sid, status: 'canceled', canceledAt: iso(clock) })).status, 200);
  assert.equal(await paid('hana'), true); clock = M(T0) + 1000; assert.equal(await paid('hana'), false);
});
await t('退款、取消通知都漏接：隔天對帳就收回；一天只多查一次', async () => {
  const a = await join('hugo'); P.refunds = [{ creatorSubscriptionId: a.sid, refundedAt: iso(clock) }]; clock += 2 * DAY;
  assert.equal(await paid('hugo'), false); assert.equal(row(a.id).status, 'refunded');
  await join('hope'); clock += 2 * DAY; assert.equal(await paid('hope'), true); const n = P.calls; await paid('hope'); assert.equal(P.calls, n);
});
await t('取消通知比付款通知先到、錢沒退成：這期照樣開通；真的退了就不開', async () => {
  for (const [sub, refunds, want] of [['jan', () => [], true], ['jim', sid => [{ creatorSubscriptionId: sid, refundedAt: iso(clock), paidAt: iso(clock) }], false]]) {
    const r = await call('checkout', { cookie: login(sub), body: { agree: true } }); assert.equal(r.status, 200, sub + JSON.stringify(r)); const sid = row(r.id).session_id;
    P.refunds = refunds(sid);
    await hook('canceled', { subscriptionId: sid, status: 'canceled', canceledAt: iso(clock) });
    await hook('checkout.completed', { sessionId: sid, merchantOrderNumber: r.id, status: 'completed', completedAt: iso(clock) });
    assert.equal(await paid(sub), want, sub);
  }
});
await t('退的是以前那期、現在這期已續扣：不收回', async () => {
  const a = await join('kay'); Object.assign(P.subs.get(a.sid), { status: 'active', lastChargedAt: iso(M(T0)), nextBillingAt: iso(M(M(T0))) });
  P.refunds = [{ creatorSubscriptionId: a.sid, refundedAt: iso(M(T0)), paidAt: iso(T0) }]; clock = M(T0) + 2 * DAY;
  assert.equal(await paid('kay'), true); assert.equal(row(a.id).status, 'active');
});
await t('取消通知先到、付款通知整個漏接：下次進站查付款頁補開', async () => {
  const c = login('lea'), r = await call('checkout', { cookie: c, body: { agree: true } }), sid = row(r.id).session_id;
  P.subs.set(sid, { id: sid, planId: PM, status: 'canceled', cancelAtPeriodEnd: true });
  Object.assign(P.sessions.get(sid), { status: 'completed', completedAt: iso(clock) });
  await hook('canceled', { subscriptionId: sid, status: 'canceled', canceledAt: iso(clock) });
  clock += 11 * 60_000; assert.equal(await paid('lea'), true); assert.equal(row(r.id).status, 'canceled');
});
await t('已預約停訂，晚到的是舊那期的退款通知：新這期不收回；退的是這期才收', async () => {
  const a = await join('max'); clock = M(T0) + DAY;
  Object.assign(P.subs.get(a.sid), { status: 'active', cancelAtPeriodEnd: true, cancelEffectiveAt: iso(M(M(T0))), lastChargedAt: iso(M(T0)), nextBillingAt: iso(M(M(T0))) });
  P.refunds = [{ creatorSubscriptionId: a.sid, refundedAt: iso(clock), paidAt: iso(T0) }];
  await hook('payment.refunded', { subscriptionId: a.sid, orderId: 'old', subscriptionCanceledByRefund: false }); assert.equal(await paid('max'), true);
  P.refunds = [{ creatorSubscriptionId: a.sid, refundedAt: iso(clock), paidAt: iso(M(T0)) }];
  await hook('payment.refunded', { subscriptionId: a.sid, orderId: 'new', subscriptionCanceledByRefund: false }); assert.equal(await paid('max'), false);
});
await t('續扣後查退款剛好失敗：十分鐘後再查，不用等一天', async () => {
  const a = await join('ned'); clock = M(T0) + DAY;
  Object.assign(P.subs.get(a.sid), { status: 'active', lastChargedAt: iso(M(T0)), nextBillingAt: iso(M(M(T0))) });
  P.refunds = [{ creatorSubscriptionId: a.sid, refundedAt: iso(clock), paidAt: iso(M(T0)) }]; P.ordersDown = true;
  assert.equal(await paid('ned'), true); const n = P.calls; clock += 60_000; await paid('ned'); assert.equal(P.calls, n, '十分鐘內不重查');
  P.ordersDown = false; clock += 10 * 60_000; assert.equal(await paid('ned'), false);
});
await t('續扣通知漏接、接著取消：已付的那期照樣看到期滿', async () => {
  const a = await join('olga'); clock = M(T0) + DAY;
  Object.assign(P.subs.get(a.sid), { status: 'canceled', lastChargedAt: iso(M(T0)), nextBillingAt: null });
  await hook('canceled', { subscriptionId: a.sid, status: 'canceled', canceledAt: iso(clock) });
  assert.equal(await paid('olga'), true); assert.equal(row(a.id).paid_until, M(M(T0)));
});
await t('查舊期退款的途中剛好續扣入帳：不收回新這期', async () => {
  const a = await join('paco'); clock = T0 + 20 * DAY; await call('cancel', { cookie: a.cookie, body: {} });
  P.refunds = [{ creatorSubscriptionId: a.sid, refundedAt: iso(clock), paidAt: iso(T0) }];
  P.duringOrders = () => raw.prepare('UPDATE member_subscriptions SET last_charged_at = ?, paid_until = ? WHERE id = ?').run(clock, M(clock), a.id);
  const r = await hook('payment.refunded', { subscriptionId: a.sid, orderId: 'race', subscriptionCanceledByRefund: false }); P.duringOrders = null;
  assert.equal(r.status, 503); assert.equal(await paid('paco'), true);
});
await t('查方案的空檔另一個分頁剛付完：不會再給第二張付款頁', async () => {
  const c = login('ivan'); let b = null;
  P.hook = async p => { if (p.startsWith('/plans/') && !b) { b = 1; P.hook = null; b = await join('ivan'); } };
  const r = await call('checkout', { cookie: c, body: { agree: true } }); P.hook = null;
  assert.equal(r.status, 409); assert.ok(!r.checkoutUrl); assert.equal(raw.prepare("SELECT COUNT(*) n FROM member_subscriptions WHERE member_sub = 'ivan'").get().n, 1);
});
await t('續扣通知漏接：到期主動查傳送門補上；查詢有節流；查不到且過寬限就關', async () => {
  const a = await join('ivy'); clock = M(T0) + 5 * DAY;
  P.down = true; assert.equal(await paid('ivy'), false);
  const n = P.calls; await paid('ivy'); assert.equal(P.calls, n, '10 分鐘內不重查');
  P.down = false; clock += 11 * 60_000;
  Object.assign(P.subs.get(a.sid), { nextBillingAt: iso(M(M(T0))), lastChargedAt: iso(M(T0)) });
  assert.equal(await paid('ivy'), true);
});
await t('首扣通知漏接：回返回頁或下次進官網都會自動開通', async () => {
  for (const [sub, back] of [['jay', true], ['kim', false]]) {
    const cookie = login(sub), o = await call('checkout', { cookie, body: { agree: true } });
    Object.assign(P.sessions.get(row(o.id).session_id), { status: 'completed', completedAt: iso(clock) });
    if (back) assert.equal((await call('status?id=' + o.id, { cookie })).member, true);
    clock += 60_000; assert.equal(await paid(sub), true);
  }
  assert.equal((await call('status?id=' + raw.prepare("SELECT id FROM member_subscriptions WHERE member_sub='jay'").get().id, { cookie: login('kim') })).status, 404, '不能看別人的');
});
await t('重複按：沿用同一張付款頁；銀行確認中不給再付；過期才開新的', async () => {
  const cookie = login('lee'), body = { agree: true }, a = await call('checkout', { cookie, body });
  assert.equal((await call('checkout', { cookie, body })).id, a.id);
  const s = P.sessions.get(row(a.id).session_id); clock += 60 * 60_000; s.status = 'initiated';
  assert.equal((await call('checkout', { cookie, body })).status, 409);
  s.status = 'expired'; clock += 60_000; const b = await call('checkout', { cookie, body });
  assert.equal(b.status, 200); assert.notEqual(b.id, a.id); assert.equal(row(a.id).status, 'expired');
});
await t('假通知、別的方案、金額不對、測試付款都換不到權限', async () => {
  const cookie = login('may'), o = await call('checkout', { cookie, body: { agree: true } }), sid = row(o.id).session_id;
  const ok = { sessionId: sid, merchantOrderNumber: o.id, status: 'completed', completedAt: iso(clock) };
  assert.equal((await hook('checkout.completed', ok, { secret: 'wrong' })).status, 401);
  for (const bad of [{ planId: 'x' }, { amount: 1 }, { amount: 999 }, { currency: 'USD' }, { mode: 'live' }, { merchantOrderNumber: 'jym_other' }]) assert.equal((await hook('checkout.completed', { ...ok, ...bad })).held, true, JSON.stringify(bad));
  assert.equal(row(o.id).status, 'pending');
  await hook('checkout.completed', { ...ok, amount: 200, appliedDiscount: { originalAmount: 250, finalAmount: 200 } }); assert.equal(await paid('may'), true, '合法折扣碼可以');
  assert.equal(await paid('may', { ...env, PORTALY_API_KEY: 'pcs_live_x' }), false); assert.equal(await paid('may', { ...env, PORTALY_API_KEY: '' }), false);
});
await t('關掉開賣後，既有會員的權限、停訂、續扣照常', async () => {
  const a = await join('ned'), e = { ...env, MEMBER_SUB_ENABLED: '0' };
  assert.equal(await paid('ned', e), true); assert.equal((await call('cancel', { cookie: a.cookie, body: {}, e })).status, 200);
});
await t('月底加一個月不會跳月；資料表還沒建時官網其他權限不受影響', async () => {
  assert.equal(iso(M(Date.parse('2027-01-31T04:00:00Z'))), '2027-02-28T04:00:00.000Z');
  assert.equal(iso(M(Date.parse('2027-12-31T04:00:00Z'))), '2028-01-31T04:00:00.000Z');
  const e = { ...env, COURSE_DB: { prepare() { throw new Error('no such table'); } } }, cfg = areaConfig(e, 'jiangyude.com');
  assert.deepEqual((await resolveIdentity(new Request(ORIGIN, { headers: { Cookie: login('oli') } }), redisClient(cfg, fetchImpl), cfg, clock)).tags, []);
});
await t('氖哥審：真的付了兩筆就自動停第二筆並記異常', async () => {
  const cookie = login('pam'), a = await call('checkout', { cookie, body: { agree: true } }), s1 = row(a.id).session_id;
  P.sessions.get(s1).status = 'expired'; clock += 60_000;
  const b = await call('checkout', { cookie, body: { agree: true } }), s2 = row(b.id).session_id;
  const done = (id, sid) => hook('checkout.completed', { sessionId: sid, merchantOrderNumber: id, status: 'completed', completedAt: iso(clock) });
  for (const x of [s1, s2]) P.subs.set(x, { id: x, planId: PM, status: 'active', cancelAtPeriodEnd: false, nextBillingAt: iso(M(clock)) });
  await done(a.id, s1); assert.equal(await paid('pam'), true); 
  assert.equal((await done(b.id, s2)).held, true);
  assert.equal(P.subs.get(s2).cancelAtPeriodEnd, true); assert.equal(P.subs.get(s1).cancelAtPeriodEnd, false); assert.ok(results().includes('anomaly:double-subscription'));
  assert.equal(row(b.id).status, 'canceled', '第二筆不能卡在待付款'); assert.equal(row(b.id).paid_until, 0);
  P.sessions.get(s2).status = 'completed'; P.refunds = [{ creatorSubscriptionId: s1, refundedAt: iso(clock) }]; await hook('canceled', { subscriptionId: s1, status: 'canceled', canceledAt: iso(clock) }); clock += 60 * 60_000;
  assert.equal(await paid('pam'), false, '第一筆結束後，第二筆不會憑空開權限');
});
await t('氖哥審：金額空白不算付款；狀態通知比付款通知先到也對得上', async () => {
  const cookie = login('quy'), o = await call('checkout', { cookie, body: { agree: true } }), sid = row(o.id).session_id, s = P.sessions.get(sid);
  for (const amount of [null, '', undefined]) assert.equal((await hook('checkout.completed', { sessionId: sid, merchantOrderNumber: o.id, status: 'completed', amount })).held, true);
  await hook('active', { subscriptionId: sid }); assert.equal(await paid('quy'), false, '沒付款不能靠狀態通知開');
  s.status = 'completed'; P.subs.set(sid, { id: sid, planId: PM, status: 'active', cancelAtPeriodEnd: true, cancelEffectiveAt: iso(M(clock)), nextBillingAt: null });
  await hook('cancel_requested', { subscriptionId: sid }); assert.equal(row(o.id).cancel_at_end, 1); assert.equal(await paid('quy'), true);
});
await t('氖哥審：取消通知漏接，期滿後照樣能重新加入；第三次失敗通知本身就收回', async () => {
  const a = await join('rex'); await call('cancel', { cookie: a.cookie, body: {} });
  clock = M(T0) + DAY; Object.assign(P.subs.get(a.sid), { status: 'canceled', canceledAt: iso(M(T0)) });
  assert.equal((await call('checkout', { cookie: a.cookie, body: { agree: true } })).status, 200);
  clock = T0; const b = await join('sue'); clock = M(T0) + DAY;
  await hook('payment.failed', { subscriptionId: b.sid, status: 'canceled', willCancel: true, failedAt: iso(clock) }); assert.equal(await paid('sue'), false);
});
await t('氖哥審：停訂後又恢復但沒同步到，下次扣款會把顯示改對；付款頁失敗馬上能重開', async () => {
  const a = await join('tom'); await call('cancel', { cookie: a.cookie, body: {} }); assert.equal(row(a.id).cancel_at_end, 1);
  Object.assign(P.subs.get(a.sid), { cancelAtPeriodEnd: false, cancelEffectiveAt: null }); clock = M(T0);
  await hook('payment.succeeded', { subscriptionId: a.sid, status: 'active', chargedAt: iso(clock), nextBillingAt: iso(M(clock)) }); assert.equal(row(a.id).cancel_at_end, 0);
  const cookie = login('uma'), o = await call('checkout', { cookie, body: { agree: true } }); P.sessions.get(row(o.id).session_id).status = 'failed'; clock += 60_000;
  const n = await call('checkout', { cookie, body: { agree: true } }); assert.equal(n.status, 200); assert.notEqual(n.id, o.id);
});
await t('氖哥複查：同步失敗回 503 等重送、不吞掉；停訂後退款也收回', async () => {
  const a = await join('vic'); await call('cancel', { cookie: a.cookie, body: {} });
  Object.assign(P.subs.get(a.sid), { cancelAtPeriodEnd: false, cancelEffectiveAt: null }); clock = M(T0);
  const n = { subscriptionId: a.sid, status: 'active', chargedAt: iso(clock), nextBillingAt: iso(M(clock)) };
  P.down = true; assert.equal((await hook('payment.succeeded', n)).status, 503); P.down = false;
  assert.equal((await hook('payment.succeeded', n)).status, 200); assert.equal(row(a.id).cancel_at_end, 0);
  await call('cancel', { cookie: a.cookie, body: {} });
  P.refunds = [{ creatorSubscriptionId: a.sid, refundedAt: iso(clock), paidAt: iso(clock) }];
  await hook('payment.refunded', { subscriptionId: a.sid, orderId: 'o9', subscriptionCanceledByRefund: false }); assert.equal(await paid('vic'), false);
});
await t('陪跑、人工開通、密語給的付費會員，不受月訂退款影響', async () => {
  const grants = JSON.stringify({ grants: { 'ak-wen': { label: '陪跑', tags: ['role:member:p3000'] } } });
  const e = { ...env, MEMBER_FILES: { get: async k => k === '_system/grants.json' ? { text: async () => grants, json: async () => JSON.parse(grants) } : null } };
  const tags = async sub => { const cfg = areaConfig(e, 'jiangyude.com'); return (await resolveIdentity(new Request(ORIGIN, { headers: { Cookie: '__Host-jy_sess=' + ('S' + sub).padEnd(44, 'x') } }), redisClient(cfg, fetchImpl), cfg, clock)).tags; };
  for (const [sub, left] of [['wen', 1], ['xia', 0], ['yan', 1]]) {
    const a = await join(sub);
    if (sub === 'yan') kv.set('member:user:yan', JSON.stringify({ sub: 'yan', name: 'yan', ptags: [{ t: 'role:member:p3000', exp: clock + 365 * DAY, l: '密語' }] }));
    assert.equal((await tags(sub)).length, 1);
    await hook('payment.refunded', { subscriptionId: a.sid, orderId: 'r-' + sub, subscriptionCanceledByRefund: true });
    assert.equal((await tags(sub)).length, left, sub);
  }
});
await t('未定規則改設定就會生效', async () => {
  const keep = { ...POLICY };
  try {
    const a = await join('zoe'); clock = M(T0) + DAY; P.down = true;
    assert.equal(await paid('zoe'), true); POLICY.graceDays = 0; assert.equal(await paid('zoe'), false);
    P.down = false; clock = T0; await call('cancel', { cookie: a.cookie, body: {} }); assert.equal(await paid('zoe'), true);
    POLICY.cancelKeepsPeriod = false; assert.equal(await paid('zoe'), false);
    Object.assign(POLICY, keep, { refundRevokesNow: false });
    for (const [sub, evs] of [['abe', ['payment.refunded', 'canceled']], ['bea', ['canceled', 'payment.refunded']]]) {
      const b = await join(sub);
      for (const ev of evs) await hook(ev, { subscriptionId: b.sid, orderId: 'k-' + sub, status: 'canceled', canceledAt: iso(clock), subscriptionCanceledByRefund: true });
      assert.equal(await paid(sub), true); clock = M(T0) + 1; assert.equal(await paid(sub), false); clock = T0;
    }
  } finally { Object.assign(POLICY, keep); }
});
await t('價格 250、每月自動；買之前可以買，買了就不能再買；兩個分頁同時按只有一筆', async () => {
  assert.deepEqual(PLAN, { price: 250, period: 'monthly' });
  const c = login('z6'); let m = await call('my', { cookie: c }); assert.equal(m.canBuy, true); assert.equal(m.price, 250); assert.equal(m.member, false);
  await Promise.all([call('checkout', { cookie: c, body: { agree: true } }), call('checkout', { cookie: c, body: { agree: true } })]);
  assert.equal(raw.prepare("SELECT COUNT(*) n FROM member_subscriptions WHERE member_sub = 'z6'").get().n, 1); assert.equal(P.created.at(-1).planId, PM);
  m = await call('my', { cookie: (await join('z7')).cookie }); assert.equal(m.canBuy, false); assert.equal(m.monthly.price, 250); assert.equal(m.monthly.nextCharge, M(T0));
  assert.deepEqual(coverage([], T0), { end: 0, member: false });
});
await t('剛查過、付款剛失敗，再按不會拿到失效的付款頁', async () => {
  const body = { agree: true }, cookie = login('z8'), o = await call('checkout', { cookie, body }), db = { prepare: q => { const x = D1.prepare(q); return !q.startsWith('UPDATE member_subscriptions SET checked_at') ? x : { bind: (...a) => ({ run: async () => { await hook('checkout.failed', { sessionId: row(o.id).session_id }); return x.bind(...a).run(); } }) }; } };
  const n = await call('checkout', { cookie, body, e: { ...env, COURSE_DB: db } }); assert.equal(n.status, 200); assert.notEqual(n.id, o.id); assert.ok(!n.reused);
});
const html = async (path, { cookie = '', e = env } = {}) => (await handleMembers({ env: e, request: new Request(ORIGIN + path, { headers: cookie ? { Cookie: cookie } : {} }) }, { fetch: fetchImpl, now: () => clock })).text();
await t('付費會員頁：沒開賣是佔位頁；開賣後看得到價格、退費與付款區；沒登入只給登入鈕', async () => {
  for (const e of [{ ...env, MEMBER_SUB_ENABLED: '' }, { ...env, PORTALY_API_KEY: '' }]) { const h = await html('/members/plus/', { e }); assert.ok(h.includes('還在規劃中') && !h.includes('NT$250') && !h.includes('member-plus.js')); }
  const g = await html('/members/plus/'); assert.ok(g.includes('NT$250') && g.includes('7 天內') && g.includes('使用 Google 登入') && !g.includes('id="jy-plus"'));
  const u = await html('/members/plus/', { cookie: login('page1') }); assert.ok(u.includes('id="jy-plus"') && u.includes('/member-plus.js?v='));
});
await t('停賣後，已經訂的人仍看得到自己的訂閱，其他人看到佔位頁', async () => {
  const c = login('page2'); await join('page2'); const e = { ...env, MEMBER_SUB_ENABLED: '0' };
  assert.ok((await html('/members/plus/', { cookie: c, e })).includes('id="jy-plus"'));
  assert.ok((await html('/members/plus/', { cookie: login('page3'), e })).includes('還在規劃中'));
});
await t('開賣後各會員頁沒有「還不能加入」；要換掉的每一句在原文都還在', async () => {
  const off = { ...env, MEMBER_SUB_ENABLED: '0' }, pages = ['/members/', '/members/about/'], cs = ['', login('page4')];
  let before = '', after = '';
  for (const p of pages) for (const cookie of cs) { before += await html(p, { cookie, e: off }); after += await html(p, { cookie }); }
  for (const [a] of OPEN_TEXT) assert.ok(before.includes(a), '原文找不到：' + a);
  assert.ok(!/還不能加入|還沒有付款的地方|開放前不收錢/.test(after));
});
await t('正式金鑰一放上去，線上課不會跟著開賣；要另外開 COURSE_SELL_ENABLED', async () => {
  const live = { ...env, COURSE_ENABLED: '1', PORTALY_API_KEY: 'pcs_live_fake' };
  assert.deepEqual([courseConfig(live).sell, courseConfig(live).pay], [false, true]);
  assert.equal(courseConfig({ ...live, COURSE_SELL_ENABLED: '1' }).sell, true);
  assert.equal(courseConfig({ ...live, PORTALY_API_KEY: 'pcs_test_fake' }).sell, true);
  const r = await handleCourse({ env: live, request: new Request(ORIGIN + '/member/course/catalog') }, { fetch: fetchImpl, now: () => clock });
  const d = await r.json(); assert.equal(r.status, 200); assert.ok(d.offers.length && d.offers.every(o => o.forSale === false));
  const k = await handleCourse({ env: live, request: new Request(ORIGIN + '/member/course/checkout', { method: 'POST', body: '{}', headers: { Cookie: login('page5'), Origin: ORIGIN, 'X-JY-Member': '1' } }) }, { fetch: fetchImpl, now: () => clock }); assert.equal(k.status, 503);
});

console.log(`\n全部 ${pass} 項通過`);
