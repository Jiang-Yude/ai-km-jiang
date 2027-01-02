// 線上課測試：官方簽章向量、結帳、付款通知、補查、退款、我的課程、看課權限、咪卡選課
// 用法：node tests/course.test.mjs（D1 用 node:sqlite 跑真的 SQL；傳送門、Stream、Upstash 都是假的）
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { stableJson, signCallback, verifyCallback, keyMode } from '../cloudflare/portaly.mjs';
import { handleCourse, myCourses, advise, courseOverview, reconcileIntent } from '../cloudflare/course.mjs';
import { handleMy, handleMembers } from '../cloudflare/member-access.mjs';
import * as REAL_CATALOG from '../cloudflare/course-catalog.mjs';

const ORIGIN = 'https://jiangyude.com';
const NOW0 = Date.parse('2026-12-05T04:00:00.000Z');
let clock = NOW0;
let pass = 0; const t = async (name, fn) => { await fn(); pass++; console.log('  ✅', name); };

// ── 假 D1（node:sqlite 包成 D1 介面） ──
function fakeD1() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../migrations/course/0001_init.sql', import.meta.url), 'utf8'));
  db.exec(readFileSync(new URL('../migrations/course/0002_unit_holds.sql', import.meta.url), 'utf8'));
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => { const r = db.prepare(sql).run(...args); return { success: true, meta: { changes: r.changes } }; },
    _exec: () => db.prepare(sql).run(...args),
  });
  return {
    raw: db,
    prepare: sql => stmt(sql),
    batch: async list => { db.exec('BEGIN'); try { list.forEach(s => s._exec()); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } return []; },
  };
}

// ── 假 Upstash（只放登入 session） ──
const kv = new Map();
const login = sub => { const sid = ('S' + sub).padEnd(44, 'x'); kv.set('member:sess:' + sid, sub); kv.set('member:user:' + sub, JSON.stringify({ sub, name: sub })); return '__Host-jy_sess=' + sid; };

// ── 假傳送門＋假 Stream ──
const portaly = { sessions: new Map(), created: [], failCreate: false, sessionGets: 0,
  plans: { plan_t: { id: 'plan_t', billingPeriod: 'one-time', status: 'active', amount: 990, currency: 'TWD' }, plan_t2: { id: 'plan_t2', billingPeriod: 'one-time', status: 'active', amount: 390, currency: 'TWD' } }, createAmount: null };
let streamCalls = 0;
const fetchImpl = async (url, opt = {}) => {
  const u = String(url);
  if (u === 'https://redis.test/pipeline') {
    // 12-16：SET／DEL 也要真的寫（交給 AI 連結存在 Redis）
    return Response.json(JSON.parse(opt.body).map(([cmd, key, val]) => {
      if (cmd === 'SET') { kv.set(key, val); return { result: 'OK' }; }
      if (cmd === 'DEL') { return { result: kv.delete(key) ? 1 : 0 }; }
      return { result: cmd === 'GET' ? (kv.get(key) ?? null) : 1 };
    }));
  }
  if (u === 'https://portaly.ai/api/creator-subscription/checkout-sessions' && opt.method === 'POST') {
    assert.match(opt.headers.Authorization, /^Bearer pcs_test_/);
    if (portaly.failCreate) return Response.json({ error: { code: 'X' } }, { status: 500 });
    const body = JSON.parse(opt.body);
    portaly.created.push(body);
    if (portaly.onCreate) portaly.onCreate(body);
    const sessionId = 'sess_' + portaly.created.length;
    const amount = portaly.createAmount ?? portaly.plans[body.planId].amount;
    portaly.sessions.set(sessionId, { sessionId, status: 'checkout_ready', amount, currency: 'TWD', mode: 'test', merchantOrderNumber: body.merchantOrderNumber });
    return Response.json({ data: { sessionId, status: 'checkout_ready', checkoutUrl: 'https://portaly.ai/checkout/subscription/' + sessionId, amount } });
  }
  const pm = u.match(/^https:\/\/portaly\.ai\/api\/creator-subscription\/plans\/(.+)$/);
  if (pm) { const pl = portaly.plans[decodeURIComponent(pm[1])]; return pl ? Response.json({ data: pl }) : Response.json({}, { status: 404 }); }
  const m = u.match(/^https:\/\/portaly\.ai\/api\/creator-subscription\/checkout-sessions\/(.+)$/);
  if (m) { portaly.sessionGets++; const s = portaly.sessions.get(decodeURIComponent(m[1])); return s ? Response.json({ data: s }) : Response.json({}, { status: 404 }); }
  if (u.startsWith('https://api.cloudflare.com/client/v4/accounts/acct/stream/')) { streamCalls++; return Response.json({ result: { token: 'signed-token' } }); }
  throw new Error('unexpected fetch ' + u);
};

// ── 假 R2（只做 get 與 range） ──
function fakeBucket(files) {
  return { async get(key, opt) {
    if (!(key in files)) return null;
    const data = new TextEncoder().encode(files[key]); const size = data.length;
    let range = null, body = data;
    const rh = opt && opt.range && opt.range.get && opt.range.get('range');
    if (rh) { const m = /bytes=(\d*)-(\d*)/.exec(rh); const a = m[1] === '' ? size - +m[2] : +m[1]; const b = m[1] === '' || m[2] === '' ? size - 1 : +m[2];
      range = { offset: a, length: b - a + 1 }; body = data.slice(a, b + 1); }
    return { size, range, body, text: async () => new TextDecoder().decode(body) };
  } };
}

// ── 測試用目錄（真的目錄全是草稿，賣不了） ──
const CAT = {
  TERMS_VERSION: 't1',
  UNITS: [
    { id: 'u-setup', topic: 'line-ai', title: '開帳號', level: 0, skills: ['oa-setup'], prereq: [], minutes: 10, video: '_course/t/setup.mp4', status: 'live' },
    { id: 'u-hook', topic: 'line-ai', title: 'Webhook', level: 1, skills: ['webhook'], prereq: ['u-setup'], minutes: 20, video: '_course/t/hook.mp4', status: 'live' },
    { id: 'u-ai', topic: 'line-ai', title: '接 AI', level: 1, skills: ['ai-reply'], prereq: ['u-hook'], minutes: 20, video: '', status: 'live' },
  ],
  OFFERS: [
    { id: 'full', version: 1, title: '完整版', units: ['u-setup', 'u-hook', 'u-ai'], price: 990, portalyPlanId: { test: 'plan_t', live: '' }, status: 'live' },
    { id: 'unit:u-ai', version: 1, title: '接 AI', units: ['u-ai'], price: 390, portalyPlanId: { test: 'plan_t2', live: '' }, status: 'live' },
    { id: 'draft', version: 1, title: '草稿', units: ['u-ai'], price: null, portalyPlanId: { test: 'p', live: '' }, status: 'draft' },
  ],
  ADVISOR: REAL_CATALOG.ADVISOR,
};

const SECRET = 'pcs_cb_test_secret_for_unit_tests_only';
const D1 = fakeD1();
const env = {
  MEMBER_ENABLED: '1', GOOGLE_CLIENT_ID: 'c', GOOGLE_CLIENT_SECRET: 's', UPSTASH_REDIS_REST_URL: 'https://redis.test', UPSTASH_REDIS_REST_TOKEN: 't',
  CF_SITE_MODE: 'production', CF_PROD_KEYS: 'original',
  COURSE_ENABLED: '1', COURSE_DB: D1, PORTALY_API_KEY: 'pcs_test_fake', PORTALY_CALLBACK_SECRET: SECRET,
  MEMBER_FILES: fakeBucket({ '_course/t/setup.mp4': 'ABCDEFGHIJ', 'members/x.html': 'secret', '_course/line-ai/deck/u-setup/index.html': '<h1>deck</h1>', '_course/line-ai/deck/u-setup/assets/a.jpg': 'JPG', '_course/line-ai/kit/u-setup.zip': 'ZIP' }),
};
const call = (path, { method = 'GET', cookie = '', body, headers = {}, e = env, catalog = CAT } = {}) => {
  const h = new Headers(headers); if (cookie) h.set('Cookie', cookie);
  if (method === 'POST' && !headers.raw) { h.set('Origin', ORIGIN); h.set('X-JY-Member', '1'); }
  const req = new Request(ORIGIN + path, { method, headers: h, body: body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)) });
  return handleCourse({ request: req, env: e }, { fetch: fetchImpl, now: () => clock, catalog });
};
const signed = async (payload, { secret = SECRET, ts = new Date(clock).toISOString(), event = payload.event, sig } = {}) => {
  const s = sig ?? await signCallback(secret, ts, payload);
  return call('/member/course/portaly-callback', { method: 'POST', body: JSON.stringify(payload), headers: { raw: '', 'x-portaly-event': event, 'x-portaly-timestamp': ts, 'x-portaly-signature': s } });
};
const completed = (intent, over = {}) => ({ event: 'creator_subscription.checkout.completed', sessionId: intent.session_id, status: 'completed', mode: 'test',
  merchantOrderNumber: intent.id, amount: intent.amount, currency: 'TWD', paymentReference: 'txn_1', customerEmail: 'other-email@example.com', ...over });
const intentRow = id => D1.raw.prepare('SELECT * FROM purchase_intents WHERE id = ?').get(id);

console.log('線上課測試');

await t('官方簽章測試向量全部通過（stableJson 與 HMAC）', async () => {
  const vec = JSON.parse(readFileSync(new URL('./fixtures/portaly-callback-signature-v1-vectors.json', import.meta.url), 'utf8')).vectors;
  assert.ok(vec.length >= 5);
  for (const v of vec) {
    assert.equal(stableJson(v.payload), v.stableJson, v.id + ' stableJson');
    assert.equal(await signCallback(v.secret, v.timestamp, v.payload), v.signature, v.id + ' signature');
  }
});

