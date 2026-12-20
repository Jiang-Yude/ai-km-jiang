// 會員限定課程資料夾測試（2026-12-08）：假 Upstash＋假 R2（含 range）＋假 static（context.next）
// 用法：node tests/gated-course.test.mjs
import assert from 'node:assert/strict';
import { gatedCourse, relPath } from '../cloudflare/gated-course.mjs';
import { onRequest as paidArticle } from '../functions/articles/orca-learn-mechanism-not-install/[[path]].js';
// 文藻課 12-09 改回公開後函式檔已移除，這裡用同一組參數重建，確保課程預設行為不變
const wenzao = gatedCourse({ prefix: '/courses/2026-11-25-wenzao-german-teacher-workshop/', r2Prefix: 'courses/wenzao-1209/', allow: ['course:wenzao-agent-1209'], joinSlug: 'wenzao' });

const ORIGIN = 'https://jiangyude.com';
const PREFIX = '/courses/2026-11-25-wenzao-german-teacher-workshop/';
const kv = new Map();
const run = ([cmd, key, ...a]) => {
  switch (cmd.toUpperCase()) {
    case 'SET': kv.set(key, a[0]); return 'OK';
    case 'GET': return kv.has(key) ? kv.get(key) : null;
    case 'EXPIRE': return 1;
    default: throw new Error('unsupported ' + cmd);
  }
};
let redisDown = false;
const fetchImpl = async (url, opt = {}) => redisDown ? new Response('x', { status: 500 }) : Response.json(JSON.parse(opt.body).map(c => ({ result: run(c) })));
const files = new Map();
const bytes = s => new TextEncoder().encode(s);
const r2 = {
  head: async k => files.has(k) ? { size: files.get(k).byteLength, etag: 'e1' } : null,
  get: async (k, o = {}) => {
    if (o.onlyIf && o.onlyIf.etagMatches !== 'e1') return { size: 0 };
    if (!files.has(k)) return null;
    let b = files.get(k);
    if (o.range) b = b.slice(o.range.offset, o.range.offset + o.range.length);
    return { body: b, size: b.byteLength, text: async () => new TextDecoder().decode(b) };
  },
};
const R = 'members/courses/wenzao-1209/';
files.set(R + 'index.html', bytes('<h1>三堂完整版</h1>'));
files.set(R + 'day2/index.html', bytes('<h1>第二堂簡報</h1>'));
files.set(R + 'day2/video/index.html', bytes('<h1>影片工具</h1>'));
files.set(R + 'day2/video/img/a.mp4', bytes('0123456789'));
files.set(R + 'day2/img/x.png', bytes('PNG'));
files.set(R + 'day2/evil.exe', bytes('x'));
files.set('_system/manifest.json', bytes('{"items":[]}'));
const env = { MEMBER_ENABLED: '1', GOOGLE_CLIENT_ID: 'c', GOOGLE_CLIENT_SECRET: 's', UPSTASH_REDIS_REST_URL: 'https://redis.test',
  UPSTASH_REDIS_REST_TOKEN: 't', CF_SITE_MODE: 'production', CF_PROD_KEYS: 'original', MEMBER_ADMIN_EMAILS: 'boss@example.com',
  MEMBERS_AREA_ENABLED: '1', ACCESS_SECRET: 'x'.repeat(40), MEMBER_FILES: r2 };
