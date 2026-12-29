// 會員專屬影片閘門測試（2026-12-28）。用法：node tests/member-video.test.mjs
import assert from 'node:assert/strict';
import { handleVideo } from '../cloudflare/member-video.mjs';
const kv = new Map(), files = new Map(), bytes = s => new TextEncoder().encode(s);
let down = false;
const fetchImpl = async (u, o = {}) => down ? new Response('x', { status: 500 }) : Response.json(JSON.parse(o.body).map(([c, k, v]) => ({ result: c.toUpperCase() === 'GET' ? kv.get(k) ?? null : c.toUpperCase() === 'SET' ? (kv.set(k, v), 'OK') : 1 })));
const r2 = { head: async k => files.has(k) ? { size: files.get(k).byteLength, etag: 'e' } : null,
  get: async (k, o = {}) => { if (!files.has(k)) return null; let b = files.get(k); if (o.range) b = b.slice(o.range.offset, o.range.offset + o.range.length); return { body: b, size: b.byteLength, text: async () => new TextDecoder().decode(b) }; } };
for (const f of ['p1.mp4', 'p2.mp4', 'p1.vtt', 'p2.vtt']) files.set('members/videos/muse-1227/' + f, bytes('0123456789'));
files.set('members/videos/muse-1227/slides.html', bytes('<p>FULLDECK</p>')); files.set('members/videos/muse-1227/slides-free.html', bytes('<p>FREEDECK</p>'));
const env = { MEMBER_ENABLED: '1', GOOGLE_CLIENT_ID: 'c', GOOGLE_CLIENT_SECRET: 's', UPSTASH_REDIS_REST_URL: 'https://redis.test', UPSTASH_REDIS_REST_TOKEN: 't',
  CF_SITE_MODE: 'production', CF_PROD_KEYS: 'original', MEMBER_ADMIN_EMAILS: 'boss@example.com', MEMBERS_AREA_ENABLED: '1', ACCESS_SECRET: 'x'.repeat(40), MEMBER_FILES: r2 };
const T0 = Date.parse('2026-12-28T09:00:00+08:00'); let n = 0, clock = Date.parse('2027-01-07T09:00:00+08:00'); // 預設在限時開放結束之後
const person = async (name, { tag, exp = T0 + 1e9, email = name + '@x.com', ak } = {}) => {
  const sub = 'u' + (++n), sid = 'S'.repeat(40) + String(n).padStart(3, '0');
  const eh = Buffer.from(await crypto.subtle.digest('SHA-256', bytes('jy-member:' + email))).toString('base64url');
  kv.set('member:user:' + sub, JSON.stringify({ sub, name, eh, ...(ak ? { ak } : {}), ...(tag ? { ptags: [{ t: tag, exp, l: 'x' }] } : {}) })); kv.set('member:sess:' + sid, sub);
  return '__Host-jy_sess=' + sid;
};
const call = (path, cookie, { headers = {}, method = 'GET', e = env } = {}) => handleVideo({ request: new Request('https://jiangyude.com' + path, { method, headers: { ...headers, ...(cookie ? { Cookie: cookie } : {}) } }), env: e }, { fetch: fetchImpl, now: () => clock });
const P = '/members/videos/muse-1227/', M = P + 'p2.mp4', F = P + 'p1.mp4';
let pass = 0; const t = async (name, fn) => { await fn(); pass++; console.log('  ✅ ' + name); };
const paid = await person('<b>付費</b>', { tag: 'role:member:p3000' }), free = await person('免費'), other = await person('別課', { tag: 'course:wenzao-agent-1209' }),
  old = await person('到期', { tag: 'role:member:p3000', exp: T0 - 1 }), boss = await person('boss', { email: 'boss@example.com' });