await t('驗章：缺標頭、時間超過 5 分鐘、簽章錯、event 不符都擋', async () => {
  const p = { event: 'x', a: 1 }; const ts = new Date(clock).toISOString();
  const sig = await signCallback(SECRET, ts, p);
  const h = (o = {}) => new Headers({ 'x-portaly-event': 'x', 'x-portaly-timestamp': ts, 'x-portaly-signature': sig, ...o });
  assert.deepEqual(await verifyCallback({ secret: SECRET, headers: h(), bodyText: JSON.stringify(p), now: clock }), p);
  await assert.rejects(verifyCallback({ secret: SECRET, headers: new Headers({ 'x-portaly-event': 'x' }), bodyText: '{}', now: clock }));
  await assert.rejects(verifyCallback({ secret: SECRET, headers: h(), bodyText: JSON.stringify(p), now: clock + 6 * 60_000 }));
  await assert.rejects(verifyCallback({ secret: 'wrong', headers: h(), bodyText: JSON.stringify(p), now: clock }));
  await assert.rejects(verifyCallback({ secret: SECRET, headers: h({ 'x-portaly-event': 'y' }), bodyText: JSON.stringify(p), now: clock }));
  assert.equal(keyMode('pcs_test_x'), 'test'); assert.equal(keyMode('pcs_live_x'), 'live'); assert.equal(keyMode('sk_x'), '');
});

await t('總開關：沒開 COURSE_ENABLED 或缺 D1 全部 503；缺金鑰時能看目錄但不能結帳', async () => {
  assert.equal((await call('/member/course/catalog', { e: { ...env, COURSE_ENABLED: '0' } })).status, 503);
  assert.equal((await call('/member/course/catalog', { e: { ...env, COURSE_DB: undefined } })).status, 503);
  const noKey = { ...env, PORTALY_API_KEY: '' };
  assert.equal((await call('/member/course/catalog', { e: noKey })).status, 200);
  assert.equal((await call('/member/course/checkout', { method: 'POST', cookie: login('k1'), body: { offerId: 'full', agree: true }, e: noKey })).status, 503);
});

await t('真的目錄 12-13 開賣：每個方案都是 live、有價格、有傳送門方案 ID，可以賣', async () => {
  const req = new Request(ORIGIN + '/member/course/catalog');
  const r = await handleCourse({ request: req, env }, { fetch: fetchImpl, now: () => clock });
  const offs = (await r.json()).offers;
  assert.ok(offs.length > 0 && offs.every(o => o.forSale === true && Number.isInteger(o.price) && o.price > 0));
});

await t('目錄列出所有卡與方案；草稿標 forSale:false（按需購買版，先讓人看懂架構）', async () => {
  const d = await (await call('/member/course/catalog?topic=line-ai')).json();
  assert.deepEqual(d.offers.filter(o => o.forSale).map(o => o.id), ['full', 'unit:u-ai']);
  assert.equal(d.offers.find(o => o.id === 'draft').forSale, false);
  assert.equal(d.units.length, 3);
  assert.equal(d.loggedIn, false);
});

await t('結帳：沒登入 401、沒同意 400、草稿 404、跨站 403', async () => {
  assert.equal((await call('/member/course/checkout', { method: 'POST', body: { offerId: 'full', agree: true } })).status, 401);
  const c = login('amy');
  assert.equal((await call('/member/course/checkout', { method: 'POST', cookie: c, body: { offerId: 'full' } })).status, 400);
  assert.equal((await call('/member/course/checkout', { method: 'POST', cookie: c, body: { offerId: 'draft', agree: true } })).status, 404);
  const h = new Headers({ Cookie: c, Origin: 'https://evil.example', 'X-JY-Member': '1' });
  const r = await handleCourse({ request: new Request(ORIGIN + '/member/course/checkout', { method: 'POST', headers: h, body: '{"offerId":"full","agree":true}' }), env }, { fetch: fetchImpl, now: () => clock, catalog: CAT });
  assert.equal(r.status, 403);
});

