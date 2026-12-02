// 文章回饋與推薦測試：純函式（recommend、buildIndex）＋ API（假 Upstash）＋ 會員區首頁
// 用法：node tests/member-reco.test.mjs
import assert from 'node:assert/strict';
import { recommend, buildIndex, _resetIndexCache } from '../cloudflare/member-reco.mjs';
import { handleMember } from '../cloudflare/member.mjs';
import { handleMembers } from '../cloudflare/member-access.mjs';

const ORIGIN = 'https://jiangyude.com';
let pass = 0; const t = async (name, fn) => { await fn(); pass++; console.log('  ✅', name); };

// ── 假文章索引 ──
const ARTS = [
  { page: '/articles/agent-intro/', title: 'Agent 入門', date: '2026-11-30', level: '零基礎入門', topics: ['AIAgent'] },
  { page: '/articles/agent-basic/', title: 'Agent 基礎', date: '2026-11-20', level: '基礎', topics: ['AIAgent', 'AI工作流'] },
  { page: '/articles/agent-adv/', title: 'Agent 進階', date: '2026-11-10', level: '進階', topics: ['AIAgent'] },
  { page: '/articles/km-intro/', title: '知識管理入門', date: '2026-11-25', level: '零基礎入門', topics: ['知識管理'] },
  { page: '/articles/km-basic/', title: '知識管理基礎', date: '2026-10-01', level: '基礎', topics: ['知識管理'] },
  { page: '/articles/picked/', title: '江江精選一篇', date: '2026-09-01', level: '基礎', topics: ['江江精選', '提示詞設計'] },
  { page: '/articles/img/', title: '生圖', date: '2026-08-01', level: '基礎', topics: ['圖片生成'] },
  { page: '/articles/hello/', title: '哈囉', date: '2026-07-01', level: '基礎', topics: ['AI應用'] },
];
const LV = ['零基礎入門', '基礎', '進階', '專業'];
const index = new Map(ARTS.map(a => [a.page, { ...a, level: LV.indexOf(a.level) }]));
const NOW = Date.parse('2026-12-02T12:00:00Z');
const fbOf = obj => new Map(Object.entries(obj).map(([k, v]) => [k, { l: 0, s: 0, d: '', t: 0, ...v }]));

console.log('文章回饋與推薦測試');
await t('冷啟動：江江精選優先，再來最新的零基礎入門', async () => {
  const r = recommend(index, new Map(), new Set(), { now: NOW });
  assert.equal(r.length, 8);
  assert.equal(r[0].page, '/articles/picked/');
  assert.deepEqual(r.slice(1, 3).map(a => a.page), ['/articles/agent-intro/', '/articles/km-intro/']);
  assert.equal(r[0].reason, '新來的可以先看這幾篇');
});
await t('讚過 Agent：推薦同主題，原因寫讚過；看過、按過的不再出現', async () => {
  const r = recommend(index, fbOf({ '/articles/agent-basic/': { l: 1 } }), new Set(['/articles/hello/']), { now: NOW });
  assert.ok(!r.some(a => a.page === '/articles/agent-basic/' || a.page === '/articles/hello/'));
  assert.equal(r[0].page, '/articles/agent-intro/');
  assert.match(r[0].reason, /讚過「AIAgent」/);
});
await t('按「太難」：難度往下拉，進階的排到入門後面', async () => {
  const easyFirst = recommend(index, fbOf({ '/articles/agent-basic/': { l: 1, d: 'hard' } }), new Set(), { now: NOW });
  const pos = p => easyFirst.findIndex(a => a.page === p);
  assert.ok(pos('/articles/agent-intro/') < pos('/articles/agent-adv/'));
  const hardFirst = recommend(index, fbOf({ '/articles/agent-intro/': { l: 1, d: 'easy' } }), new Set(), { now: NOW });
  const pos2 = p => hardFirst.findIndex(a => a.page === p);
  assert.ok(pos2('/articles/agent-basic/') < pos2('/articles/km-intro/'), '太簡單會推比較難的');
});
await t('江江精選不算主題偏好、下架文章（索引沒有）被濾掉', async () => {
  const r = recommend(index, fbOf({ '/articles/picked/': { s: 1 }, '/articles/gone/': { l: 1 } }), new Set(), { now: NOW });
  assert.ok(r.every(a => index.has(a.page)));
  assert.ok(!r.some(a => /江江精選/.test(a.reason)));
});
await t('buildIndex：要有 index.html、未來日期不收、重複擋、level 不明當基礎', async () => {
  const fs = {
    'articles/a/article.json': JSON.stringify({ id: 'a', url: 'articles/a/', title: 'A', date: '2026-11-01', tags: { topic: ['AIAgent'], level: ['怪'] } }),
    'articles/a/index.html': '',
    'articles/b/article.json': JSON.stringify({ id: 'b', title: 'B', date: '2027-01-01' }), 'articles/b/index.html': '',
    'articles/c/article.json': JSON.stringify({ id: 'c', title: 'C' }),
  };
  const out = buildIndex(Object.keys(fs), f => fs[f], '2026-12-02');
  assert.deepEqual(out, [{ page: '/articles/a/', title: 'A', date: '2026-11-01', level: '基礎', topics: ['AIAgent'] }]);
  const bad = { ...fs, 'articles/d/article.json': JSON.stringify({ id: 'd', url: 'articles/a/', title: 'D' }), 'articles/d/index.html': '' };
  assert.throws(() => buildIndex(Object.keys(bad), f => bad[f], '2026-12-02'), /不一致/);
});

