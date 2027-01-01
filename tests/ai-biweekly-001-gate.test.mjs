// AI 雙週看創刊號的會員閘門（2027-01-01）。用法：node tests/ai-biweekly-001-gate.test.mjs
// 沒登入只看到公開頁（刊頭、封面、快速重點、登入框）；免費會員、付費會員、管理員登入都看到完整版；會員系統故障退回公開頁。
import assert from 'node:assert/strict';
import fs from 'node:fs';
const SLUG = 'ai-biweekly-001';
const { onRequest } = await import(`../functions/articles/${SLUG}/[[path]].js`);
const P = `/articles/${SLUG}/`, R = `members/articles/${SLUG}/`;
const pub = fs.readFileSync(new URL(`../articles/${SLUG}/index.html`, import.meta.url), 'utf8');
const enc = s => new TextEncoder().encode(s);
const files = new Map([[R + 'index.html', enc('<h1>會員完整版</h1>')], ['_system/manifest.json', enc('{"items":[]}')]]);
const r2 = { head: async k => files.has(k) ? { size: files.get(k).byteLength, etag: 'e' } : null,
  get: async k => files.has(k) ? { body: files.get(k), size: files.get(k).byteLength, text: async () => new TextDecoder().decode(files.get(k)) } : null };
const kv = new Map();
const run = ([c, k, v]) => c.toUpperCase() === 'SET' ? (kv.set(k, v), 'OK') : c.toUpperCase() === 'GET' ? (kv.get(k) ?? null) : 1;
let down = false;
const fetchImpl = async (u, o) => down ? new Response('x', { status: 500 }) : Response.json(JSON.parse(o.body).map(c => ({ result: run(c) })));
const env = { MEMBER_ENABLED: '1', GOOGLE_CLIENT_ID: 'c', GOOGLE_CLIENT_SECRET: 's', UPSTASH_REDIS_REST_URL: 'https://redis.test', UPSTASH_REDIS_REST_TOKEN: 't',
  CF_SITE_MODE: 'production', CF_PROD_KEYS: 'original', MEMBER_ADMIN_EMAILS: 'boss@example.com', MEMBERS_AREA_ENABLED: '1', ACCESS_SECRET: 'x'.repeat(40), MEMBER_FILES: r2 };
const T0 = Date.parse('2027-06-01T09:00:00+08:00'); let n = 0;
async function person(email, ptags) {
  const sub = 'u' + (++n), sid = 'S'.repeat(40) + String(n).padStart(3, '0');
  const eh = Buffer.from(await crypto.subtle.digest('SHA-256', enc('jy-member:' + email))).toString('base64url');
  kv.set('member:user:' + sub, JSON.stringify({ sub, name: sub, eh, ...(ptags ? { ptags } : {}) })); kv.set('member:sess:' + sid, sub);
  return '__Host-jy_sess=' + sid;
}
const get = (path, cookie) => onRequest({ request: new Request('https://jiangyude.com' + path, { headers: cookie ? { Cookie: cookie } : {} }), env,
  next: async () => new Response(pub, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=600' } }) }, { fetch: fetchImpl, now: () => T0 });
const free = await person('f@x.com'), paid = await person('p@x.com', [{ t: 'role:member:p3000', exp: T0 + 864e5 }]), boss = await person('boss@example.com');
for (const [who, c] of [['沒登入', null], ['登入資料對不上的人', '__Host-jy_sess=' + 'Z'.repeat(43)]]) {
  const r = await get(P, c), b = await r.text();
  assert.equal(r.status, 200); assert.equal(b, pub); assert.doesNotMatch(b, /會員完整版/);
  assert.match(r.headers.get('Cache-Control'), /no-store/); assert.equal(r.headers.get('X-Robots-Tag'), null);
  const s = await get(P + 'full/', c); assert.equal(s.status, 302); assert.equal(s.headers.get('Location'), '/members/');
  console.log(`  ✅ ${who}：只看到公開頁，子頁轉會員頁`);
}
for (const [who, c] of [['免費會員', free], ['付費會員', paid], ['管理員', boss]]) {
  const r = await get(P, c); assert.match(await r.text(), /會員完整版/); assert.match(r.headers.get('X-Robots-Tag'), /noindex/);
  console.log(`  ✅ ${who}：登入後看到完整版`);
}
down = true; assert.equal(await (await get(P, free)).text(), pub);
console.log('  ✅ 會員系統故障：退回公開頁');
for (const s of ['id="s01"', 'id="s03"', '完整文章這裡看', 'EmbeddingGemma', '案例四']) assert.ok(!pub.includes(s), '公開頁不該有：' + s);
assert.ok(pub.includes(`/member/login?return=%2Farticles%2F${SLUG}%2F`) && pub.includes('快速重點') && pub.includes('biweekly-001-cover.jpg'));
console.log(`✅ ${SLUG}：公開頁只有刊頭、封面、快速重點與登入入口`);