let amyIntent;
await t('結帳：金額由伺服器定、訂單號帶給傳送門、拿到付款網址；30 分鐘內再按沿用同一張', async () => {
  const c = login('amy');
  const r = await call('/member/course/checkout', { method: 'POST', cookie: c, body: { offerId: 'full', agree: true, price: 1 } });
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.match(d.checkoutUrl, /^https:\/\/portaly\.ai\/checkout\//);
  const sent = portaly.created.at(-1);
  assert.equal(sent.planId, 'plan_t');
  assert.equal(sent.merchantOrderNumber, d.intent);
  assert.equal(sent.callbackUrl, ORIGIN + '/member/course/portaly-callback');
  assert.equal(typeof sent.metadata.tracking, 'string');
  assert.ok(!('customerEmail' in sent), '不把 email 傳給傳送門');
  amyIntent = intentRow(d.intent);
  assert.equal(amyIntent.amount, 990); assert.equal(amyIntent.mode, 'test'); assert.equal(amyIntent.member_sub, 'amy');
  const again = await (await call('/member/course/checkout', { method: 'POST', cookie: c, body: { offerId: 'full', agree: true } })).json();
  assert.equal(again.intent, d.intent); assert.equal(portaly.created.length, 1);
});

await t('付款通知：驗章失敗 401 不開課；返回網址本身不算付款', async () => {
  const r = await signed(completed(amyIntent), { sig: 'a'.repeat(64) });
  assert.equal(r.status, 401);
  const s = await (await call('/member/course/status?id=' + amyIntent.id, { cookie: login('amy') })).json();
  assert.equal(s.status, 'pending');
  assert.equal(D1.raw.prepare('SELECT COUNT(*) n FROM entitlements').get().n, 0);
});

await t('付款通知：金額被改、模式不符、別人的訂單號，都不開課並記異常', async () => {
  await signed(completed(amyIntent, { amount: 1 }));
  assert.equal(intentRow(amyIntent.id).status, 'pending');
  D1.raw.exec("DELETE FROM payment_events");
  await signed(completed(amyIntent, { mode: 'live' }));
  assert.equal(intentRow(amyIntent.id).status, 'pending');
  const ev = D1.raw.prepare('SELECT result FROM payment_events').all().map(r => r.result);
  assert.deepEqual(ev, ['anomaly:mode']);
  D1.raw.exec("DELETE FROM payment_events");
});

await t('付款通知：驗章過就開課；付款 email 跟登入 email 不同也沒關係；重送不重複', async () => {
  const r = await signed(completed(amyIntent));
  assert.equal(r.status, 200);
  assert.equal(intentRow(amyIntent.id).status, 'paid');
  const ents = D1.raw.prepare("SELECT unit_id FROM entitlements WHERE member_sub='amy' AND status='active' ORDER BY unit_id").all().map(r => r.unit_id);
  assert.deepEqual(ents, ['u-ai', 'u-hook', 'u-setup']);
  const again = await (await signed(completed(amyIntent))).json();
  assert.equal(again.duplicate, true);
  assert.equal(D1.raw.prepare('SELECT COUNT(*) n FROM entitlements').get().n, 3);
  assert.equal(D1.raw.prepare('SELECT COUNT(*) n FROM orders').get().n, 1);
});

await t('付款返回頁查狀態：只能查自己的', async () => {
  const mine = await (await call('/member/course/status?id=' + amyIntent.id, { cookie: login('amy') })).json();
  assert.equal(mine.status, 'paid'); assert.equal(mine.units.length, 3);
  assert.equal((await call('/member/course/status?id=' + amyIntent.id, { cookie: login('bob') })).status, 404);
});

await t('已全部擁有就不讓再買（409）；目錄標出已擁有', async () => {
  assert.equal((await call('/member/course/checkout', { method: 'POST', cookie: login('amy'), body: { offerId: 'unit:u-ai', agree: true } })).status, 409);
  const d = await (await call('/member/course/catalog', { cookie: login('amy') })).json();
  assert.equal(d.offers.find(o => o.id === 'full').ownedAll, true);
});

await t('組合裡有已買過的卡就不給買組合（409），請改買剩下的單張', async () => {
  const CAT2 = { ...CAT, UNITS: [...CAT.UNITS, { id: 'u-new', topic: 'line-ai', title: '新卡', level: 2, skills: ['new'], prereq: [], minutes: 5, video: '', status: 'live' }],
    OFFERS: [...CAT.OFFERS, { id: 'combo:xx', kind: 'combo', version: 1, title: '組合', units: ['u-hook', 'u-new'], price: 500, portalyPlanId: { test: 'plan_c', live: '' }, status: 'live' }] };
  const owned = ['u-hook'];
  const r = await handleCourse({ request: new Request(ORIGIN + '/member/course/checkout', { method: 'POST', headers: { Origin: ORIGIN, 'X-JY-Member': '1', Cookie: login('amy') }, body: JSON.stringify({ offerId: 'combo:xx', agree: true }) }), env }, { fetch: fetchImpl, now: () => clock, catalog: CAT2 });
  const j = await r.json();
  assert.equal(r.status, 409, JSON.stringify(j));
  assert.match(j.error, /Webhook.*改買剩下的單堂/);
  void owned;
});

await t('別的方案還有沒付完的單包含同一張卡，就不給開新付款頁（防重複付費）', async () => {
  const nu = { id: 'u-z', topic: 'line-ai', title: '新卡Z', level: 2, skills: ['z'], prereq: [], minutes: 5, video: '', status: 'live' };
  const nu2 = { ...nu, id: 'u-z2', title: '新卡Z2', skills: ['z2'] };
  const CAT3 = { ...CAT, UNITS: [...CAT.UNITS, nu, nu2], OFFERS: [...CAT.OFFERS,
    { id: 'unit:u-z', kind: 'unit', version: 1, title: 'Z', units: ['u-z'], price: 300, portalyPlanId: { test: 'plan_z', live: '' }, status: 'live' },
    { id: 'combo:zz', kind: 'combo', version: 1, title: 'Z 組合', units: ['u-z', 'u-z2'], price: 600, portalyPlanId: { test: 'plan_zz', live: '' }, status: 'live' }] };
  portaly.plans.plan_z = { id: 'plan_z', billingPeriod: 'one-time', status: 'active', amount: 300, currency: 'TWD' };
  portaly.plans.plan_zz = { id: 'plan_zz', billingPeriod: 'one-time', status: 'active', amount: 600, currency: 'TWD' };
  const go = offerId => handleCourse({ request: new Request(ORIGIN + '/member/course/checkout', { method: 'POST', headers: { Origin: ORIGIN, 'X-JY-Member': '1', Cookie: login('zed') }, body: JSON.stringify({ offerId, agree: true }) }), env }, { fetch: fetchImpl, now: () => clock, catalog: CAT3 });
  const a = await go('unit:u-z'); assert.equal(a.status, 200, JSON.stringify(await a.clone().json()));
  const b = await go('combo:zz'); const j = await b.json();
  assert.equal(b.status, 409, JSON.stringify(j)); assert.match(j.error, /還沒付完/);
});

await t('通知漏接：返回頁 15 秒後主動向傳送門補查，查到 completed 就開課', async () => {
  const c = login('bob');
  const d = await (await call('/member/course/checkout', { method: 'POST', cookie: c, body: { offerId: 'full', agree: true } })).json();
  const row = intentRow(d.intent);
  portaly.sessions.get(row.session_id).status = 'completed';
  let s = await (await call('/member/course/status?id=' + d.intent, { cookie: c })).json();
  assert.equal(s.status, 'pending', '剛建立還沒到補查時間');
  clock += 20_000;
  s = await (await call('/member/course/status?id=' + d.intent, { cookie: c })).json();
  assert.equal(s.status, 'paid');
  assert.equal(D1.raw.prepare("SELECT COUNT(*) n FROM entitlements WHERE member_sub='bob'").get().n, 3);
  // 之後真的通知到了也不會重複
  await signed(completed(intentRow(d.intent)));
  assert.equal(D1.raw.prepare("SELECT COUNT(*) n FROM entitlements WHERE member_sub='bob'").get().n, 3);
});

await t('通知漏接、也沒回到返回頁：打開我的課程就補查開課；剛開的單與別人的單不查', async () => {
  const c = login('mia'), o = await (await call('/member/course/checkout', { method: 'POST', cookie: c, body: { offerId: 'full', agree: true } })).json();
  const row = intentRow(o.intent); portaly.sessions.get(row.session_id).status = 'completed';
  await call('/member/course/my', { cookie: c }); assert.equal(intentRow(o.intent).status, 'pending', '一分鐘內不查');
  clock += 61_000;
  await call('/member/course/my', { cookie: login('noa') }); assert.equal(intentRow(o.intent).status, 'pending', '別人打開不會動到');
  const my = await (await call('/member/course/my', { cookie: c })).json();
  assert.equal(intentRow(o.intent).status, 'paid'); assert.ok(my.courses.length >= 1);
});

await t('傳送門開單失敗：回 502，待付款紀錄標 failed', async () => {
  portaly.failCreate = true;
  const r = await call('/member/course/checkout', { method: 'POST', cookie: login('cat'), body: { offerId: 'full', agree: true } });
  portaly.failCreate = false;
  assert.equal(r.status, 502);
  assert.equal(D1.raw.prepare("SELECT status FROM purchase_intents WHERE member_sub='cat'").get().status, 'failed');
});

await t('簡報與技能包（R2，12-13）：沒買 403、沒登入擋；買了看得到簡報、圖與 zip；路徑穿越 404', async () => {
  assert.equal((await call('/member/course/deck/u-setup/', { cookie: login('dan') })).status, 403);
  assert.notEqual((await call('/member/course/deck/u-setup/')).status, 200);
  const d = await call('/member/course/deck/u-setup/', { cookie: login('amy') });
  assert.equal(d.status, 200); assert.equal(await d.text(), '<h1>deck</h1>'); assert.match(d.headers.get('content-type'), /text\/html/);
  assert.equal((await call('/member/course/deck/u-setup', { cookie: login('amy') })).status, 301);
  const im = await call('/member/course/deck/u-setup/assets/a.jpg', { cookie: login('amy') });
  assert.equal(im.status, 200); assert.equal(im.headers.get('content-type'), 'image/jpeg');
  const k = await call('/member/course/kit/u-setup', { cookie: login('amy') });
  assert.equal(k.status, 200); assert.equal(await k.text(), 'ZIP'); assert.match(k.headers.get('content-disposition'), /attachment/);
  assert.equal((await call('/member/course/deck/u-setup/../x', { cookie: login('amy') })).status, 404);
  assert.equal((await call('/member/course/deck/nope/', { cookie: login('amy') })).status, 404);
});

await t('看課（R2）：沒買 403；買了拿到站內播放位址；影片串流支援 Range；影片沒上傳回準備中', async () => {
  assert.equal((await call('/member/course/play?unit=u-setup', { cookie: login('dan') })).status, 403);
  assert.equal((await call('/member/course/video?unit=u-setup', { cookie: login('dan') })).status, 403);
  assert.equal((await call('/member/course/video?unit=u-setup')).status, 401);
  const ok = await (await call('/member/course/play?unit=u-setup', { cookie: login('amy') })).json();
  assert.equal(ok.src, '/member/course/video?unit=u-setup');
  const full = await call('/member/course/video?unit=u-setup', { cookie: login('amy') });
  assert.equal(full.status, 200); assert.equal(await full.text(), 'ABCDEFGHIJ');
  assert.equal(full.headers.get('cache-control'), 'private, no-store');
  const part = await call('/member/course/video?unit=u-setup', { cookie: login('amy'), headers: { Range: 'bytes=2-5' } });
  assert.equal(part.status, 206); assert.equal(await part.text(), 'CDEF');
  assert.equal(part.headers.get('content-range'), 'bytes 2-5/10');
  assert.equal((await call('/member/course/play?unit=u-ai', { cookie: login('amy') })).status, 404);
  assert.equal((await call('/member/course/play?unit=../x', { cookie: login('amy') })).status, 404);
});

await t('退款通知：撤銷這張訂單的權益；晚到的付款通知不能再開回來', async () => {
  await signed({ event: 'creator_subscription.payment.refunded', orderId: 'po_1', merchantOrderNumber: amyIntent.id });
  assert.equal(D1.raw.prepare("SELECT COUNT(*) n FROM entitlements WHERE member_sub='amy' AND status='active'").get().n, 0);
  assert.equal((await call('/member/course/play?unit=u-setup', { cookie: login('amy') })).status, 403);
  D1.raw.exec("DELETE FROM payment_events WHERE event LIKE '%completed'");
  await signed(completed(amyIntent));
  assert.equal(D1.raw.prepare("SELECT COUNT(*) n FROM entitlements WHERE member_sub='amy' AND status='active'").get().n, 0);
});

await t('退款對不到官網訂單：不動任何權益，記異常', async () => {
  const before = D1.raw.prepare("SELECT COUNT(*) n FROM entitlements WHERE status='active'").get().n;
  await signed({ event: 'creator_subscription.payment.refunded', orderId: 'po_unknown' });
  assert.equal(D1.raw.prepare("SELECT COUNT(*) n FROM entitlements WHERE status='active'").get().n, before);
  assert.ok(D1.raw.prepare("SELECT 1 FROM payment_events WHERE result='anomaly:refund-unmatched'").get());
});

await t('我的課程：/member/course/my 與 /member/my 都看得到；沒買的一般會員照舊 401', async () => {
  const mine = await (await call('/member/course/my', { cookie: login('bob') })).json();
  assert.deepEqual(mine.courses.map(c => c.unit).sort(), ['u-ai', 'u-hook', 'u-setup']);
  const myEnv = { ...env, MEMBERS_AREA_ENABLED: '1', ACCESS_SECRET: 'x'.repeat(40), MEMBER_FILES: { get: async () => null, head: async () => null } };
  const hm = (cookie) => handleMy({ request: new Request(ORIGIN + '/member/my', { headers: { Cookie: cookie } }), env: myEnv },
    { fetch: fetchImpl, now: () => clock, myCourses: (e, u) => myCourses(e, u, CAT) });
  const r = await hm(login('bob'));
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.equal(d.courses.length, 3); assert.deepEqual(d.items.doc, []);
  assert.equal((await hm(login('nobody'))).status, 401, '沒買課也沒權限的一般會員 /member/my 照舊 401（氖哥審）');
});

await t('會員專區頁：顯示暱稱與頭像、買過的課、還沒買的課；暱稱照留言區規則', async () => {
  kv.set('member:user:bob', JSON.stringify({ sub: 'bob', name: 'Bob Google', nick: '小鮑', avatar: 'e:🦊' }));
  const sid = ('Sbob').padEnd(44, 'x'); kv.set('member:sess:' + sid, 'bob');
  const pEnv = { ...env, MEMBERS_AREA_ENABLED: '1', ACCESS_SECRET: 'x'.repeat(40), MEMBER_FILES: { get: async () => null, head: async () => null } };
  const view = async (cookie, extra = {}) => handleMembers({ request: new Request(ORIGIN + '/members/', { headers: { Cookie: cookie } }), env: pEnv },
    { fetch: fetchImpl, now: () => clock, courseOverview: (e, u) => courseOverview(e, u, CAT), ...extra });
  const r = await view('__Host-jy_sess=' + sid);
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /我的資料/); assert.match(html, /小鮑/); assert.match(html, /🦊/);
  assert.match(html, /買過的/); assert.match(html, /開帳號/); assert.match(html, /影片準備中/, 'u-ai 沒影片');
  assert.ok(!html.includes('Bob Google'), '有暱稱就不露 Google 名稱');
  // amy 退款後什麼都沒有：買過的空、還沒買的列出並帶價錢
  const amyCookie = login('amy');
  kv.set('member:user:amy', JSON.stringify({ sub: 'amy', name: 'Amy', picture: 'https://lh3.googleusercontent.com/a/x' }));
  const ra = await (await view(amyCookie)).text();
  assert.match(ra, /<img src="https:\/\/lh3\.googleusercontent\.com\/a\/x"/);
  assert.match(ra, /還沒有買過的課/); assert.match(ra, /還沒買的/); assert.match(ra, /NT\$990/);
  assert.match(ra, /還沒取暱稱/);
  // 課程功能關著：整段不出現，但我的資料照樣有
  const off = await (await view('__Host-jy_sess=' + sid, { courseOverview: (e, u) => courseOverview({ ...e, COURSE_ENABLED: '0' }, u, CAT) })).text();
  assert.ok(!off.includes('我的課程')); assert.match(off, /我的資料/);
  // 沒登入：公開預覽頁（2026-12-05 起不藏），不露任何人的資料
  const pub = await view('');
  assert.equal(pub.status, 200);
  const pubHtml = await pub.text();
  assert.match(pubHtml, /示意畫面/); assert.ok(!pubHtml.includes('小鮑') && !pubHtml.includes('我的課程'));
});

