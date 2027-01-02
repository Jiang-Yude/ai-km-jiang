// 單篇文章 100 元解鎖（2027-01-02）。用法：node tests/article-unlock.test.mjs
// 確認：只打開買的那一篇、沒付不開、退費收回、付費會員不重複收、沒開賣時頁面跟原本一樣、通知漏接會補查。
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { handleArticle, ARTICLE_PRICE } from '../cloudflare/article-unlock.mjs';
import { handleCourse, myCourses } from '../cloudflare/course.mjs';
import { signCallback } from '../cloudflare/portaly.mjs';
import { PAID_ARTICLES } from '../cloudflare/member-access.mjs';
const O = 'https://jiangyude.com', A = 'trackable-marketing-qr-code', B = 'ai-safety-rules-file', SECRET = 's3', PLAN = 'plan_article';
const gate = {}; for (const s of [A, B, 'ai-photo-denoise-resize']) gate[s] = (await import(`../functions/articles/${s}/[[path]].js`)).onRequest;
const sql = new DatabaseSync(':memory:');
for (const f of ['0001_init', '0002_unit_holds', '0003_member_subscriptions']) sql.exec(readFileSync(new URL(`../migrations/course/${f}.sql`, import.meta.url), 'utf8'));
const st = (q, a = []) => ({ bind: (...x) => st(q, x), first: async () => sql.prepare(q).get(...a) ?? null, all: async () => ({ results: sql.prepare(q).all(...a) }), run: async () => ({ meta: { changes: sql.prepare(q).run(...a).changes } }), x: () => sql.prepare(q).run(...a) });
const D1 = { prepare: q => st(q), batch: async l => { sql.exec('BEGIN'); try { l.forEach(s => s.x()); sql.exec('COMMIT'); } catch (e) { sql.exec('ROLLBACK'); throw e; } return []; } };
const kv = new Map(), sess = new Map(), made = []; let clock = Date.parse('2027-01-10T09:00:00+08:00'), plan = { id: PLAN, billingPeriod: 'one-time', status: 'active', amount: 100, currency: 'TWD' };
const fetchImpl = async (u, o = {}) => {
  u = String(u);
  if (u.startsWith('https://redis.test')) return Response.json(JSON.parse(o.body).map(([c, k, v]) => ({ result: c === 'SET' ? (kv.set(k, v), 'OK') : c === 'GET' ? kv.get(k) ?? null : 1 })));
  if (u.endsWith('/plans/' + PLAN)) return Response.json({ data: plan });
  if (u.endsWith('/checkout-sessions')) { const b = JSON.parse(o.body), id = 'sess_' + (made.push(b)); sess.set(id, { sessionId: id, status: 'checkout_ready', amount: 100, currency: 'TWD', mode: 'test' }); return Response.json({ data: { sessionId: id, checkoutUrl: 'https://portaly.ai/checkout/' + id, amount: 100 } }); }
  const m = /checkout-sessions\/(.+)$/.exec(u); if (m) return Response.json({ data: sess.get(m[1]) });
  throw new Error('unexpected ' + u);
};
const FULL = s => `<h1>完整版 ${s}</h1>`, enc = s => new TextEncoder().encode(s);
const files = new Map([['_system/manifest.json', '{"items":[]}'], ...Object.keys(gate).flatMap(s => [[`members/articles/${s}/index.html`, FULL(s)], [`members/articles/${s}/a.zip`, 'PK']])]);
const MEMBER_FILES = { head: async k => files.has(k) ? { size: enc(files.get(k)).length, etag: 'e' } : null, get: async k => files.has(k) ? { body: enc(files.get(k)), size: enc(files.get(k)).length, text: async () => files.get(k) } : null };
const env = { MEMBER_ENABLED: '1', GOOGLE_CLIENT_ID: 'c', GOOGLE_CLIENT_SECRET: 's', UPSTASH_REDIS_REST_URL: 'https://redis.test', UPSTASH_REDIS_REST_TOKEN: 't', CF_SITE_MODE: 'production', CF_PROD_KEYS: 'original',
  MEMBERS_AREA_ENABLED: '1', ACCESS_SECRET: 'x'.repeat(40), MEMBER_FILES, COURSE_ENABLED: '1', COURSE_DB: D1, PORTALY_API_KEY: 'pcs_test_x', PORTALY_CALLBACK_SECRET: SECRET, MEMBER_SUB_ENABLED: '1', ARTICLE_SELL_ENABLED: '1', PORTALY_PLAN_ARTICLE: PLAN };
