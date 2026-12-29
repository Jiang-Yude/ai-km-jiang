// 會員專屬影片閘門測試（2026-12-28）。用法：node tests/member-video.test.mjs
import assert from 'node:assert/strict';
import { handleVideo } from '../cloudflare/member-video.mjs';
const kv = new Map(), files = new Map(), bytes = s => new TextEncoder().encode(s);
let down = false;
const fetchImpl = async (u, o = {}) => down ? new Response('x', { status: 500 }) : Response.json(JSON.parse(o.body).map(([c, k, v]) => ({ result: c.toUpperCase() === 'GET' ? kv.get(k) ?? null : c.toUpperCase() === 'SET' ? (kv.set(k, v), 'OK') : 1 })));
const r2 = { head: async k => files.has(k) ? { size: files.get(k).byteLength, etag: 'e' } : null,
  get: async (k, o = {}) => { if (!files.has(k)) return null; let b = files.get(k); if (o.range) b = b.slice(o.range.offset, o.range.offset + o.range.length); return { body: b, size: b.byteLength, text: async () => new TextDecoder().decode(b) }; } };
files.set('members/videos/muse-1227/p1.mp4', bytes('0123456789'));
const env = { MEMBER_ENABLED: '1', GOOGLE_CLIENT_ID: 'c', GOOGLE_CLIENT_SECRET: 's', UPSTASH_REDIS_REST_URL: 'https://redis.test', UPSTASH_REDIS_REST_TOKEN: 't',
  CF_SITE_MODE: 'production', CF_PROD_KEYS: 'original', MEMBER_ADMIN_EMAILS: 'boss@example.com', MEMBERS_AREA_ENABLED: '1', ACCESS_SECRET: 'x'.repeat(40), MEMBER_FILES: r2 };
const T0 = Date.parse('2026-12-28T09:00:00+08:00'); let n = 0;
const person = async (name, { tag, exp = T0 + 1e9, email = name + '@x.com', ak } = {}) => {
  const sub = 'u' + (++n), sid = 'S'.repeat(40) + String(n).padStart(3, '0');
  const eh = Buffer.from(await crypto.subtle.digest('SHA-256', bytes('jy-member:' + email))).toString('base64url');
  kv.set('member:user:' + sub, JSON.stringify({ sub, name, eh, ...(ak ? { ak } : {}), ...(tag ? { ptags: [{ t: tag, exp, l: 'x' }] } : {}) })); kv.set('member:sess:' + sid, sub);
  return '__Host-jy_sess=' + sid;
};
const call = (path, cookie, { headers = {}, method = 'GET', e = env } = {}) => handleVideo({ request: new Request('https://jiangyude.com' + path, { method, headers: { ...headers, ...(cookie ? { Cookie: cookie } : {}) } }), env: e }, { fetch: fetchImpl, now: () => T0 });
const P = '/members/videos/muse-1227/', M = P + 'p1.mp4';
let pass = 0; const t = async (name, fn) => { await fn(); pass++; console.log('  ✅ ' + name); };
const paid = await person('<b>付費</b>', { tag: 'role:member:p3000' }), free = await person('免費'), other = await person('別課', { tag: 'course:wenzao-agent-1209' }),
  old = await person('到期', { tag: 'role:member:p3000', exp: T0 - 1 }), boss = await person('boss', { email: 'boss@example.com' });