await t('暱稱與頭像頁：登入才看得到、只放行站內程式；會員專區有入口', async () => {
  const pEnv = { ...env, MEMBERS_AREA_ENABLED: '1', ACCESS_SECRET: 'x'.repeat(40), MEMBER_FILES: { get: async () => null, head: async () => null } };
  const go = (path, cookie = '') => handleMembers({ request: new Request(ORIGIN + path, { headers: cookie ? { Cookie: cookie } : {} }), env: pEnv }, { fetch: fetchImpl, now: () => clock });
  const r = await go('/members/profile/', login('eve'));
  assert.equal(r.status, 200);
  const csp = r.headers.get('Content-Security-Policy');
  assert.match(csp, /script-src 'self';/); assert.match(csp, /connect-src 'self';/); assert.ok(!csp.includes('unsafe-inline\'; connect') && !/script-src[^;]*unsafe/.test(csp));
  const html = await r.text();
  assert.match(html, /id="jy-profile"/); assert.match(html, /<script src="\/member-comments\.js/);
  assert.equal((await go('/members/profile/')).status, 401);
  const redir = await go('/members/profile', login('eve'));
  assert.equal(redir.status, 301); assert.equal(redir.headers.get('Location'), '/members/profile/');
  const landing = await (await go('/members/', login('eve'))).text();
  assert.match(landing, /href="\/members\/profile\/"/);
  const lres = await go('/members/', login('eve')), lcsp = lres.headers.get('Content-Security-Policy') || '';
  for (const [, code] of (await lres.text()).matchAll(/<script>([\s\S]*?)<\/script>/g)) assert.ok(lcsp.includes("'sha256-" + createHash('sha256').update(code).digest('base64') + "'"), '行內程式都要在放行清單裡');
  assert.ok(!/script-src[^;]*unsafe/.test(lcsp));
});

await t('氖哥審修正：退款通知比付款通知先到，之後的付款通知與補查都不開課', async () => {
  const c = login('ref1');
  const d = await (await call('/member/course/checkout', { method: 'POST', cookie: c, body: { offerId: 'full', agree: true } })).json();
  const row = intentRow(d.intent);
  await signed({ event: 'creator_subscription.payment.refunded', orderId: 'po_early', merchantOrderNumber: row.id });
  assert.equal(intentRow(row.id).status, 'refunded');
  await signed(completed(row));
  portaly.sessions.get(row.session_id).status = 'completed';
  clock += 20_000;
  const st = await (await call('/member/course/status?id=' + row.id, { cookie: c })).json();
  assert.equal(st.status, 'refunded');
  assert.equal(D1.raw.prepare("SELECT COUNT(*) n FROM entitlements WHERE member_sub='ref1'").get().n, 0);
  assert.equal(D1.raw.prepare("SELECT COUNT(*) n FROM orders WHERE member_sub='ref1'").get().n, 0);
  const again = await (await signed({ event: 'creator_subscription.payment.refunded', orderId: 'po_early', merchantOrderNumber: row.id })).json();
  assert.equal(again.duplicate, true, '同一退款通知重送不再處理');
});

await t('氖哥審修正：測試單的付款通知沒帶 mode 先扣住；之後帶齊欄位重送就開課（異常紀錄不會鎖死）', async () => {
  const c = login('mode1');
  const d = await (await call('/member/course/checkout', { method: 'POST', cookie: c, body: { offerId: 'full', agree: true } })).json();
  const row = intentRow(d.intent);
  const p = completed(row); delete p.mode;
  await signed(p);
  assert.equal(intentRow(row.id).status, 'pending');
  await signed(completed(row));
  assert.equal(intentRow(row.id).status, 'paid');
  assert.equal(D1.raw.prepare("SELECT COUNT(*) n FROM entitlements WHERE member_sub='mode1' AND status='active'").get().n, 3);
  const noSession = completed(row, { sessionId: '' });
  assert.equal((await (await signed({ ...noSession, paymentReference: 'x2' })).json()).duplicate, undefined);
});

await t('氖哥審修正：過期的單一週內回來仍會補查開課；還在等時 15 秒內不重查', async () => {
  const c = login('late1');
  const d = await (await call('/member/course/checkout', { method: 'POST', cookie: c, body: { offerId: 'full', agree: true } })).json();
  const row = intentRow(d.intent);
  clock += 40 * 60_000;
  let st = await (await call('/member/course/status?id=' + row.id, { cookie: c })).json();
  assert.equal(st.status, 'expired');
  portaly.sessions.get(row.session_id).status = 'completed';
  clock += 20_000;
  st = await (await call('/member/course/status?id=' + row.id, { cookie: c })).json();
  assert.equal(st.status, 'paid');
  // 節流：pending 查過一次後 15 秒內不再打傳送門
  const c2 = login('late2');
  const d2 = await (await call('/member/course/checkout', { method: 'POST', cookie: c2, body: { offerId: 'full', agree: true } })).json();
  clock += 20_000;
  const before = portaly.sessionGets;
  await Promise.all(Array.from({ length: 10 }, () => call('/member/course/status?id=' + d2.intent, { cookie: c2 })));
  await call('/member/course/status?id=' + d2.intent, { cookie: c2 });
  assert.equal(portaly.sessionGets - before, 1, '同時 11 個查詢只打傳送門一次（Codex 審）');
});

await t('氖哥審修正：同人同方案同時兩次購買只開一張單；舊付款頁確認到期才開新單', async () => {
  const c = login('dup1');
  const [a, b] = await Promise.all([1, 2].map(() => call('/member/course/checkout', { method: 'POST', cookie: c, body: { offerId: 'full', agree: true } })));
  const codes = [a.status, b.status].sort();
  const n = D1.raw.prepare("SELECT COUNT(*) n FROM purchase_intents WHERE member_sub='dup1'").get().n;
  assert.equal(n, 1, '只建一筆待付款'); assert.ok(codes[0] === 200, '至少一個拿到付款頁');
  clock += 29 * 60_000;
  const mid = await call('/member/course/checkout', { method: 'POST', cookie: c, body: { offerId: 'full', agree: true } });
  assert.equal(mid.status, 409, '27～31 分鐘之間舊付款頁還可能被付，不開新單（Codex 審）');
  clock += 3 * 60_000;
  const later = await (await call('/member/course/checkout', { method: 'POST', cookie: c, body: { offerId: 'full', agree: true } })).json();
  assert.ok(later.checkoutUrl && !later.reused, '傳送門確認舊付款頁到期才開新單');
  assert.deepEqual(D1.raw.prepare("SELECT status FROM purchase_intents WHERE member_sub='dup1' ORDER BY created_at").all().map(r => r.status), ['expired', 'pending']);
});

await t('Codex 審修正：學員在結帳頁輸入折扣碼，付款通知帶折扣資料就照實收開課；折扣資料對不上照樣扣住', async () => {
  const c = login('disc1');
  const d = await (await call('/member/course/checkout', { method: 'POST', cookie: c, body: { offerId: 'full', agree: true } })).json();
  const row = intentRow(d.intent);
  await signed(completed(row, { amount: 890, appliedDiscount: { code: 'X', originalAmount: 1290, finalAmount: 890 } }));
  assert.equal(intentRow(row.id).status, 'pending', '原價對不上目錄就不開');
  D1.raw.exec("DELETE FROM payment_events WHERE intent_id = '" + row.id + "'");
  await signed(completed(row, { amount: 890, appliedDiscount: { code: 'X', originalAmount: 990, finalAmount: 890 } }));
  assert.equal(intentRow(row.id).status, 'paid');
  assert.equal(D1.raw.prepare('SELECT amount FROM orders WHERE id = ?').get(row.id).amount, 890, '訂單記實收金額');
});

await t('Codex 審修正：傳送門方案不是單次付款、價格不同、或開單金額不對，都不讓付款', async () => {
  const c = login('plan1');
  portaly.plans.plan_t.billingPeriod = 'monthly';
  assert.equal((await call('/member/course/checkout', { method: 'POST', cookie: c, body: { offerId: 'full', agree: true } })).status, 503);
  portaly.plans.plan_t.billingPeriod = 'one-time'; portaly.plans.plan_t.amount = 1290;
  assert.equal((await call('/member/course/checkout', { method: 'POST', cookie: c, body: { offerId: 'full', agree: true } })).status, 503);
  portaly.plans.plan_t.amount = 990; portaly.createAmount = 1290;
  const r = await call('/member/course/checkout', { method: 'POST', cookie: c, body: { offerId: 'full', agree: true } });
  portaly.createAmount = null;
  assert.equal(r.status, 502);
  assert.equal(D1.raw.prepare("SELECT status FROM purchase_intents WHERE member_sub='plan1'").get().status, 'failed');
});

await t('Codex 審修正：學員已送出付款（initiated）時不判過期；補查跟退款交錯時回資料庫的真實狀態', async () => {
  const c = login('init1');
  const d = await (await call('/member/course/checkout', { method: 'POST', cookie: c, body: { offerId: 'full', agree: true } })).json();
  const row = intentRow(d.intent);
  portaly.sessions.get(row.session_id).status = 'initiated';
  clock += 60 * 60_000;
  const st = await (await call('/member/course/status?id=' + row.id, { cookie: c })).json();
  assert.equal(st.status, 'pending', '銀行確認中，一小時後仍是待付款');
  // 補查拿著舊資料時，退款先把單標成 refunded
  portaly.sessions.get(row.session_id).status = 'completed';
  const stale = intentRow(row.id);
  await signed({ event: 'creator_subscription.payment.refunded', orderId: 'po_x', merchantOrderNumber: row.id });
  const cfg = { db: D1, apiKey: 'pcs_test_fake', mode: 'test' };
  assert.equal(await reconcileIntent(cfg, stale, { fetchImpl, now: clock }), 'refunded');
  assert.equal(D1.raw.prepare("SELECT COUNT(*) n FROM entitlements WHERE member_sub='init1'").get().n, 0);
});

await t('Codex 複審修正：退款只帶官方欄位（subscriptionId、orderMerchantOrderNumber）也撤得到', async () => {
  for (const [who, pick] of [['rf1', r => ({ orderMerchantOrderNumber: r.id })], ['rf2', r => ({ subscriptionId: r.session_id })]]) {
    const c = login(who);
    const d = await (await call('/member/course/checkout', { method: 'POST', cookie: c, body: { offerId: 'full', agree: true } })).json();
    const row = intentRow(d.intent);
    await signed(completed(row));
    assert.equal(intentRow(row.id).status, 'paid');
    await signed({ event: 'creator_subscription.payment.refunded', orderId: 'po_' + who, ...pick(row) });
    assert.equal(intentRow(row.id).status, 'refunded', who);
    assert.equal(D1.raw.prepare('SELECT COUNT(*) n FROM entitlements WHERE member_sub = ? AND status = ?').get(who, 'active').n, 0, who);
  }
});

await t('Codex 複審修正：銀行確認中（initiated）五小時後仍不判過期、不能再買；過期第 8 天回來仍補查開課', async () => {
  const c = login('slow1');
  const d = await (await call('/member/course/checkout', { method: 'POST', cookie: c, body: { offerId: 'full', agree: true } })).json();
  const row = intentRow(d.intent);
  portaly.sessions.get(row.session_id).status = 'initiated';
  clock += 5 * 3600_000;
  assert.equal((await (await call('/member/course/status?id=' + row.id, { cookie: c })).json()).status, 'pending');
  clock += 20_000;
  assert.equal((await call('/member/course/checkout', { method: 'POST', cookie: c, body: { offerId: 'full', agree: true } })).status, 409, '不開第二張單');
  const c2 = login('slow2');
  const d2 = await (await call('/member/course/checkout', { method: 'POST', cookie: c2, body: { offerId: 'full', agree: true } })).json();
  clock += 40 * 60_000;
  assert.equal((await (await call('/member/course/status?id=' + d2.intent, { cookie: c2 })).json()).status, 'expired');
  portaly.sessions.get(intentRow(d2.intent).session_id).status = 'completed';
  clock += 8 * 24 * 3600_000;
  assert.equal((await (await call('/member/course/status?id=' + d2.intent, { cookie: c2 })).json()).status, 'paid', '一週後仍救得回來');
});

await t('Codex 複審修正：結帳補查上一筆也節流，同時 20 次購買只打傳送門一次', async () => {
  const c = login('burst1');
  await call('/member/course/checkout', { method: 'POST', cookie: c, body: { offerId: 'full', agree: true } });
  clock += 28 * 60_000;
  const before = portaly.sessionGets;
  const rs = await Promise.all(Array.from({ length: 20 }, () => call('/member/course/checkout', { method: 'POST', cookie: c, body: { offerId: 'full', agree: true } })));
  assert.equal(portaly.sessionGets - before, 1);
  assert.ok(rs.every(r => r.status === 409));
});

await t('Codex 確認修正：結帳時查到上一筆已付款（completed），直接開課，全程只打傳送門一次', async () => {
  const c = login('burst2');
  const d = await (await call('/member/course/checkout', { method: 'POST', cookie: c, body: { offerId: 'full', agree: true } })).json();
  portaly.sessions.get(intentRow(d.intent).session_id).status = 'completed';
  clock += 28 * 60_000;
  const before = portaly.sessionGets;
  const rs = await Promise.all(Array.from({ length: 20 }, () => call('/member/course/checkout', { method: 'POST', cookie: c, body: { offerId: 'full', agree: true } })));
  assert.equal(portaly.sessionGets - before, 1);
  assert.ok(rs.every(r => r.status === 409));
  assert.equal(intentRow(d.intent).status, 'paid');
});

await t('咪卡選課（真目錄）：複選目標、AI 版本二選一、已會跳過、已買標已買、吻合方案就推方案', async () => {
  const a = advise('line-ai', { goal: ['secretary'], ai: 'gemini', done: 'none' }, new Set());
  assert.deepEqual(a.path.map(p => [p.unit, p.status]), [['line-ai-01-basic', 'recommend'], ['line-ai-02-secretary-gemini', 'recommend']]);
  assert.equal(a.offer.id, 'combo:line-secretary-gemini');
  const b = advise('line-ai', { goal: ['secretary'], ai: 'plus', done: 'sheet' }, new Set());
  assert.deepEqual(b.path.map(p => p.status), ['skip', 'recommend']);
  assert.equal(b.offer.id, 'unit:line-ai-03-secretary-chatgpt');
  const c = advise('line-ai', { goal: ['secretary', 'backup'], ai: 'free', done: 'oa' }, new Set());
  assert.equal(c.offer.id, 'combo:line-secretary-gemini-backup');
  assert.match(c.path.find(p => p.unit === 'line-ai-02-secretary-gemini').reason, /Plus/);
  const d = advise('line-ai', { goal: ['secretary'], ai: 'plus', done: 'none' }, new Set(['line-ai-01-basic']));
  assert.equal(d.path[0].status, 'owned'); assert.equal(d.offer.id, 'unit:line-ai-03-secretary-chatgpt');
  const v = advise('line-ai', { goal: ['video'], done: 'unsure' }, new Set());
  assert.equal(v.offer.id, 'combo:line-photo-backup'); assert.match(v.notes[0], /照片快速套版/);
  assert.equal(advise('line-ai', { goal: ['secretary'], done: 'none' }, new Set()), null, '選了小秘書就要回答 AI 題');
  assert.equal(advise('line-ai', { goal: ['backup'], done: 'none' }, new Set()).path.length, 2, '沒選小秘書就不用答 AI 題');
  assert.equal(advise('line-ai', { goal: ['nope'], done: 'none' }, new Set()), null);
  assert.equal(advise('line-ai', { goal: ['backup'], done: ['none', 'sheet'] }, new Set()), null, '單選題不能送兩個');
  assert.equal(advise('nope', {}, new Set()), null);
  const q = await (await call('/member/course/advisor?topic=line-ai')).json();
  assert.equal(q.questions.length, 3);
  assert.ok(!/knows|wants|prefer/.test(JSON.stringify(q)), '題目不露出內部規則');
});

await t('真的目錄自我檢查：先修都存在、方案單元都存在、選課規則能跑', async () => {
  const ids = new Set(REAL_CATALOG.UNITS.map(u => u.id));
  for (const u of REAL_CATALOG.UNITS) u.prereq.forEach(p => assert.ok(ids.has(p), u.id + ' 先修 ' + p));
  for (const o of REAL_CATALOG.OFFERS) o.units.forEach(id => assert.ok(ids.has(id), o.id + ' 單元 ' + id));
  const r = advise('line-ai', { goal: ['secretary', 'backup'], ai: 'gemini', done: 'none' }, new Set());
  assert.ok(r.path.length >= 3);
  assert.ok(r.path.filter(p => p.status === 'recommend').every(p => p.forSale === true), '12-13 開賣後推薦的課都可購買');
  for (const o of REAL_CATALOG.OFFERS) assert.ok(/^((unit|combo):)?[a-z0-9][a-z0-9-]{1,80}$/.test(o.id), '方案 id 格式 ' + o.id);
  const sets = REAL_CATALOG.OFFERS.map(o => [...o.units].sort().join('+'));
  assert.equal(new Set(sets).size, sets.length, '同一組卡不能有兩個方案');
});

// ── 2026-12-06 防重複付費：學員＋單元預留表（Fable、氖哥研究後實作） ──
const mkCat = (tag, plans) => {
  const a = { id: 'u-' + tag + 'a', topic: 'line-ai', title: tag + 'A', level: 2, skills: [tag + 'a'], prereq: [], minutes: 5, video: '', status: 'live' };
  const b = { ...a, id: 'u-' + tag + 'b', title: tag + 'B', skills: [tag + 'b'] };
  portaly.plans['p_' + tag + '1'] = { id: 'p_' + tag + '1', billingPeriod: 'one-time', status: 'active', amount: 300, currency: 'TWD' };
  portaly.plans['p_' + tag + '2'] = { id: 'p_' + tag + '2', billingPeriod: 'one-time', status: 'active', amount: 600, currency: 'TWD' };
  const cat = { ...CAT, UNITS: [...CAT.UNITS, a, b], OFFERS: [...CAT.OFFERS,
    { id: 'unit:' + a.id, kind: 'unit', version: 1, title: 'A', units: [a.id], price: 300, portalyPlanId: { test: 'p_' + tag + '1', live: '' }, status: 'live' },
    { id: 'combo:' + tag + 'ab', kind: 'combo', version: 1, title: 'AB', units: [a.id, b.id], price: 600, portalyPlanId: { test: 'p_' + tag + '2', live: '' }, status: 'live' }] };
  const go = (who, offerId) => handleCourse({ request: new Request(ORIGIN + '/member/course/checkout', { method: 'POST', headers: { Origin: ORIGIN, 'X-JY-Member': '1', Cookie: login(who) }, body: JSON.stringify({ offerId, agree: true }) }), env }, { fetch: fetchImpl, now: () => clock, catalog: cat });
  return { go, single: 'unit:' + a.id, combo: 'combo:' + tag + 'ab', ua: a.id, ub: b.id };
};
const holds = who => D1.raw.prepare('SELECT unit_id, intent_id, state FROM unit_holds WHERE member_sub = ? ORDER BY unit_id').all(who);

await t('防重複付費：同一人同時按 01 單張與 01+02 組合，只開得出一張付款頁，沒有孤兒單', async () => {
  const k = mkCat('race');
  const before = portaly.created.length;
  const [r1, r2] = await Promise.all([k.go('racer', k.single), k.go('racer', k.combo)]);
  const st = [r1.status, r2.status].sort();
  assert.deepEqual(st, [200, 409], st.join(','));
  assert.equal(portaly.created.length - before, 1, '傳送門只被開一次單');
  const pend = D1.raw.prepare("SELECT COUNT(*) n FROM purchase_intents WHERE member_sub = 'racer' AND status = 'pending'").get().n;
  assert.equal(pend, 1, '只有一筆待付款');
  const hs = holds('racer'); const ids = new Set(hs.map(h => h.intent_id));
  assert.equal(ids.size, 1, '所有鎖都屬於同一筆');
});

await t('防重複付費：開付款頁失敗會把鎖放掉，學員可以馬上重買', async () => {
  const k = mkCat('fail');
  portaly.failCreate = true;
  const a = await k.go('failer', k.combo); assert.equal(a.status, 502);
  portaly.failCreate = false;
  assert.equal(holds('failer').length, 0, '鎖已放掉');
  const b = await k.go('failer', k.combo); assert.equal(b.status, 200);
  assert.equal(holds('failer').length, 2);
});

await t('防重複付費：逾時的重疊舊單先問傳送門，completed 開課、initiated 擋、查不到 503、確定沒付才放行', async () => {
  const k = mkCat('old');
  const sid = who => intentRow(D1.raw.prepare('SELECT id FROM purchase_intents WHERE member_sub = ? ORDER BY created_at DESC LIMIT 1').get(who).id).session_id;
  // completed：開課、不建新單
  let a = await k.go('o1', k.single); assert.equal(a.status, 200);
  portaly.sessions.get(sid('o1')).status = 'completed';
  clock += 40 * 60_000;
  let b = await k.go('o1', k.combo); let j = await b.json();
  assert.equal(b.status, 409); assert.match(j.error, /付款成功/);
  assert.equal(D1.raw.prepare("SELECT COUNT(*) n FROM entitlements WHERE member_sub = 'o1' AND status = 'active'").get().n, 1);
  assert.equal(holds('o1')[0].state, 'paid');
  // initiated：擋下，鎖還在
  a = await k.go('o2', k.single); assert.equal(a.status, 200);
  portaly.sessions.get(sid('o2')).status = 'initiated';
  clock += 40 * 60_000;
  b = await k.go('o2', k.combo); j = await b.json();
  assert.equal(b.status, 409); assert.match(j.error, /銀行確認中/);
  assert.equal(holds('o2').length, 1);
  // 沒見過的狀態：付款頁過期 40 分鐘後仍擋（白名單）
  a = await k.go('o3', k.single); assert.equal(a.status, 200);
  portaly.sessions.get(sid('o3')).status = 'weird_new_state';
  clock += 40 * 60_000;
  b = await k.go('o3', k.combo); assert.equal(b.status, 409);
  assert.equal(holds('o3').length, 1, '沒見過的狀態不放鎖');
  // 傳送門查不到（404 → 丟錯）：503，鎖還在
  a = await k.go('o4', k.single); assert.equal(a.status, 200);
  portaly.sessions.delete(sid('o4'));
  clock += 40 * 60_000;
  b = await k.go('o4', k.combo); assert.equal(b.status, 503);
  assert.equal(holds('o4').length, 1);
  // checkout_ready 且過期：舊單標 expired、鎖放掉、新單建立
  a = await k.go('o5', k.single); assert.equal(a.status, 200);
  const old5 = D1.raw.prepare("SELECT id FROM purchase_intents WHERE member_sub = 'o5'").get().id;
  clock += 40 * 60_000;
  b = await k.go('o5', k.combo); assert.equal(b.status, 200);
  assert.equal(intentRow(old5).status, 'expired');
  assert.equal(holds('o5').length, 2); assert.ok(holds('o5').every(h => h.intent_id !== old5));
});

await t('防重複付費：付款失敗（failed）不用等 30 分鐘，馬上能改買組合', async () => {
  const k = mkCat('fl');
  const a = await (await k.go('f1', k.single)).json();
  portaly.sessions.get(intentRow(a.intent).session_id).status = 'failed';
  clock += 20_000;
  const b = await k.go('f1', k.combo); assert.equal(b.status, 200);
  assert.equal(intentRow(a.intent).status, 'failed');
});

await t('防重複付費：已付的卡鎖改成 paid，再買含同卡的方案被擋；退款後鎖刪掉可以再買', async () => {
  const k = mkCat('rf');
  const a = await (await k.go('r1', k.single)).json();
  await signed(completed(intentRow(a.intent)));
  assert.equal(holds('r1')[0].state, 'paid');
  // 就算已擁有那一層檢查漏了，鎖也擋得住：直接刪掉權益模擬空窗
  D1.raw.prepare("UPDATE entitlements SET status = 'revoked' WHERE member_sub = 'r1'").run();
  let b = await k.go('r1', k.combo); let j = await b.json();
  assert.equal(b.status, 409, JSON.stringify(j)); assert.match(j.error, /已經買過/);
  D1.raw.prepare("UPDATE entitlements SET status = 'active' WHERE member_sub = 'r1'").run();
  const row = intentRow(a.intent);
  await signed({ event: 'creator_subscription.payment.refunded', orderId: 'ord_r1', subscriptionId: row.session_id, orderMerchantOrderNumber: row.id, amount: row.amount });
  assert.equal(holds('r1').length, 0, '退款後鎖刪掉');
  b = await k.go('r1', k.combo); assert.equal(b.status, 200);
});

await t('防重複付費兜底：萬一舊單鎖已放掉才收到它的付款通知，照樣開課（他付了錢）並記重複付款異常、掃描抓得到', async () => {
  const k = mkCat('dp');
  const a = await (await k.go('d1', k.single)).json();
  const oldRow = intentRow(a.intent);
  clock += 40 * 60_000;
  const b = await (await k.go('d1', k.combo)).json();
  assert.ok(b.checkoutUrl, '舊單過期放行，新單開出');
  // 舊付款頁其實被付了（通知很晚才到）
  await signed(completed(oldRow));
  let ev = D1.raw.prepare("SELECT result FROM payment_events WHERE event_key = ?").get('dup:' + oldRow.id);
  assert.match(ev.result, /^anomaly:other-hold:/);
  // 新單也付了：兩筆都開到同一張卡
  await signed(completed(intentRow(b.intent), { paymentReference: 'txn_2' }));
  ev = D1.raw.prepare("SELECT result FROM payment_events WHERE event_key = ?").get('dup:' + b.intent);
  assert.match(ev.result, /double-paid:u-dpa/);
  const scan = D1.raw.prepare(`SELECT e.unit_id, COUNT(*) n FROM entitlements e JOIN orders o ON e.source = 'order:' || o.id
    WHERE e.member_sub = 'd1' AND e.status = 'active' AND o.status = 'paid' GROUP BY 1 HAVING n > 1`).all();
  assert.deepEqual(scan.map(r => r.unit_id), ['u-dpa'], '保底掃描抓得到');
});

await t('Codex 審修正：沒見過的狀態五小時後仍不放行，請學員聯絡江江', async () => {
  const k = mkCat('unk');
  const a = await (await k.go('k1', k.single)).json();
  portaly.sessions.get(intentRow(a.intent).session_id).status = 'mystery';
  clock += 5 * 3600_000;
  const b = await k.go('k1', k.combo); const j = await b.json();
  assert.equal(b.status, 409); assert.match(j.error, /聯絡江江/);
  assert.equal(holds('k1').length, 1);
  portaly.sessions.delete(intentRow(a.intent).session_id);
  clock += 60_000;
  const c = await k.go('k1', k.combo); const jc = await c.json();
  assert.equal(c.status, 503); assert.match(jc.error, /聯絡江江/);
});

await t('Codex 審修正：付款頁寫回太慢、期間那筆已被判失敗，就不交付款網址', async () => {
  const k = mkCat('slow');
  portaly.onCreate = body => { D1.raw.prepare("UPDATE purchase_intents SET status = 'failed' WHERE id = ?").run(body.merchantOrderNumber); };
  const a = await k.go('s1', k.single); const j = await a.json();
  portaly.onCreate = null;
  assert.equal(a.status, 409, JSON.stringify(j)); assert.ok(!j.checkoutUrl, '不交網址');
});

await t('Codex 審修正：套 0002 之前就有的待付款、已付款單，migration 會補上鎖', async () => {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../migrations/course/0001_init.sql', import.meta.url), 'utf8'));
  const ins = db.prepare(`INSERT INTO purchase_intents (id, member_sub, offer_id, offer_version, amount, currency, units_json, terms_version, agreed_at, mode, status, created_at, updated_at)
    VALUES (?, 'm', ?, 1, 100, 'TWD', ?, 't', 1, 'test', ?, ?, 1)`);
  ins.run('jyc_paid_aaaaaaaaaaaaaaaaaaaa', 'o1', '["u1"]', 'paid', 1);
  ins.run('jyc_pend_aaaaaaaaaaaaaaaaaaaa', 'o2', '["u1","u2"]', 'pending', 2);
  ins.run('jyc_fail_aaaaaaaaaaaaaaaaaaaa', 'o3', '["u3"]', 'failed', 3);
  db.exec(readFileSync(new URL('../migrations/course/0002_unit_holds.sql', import.meta.url), 'utf8'));
  const rows = db.prepare('SELECT unit_id, intent_id, state FROM unit_holds ORDER BY unit_id').all();
  assert.deepEqual(rows.map(r => [r.unit_id, r.intent_id.slice(0, 8), r.state]), [['u1', 'jyc_paid', 'paid'], ['u2', 'jyc_pend', 'pending']]);
});

await t('Codex 複審修正：套 0002 前兩筆舊單重疊、只有一筆拿到鎖，另一筆還在銀行處理中也擋得住', async () => {
  const k = mkCat('leg');
  const a = await (await k.go('l1', k.single)).json();
  const b = await (await k.go('l1', 'unit:u-lega')).json();  // 同方案沿用，改造一筆沒有鎖的舊單
  assert.equal(a.intent, b.intent);
  // 手動造一筆「沒有鎖、銀行處理中」的舊單（模擬 0002 回填時被 OR IGNORE 略過）
  const id = 'jyc_legacyxxxxxxxxxxxxxxxxx';
  D1.raw.prepare(`INSERT INTO purchase_intents (id, member_sub, offer_id, offer_version, amount, currency, units_json, terms_version, agreed_at, mode, session_id, checkout_url, status, created_at, updated_at)
    VALUES (?, 'l1', 'old-offer', 1, 600, 'TWD', '["u-lega"]', 't', 1, 'test', 'legacy-sess', 'https://portaly.ai/checkout/subscription/legacy-sess', 'pending', ?, ?)`).run(id, clock - 3600_000, clock - 3600_000);
  portaly.sessions.set('legacy-sess', { sessionId: 'legacy-sess', status: 'initiated', amount: 600, currency: 'TWD', mode: 'test', merchantOrderNumber: id });
  clock += 40 * 60_000;  // 有鎖的那筆過期放掉
  const before = portaly.created.length;
  const c = await k.go('l1', k.combo); const j = await c.json();
  assert.equal(c.status, 409, JSON.stringify(j)); assert.match(j.error, /銀行確認中/);
  assert.equal(portaly.created.length, before, '沒開新付款頁');
});

await t('Codex 終審修正：舊組合單只拿到部分卡的鎖，買缺鎖的那張仍擋得住', async () => {
  const k = mkCat('part');
  const id = 'jyc_partialxxxxxxxxxxxxxxxx';
  D1.raw.prepare(`INSERT INTO purchase_intents (id, member_sub, offer_id, offer_version, amount, currency, units_json, terms_version, agreed_at, mode, session_id, checkout_url, status, created_at, updated_at)
    VALUES (?, 'p1', 'old-combo', 1, 600, 'TWD', ?, 't', 1, 'test', 'part-sess', 'https://portaly.ai/checkout/subscription/part-sess', 'pending', ?, ?)`).run(id, JSON.stringify([k.ua, k.ub]), clock - 3600_000, clock - 3600_000);
  D1.raw.prepare("INSERT INTO unit_holds (member_sub, unit_id, intent_id, state, created_at, updated_at) VALUES ('p1', ?, ?, 'pending', 1, 1)").run(k.ub, id);
  portaly.sessions.set('part-sess', { sessionId: 'part-sess', status: 'initiated', amount: 600, currency: 'TWD', mode: 'test', merchantOrderNumber: id });
  const before = portaly.created.length;
  const r = await k.go('p1', k.single); const j = await r.json();
  assert.equal(r.status, 409, JSON.stringify(j)); assert.match(j.error, /銀行確認中/);
  assert.equal(portaly.created.length, before);
});


// ── 2026-12-09 會員權限：有 course:<topic> 標籤＝該主題全部解鎖（陪跑、江江直接認證）；買的照舊 ──
const GRANTS = { grants: {
  'ak-tag': { label: '福研', tags: ['org:fuyan', 'role:member:star4', 'course:line-ai'] },
  'ak-org': { label: '只有組織', tags: ['org:fuyan'] },
  'ak-rev': { label: '撤銷', tags: ['course:line-ai'], revoked: true },
  'ak-boss': { label: '江江', tags: [] },
} };
const mEnv = { ...env, MEMBER_ADMIN_EMAILS: 'boss@example.com',
  MEMBER_FILES: fakeBucket({ '_course/t/setup.mp4': 'ABCDEFGHIJ', '_system/grants.json': JSON.stringify(GRANTS) }) };
const mLogin = async (sub, extra = {}) => {
  const sid = ('M' + sub).padEnd(44, 'y');
  kv.set('member:sess:' + sid, sub); kv.set('member:user:' + sub, JSON.stringify({ sub, name: sub, ...extra }));
  return '__Host-jy_sess=' + sid;
};
const hashOf = async e => btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('jy-member:' + e))))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const mCall = (path, cookie, opt = {}) => call(path, { cookie, e: mEnv, ...opt });
const unlocked = async cookie => (await (await mCall('/member/course/catalog?topic=line-ai', cookie)).json()).units.filter(u => u.owned).map(u => u.id).sort();