const deps = { fetch: fetchImpl, now: () => clock };
const login = s => { const sid = ('S' + s).padEnd(44, 'x'); kv.set('member:sess:' + sid, s); kv.set('member:user:' + s, JSON.stringify({ sub: s, name: s })); return '__Host-jy_sess=' + sid; };
const read = async (s, cookie, e = env, rest = '') => gate[s]({ request: new Request(`${O}/articles/${s}/${rest}`, { headers: cookie ? { Cookie: cookie } : {} }), env: e, next: async () => new Response(readFileSync(new URL(`../articles/${s}/index.html`, import.meta.url), 'utf8'), { headers: { 'Content-Type': 'text/html' } }) }, deps);
const api = async (p, cookie, body, e = env, h = {}) => { const r = await handleArticle({ request: new Request(O + '/member/article/' + p, { method: body ? 'POST' : 'GET', headers: { ...(cookie ? { Cookie: cookie } : {}), ...(body ? { Origin: O, 'X-JY-Member': '1' } : {}), ...h }, body: body && JSON.stringify(body) }), env: e }, deps); return { s: r.status, ...(await r.json()) }; };
const notify = async p => { const ts = new Date(clock).toISOString(); return handleCourse({ request: new Request(O + '/member/course/portaly-callback', { method: 'POST', body: JSON.stringify(p), headers: { 'x-portaly-event': p.event, 'x-portaly-timestamp': ts, 'x-portaly-signature': await signCallback(SECRET, ts, p) } }), env }, deps); };
const row = id => sql.prepare('SELECT * FROM purchase_intents WHERE id = ?').get(id);
const pay = async id => notify({ event: 'creator_subscription.checkout.completed', sessionId: row(id).session_id, status: 'completed', mode: 'test', merchantOrderNumber: id, amount: 100, currency: 'TWD', paymentReference: 'r' });
let n = 0; const t = async (name, f) => { await f(); n++; console.log('  ✅ ' + name); };
const isFull = async (s, c, e) => (await (await read(s, c, e)).text()) === FULL(s);