const none = async (r, st) => { assert.equal(r.status, st); const x = await r.text(); assert.ok(!x.includes('<video') && !x.includes('0123')); };
await t('沒登入、免費、別課、到期：頁面與影片都拿不到', async () => {
  await none(await call(P), 401); await none(await call(M), 401);
  for (const c of [free, other, old]) { await none(await call(P, c), 403); await none(await call(M, c, { headers: { Range: 'bytes=0-3' } }), 403); }
});
await t('專屬連結（沒登入）看不到，就算連結項目寫了這支', async () => {
  const s = 'L'.repeat(43); kv.set('access:lsess:' + s, 'h1');
  files.set('_system/links.json', bytes(JSON.stringify({ links: { h1: { exp: T0 + 1e9, items: ['muse-1227'], label: 'x' } } })));
  for (const name of ['__Host-jy_link', '__Host-jy_access', 'jy_link']) await none(await call(M, `${name}=${s}`), 401);
});
await t('LINE 內建瀏覽器沒登入：先轉外部瀏覽器，轉不出去就給說明', async () => {
  const h = { headers: { 'User-Agent': 'Mozilla/5.0 (iPhone) Safari Line/14.0.0' } };
  const r = await call(P, '', h); assert.equal(r.status, 302); assert.equal(r.headers.get('Location'), P + '?openExternalBrowser=1');
  const x = await (await call(P + '?openExternalBrowser=1', '', h)).text(); assert.match(x, /用預設瀏覽器開啟/); assert.ok(!x.includes('<video'));
});
await t('付費會員：播放頁、浮水印跳脫、CSP；管理員也可以', async () => {
  const r = await call(P + '?p=1', paid), x = await r.text();
  assert.equal(r.status, 200); assert.match(x, /<video/); assert.ok(!x.includes('<b>付費</b>')); assert.match(x, /class="wm"[^>]*>&lt;b&gt;付費&lt;\/b&gt; [A-Za-z0-9]{6}</);
  const csp = r.headers.get('Content-Security-Policy'), js = /<script>(.*?)<\/script>/s.exec(x)[1];
  assert.ok(csp.includes(`'sha256-${Buffer.from(await crypto.subtle.digest('SHA-256', bytes(js))).toString('base64')}'`)); assert.match(csp, /media-src 'self'/);
  assert.match(r.headers.get('Cache-Control'), /no-store/); assert.equal((await call(P, boss)).status, 200);
});
await t('只有收件管理者身分：看不到付費影片', async () => {
  const m = await person('收件', { tag: 'role:member:manager' });
  assert.notEqual((await call(P, m)).status, 200); assert.notEqual((await call(M, m)).status, 200);
});
await t('補斜線、LINE 外開、登入回來都留住第幾段', async () => {
  assert.equal((await call(P.slice(0, -1) + '?p=2')).headers.get('Location'), P + '?p=2');
  assert.equal((await call(P.slice(0, -1) + '?p=99')).headers.get('Location'), P);
  assert.equal((await call(P + '?p=2', undefined, { headers: { 'User-Agent': 'Mozilla Line/14.0' } })).headers.get('Location'), P + '?p=2&openExternalBrowser=1');
  assert.ok((await (await call(P + '?p=2')).text()).includes(encodeURIComponent(P + '?p=2')));
});
await t('分段讀取 206、尾段、超界 416', async () => {
  const r = await call(M, paid, { headers: { Range: 'bytes=2-5' } });
  assert.equal(r.status, 206); assert.equal(await r.text(), '2345'); assert.match(r.headers.get('Cache-Control'), /no-store/);
  assert.equal(await (await call(M, paid, { headers: { Range: 'bytes=-3' } })).text(), '789');
  assert.equal((await call(M, paid, { headers: { Range: 'bytes=99-' } })).status, 416);
});
await t('撤銷標籤後下一段就斷', async () => {
  const c = await person('撤', { tag: 'role:member:p3000' }); assert.equal((await call(M, c, { headers: { Range: 'bytes=0-1' } })).status, 206);
  const sub = 'u' + n; kv.set('member:user:' + sub, JSON.stringify({ sub, name: '撤', eh: 'x' })); assert.equal((await call(M, c, { headers: { Range: 'bytes=2-3' } })).status, 403);
});
await t('不存在的片、段、路徑穿越、POST 都擋；會員系統壞掉不外流', async () => {
  for (const p of ['/members/videos/', '/members/videos/none/', P + 'p9.mp4', P + 'x.mp4', P + '%2e%2e/a', '/members/videos/__proto__/']) assert.equal((await call(p, paid)).status, 404, p);
  assert.equal((await call(M, paid, { method: 'POST' })).status, 405);
  down = true; assert.equal((await call(M, paid)).status, 503); down = false;
  assert.equal((await call(M, paid, { e: { ...env, MEMBERS_AREA_ENABLED: '0' } })).status, 503);
});
console.log(`會員專屬影片：${pass} 組通過`);