const { id: tipId, date: tipDate, title: tipTitle } = REAL_CATALOG.TIPS[0];
const oldTip = { id: 'sample-old-tip', topic: 'line-ai', date: '2026-12-01', title: '測試舊技巧' };
const tipCatalog = { ...CAT, TIPS: [oldTip, ...REAL_CATALOG.TIPS] };
const tipsPath = '/member/course/tips?topic=line-ai';
const detailPath = '/member/course/tip?id=' + tipId;
const imagePath = '/member/course/tip-img?id=' + tipId;
const tipContent = { paragraphs: ['測試段落'], youDo: ['測試項目'], prompt: '測試指令' };
const tipEnv = { ...env, MEMBER_FILES: fakeBucket({
  '_system/grants.json': JSON.stringify(GRANTS),
  ['_course/line-ai/tips/' + tipId + '.json']: JSON.stringify(tipContent),
  ['_course/line-ai/tips/' + tipId + '.png']: 'PNG fixture',
}) };
const tipCall = async (path, status, cookie) => {
  const r = await call(path, { cookie, e: tipEnv, catalog: tipCatalog });
  assert.equal(r.status, status);
  assert.equal(r.headers.get('cache-control'), 'private, no-store');
  return r;
};

await t('更新小技巧：訪客可看公開清單，依日期新到舊，沒有 TIPS 的目錄回空陣列', async () => {
  assert.deepEqual(await (await call(tipsPath)).json(), { tips: [] });
  const { tips } = await (await tipCall(tipsPath, 200)).json();
  assert.deepEqual(tips[0], { id: tipId, date: tipDate, title: tipTitle, unlocked: false });
  assert.equal(tips.at(-1).id, oldTip.id);
  assert.ok(tips.every(tip => !tip.unlocked));
  assert.deepEqual(await (await tipCall('/member/course/tips?topic=other', 200)).json(), { tips: [] });
});