// ── API：假 Upstash（tests/fake-upstash.py，用 fakeredis 真的跑 Lua）──
// 需要裝了 fakeredis[lua] 的 python：FAKE_UPSTASH_PY=/path/to/python node tests/member-reco.test.mjs
const PY = process.env.FAKE_UPSTASH_PY;
if (!PY) {
  console.log('\n⚠️ 沒設 FAKE_UPSTASH_PY，略過 API 與會員區首頁測試（Lua 腳本沒測到）');
  console.log(`\n🟡 MEMBER RECO TEST PASS（只有純函式）：${pass} 項`);
  process.exit(0);
}
const { spawn } = await import('node:child_process');
const { fileURLToPath } = await import('node:url');
const shim = spawn(PY, ['-I', fileURLToPath(new URL('./fake-upstash.py', import.meta.url))], { stdio: ['ignore', 'pipe', 'inherit'] });
const port = await new Promise((res, rej) => {
  shim.stdout.on('data', d => { const m = String(d).match(/PORT=(\d+)/); if (m) res(m[1]); });
  shim.on('exit', c => rej(new Error('fake-upstash 結束 ' + c)));
});
process.on('exit', () => shim.kill());
const SHIM = `http://127.0.0.1:${port}/pipeline`;
const keysSeen = new Set();
const fetchImpl = async (url, opt = {}) => {
  if (String(url) !== 'https://redis.test/pipeline') throw new Error('unexpected fetch ' + url);
  for (const c of JSON.parse(opt.body)) {
    if (String(c[0]).toUpperCase() === 'EVAL') for (let i = 3; i < 3 + Number(c[2]); i++) keysSeen.add(c[i]);
    else keysSeen.add(c[1]);
  }
  return fetch(SHIM, { method: 'POST', body: opt.body });
};
const rc = async (...cmd) => (await (await fetch(SHIM, { method: 'POST', body: JSON.stringify([cmd.map(String)]) })).json())[0].result;
const ASSETS = { fetch: async req => new URL(req.url).pathname === '/reco-articles.json' ? Response.json(ARTS) : new Response('', { status: 404 }) };
const files = new Map([['_system/manifest.json', JSON.stringify({ items: [
  { id: 'secret', kind: 'doc', title: '私密', prefix: 'partners/x/', allow: ['org:x'] }] })],
  ['_system/grants.json', JSON.stringify({ grants: {} })], ['_system/links.json', JSON.stringify({ links: {} })],
  ['members/partners/x/index.html', '<h1>私密</h1>']]);
const r2 = { get: async k => files.has(k) ? { body: files.get(k), text: async () => files.get(k) } : null, head: async k => files.has(k) ? {} : null };
const env = { MEMBER_ENABLED: '1', GOOGLE_CLIENT_ID: 'c', GOOGLE_CLIENT_SECRET: 's', UPSTASH_REDIS_REST_URL: 'https://redis.test',
  UPSTASH_REDIS_REST_TOKEN: 't', CF_SITE_MODE: 'production', CF_PROD_KEYS: 'original', MEMBER_ADMIN_EMAILS: 'boss@example.com',
  MEMBER_RECO_ENABLED: '1', MEMBERS_AREA_ENABLED: '1', ACCESS_SECRET: 'x'.repeat(40), MEMBER_FILES: r2, ASSETS };

