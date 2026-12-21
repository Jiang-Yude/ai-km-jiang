// 文章回饋與推薦測試：純函式（recommend、buildIndex）＋ API（假 Upstash）＋ 會員區首頁
// 用法：node tests/member-reco.test.mjs
import assert from 'node:assert/strict';
import { recommend, buildIndex, _resetIndexCache, readingOf } from '../cloudflare/member-reco.mjs';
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
  assert.deepEqual(st, { user: true, like: false, save: true, diff: 'ok', read: { half: false, auto: false, manual: false, pos: 0 } });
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
await t('看過：記一次，30 分鐘內重送不重記', async () => {
  assert.deepEqual(await (await api('/member/reco/seen', { cookie: amy.cookie, body: { page: '/articles/hello/' } })).json(), { ok: true });
  assert.deepEqual(await (await api('/member/reco/seen', { cookie: amy.cookie, body: { page: '/articles/hello/' } })).json(), { ok: true, dup: true });
});
// ── 閱讀紀錄（2026-12-05）──
const rd = async (sub, page) => rc('HGET', 'member:reco:read:' + sub, page);
await t('閱讀進度：過一半記讀到一半；位置只增不減；格式錯拒絕', async () => {
  assert.equal((await api('/member/reco/progress', { body: { page: '/articles/agent-adv/', pos: 60 } })).status, 401);
  for (const bad of [{ pos: 101 }, { pos: -1 }, { pos: 50.5 }, { pos: '50' }, { pos: 50, auto: 'yes' }])
    assert.equal((await api('/member/reco/progress', { cookie: amy.cookie, body: { page: '/articles/agent-adv/', ...bad } })).status, 400);
  let r = await (await api('/member/reco/progress', { cookie: amy.cookie, body: { page: '/articles/agent-adv/', pos: 30 } })).json();
  assert.deepEqual(r.read, { half: false, auto: false, manual: false, pos: 30 });
  r = await (await api('/member/reco/progress', { cookie: amy.cookie, body: { page: '/articles/agent-adv/', pos: 62 } })).json();
  assert.deepEqual(r.read, { half: true, auto: false, manual: false, pos: 62 });
  r = await (await api('/member/reco/progress', { cookie: amy.cookie, body: { page: '/articles/agent-adv/', pos: 40 } })).json();
  assert.equal(r.read.pos, 62, '往回捲不會把位置改小');
  assert.match(await rd(amy.sub, '/articles/agent-adv/'), /^1\|0\|0\|0\|62\|\d+$/);
});
await t('系統判讀完：要 pos≥90 且前端說 auto；不到 90 說 auto 也不算；全站讀完人數 +1', async () => {
  let r = await (await api('/member/reco/progress', { cookie: amy.cookie, body: { page: '/articles/km-intro/', pos: 80, auto: true } })).json();
  assert.equal(r.read.auto, false);
  r = await (await api('/member/reco/progress', { cookie: amy.cookie, body: { page: '/articles/km-intro/', pos: 95, auto: true } })).json();
  assert.deepEqual(r.read, { half: true, auto: true, manual: false, pos: 95 });
  assert.equal((await agg('done'))['/articles/km-intro/'], 1);
  await api('/member/reco/progress', { cookie: amy.cookie, body: { page: '/articles/km-intro/', pos: 100, auto: true } });
  assert.equal((await agg('done'))['/articles/km-intro/'], 1, '重送不重算');
});
await t('本人勾讀完：跟系統判定分開存；兩個都有只算一人；取消勾、系統判定還在就仍算讀完', async () => {
  assert.equal((await api('/member/reco/done', { cookie: amy.cookie, body: { page: '/articles/km-intro/', done: 'y' } })).status, 400);
  let r = await (await api('/member/reco/done', { cookie: amy.cookie, body: { page: '/articles/km-intro/', done: true } })).json();
  assert.deepEqual(r.read, { half: true, auto: true, manual: true, pos: 100 });
  assert.equal((await agg('done'))['/articles/km-intro/'], 1);
  r = await (await api('/member/reco/done', { cookie: ben.cookie, body: { page: '/articles/km-intro/', done: true } })).json();
  assert.deepEqual(r.read, { half: false, auto: false, manual: true, pos: 0 });
  assert.equal((await agg('done'))['/articles/km-intro/'], 2);
  await api('/member/reco/done', { cookie: amy.cookie, body: { page: '/articles/km-intro/', done: false } });
  assert.equal((await agg('done'))['/articles/km-intro/'], 2, 'amy 系統判定還在');
  await api('/member/reco/done', { cookie: ben.cookie, body: { page: '/articles/km-intro/', done: false } });
  assert.equal((await agg('done'))['/articles/km-intro/'], 1);
});
await t('分享：每按一次記一次，全站分享數累加；同時按很多次不會少算', async () => {
  await Promise.all(Array.from({ length: 5 }, () => api('/member/reco/share', { cookie: ben.cookie, body: { page: '/articles/hello/' } })));
  assert.equal((await agg('share'))['/articles/hello/'], 5);
  assert.match(await rd(ben.sub, '/articles/hello/'), /^0\|0\|0\|5\|0\|\d+$/);
});
await t('state 帶回閱讀紀錄', async () => {
  const st = await (await api('/member/reco/state?page=/articles/agent-adv/', { cookie: amy.cookie })).json();
  assert.deepEqual(st.read, { half: true, auto: false, manual: false, pos: 62 });
});
await t('會員區：繼續閱讀（讀到一半）、上次看過、讀完、按讚過', async () => {
  const html = await (await members('/members/', amy.cookie)).text();
  assert.match(html, /繼續閱讀/); assert.match(html, /Agent 進階<\/a><small>讀到 62%<\/small><div class="bar"><i style="width:62%">/);
  assert.match(html, /<b>1<\/b><span>讀完<\/span>/, '數字磚：讀完 1 篇');
  assert.match(html, /上次看過/); assert.match(html, /讀完 <span class="tag">1 篇/); assert.match(html, /知識管理入門<\/a><small>系統判定讀完/);
  assert.match(html, /按讚過/);
  assert.doesNotMatch(html, /只有你和江江看得到/);
});
await t('讀到一半：只留最近 10 篇、照最近讀的時間排；捲到 95% 但系統還沒判讀完的也算；沒過半的不算', async () => {
  const idx = new Map(Array.from({ length: 14 }, (_, i) => [`/articles/r${i}/`, { page: `/articles/r${i}/`, title: 'R' + i, date: '2026-11-01', level: 1, topics: [] }]));
  const key = 'member:reco:read:zz';
  for (let i = 0; i < 12; i++) await rc('HSET', key, `/articles/r${i}/`, `1|0|0|0|${i === 3 ? 95 : 55}|${1000 + i}`);
  await rc('HSET', key, '/articles/r12/', '0|0|0|0|30|9999');
  await rc('HSET', key, '/articles/r13/', '1|1|0|0|100|9998');
  const redis = async (...cmds) => (await (await fetch(SHIM, { method: 'POST', body: JSON.stringify(cmds.map(c => c.map(String))) })).json()).map(x => x.result);
  const r = await readingOf(redis, idx, 'zz', new Map());
  assert.deepEqual(r.half.map(a => a.page), [11, 10, 9, 8, 7, 6, 5, 4, 3, 2].map(i => `/articles/r${i}/`));
  assert.equal(r.half.find(a => a.page === '/articles/r3/').pos, 95);
  assert.equal(r.doneCount, 1);
});
await t('江江後台：讀完、分享排行；最近讀者清單；點進去看那個人的紀錄；一般人看不到 ?reader=', async () => {
  const html = await (await members('/members/', boss.cookie)).text();
  assert.match(html, /最多人讀完/); assert.match(html, /最多分享/); assert.match(html, /讀者閱讀紀錄/);
  assert.match(html, new RegExp('/members/\\?reader=' + amy.sub));
  const d = await (await members('/members/?reader=' + amy.sub, boss.cookie)).text();
  assert.match(d, /amy<\/b> 的紀錄/); assert.match(d, /讀到 62%/); assert.match(d, /收藏過/);
  const bad = await (await members('/members/?reader=..%2Fx', boss.cookie)).text();
  assert.ok(!bad.includes('</b> 的紀錄'));
  const nope = await (await members('/members/?reader=' + amy.sub, ben.cookie)).text();
  assert.ok(!nope.includes('讀者閱讀紀錄') && !nope.includes('amy'));
});
await t('一般登入讀者進 /members/：看到推薦與收藏，私密項目仍 403／不列出', async () => {
  const r = await members('/members/', amy.cookie);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('Cache-Control'), 'private, no-store');
  const html = await r.text();
  assert.match(html, /推薦你看的文章/); assert.match(html, /我的收藏/); assert.match(html, /Agent 基礎/);
  assert.ok(!html.includes('私密'), '沒權限的項目不能出現');
  assert.ok(!html.split('推薦你看的文章')[1].split('我的收藏')[0].includes('/articles/hello/"'), '看過的不推（上次看過清單裡會有，推薦區不能有）');
  const sec = await members('/members/partners/x/', amy.cookie);
  assert.ok([401, 403].includes(sec.status));
});
await t('沒登入進 /members/：公開預覽，不露任何人的紀錄', async () => {
  const r = await members('/members/');
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /示意畫面/); assert.ok(!html.includes('Agent 進階') && !html.includes('amy'));
});
await t('管理員：後台有讀者回饋排行，只有次數', async () => {
  const html = await (await members('/members/', boss.cookie)).text();
  assert.match(html, /讀者回饋/); assert.match(html, /最多讚/);
  // 排行區只有次數；2026-12-05 起「讀者閱讀紀錄」區會列名字（江江要查某人讀過哪些），所以只檢查排行區
  const rank = html.split('<h3>讀者回饋</h3>')[1].split('讀者閱讀紀錄')[0];
  assert.ok(!rank.includes('amy') && !rank.includes('ben'));
});
await t('清除我的紀錄：扣回全站累計、key 全刪', async () => {
  const r = await (await api('/member/reco/clear', { cookie: amy.cookie, body: {} })).json();
  assert.equal(r.ok, true);
  assert.equal((await agg('save'))['/articles/agent-basic/'], undefined);
  assert.equal((await agg('like'))['/articles/agent-basic/'], 1, 'ben 的讚還在');
  assert.equal(await rc('EXISTS', 'member:reco:fb:' + amy.sub), 0); assert.equal(await rc('EXISTS', 'member:reco:seen:' + amy.sub), 0);
  assert.equal(await rc('EXISTS', 'member:reco:read:' + amy.sub), 0, '閱讀紀錄一起清');
  assert.equal((await agg('done'))['/articles/km-intro/'], undefined, '讀完人數扣回');
  assert.equal(await rc('ZSCORE', 'member:reco:active', amy.sub), null, '從最近讀者移除');
  assert.ok(await rc('ZSCORE', 'member:reco:active', ben.sub), 'ben 還在');
});
await t('清除：分享數扣回', async () => {
  await api('/member/reco/clear', { cookie: ben.cookie, body: {} });
  assert.equal((await agg('share'))['/articles/hello/'], undefined);
});
await t('所有 key 都在 member: 底下（正式站前綴規則）', async () => {
  assert.deepEqual([...keysSeen].filter(k => !/^(member|access):/.test(k)), []);
});

console.log(`\n🟢 MEMBER RECO TEST PASS：${pass} 項`);
shim.kill();
