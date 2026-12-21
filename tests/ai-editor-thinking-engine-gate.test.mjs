// 付費文 ai-editor-thinking-engine 的會員閘門（2026-12-21）。用法：node tests/ai-editor-thinking-engine-gate.test.mjs
// 公開頁用 repo 真檔；會員版與 zip 用假 R2。確認標籤、下載、轉址都照設定走。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { onRequest } from '../functions/articles/ai-editor-thinking-engine/[[path]].js';
const SLUG = 'ai-editor-thinking-engine', P = `/articles/${SLUG}/`, R = `members/articles/${SLUG}/`;
const pub = fs.readFileSync(new URL(`../articles/${SLUG}/index.html`, import.meta.url), 'utf8');
const enc = s => new TextEncoder().encode(s);
const files = new Map([[R + 'index.html', enc('<h1>會員完整版</h1>')], [R + 'ai-editor.zip', enc('PK-zip')], ['_system/manifest.json', enc('{"items":[]}')]]);
const r2 = { head: async k => files.has(k) ? { size: files.get(k).byteLength, etag: 'e' } : null,
  get: async k => files.has(k) ? { body: files.get(k), size: files.get(k).byteLength, text: async () => new TextDecoder().decode(files.get(k)) } : null };
const kv = new Map();
const run = ([c, k, v]) => c.toUpperCase() === 'SET' ? (kv.set(k, v), 'OK') : c.toUpperCase() === 'GET' ? (kv.get(k) ?? null) : 1;
let down = false;
const fetchImpl = async (u, o) => down ? new Response('x', { status: 500 }) : Response.json(JSON.parse(o.body).map(c => ({ result: run(c) })));
const env = { MEMBER_ENABLED: '1', GOOGLE_CLIENT_ID: 'c', GOOGLE_CLIENT_SECRET: 's', UPSTASH_REDIS_REST_URL: 'https://redis.test', UPSTASH_REDIS_REST_TOKEN: 't',
  CF_SITE_MODE: 'production', CF_PROD_KEYS: 'original', MEMBER_ADMIN_EMAILS: 'boss@example.com', MEMBERS_AREA_ENABLED: '1', ACCESS_SECRET: 'x'.repeat(40), MEMBER_FILES: r2 };
const T0 = Date.parse('2026-12-21T09:00:00+08:00'); let n = 0;
async function person(email, ptags) {
  const sub = 'u' + (++n), sid = 'S'.repeat(40) + String(n).padStart(3, '0');
  const eh = Buffer.from(await crypto.subtle.digest('SHA-256', enc('jy-member:' + email))).toString('base64url');
  kv.set('member:user:' + sub, JSON.stringify({ sub, name: sub, eh, ...(ptags ? { ptags } : {}) })); kv.set('member:sess:' + sid, sub);
  return '__Host-jy_sess=' + sid;
}
const get = (path, cookie) => onRequest({ request: new Request('https://jiangyude.com' + path, { headers: cookie ? { Cookie: cookie } : {} }), env,
  next: async () => new Response(pub, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=600' } }) }, { fetch: fetchImpl, now: () => T0 });
const paid = await person('p@x.com', [{ t: 'role:member:p3000', exp: T0 + 864e5 }]), expired = await person('e@x.com', [{ t: 'role:member:p3000', exp: T0 - 1 }]);
const free = await person('f@x.com'), course = await person('c@x.com', [{ t: 'course:ai-editing-desk', exp: T0 + 864e5 }]), boss = await person('boss@example.com');
for (const [who, c] of [['沒登入', null], ['免費會員', free], ['別門課的學員', course], ['會員到期', expired]]) {
  const r = await get(P, c), b = await r.text();
  assert.equal(r.status, 200); assert.equal(b, pub); assert.doesNotMatch(b, /會員完整版/);
  assert.match(r.headers.get('Cache-Control'), /no-store/); assert.equal(r.headers.get('X-Robots-Tag'), null);
  assert.equal((await get(P + 'ai-editor.zip', c)).status, 403);
  const s = await get(P + 'full/', c); assert.equal(s.status, 302); assert.equal(s.headers.get('Location'), '/members/');
  console.log(`  ✅ ${who}：只看到公開段，zip 403，子頁轉會員頁`);
}
for (const [who, c] of [['付費會員', paid], ['管理員', boss]]) {
  const r = await get(P, c); assert.match(await r.text(), /會員完整版/); assert.match(r.headers.get('X-Robots-Tag'), /noindex/);
  const z = await get(P + 'ai-editor.zip', c); assert.equal(z.status, 200); assert.equal(z.headers.get('Content-Type'), 'application/zip');
  console.log(`  ✅ ${who}：看到完整版，zip 可下載`);
}
down = true; assert.equal(await (await get(P, paid)).text(), pub); assert.equal((await get(P + 'ai-editor.zip', paid)).status, 503);
console.log('  ✅ 會員系統故障：退回公開段，不外洩');
for (const s of ['一件事該放哪一層', '待我裁決', '先請我貼兩樣東西', '換一家 AI 審條文', '空白範本，直接複製', '出三題，看它怎麼回', 'thinking-engine.md', 'ai-editor.zip', 'name: ai-editor']) assert.ok(!pub.includes(s), '公開頁洩漏：' + s);
console.log('  ✅ 公開頁沒有會員內容');