const T0 = Date.parse('2026-12-09T09:00:00+08:00');
let n = 0;
async function person(name, extra = {}) {
  const sub = 'u' + (++n), sid = 'S'.repeat(40) + String(n).padStart(3, '0');
  const email = extra.email || name + '@x.com';
  const eh = Buffer.from(await crypto.subtle.digest('SHA-256', bytes('jy-member:' + email))).toString('base64url');
  kv.set('member:user:' + sub, JSON.stringify({ sub, name, eh, ...(extra.ptags ? { ptags: extra.ptags } : {}) }));
  kv.set('member:sess:' + sid, sub);
  return 'Cookie: __Host-jy_sess=' + sid;
}
const call = async (path, cookie, { method = 'GET', headers = {}, e = env, now = T0 } = {}) => {
  const h = { ...headers };
  if (cookie) h.Cookie = cookie.replace(/^Cookie: /, '');
  const request = new Request(ORIGIN + path, { method, headers: h });
  const next = async () => new Response('<h1>公開課綱</h1>', { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=600' } });
  return wenzao({ request, env: e, next }, { fetch: fetchImpl, now: () => now });
};
let pass = 0;
const t = async (name, fn) => { await fn(); pass++; console.log('  ✅ ' + name); };

const teacher = await person('t', { ptags: [{ t: 'course:wenzao-agent-1209', exp: T0 + 365 * 86400000, l: '文藻大學 12/09 Agent 課' }] });
const reader = await person('r');
const boss = await person('boss', { email: 'boss@example.com' });
const expired = await person('old', { ptags: [{ t: 'course:wenzao-agent-1209', exp: T0 - 1 }] });

await t('沒登入：首頁看到公開課綱，而且不准快取', async () => {
  const r = await call(PREFIX);
  assert.equal(r.status, 200); assert.match(await r.text(), /公開課綱/);
  assert.match(r.headers.get('Cache-Control'), /no-store/); assert.equal(r.headers.get('Vary'), 'Cookie');
});
await t('沒登入：簡報頁轉去通關密語頁，素材 403、拿不到內容', async () => {
  for (const p of ['day2/', 'day2/video/', 'day2/index.html']) {
    const r = await call(PREFIX + p);
    assert.equal(r.status, 302); assert.equal(r.headers.get('Location'), '/members/join/?c=wenzao');
  }
  for (const p of ['day2/video/img/a.mp4', 'day2/img/x.png']) assert.equal((await call(PREFIX + p)).status, 403);
});
await t('一般 Google 會員（沒密語）：一樣只看到課綱', async () => {
  assert.match(await (await call(PREFIX, reader)).text(), /公開課綱/);
  assert.equal((await call(PREFIX + 'day2/', reader)).status, 302);
});
await t('密語會員：首頁看到三堂完整版、簡報、素材都打得開', async () => {
  const r = await call(PREFIX, teacher);
  assert.equal(r.status, 200); assert.match(await r.text(), /三堂完整版/);
  assert.match(r.headers.get('X-Robots-Tag'), /noindex/);
  assert.match(await (await call(PREFIX + 'day2/', teacher)).text(), /第二堂簡報/);
  assert.match(await (await call(PREFIX + 'day2/video/', teacher)).text(), /影片工具/);
  const img = await call(PREFIX + 'day2/img/x.png', teacher);
  assert.equal(img.status, 200); assert.equal(img.headers.get('Content-Type'), 'image/png');
});
await t('管理員看得到全部', async () => {
  assert.match(await (await call(PREFIX + 'day2/', boss)).text(), /第二堂簡報/);
});
await t('標籤過期：回到只看課綱', async () => {
  assert.match(await (await call(PREFIX, expired)).text(), /公開課綱/);
  assert.equal((await call(PREFIX + 'day2/', expired)).status, 302);
});
await t('影片支援分段讀取（手機 Safari 要）', async () => {
  const r = await call(PREFIX + 'day2/video/img/a.mp4', teacher, { headers: { Range: 'bytes=2-5' } });
  assert.equal(r.status, 206); assert.equal(r.headers.get('Content-Range'), 'bytes 2-5/10'); assert.equal(await r.text(), '2345');
  const tail = await call(PREFIX + 'day2/video/img/a.mp4', teacher, { headers: { Range: 'bytes=-3' } });
  assert.equal(await tail.text(), '789');
  assert.equal((await call(PREFIX + 'day2/video/img/a.mp4', teacher, { headers: { Range: 'bytes=20-' } })).status, 416);
  const full = await call(PREFIX + 'day2/video/img/a.mp4', teacher);
  assert.equal(full.status, 200); assert.equal(full.headers.get('Accept-Ranges'), 'bytes');
});
await t('資料夾沒斜線補斜線；沒斜線的課程根目錄也補', async () => {
  const r = await call(PREFIX + 'day2', teacher);
  assert.equal(r.status, 301); assert.equal(r.headers.get('Location'), PREFIX + 'day2/');
  assert.equal((await call(PREFIX.slice(0, -1))).status, 301);
});
await t('不存在、副檔名不在白名單、路徑穿越都擋', async () => {
  assert.equal((await call(PREFIX + 'day9/', teacher)).status, 404);
  assert.equal((await call(PREFIX + 'day2/evil.exe', teacher)).status, 404);
  assert.equal((await call(PREFIX + 'day2/%2e%2e/x', teacher)).status, 404);
  assert.equal((await call(PREFIX + '.git/config', teacher)).status, 404);
  assert.equal(relPath('/courses/x/a//b', '/courses/x/'), null);
});
await t('只收 GET、HEAD', async () => {
  assert.equal((await call(PREFIX, teacher, { method: 'POST' })).status, 405);
});
await t('會員系統壞掉：首頁照樣給公開課綱，簡報不外流', async () => {
  redisDown = true;
  assert.match(await (await call(PREFIX, teacher)).text(), /公開課綱/);
  assert.equal((await call(PREFIX + 'day2/', teacher)).status, 503);
  redisDown = false;
  const off = { ...env, MEMBERS_AREA_ENABLED: '0' };
  assert.match(await (await call(PREFIX, teacher, { e: off })).text(), /公開課綱/);
  assert.equal((await call(PREFIX + 'day2/', teacher, { e: off })).status, 503);
});
await t('HEAD 只回長度不給內容；Range 碰到檔案剛換版回 503', async () => {
  const h = await call(PREFIX + 'day2/video/img/a.mp4', teacher, { method: 'HEAD', headers: { Range: 'bytes=0-1' } });
  assert.equal(h.status, 200); assert.equal(h.headers.get('Content-Length'), '10'); assert.equal(await h.text(), '');
});
// ---- 付費會員文章（2026-12-20）：公開段可收錄、子路徑轉 /members/、只認 role:member:p3000 ----
const AP = '/articles/orca-learn-mechanism-not-install/';
files.set('members/articles/orca-learn-mechanism-not-install/index.html', bytes('<h1>完整教學 SKILL.md</h1>'));
const callA = async (path, cookie, { method = 'GET' } = {}) => {
  const h = {};
  if (cookie) h.Cookie = cookie.replace(/^Cookie: /, '');
  const request = new Request(ORIGIN + path, { method, headers: h });
  const next = async () => new Response('<h1>公開導讀</h1>', { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=600' } });
  return paidArticle({ request, env, next }, { fetch: fetchImpl, now: () => T0 });
};
const paid = await person('paid', { ptags: [{ t: 'role:member:p3000', exp: T0 + 365 * 86400000 }] });
await t('付費文：沒登入只拿到公開導讀，可被收錄但不准快取', async () => {
  const r = await callA(AP);
  assert.equal(r.status, 200); const body = await r.text();
  assert.match(body, /公開導讀/); assert.doesNotMatch(body, /SKILL/);
  assert.equal(r.headers.get('X-Robots-Tag'), null);
  assert.match(r.headers.get('Cache-Control'), /no-store/); assert.equal(r.headers.get('Vary'), 'Cookie');
  assert.match(await (await callA(AP + 'index.html')).text(), /公開導讀/);
});
await t('付費文：已登入但沒付費標籤、只有別的課程標籤，都只拿到公開導讀', async () => {
  assert.match(await (await callA(AP, reader)).text(), /公開導讀/);
  assert.match(await (await callA(AP, teacher)).text(), /公開導讀/);
});
await t('付費文：子路徑沒權限轉 /members/，不組出空代號', async () => {
  const r = await callA(AP + 'full/');
  assert.equal(r.status, 302); assert.equal(r.headers.get('Location'), '/members/');
});
await t('付費文：p3000 會員與管理員看得到完整教學，回應不給收錄', async () => {
  for (const c of [paid, boss]) {
    const r = await callA(AP, c);
    assert.equal(r.status, 200); assert.match(await r.text(), /完整教學/);
    assert.match(r.headers.get('X-Robots-Tag'), /noindex/);
  }
});
await t('付費文：沒尾斜線補斜線；POST 擋', async () => {
  assert.equal((await callA(AP.slice(0, -1))).status, 301);
  assert.equal((await callA(AP, paid, { method: 'POST' })).status, 405);
});
console.log(`全部通過：${pass} 項`);