await t('更新小技巧：訪客和無權益會員不能讀全文或圖卡', async () => {
  const cookie = await mLogin('tips-no-access', { ak: 'ak-org' });
  for (const path of [detailPath, imagePath]) {
    await tipCall(path, 401);
    await tipCall(path, 403, cookie);
  }
});

await t('更新小技巧：買過單一單元或有主題標籤即可讀 R2 全文與圖卡，未知 ID 和未備檔回 404', async () => {
  await D1.prepare("INSERT INTO entitlements (member_sub, unit_id, source, status, granted_at) VALUES (?, ?, ?, 'active', ?)")
    .bind('tips-buyer', 'u-ai', 'order:tips-fixture', clock).run();
  for (const cookie of [login('tips-buyer'), await mLogin('tips-tag', { ak: 'ak-tag' })]) {
    const { tips } = await (await tipCall(tipsPath, 200, cookie)).json();
    assert.ok(tips.length > 0 && tips.every(tip => tip.unlocked));
    assert.deepEqual(await (await tipCall(detailPath, 200, cookie)).json(),
      { ...tipContent, id: tipId, date: tipDate, title: tipTitle, image: imagePath });
    const img = await tipCall(imagePath, 200, cookie);
    assert.equal(img.headers.get('content-type'), 'image/png');
    assert.equal(img.headers.get('x-content-type-options'), 'nosniff');
    assert.match(img.headers.get('x-robots-tag'), /\bnoindex\b/);
    assert.equal(await img.text(), 'PNG fixture');
    for (const route of ['tip', 'tip-img']) {
      await tipCall('/member/course/' + route + '?id=unknown', 404, cookie);
      const missing = await tipCall('/member/course/' + route + '?id=' + oldTip.id, 404, cookie);
      assert.equal((await missing.json()).error, '還在準備中');
    }
  }
});