let n = 0;
async function person(email) {
  const sub = 'u' + (++n), sid = 'S'.repeat(40) + String(n).padStart(3, '0');
  const eh = Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('jy-member:' + email))).toString('base64url');
  await rc('SET', 'member:user:' + sub, JSON.stringify({ sub, name: email.split('@')[0], eh }));
  await rc('SET', 'member:sess:' + sid, sub);
  return { cookie: '__Host-jy_sess=' + sid, sub };
}
const api = (path, { cookie = '', body, e = env, headers } = {}) => {
  const hd = new Headers(headers || (body !== undefined ? { Origin: ORIGIN, 'X-JY-Member': '1', 'Content-Type': 'application/json' } : {}));
  if (cookie) hd.set('Cookie', cookie);
  return handleMember({ request: new Request(ORIGIN + path, { method: body !== undefined ? 'POST' : 'GET', headers: hd, body: body !== undefined ? JSON.stringify(body) : undefined }), env: e }, { fetch: fetchImpl, now: () => NOW });
};
const members = (path, cookie = '') => {
  const hd = new Headers(); if (cookie) hd.set('Cookie', cookie);
  return handleMembers({ request: new Request(ORIGIN + path, { headers: hd }), env }, { fetch: fetchImpl, now: () => NOW });
};
const amy = await person('amy@example.com');
const ben = await person('ben@example.com');
const boss = await person('boss@example.com');
const agg = async kind => { const r = await rc('ZRANGE', 'member:reco:agg:' + kind, 0, -1, 'WITHSCORES'); const o = {}; for (let i = 0; i < r.length; i += 2) o[r[i]] = Number(r[i + 1]); return o; };