await t('沒買的人看到公開頁，頁尾多一支解鎖程式；沒開賣就跟原檔一字不差', async () => {
  const pub = readFileSync(new URL(`../articles/${A}/index.html`, import.meta.url), 'utf8');
  for (const c of ['', login('a1')]) { const b = await (await read(A, c)).text(); assert.ok(b.includes(`src="/article-unlock.js?v=20270102b" data-slug="${A}"`)); assert.ok(!b.includes('完整版 ')); }
  const { ARTICLE_SELL_ENABLED: _, ...never } = env;
  for (const e of [never, { ...env, PORTALY_API_KEY: '' }]) assert.equal(await (await read(A, '', e)).text(), pub);
});
await t('限時免費那幾天不賣那一篇', async () => { const keep = clock; clock = Date.parse('2027-01-03T09:00:00+08:00'); assert.ok(!(await (await read('ai-photo-denoise-resize', '')).text()).includes('article-unlock.js')); clock = keep; });
await t('沒登入、沒勾同意、跨站、不存在的文章、沒開賣都開不了單', async () => {
  const c = login('a2');
  assert.equal((await api('checkout', '', { slug: A, agree: true })).s, 401);
  assert.equal((await api('checkout', c, { slug: A })).s, 400);
  assert.equal((await api('checkout', c, { slug: A, agree: true }, env, { Origin: 'https://evil.test' })).s, 403);
  assert.equal((await api('checkout', c, { slug: 'nope', agree: true })).s, 404);
  assert.equal((await api('checkout', c, { slug: A, agree: true }, { ...env, ARTICLE_SELL_ENABLED: '0' })).s, 503);
  const k = plan; plan = { ...k, billingPeriod: 'monthly' }; assert.equal((await api('checkout', c, { slug: A, agree: true })).s, 503); plan = k;
  assert.equal(made.length, 0);
});
await t('付款後只打開那一篇，附件也能下載；別篇、別人都還鎖著；付款頁回到文章', async () => {
  const c = login('bob'), r = await api('checkout', c, { slug: A, agree: true });
  assert.equal(r.s, 200); assert.equal(made.at(-1).successRedirectUrl, `${O}/articles/${A}/?unlock=${r.intent}`); assert.equal(made.at(-1).cancelRedirectUrl, `${O}/articles/${A}/?unlockcancel=${r.intent}`);
  assert.equal(row(r.intent).amount, ARTICLE_PRICE); assert.ok(!(await isFull(A, c)), '還沒付不能看');
  assert.equal((await pay(r.intent)).status, 200);
  assert.ok(await isFull(A, c)); assert.equal((await read(A, c, env, 'a.zip')).status, 200);
  assert.ok(!(await isFull(B, c))); assert.equal((await read(B, c, env, 'a.zip')).status, 403);
  assert.ok(!(await isFull(A, login('other')))); assert.ok(!(await isFull(A, '')));
  assert.equal((await api('status?id=' + r.intent, c)).status, 'paid'); assert.equal((await api('status?id=' + r.intent, login('other'))).s, 404);
  assert.equal((await api('state?slug=' + A, c)).unlocked, true);
  const again = await api('checkout', c, { slug: A, agree: true }); assert.equal(again.s, 409); assert.equal(again.owned, true);
  assert.ok(await isFull(A, c, { ...env, ARTICLE_SELL_ENABLED: '0' }), '停賣後買過的照常能看');
  assert.deepEqual(await myCourses(env, { sub: 'bob' }), [], '不會混進我的課程');
  assert.equal((await api('checkout', c, { slug: B, agree: true })).s, 200, '可以再買第二篇');
});
await t('退費後鎖回去；退費後晚到的付款通知打不開', async () => {
  const c = login('bob'), id = sql.prepare("SELECT id FROM orders WHERE member_sub='bob'").get().id;
  await notify({ event: 'creator_subscription.payment.refunded', orderId: 'o1', subscriptionId: row(id).session_id, orderMerchantOrderNumber: id });
  assert.ok(!(await isFull(A, c))); await pay(id); assert.ok(!(await isFull(A, c)));
});
await t('通知漏接：回到那一頁就補查打開', async () => {
  const c = login('cat'), r = await api('checkout', c, { slug: A, agree: true }); sess.get(row(r.intent).session_id).status = 'completed'; clock += 61_000;
  assert.equal((await api('state?slug=' + A, c)).unlocked, true); assert.ok(await isFull(A, c));
});
await t('付款頁開好後才停賣：頁面仍會查單，通知漏接也打得開；會員區關掉時不收錢', async () => {
  const c = login('eve'), r = await api('checkout', c, { slug: A, agree: true }), off = { ...env, ARTICLE_SELL_ENABLED: '0' }; sess.get(row(r.intent).session_id).status = 'completed'; clock += 20_000;
  assert.ok((await (await read(A, c, off)).text()).includes('article-unlock.js')); assert.equal((await api('state?slug=' + A, login('fay'), null, off)).sell, false);
  assert.equal((await api('status?id=' + r.intent, c, null, off)).status, 'paid'); assert.ok(await isFull(A, c, off));
  assert.equal((await api('checkout', login('fay'), { slug: A, agree: true }, { ...env, MEMBERS_AREA_ENABLED: '0' })).s, 503);
});
await t('隱藏試賣：一般網址的頁面跟原檔一字不差，帶 ?coffee=1 才有購買框，而且真的買得到', async () => {
  const h = { ...env, ARTICLE_SELL_ENABLED: 'hidden' }, pub = readFileSync(new URL(`../articles/${B}/index.html`, import.meta.url), 'utf8'), c = login('gus');
  assert.equal(await (await read(B, c, h)).text(), pub); assert.equal(await (await read(B, '', h)).text(), pub);
  for (const q of ['?coffee=1', '?unlockopen=1', '?unlock=x', '?unlockcancel=x']) assert.ok((await (await read(B, c, h, q)).text()).includes('article-unlock.js'), q);
  assert.equal((await api('state?slug=' + B, c, null, h)).sell, true);
  const r = await api('checkout', c, { slug: B, agree: true }, h); assert.equal(r.s, 200); await pay(r.intent); assert.ok(await isFull(B, c, h));
});
await t('連按兩次是同一張付款頁', async () => { const c = login('dan'), x = await api('checkout', c, { slug: A, agree: true }), y = await api('checkout', c, { slug: A, agree: true }); assert.equal(x.intent, y.intent); });
await t('付費會員不再收 100 元', async () => {
  sql.prepare("INSERT INTO member_subscriptions (id,member_sub,plan_id,amount,mode,terms_version,agreed_at,session_id,status,paid_at,paid_until,last_charged_at,checked_at,created_at,updated_at) VALUES ('jym_x','vip','p',250,'test','t',1,'s','active',?,?,?,?,?,?)").run(clock, clock + 864e5 * 20, clock, clock, clock, clock);
  const c = login('vip'); assert.ok(await isFull(A, c)); assert.equal((await api('checkout', c, { slug: A, agree: true })).owned, true);
});
await t('每一篇付費文章都有付費框讓按鈕掛上去，也都有結尾標籤', async () => {
  for (const [h] of PAID_ARTICLES) { const p = readFileSync(new URL('..' + h + 'index.html', import.meta.url), 'utf8'); assert.ok(/class="lockbox"[\s\S]*class="bd"|class="paywall-box"/.test(p), h); assert.ok(p.includes('</body>'), h); }
});
console.log(`\n全部 ${n} 項通過`);