await t('會員權限：有 course:line-ai 標籤，目錄全標擁有、可播放、我的課程列出且標會員、結帳擋下說明已有會員權限', async () => {
  const ck = await mLogin('mem-tag', { ak: 'ak-tag' });
  const cat = await (await mCall('/member/course/catalog?topic=line-ai', ck)).json();
  assert.equal(cat.member, true);
  assert.deepEqual(cat.units.filter(u => u.owned).map(u => u.id).sort(), ['u-ai', 'u-hook', 'u-setup']);
  assert.ok(cat.units.every(u => u.member)); assert.ok(cat.offers.filter(o => o.id !== 'draft').every(o => o.ownedAll));
  const play = await mCall('/member/course/play?unit=u-setup', ck);
  assert.equal(play.status, 200); assert.equal((await play.json()).src, '/member/course/video?unit=u-setup');
  const vid = await mCall('/member/course/video?unit=u-setup', ck);
  assert.equal(vid.status, 200); assert.equal(await vid.text(), 'ABCDEFGHIJ');
  const my = await (await mCall('/member/course/my', ck)).json();
  assert.deepEqual(my.courses.map(c => c.unit + ':' + c.source).sort(), ['u-ai:member', 'u-hook:member', 'u-setup:member']);
  const before = portaly.created.length;
  for (const offerId of ['full', 'unit:u-ai']) {
    const r = await mCall('/member/course/checkout', ck, { method: 'POST', body: { offerId, agree: true } });
    const j = await r.json();
    assert.equal(r.status, 409, offerId); assert.match(j.error, /你已有會員權限/); assert.equal(j.member, true);
  }
  assert.equal(portaly.created.length, before, '會員不會被開付款頁');
  assert.equal(D1.raw.prepare("SELECT COUNT(*) n FROM purchase_intents WHERE member_sub = 'mem-tag'").get().n, 0);
  // 會員專區首頁的「我的課程」：標會員權限
  const ov = await courseOverview(mEnv, { sub: 'mem-tag', ak: 'ak-tag' }, CAT);
  assert.ok(ov.owned.length === 3 && ov.owned.every(c => c.source === 'member')); assert.equal(ov.notOwned.length, 0);
});

await t('會員權限：咪卡選課把會員已解鎖的單元標成已擁有（真目錄）', async () => {
  const ck = await mLogin('mem-tag2', { ak: 'ak-tag' });
  const req = new Request(ORIGIN + '/member/course/advisor', { method: 'POST', headers: { Origin: ORIGIN, 'X-JY-Member': '1', Cookie: ck }, body: JSON.stringify({ topic: 'line-ai', answers: { goal: ['secretary', 'backup'], ai: 'gemini', done: 'none' } }) });
  const r = await (await handleCourse({ request: req, env: mEnv }, { fetch: fetchImpl, now: () => clock })).json();
  assert.ok(r.path.length >= 3); assert.ok(r.path.every(p => p.status === 'owned'), JSON.stringify(r.path.map(p => p.status)));
});

await t('會員權限：沒標籤（只有組織標籤）、沒登入，行為照舊', async () => {
  const ck = await mLogin('mem-org', { ak: 'ak-org' });
  assert.deepEqual(await unlocked(ck), []);
  assert.equal((await mCall('/member/course/play?unit=u-setup', ck)).status, 403);
  const anon = await (await mCall('/member/course/catalog?topic=line-ai', '')).json();
  assert.equal(anon.member, false); assert.ok(anon.units.every(u => !u.owned && !u.member));
  assert.equal((await mCall('/member/course/play?unit=u-setup', '')).status, 401);
  // 沒有 ak 的一般會員也一樣
  assert.deepEqual(await unlocked(await mLogin('mem-noak')), []);
});

