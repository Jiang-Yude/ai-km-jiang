// 三篇付費文（容錯、內容大迴圈、搬站）的會員閘門（2026-12-23）。用法：node tests/three-paid-articles-gate.test.mjs
// 公開頁用 repo 真檔；會員版用假 R2。確認沒登入、免費會員、別門課、到期都只看到公開段，付費會員看到全文。
import assert from 'node:assert/strict';
import fs from 'node:fs';
const SECRET = { 'trackable-marketing-qr-code': ["計數用資料庫的加一指令", "先在我的電腦上做好，不要發布", "請替剛才的短網址做一個後台"], 'one-image-four-panels-reuse': ['請一張一張打開看','請照「標籤檔.json」','每個位置挑兩張候選'], 'muse-ai-connect-claude': ['只聽 app_mention', '你會跟另一個 AI 在 Slack', 'connections:write'], 'ai-photo-denoise-resize': ['做一個照片去雜訊縮檔', '我選強度（填', 'SCUNet'], 'ai-safety-rules-file': ['【切換登記單】', '【收工單】', '請看我列的這些工作'], 'content-loop-playbook': ['【進度表】主題', '請當審稿的人', '我要開始一篇新內容'], 'aut-walkthrough-playbook': ['先不要開始測', '現在請你當挑錯的人', '你要扮演使用者'], 'website-moving-checklist': ['【派工單一：盤點】', '【退回單】', '我要把一個舊網站搬到新的地方'] };
for (const SLUG of Object.keys(SECRET)) {
const { onRequest } = await import(`../functions/articles/${SLUG}/[[path]].js`);
const P = `/articles/${SLUG}/`, R = `members/articles/${SLUG}/`;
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
const T0 = Date.parse('2027-01-07T09:00:00+08:00'); /* 相機去雜訊文限時開放（到 2027-01-05）結束之後；開放期間另測 tests/denoise-open-week.test.mjs */ let n = 0;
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
  console.log(`  ✅ ${who}：只看到公開段，檔案 403，子頁轉會員頁`);
}
for (const [who, c] of [['付費會員', paid], ['管理員', boss]]) {
  const r = await get(P, c); assert.match(await r.text(), /會員完整版/); assert.match(r.headers.get('X-Robots-Tag'), /noindex/);
  const z = await get(P + 'ai-editor.zip', c); assert.equal(z.status, 200); assert.equal(z.headers.get('Content-Type'), 'application/zip');
  console.log(`  ✅ ${who}：看到完整版，zip 可下載`);
}
down = true; assert.equal(await (await get(P, paid)).text(), pub); assert.equal((await get(P + 'ai-editor.zip', paid)).status, 503);
console.log('  ✅ 會員系統故障：退回公開段，不外洩');
for (const s of [...SECRET[SLUG], ...(['muse-ai-connect-claude','one-image-four-panels-reuse'].includes(SLUG) ? [] : ['class="copy-btn"']), 'paywall-body">']) assert.ok(!pub.includes(s), SLUG + ' 公開頁洩漏：' + s);
assert.ok(pub.includes(`/member/login?return=%2Farticles%2F${SLUG}%2F`) && pub.includes('href="/members/"'));
console.log(`✅ ${SLUG}：公開頁沒有會員內容，登入與加入入口都在`);
}