await t('開關沒開：config reco:false，API 503', async () => {
  _resetIndexCache();
  assert.equal((await (await api('/member/config', { e: { ...env, MEMBER_RECO_ENABLED: '0' } })).json()).reco, false);
  assert.equal((await api('/member/reco/state?page=/articles/hello/', { e: { ...env, MEMBER_RECO_ENABLED: '0' } })).status, 503);
  assert.equal((await (await api('/member/config')).json()).reco, true);
});
await t('未登入：state 回 user:null，寫入 401；跨站與缺標頭 403', async () => {
  assert.deepEqual(await (await api('/member/reco/state?page=/articles/hello/')).json(), { user: null });
  assert.equal((await api('/member/reco/feedback', { body: { page: '/articles/hello/', like: true } })).status, 401);
  assert.equal((await api('/member/reco/feedback', { cookie: amy.cookie, body: { page: '/articles/hello/', like: true }, headers: { Origin: 'https://evil.example', 'X-JY-Member': '1' } })).status, 403);
  assert.equal((await api('/member/reco/feedback', { cookie: amy.cookie, body: { page: '/articles/hello/', like: true }, headers: { Origin: ORIGIN } })).status, 403);
});
await t('頁面不在索引、格式錯都拒絕', async () => {
  assert.equal((await api('/member/reco/feedback', { cookie: amy.cookie, body: { page: '/articles/nope/', like: true } })).status, 400);
  assert.equal((await api('/member/reco/feedback', { cookie: amy.cookie, body: { page: '/articles/hello/', like: 'yes' } })).status, 400);
  assert.equal((await api('/member/reco/feedback', { cookie: amy.cookie, body: { page: '/articles/hello/', diff: 'simple' } })).status, 400);
});
await t('讚、收藏、難度切換；全站累計跟著加減、不會變負', async () => {
  let r = await (await api('/member/reco/feedback', { cookie: amy.cookie, body: { page: '/articles/agent-basic/', like: true, diff: 'hard' } })).json();
  assert.deepEqual(r, { ok: true, like: true, save: false, diff: 'hard' });
  await api('/member/reco/feedback', { cookie: ben.cookie, body: { page: '/articles/agent-basic/', like: true } });
  assert.equal((await agg('like'))['/articles/agent-basic/'], 2); assert.equal((await agg('hard'))['/articles/agent-basic/'], 1);
  r = await (await api('/member/reco/feedback', { cookie: amy.cookie, body: { page: '/articles/agent-basic/', like: false, save: true, diff: 'ok' } })).json();
  assert.deepEqual(r, { ok: true, like: false, save: true, diff: 'ok' });
  assert.equal((await agg('like'))['/articles/agent-basic/'], 1); assert.equal((await agg('hard'))['/articles/agent-basic/'], undefined); assert.equal((await agg('save'))['/articles/agent-basic/'], 1);
  r = await (await api('/member/reco/feedback', { cookie: amy.cookie, body: { page: '/articles/agent-basic/', like: false } })).json();
  assert.equal((await agg('like'))['/articles/agent-basic/'], 1, '重複取消不會再扣');
  const st = await (await api('/member/reco/state?page=/articles/agent-basic/', { cookie: amy.cookie })).json();
  assert.deepEqual(st, { user: true, like: false, save: true, diff: 'ok' });
});
await t('同一人同時按很多次：Lua 原子更新，累計不會重複加', async () => {
  await Promise.all(Array.from({ length: 8 }, () => api('/member/reco/feedback', { cookie: ben.cookie, body: { page: '/articles/img/', like: true } })));
  assert.equal((await agg('like'))['/articles/img/'], 1);
  await Promise.all(Array.from({ length: 8 }, () => api('/member/reco/feedback', { cookie: ben.cookie, body: { page: '/articles/img/', like: false } })));
  assert.equal((await agg('like'))['/articles/img/'], undefined, '降到 0 就移除');
  assert.equal(await rc('HGET', 'member:reco:fb:' + ben.sub, '/articles/img/'), null, '全部取消就刪掉這筆');
});
await t('值格式與不設過期：讚收藏難度存成 1|0|hard|時間', async () => {
  assert.match(await rc('HGET', 'member:reco:fb:' + ben.sub, '/articles/agent-basic/'), /^1\|0\|\|\d+$/);
  assert.equal(await rc('TTL', 'member:reco:fb:' + ben.sub), -1);
});
await t('看過：記一次，24 小時內重送不重記', async () => {
  assert.deepEqual(await (await api('/member/reco/seen', { cookie: amy.cookie, body: { page: '/articles/hello/' } })).json(), { ok: true });
  assert.deepEqual(await (await api('/member/reco/seen', { cookie: amy.cookie, body: { page: '/articles/hello/' } })).json(), { ok: true, dup: true });
});
await t('一般登入讀者進 /members/：看到推薦與收藏，私密項目仍 403／不列出', async () => {
  const r = await members('/members/', amy.cookie);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('Cache-Control'), 'private, no-store');
  const html = await r.text();
  assert.match(html, /推薦你看的文章/); assert.match(html, /我的收藏/); assert.match(html, /Agent 基礎/);
  assert.ok(!html.includes('私密'), '沒權限的項目不能出現');
  assert.ok(!html.includes('/articles/hello/"'), '看過的不推');
  const sec = await members('/members/partners/x/', amy.cookie);
  assert.ok([401, 403].includes(sec.status));
});
await t('沒登入進 /members/ 仍是登入頁', async () => {
  assert.equal((await members('/members/')).status, 401);
});
await t('管理員：後台有讀者回饋排行，只有次數', async () => {
  const html = await (await members('/members/', boss.cookie)).text();
  assert.match(html, /讀者回饋/); assert.match(html, /最多讚/);
  assert.ok(!html.includes('amy') && !html.includes('ben'));
});
await t('清除我的紀錄：扣回全站累計、key 全刪', async () => {
  const r = await (await api('/member/reco/clear', { cookie: amy.cookie, body: {} })).json();
  assert.equal(r.ok, true);
  assert.equal((await agg('save'))['/articles/agent-basic/'], undefined);
  assert.equal((await agg('like'))['/articles/agent-basic/'], 1, 'ben 的讚還在');
  assert.equal(await rc('EXISTS', 'member:reco:fb:' + amy.sub), 0); assert.equal(await rc('EXISTS', 'member:reco:seen:' + amy.sub), 0);
});
await t('所有 key 都在 member: 底下（正式站前綴規則）', async () => {
  assert.deepEqual([...keysSeen].filter(k => !/^(member|access):/.test(k)), []);
});

console.log(`\n🟢 MEMBER RECO TEST PASS：${pass} 項`);
shim.kill();