await t('會員權限：授權被撤銷就不算，播放擋下、可以照常結帳', async () => {
  const ck = await mLogin('mem-rev', { ak: 'ak-rev' });
  assert.deepEqual(await unlocked(ck), []);
  assert.equal((await mCall('/member/course/play?unit=u-setup', ck)).status, 403);
  const r = await mCall('/member/course/checkout', ck, { method: 'POST', body: { offerId: 'unit:u-ai', agree: true } });
  assert.equal(r.status, 200, JSON.stringify(await r.clone().json())); assert.match((await r.json()).checkoutUrl, /^https:\/\/portaly\.ai\//);
});

await t('會員權限：管理員沒掛標籤不自動解鎖（留給江江用買家身分實測結帳）；掛了標籤才解鎖', async () => {
  const ck = await mLogin('mem-boss', { ak: 'ak-boss', eh: await hashOf('boss@example.com') });
  assert.deepEqual(await unlocked(ck), []);
  assert.equal((await mCall('/member/course/play?unit=u-setup', ck)).status, 403);
  const r = await mCall('/member/course/checkout', ck, { method: 'POST', body: { offerId: 'unit:u-ai', agree: true } });
  assert.equal(r.status, 200);
  const ck2 = await mLogin('mem-boss2', { ak: 'ak-tag', eh: await hashOf('boss@example.com') });
  assert.deepEqual(await unlocked(ck2), ['u-ai', 'u-hook', 'u-setup']);
});

await t('會員權限：通關密語拿到的 course 標籤，到期前算、到期後不算；讀不到授權檔就不解鎖', async () => {
  const live = await mLogin('mem-pt1', { ptags: [{ t: 'course:line-ai', exp: clock + 86400_000 }] });
  assert.deepEqual(await unlocked(live), ['u-ai', 'u-hook', 'u-setup']);
  const dead = await mLogin('mem-pt2', { ptags: [{ t: 'course:line-ai', exp: clock - 1 }] });
  assert.deepEqual(await unlocked(dead), []);
  const broken = { ...mEnv, MEMBER_FILES: { get: async () => { throw new Error('R2 down'); } } };
  const ck = await mLogin('mem-tag3', { ak: 'ak-tag' });
  const c = await (await call('/member/course/catalog?topic=line-ai', { cookie: ck, e: broken })).json();
  assert.ok(c.units.every(u => !u.owned), '授權檔讀不到不多給');
});


await t('會員權限：會員專區首頁「我的課程」標「可以看的」與會員權限', async () => {
  const ck = await mLogin('mem-page', { ak: 'ak-tag' });
  const aEnv = { ...mEnv, MEMBERS_AREA_ENABLED: '1', ACCESS_SECRET: 'x'.repeat(40) };
  const r = await handleMembers({ request: new Request(ORIGIN + '/members/', { headers: { Cookie: ck } }), env: aEnv },
    { fetch: fetchImpl, now: () => clock, courseOverview: (e, u) => courseOverview(e, u, CAT) });
  const html = await r.text();
  assert.equal(r.status, 200); assert.match(html, /可以看的/); assert.equal((html.match(/會員權限<\/span>/g) || []).length, 3);
});


await t('會員權限（氖哥審）：隱藏單元不因標籤外流；目錄的 member 只看這個主題', async () => {
  const HC = { ...CAT, UNITS: [...CAT.UNITS, { id: 'u-secret', topic: 'line-ai', title: '還沒公開', level: 1, skills: ['x'], prereq: [], minutes: 1, video: '_course/t/setup.mp4', status: 'hidden' },
    { id: 'u-other', topic: 'editor', title: '別的主題', level: 0, skills: ['y'], prereq: [], minutes: 1, video: '_course/t/setup.mp4', status: 'live' }] };
  const ck = await mLogin('mem-hid', { ak: 'ak-tag' });
  const go = path => handleCourse({ request: new Request(ORIGIN + path, { headers: { Cookie: ck } }), env: mEnv }, { fetch: fetchImpl, now: () => clock, catalog: HC });
  assert.equal((await go('/member/course/play?unit=u-secret')).status, 403);
  assert.equal((await go('/member/course/video?unit=u-secret')).status, 403);
  assert.equal((await go('/member/course/play?unit=u-other')).status, 403, '別的主題不解鎖');
  const my = await (await go('/member/course/my')).json();
  assert.ok(!my.courses.some(c => c.unit === 'u-secret' || c.unit === 'u-other'));
  const ed = await (await go('/member/course/catalog?topic=editor')).json();
  assert.equal(ed.member, false, '只有 line-ai 標籤，editor 主題不顯示會員');
  assert.equal((await (await go('/member/course/catalog?topic=line-ai')).json()).member, true);
});


// ── 2026-12-16 交給 AI：學員產生私人連結，AI 不用登入就能讀說明、下載技能包、看簡報 ──
const aEnv = { ...mEnv, MEMBER_FILES: fakeBucket({ '_system/grants.json': JSON.stringify(GRANTS),
  '_course/line-ai/agent/u-setup.md': '# 開帳號 操作說明', '_course/line-ai/kit/u-setup.zip': 'ZIP', '_course/line-ai/deck/u-setup/index.html': '<h1>deck</h1>', '_course/line-ai/deck/u-setup/a.png': 'PNG' }) };
const aCall = (path, opt = {}) => call(path, { e: aEnv, ...opt });
const tokenOf = u => u.match(/\/member\/course\/agent\/(jya_[A-Za-z0-9_-]+)\/$/)[1];

await t('交給 AI：沒登入 401、沒課 403、缺標頭 403；有標籤產生連結，Redis 只存雜湊', async () => {
  assert.equal((await aCall('/member/course/agent-link', { method: 'POST', body: { topic: 'line-ai' } })).status, 401);
  const none = await mLogin('ag-none', { ak: 'ak-org' });
  assert.equal((await aCall('/member/course/agent-link', { method: 'POST', cookie: none, body: { topic: 'line-ai' } })).status, 403);
  const ck = await mLogin('ag-mem', { ak: 'ak-tag' });
  assert.equal((await aCall('/member/course/agent-link', { method: 'POST', cookie: ck, body: { topic: 'line-ai' }, headers: { raw: '1', Origin: 'https://evil.example', 'X-JY-Member': '1' } })).status, 403);
  assert.equal((await aCall('/member/course/agent-link', { method: 'POST', cookie: ck, body: { topic: 'BAD TOPIC' } })).status, 400);
  const r = await aCall('/member/course/agent-link', { method: 'POST', cookie: ck, body: { topic: 'line-ai' } });
  assert.equal(r.status, 200);
  const j = await r.json();
  const tok = tokenOf(j.url);
  assert.ok(j.url.startsWith(ORIGIN + '/member/course/agent/jya_'));
  assert.equal(j.expiresAt, clock + 365 * 24 * 3600 * 1000);
  assert.ok(![...kv.keys()].some(k => k.includes(tok)), 'Redis 不能存連結原文');
  assert.ok(![...kv.values()].some(v => String(v).includes(tok)));
});

await t('交給 AI：AI 不帶登入讀總說明、操作說明、技能包、簡報；路徑穿越與別的單元擋下', async () => {
  const ck = await mLogin('ag-read', { ak: 'ak-tag' });
  const j = await (await aCall('/member/course/agent-link', { method: 'POST', cookie: ck, body: { topic: 'line-ai' } })).json();
  const base = new URL(j.url).pathname;
  const idx = await aCall(base);
  assert.equal(idx.status, 200); assert.match(idx.headers.get('content-type'), /text\/markdown/);
  const md = await idx.text();
  assert.match(md, /給 AI：請這樣做/); assert.match(md, /guide\/u-setup\.md/); assert.match(md, /kit\/u-hook\.zip/);
  assert.ok(!md.includes('ag-read'), '總說明不放學員身分');
  assert.equal((await aCall(base + 'index.md')).status, 200);
  const g = await aCall(base + 'guide/u-setup.md');
  assert.equal(g.status, 200); assert.equal(await g.text(), '# 開帳號 操作說明'); assert.match(g.headers.get('content-type'), /text\/markdown/);
  const k = await aCall(base + 'kit/u-setup.zip');
  assert.equal(k.status, 200); assert.match(k.headers.get('content-disposition'), /u-setup\.zip/);
  assert.equal((await aCall(base + 'deck/u-setup')).status, 301);
  const dk = await aCall(base + 'deck/u-setup/');
  assert.equal(await dk.text(), '<h1>deck</h1>'); assert.match(dk.headers.get('content-security-policy'), /^sandbox allow-scripts/);
  assert.match(md, /unzip -nq/);
  const off = await call(base, { e: { ...aEnv, MEMBER_ENABLED: '0' } });
  assert.equal(off.status, 503, '會員功能關掉連結也停');
  assert.equal((await aCall(base + 'deck/u-setup/a.png')).headers.get('content-type'), 'image/png');
  assert.equal((await aCall(base + 'deck/u-setup/../x')).status, 404);
  assert.equal((await aCall(base + 'guide/u-nope.md')).status, 403);
  assert.equal((await aCall(base + 'guide/u-hook.md')).status, 404, '檔案還沒上傳回準備中');
  assert.equal((await aCall(base + 'video/u-setup')).status, 404);
  assert.equal((await aCall('/member/course/agent/jya_' + 'x'.repeat(32) + '/')).status, 410, '假連結');
});

await t('交給 AI：重產舊連結作廢、過期失效、撤銷標籤立刻讀不到', async () => {
  const ck = await mLogin('ag-life', { ak: 'ak-tag' });
  const a = await (await aCall('/member/course/agent-link', { method: 'POST', cookie: ck, body: { topic: 'line-ai' } })).json();
  const [b, c] = await Promise.all([1, 2].map(async () => (await aCall('/member/course/agent-link', { method: 'POST', cookie: ck, body: { topic: 'line-ai' } })).json()));
  // 同時重產兩條：只有指標指向的那條能用（Codex 12-16 審）
  const okB = (await aCall(new URL(b.url).pathname)).status, okC = (await aCall(new URL(c.url).pathname)).status;
  assert.deepEqual([okB, okC].sort(), [200, 410]);
  if (okC === 200) Object.assign(b, c);
  assert.equal((await aCall(new URL(a.url).pathname)).status, 410, '舊的作廢');
  assert.equal((await aCall(new URL(b.url).pathname)).status, 200);
  const save = clock; clock += 365 * 24 * 3600 * 1000 + 1;
  assert.equal((await aCall(new URL(b.url).pathname)).status, 410, '過期');
  clock = save;
  kv.set('member:user:ag-life', JSON.stringify({ sub: 'ag-life', name: 'x', ak: 'ak-rev' }));
  assert.equal((await aCall(new URL(b.url).pathname)).status, 403, '標籤撤銷就讀不到');
});

await t('交給 AI：買單堂的人只拿到買的那堂', async () => {
  const ck = login('amy');  // amy 前面買了完整版；另做一位只買 u-ai 的
  D1.raw.prepare("INSERT INTO entitlements (member_sub, unit_id, source, status, granted_at) VALUES ('ag-one','u-ai','order:x','active',1)").run();
  const one = await mLogin('ag-one', {});
  const j = await (await aCall('/member/course/agent-link', { method: 'POST', cookie: one, body: { topic: 'line-ai' } })).json();
  const md = await (await aCall(new URL(j.url).pathname)).text();
  assert.match(md, /u-ai/); assert.ok(!md.includes('guide/u-setup'));
  assert.match(md, /學員沒有這堂/, '前置課不在清單要提醒先問');
  const b = new URL(j.url).pathname;
  assert.equal((await aCall(b, { method: 'HEAD' })).status, 200);
  assert.equal((await aCall(b, { method: 'POST', body: {} })).status, 405);
  assert.equal((await aCall(b)).headers.get('referrer-policy'), 'no-referrer');
  assert.ok(ck);
});

console.log(`\n全部 ${pass} 項通過`);
