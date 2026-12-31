// 相機去雜訊文限時開放一週（2026-12-29）。用法：node tests/denoise-open-week.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { onRequest, OPEN_UNTIL, OPEN_SWAP } from '../functions/articles/ai-photo-denoise-resize/[[path]].js';
const P = '/articles/ai-photo-denoise-resize/', R = 'members' + P;
const pub = fs.readFileSync(new URL('..' + P + 'index.html', import.meta.url), 'utf8');
for (const [a] of OPEN_SWAP) assert.ok(pub.includes(a), '公開頁找不到原字：' + a);
const enc = s => new TextEncoder().encode(s), FULL = '<h1>會員完整版</h1>';
const r2 = { head: async k => k === R + 'index.html' ? { size: 9, etag: 'e' } : null, get: async k => k === R + 'index.html' ? { body: enc(FULL), size: enc(FULL).byteLength, text: async () => FULL } : k === '_system/manifest.json' ? { body: enc('{"items":[]}'), size: 12, text: async () => '{"items":[]}' } : null };
const kv = new Map(); let clock = 0, down = false;
const run = ([c, k, v]) => c.toUpperCase() === 'SET' ? (kv.set(k, v), 'OK') : c.toUpperCase() === 'GET' ? (kv.get(k) ?? null) : 1;
const fetchImpl = async (u, o) => down ? new Response('x', { status: 500 }) : Response.json(JSON.parse(o.body).map(c => ({ result: run(c) })));
const env = { MEMBER_ENABLED: '1', GOOGLE_CLIENT_ID: 'c', GOOGLE_CLIENT_SECRET: 's', UPSTASH_REDIS_REST_URL: 'https://redis.test', UPSTASH_REDIS_REST_TOKEN: 't', CF_SITE_MODE: 'production', CF_PROD_KEYS: 'original', MEMBERS_AREA_ENABLED: '1', ACCESS_SECRET: 'x'.repeat(40), MEMBER_FILES: r2 };
const sid = 'S'.repeat(43); kv.set('member:user:u1', JSON.stringify({ sub: 'u1', name: 'u1', eh: 'h' })); kv.set('member:sess:' + sid, 'u1');
const get = (c, extra = {}) => onRequest({ request: new Request('https://jiangyude.com' + P, { headers: c ? { Cookie: c } : {} }), env, next: async () => new Response(pub, { headers: { 'Content-Type': 'text/html; charset=utf-8', ETag: 'W/"1"' } }), ...extra }, { fetch: fetchImpl, now: () => clock });
const free = '__Host-jy_sess=' + sid, bad = '__Host-jy_sess=' + 'X'.repeat(43);
clock = OPEN_UNTIL - 1;
assert.equal(await (await get(free)).text(), FULL);
for (const c of [null, bad]) { const r = await get(c), b = await r.text(); assert.ok(!b.includes('會員完整版')); assert.ok(b.includes('限時免費，登入就能看')); assert.ok(!b.includes('以下為付費會員內容')); assert.ok(!b.includes('限時免費過')); assert.equal(r.headers.get('ETag'), null); assert.match(r.headers.get('Cache-Control'), /no-store/); }
{ let seen; const r = await onRequest({ request: new Request('https://jiangyude.com' + P, { method: 'HEAD', headers: { 'If-None-Match': 'W/"1"', Range: 'bytes=0-9' } }), env, next: async q => { seen = q; return new Response(null, { headers: { ETag: 'W/"1"', 'Content-Length': '5' } }); } }, { fetch: fetchImpl, now: () => clock });
  assert.equal(seen.headers.get('If-None-Match'), null); assert.equal(seen.headers.get('Range'), null); assert.equal(r.headers.get('ETag'), null); assert.equal(r.headers.get('Content-Length'), null); }
{ const o = await import('../functions/articles/ai-safety-rules-file/[[path]].js'); // 別篇付費文不受影響
  const b = await (await o.onRequest({ request: new Request('https://jiangyude.com/articles/ai-safety-rules-file/', { headers: { Cookie: free } }), env, next: async () => new Response('公開段') }, { fetch: fetchImpl, now: () => clock })).text(); assert.equal(b, '公開段'); }
down = true; assert.ok(!(await (await get(free)).text()).includes('會員完整版')); down = false;
clock = OPEN_UNTIL;
assert.ok(pub.includes('限時免費過'));
for (const c of [null, free]) assert.equal(await (await get(c)).text(), pub);
console.log('✅ 限時開放：登入看全文、沒登入只看公開段；到期一毫秒就收回，文字也換回');