const none = async (r, st) => { assert.equal(r.status, st); const x = await r.text(); assert.ok(!x.includes('<video') && !x.includes('0123')); };
await t('限時開放結束後，沒登入、免費、別課、到期：看得到大綱，影片拿不到', async () => {
  for (const c of [undefined, free, other, old]) {
    const r = await call(P + '?p=2', c), x = await r.text(); assert.equal(r.status, 200);
    assert.match(x, /這場講什麼/); assert.match(x, /第 4 章/); assert.ok(!x.includes('<video') && !x.includes('p2.mp4') && !x.includes('限時開放'));
    await none(await call(M, c, { headers: { Range: 'bytes=0-3' } }), c ? 403 : 401);
  }
});
await t('限時開放期間：登入就能看，沒登入只看到說明；差一毫秒就收回', async () => {
  const end = Date.parse('2027-01-06T00:00:00+08:00'), after = clock; clock = end - 1;
  const x = await (await call(P + '?p=2', free)).text(); assert.match(x, /<video/); assert.match(x, /限時開放：到 2027 年 1 月 5 日 23:59 為止/); assert.equal((await call(M, free)).status, 200);
  const y = await (await call(P + '?p=2')).text(); assert.match(y, /限時開放/); assert.match(y, /member\/login/); assert.ok(!y.includes('<video')); await none(await call(M), 401);
  assert.ok(!(await (await call(P, paid)).text()).includes('限時開放'));
  clock = end; await none(await call(M, free), 403); clock = after;
});
await t('專屬連結（沒登入）看不到，就算連結項目寫了這支', async () => {
  const s = 'L'.repeat(43); kv.set('access:lsess:' + s, 'h1');
  files.set('_system/links.json', bytes(JSON.stringify({ links: { h1: { exp: T0 + 1e9, items: ['muse-1227'], label: 'x' } } })));
  for (const name of ['__Host-jy_link', '__Host-jy_access', 'jy_link']) await none(await call(M, `${name}=${s}`), 401);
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
  assert.ok(!(await (await call(P + '?p=2', m)).text()).includes('<video')); await none(await call(M, m), 403);
});
await t('補斜線、登入回來都留住第幾章', async () => {
  assert.equal((await call(P.slice(0, -1) + '?p=2')).headers.get('Location'), P + '?p=2');
  assert.equal((await call(P.slice(0, -1) + '?p=99')).headers.get('Location'), P);
  assert.ok((await (await call(P + '?p=2')).text()).includes(encodeURIComponent(P + '?p=2')));
});
await t('影片在最上面、大綱與簡報在後；能看的人沒選章就播第 1 章，選了播那一章', async () => {
  const x = await (await call(P, paid)).text(), y = await (await call(P + '?p=2', paid)).text(), at = k => y.indexOf(k);
  assert.match(x, /<video[^>]*src="p1\.mp4"/); assert.match(y, /<video[^>]*src="p2\.mp4"/); assert.equal(x.split('▶ 播放').length - 1, 3);
  assert.ok(at('<video') < at('id="c1"') && at('id="c4"') < at('這場講什麼') && at('這場講什麼') < at('<iframe'));
  assert.match((await call(P)).headers.get('Content-Security-Policy'), /frame-src 'self' /);
});
await t('第 1 章不用登入就能看，不疊會員浮水印；四章都有縮圖', async () => {
  for (const c of [undefined, free]) {
    const x = await (await call(P, c)).text(); assert.match(x, /<video[^>]*src="p1\.mp4"/); assert.equal(x.includes('class="wm"'), !!c);
    for (const k of [1, 2, 3, 4]) assert.ok(x.includes(`/images/courses/muse-1227/ch${k}.jpg`));
    assert.equal((await call(F, c, { headers: { Range: 'bytes=0-3' } })).status, 206); assert.equal(x.split('🔒 付費會員').length - 1, 3);
  }
});
await t('點到鎖住的章：同一個位置是封面；開放期間點了去登入並留住章，結束後寫付費會員專屬', async () => {
  const after = clock; clock = Date.parse('2027-01-02T00:00:00+08:00');
  const x = await (await call(P + '?p=3')).text(); assert.ok(!x.includes('<video')); assert.match(x, /登入後播放/); assert.ok(x.includes('return=' + encodeURIComponent(P + '?p=3')));
  clock = after; const y = await (await call(P + '?p=3', free)).text(); assert.ok(!y.includes('<video')); assert.match(y, /付費會員專屬<\/span>/);
});
await t('簡報：沒權限只送免費版，付費會員與開放期間登入的人送完整版；程式關在 sandbox', async () => {
  const get = async c => { const r = await call(P + 'slides', c); assert.equal(r.status, 200); const csp = r.headers.get('Content-Security-Policy'); assert.match(csp, /^sandbox /); assert.ok(!csp.includes('allow-same-origin')); assert.match(csp, /frame-ancestors 'self'/); return r.text(); };
  for (const c of [undefined, free, other, old]) assert.match(await get(c), /FREEDECK/);
  for (const c of [paid, boss]) assert.match(await get(c), /FULLDECK/);
  const after = clock; clock = Date.parse('2027-01-02T00:00:00+08:00'); assert.match(await get(free), /FULLDECK/); assert.match(await get(), /FREEDECK/); clock = after;
  for (const p of ['slides.html', 'slides-free.html', 'slides/']) assert.equal((await call(P + p, paid)).status, 404);
});
await t('字幕跟影片同一道門：第 1 章免費，其餘沒權限拿不到；播放頁有速度與字幕按鈕', async () => {
  const r = await call(P + 'p1.vtt'); assert.equal(r.status, 200); assert.match(r.headers.get('Content-Type'), /^text\/vtt/);
  await none(await call(P + 'p2.vtt'), 401); await none(await call(P + 'p2.vtt', free), 403); assert.equal((await call(P + 'p2.vtt', paid)).status, 200);
  const x = await (await call(P + '?p=2', paid)).text(); assert.match(x, /<track[^>]*src="p2\.vtt"/); assert.equal(x.split('data-r="').length - 1, 4); assert.match(x, /id="cc"/);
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
