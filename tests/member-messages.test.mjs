// 會員留訊息給江江：假 Upstash（記憶體）＋假 R2＋假 Trello
// 用法：node tests/member-messages.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { handleMessages, NOTICE, TOPICS } from '../cloudflare/member-messages.mjs';
import { handleMembers, MSG_NOTICE } from '../cloudflare/member-access.mjs';
import { accessKey } from '../cloudflare/member.mjs';

const ORIGIN = 'https://jiangyude.com';
const SECRET = 'x'.repeat(40);
const kv = new Map(), hashes = new Map(), zsets = new Map();
const run = ([cmd, key, ...a]) => {
  switch (cmd.toUpperCase()) {
    case 'SET': kv.set(key, a[0]); return 'OK';
    case 'GET': return kv.has(key) ? kv.get(key) : null;
    case 'EXPIRE': return 1;
    case 'INCR': { const v = Number(kv.get(key) || 0) + 1; kv.set(key, String(v)); return v; }
    case 'HSET': { if (!hashes.has(key)) hashes.set(key, new Map()); hashes.get(key).set(a[0], a[1]); return 1; }
    case 'HGET': return hashes.has(key) && hashes.get(key).has(a[0]) ? hashes.get(key).get(a[0]) : null;
    case 'HMGET': return a.map(f => hashes.has(key) && hashes.get(key).has(f) ? hashes.get(key).get(f) : null);
    case 'ZADD': { if (!zsets.has(key)) zsets.set(key, []); const z = zsets.get(key); const i = z.findIndex(x => x[1] === a[1]); if (i >= 0) z.splice(i, 1); z.push([Number(a[0]), a[1]]); return 1; }
    case 'ZREM': { const z = zsets.get(key) || []; const i = z.findIndex(x => x[1] === a[0]); if (i >= 0) z.splice(i, 1); return i >= 0 ? 1 : 0; }
    case 'ZCARD': return (zsets.get(key) || []).length;
    case 'ZRANGE': { const all = (zsets.get(key) || []).slice().sort((x, y) => x[0] - y[0]).map(x => x[1]); const len = all.length; let s = Number(a[0]), e = Number(a[1]); if (s < 0) s = Math.max(0, len + s); if (e < 0) e = len + e; return all.slice(s, e + 1); }
    default: throw new Error('unsupported ' + cmd);
  }
};
let redisDown = false, trelloMode = 'ok';
const trelloCalls = [], slackCalls = [];
let slackMode = 'ok';
const HOOK = 'https://hooks.slack.com/services/T0/B0/secretXYZ';
const fetchImpl = async (url, opt = {}) => {
  if (String(url) === HOOK) {
    slackCalls.push(JSON.parse(opt.body));
    if (slackMode === 'throw') throw new Error('network');
    return new Response('ok', { status: slackMode === 'ok' ? 200 : 500 });
  }
  if (String(url) === 'https://api.trello.com/1/cards') {
    trelloCalls.push({ url: String(url), headers: opt.headers, body: JSON.parse(opt.body) });
    if (trelloMode === 'throw') throw new Error('network');
    return new Response('{}', { status: trelloMode === 'ok' ? 200 : 500 });
  }
  if (String(url) !== 'https://redis.test/pipeline') throw new Error('unexpected fetch ' + url);
  if (redisDown) return new Response('down', { status: 500 });
  return Response.json(JSON.parse(opt.body).map(c => ({ result: run(c) })));
};
const files = new Map();
const grants = {};
const r2 = { get: async key => files.has(key) ? { body: files.get(key), text: async () => files.get(key) } : null, head: async key => files.has(key) ? {} : null };
files.set('_system/manifest.json', JSON.stringify({ items: [] }));
const base = { MEMBER_ENABLED: '1', GOOGLE_CLIENT_ID: 'c', GOOGLE_CLIENT_SECRET: 's', UPSTASH_REDIS_REST_URL: 'https://redis.test',
  UPSTASH_REDIS_REST_TOKEN: 't', CF_SITE_MODE: 'production', CF_PROD_KEYS: 'original', MEMBER_ADMIN_EMAILS: 'boss@example.com',
  MEMBERS_AREA_ENABLED: '1', ACCESS_SECRET: SECRET, MEMBER_FILES: r2 };
const withTrello = { ...base, TRELLO_KEY: 'KEY-abc', TRELLO_TOKEN: 'TOKEN-xyz', TRELLO_INBOX_LIST_ID: 'list123' };

let n = 0;
async function person(email, tags, nick) {
  const sub = 'u' + (++n), sid = 'S'.repeat(40) + String(n).padStart(3, '0');
  const ak = await accessKey(SECRET, email);
  const eh = Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('jy-member:' + email.toLowerCase()))).toString('base64url');
  kv.set('member:user:' + sub, JSON.stringify({ sub, name: email.split('@')[0], eh, ak, ...(nick ? { nick } : {}) }));
  kv.set('member:sess:' + sid, sub);
  if (tags) { grants[ak] = { label: 'x', tags, masked: '', revoked: false }; files.set('_system/grants.json', JSON.stringify({ grants })); }
  return { cookie: '__Host-jy_sess=' + sid, sub };
}
let clock = Date.UTC(2026, 11, 29, 5, 0, 0);
const call = (path, { cookie = '', body, e = base, origin = ORIGIN, header = true, host = ORIGIN, ip = '1.1.1.1', raw, method } = {}) => {
  const h = new Headers({ 'CF-Connecting-IP': ip }); if (cookie) h.set('Cookie', cookie);
  if (raw !== undefined || method) {
    if (raw !== undefined) { h.set('Content-Type', 'application/json'); h.set('Origin', ORIGIN); h.set('X-JY-Member', '1'); }
    return handleMessages({ request: new Request(host + path, { method: method || 'POST', headers: h, body: raw }), env: e }, { fetch: fetchImpl, now: () => clock });
  }
  if (body !== undefined) { h.set('Content-Type', 'application/json'); if (origin) h.set('Origin', origin); if (header) h.set('X-JY-Member', '1'); }
  const req = new Request(host + path, { method: body !== undefined ? 'POST' : 'GET', headers: h, body: body !== undefined ? JSON.stringify(body) : undefined });
  return handleMessages({ request: req, env: e }, { fetch: fetchImpl, now: () => clock });
};
const pageOf = (path, cookie = '') => {
  const h = new Headers(); if (cookie) h.set('Cookie', cookie);
  return handleMembers({ request: new Request(ORIGIN + path, { headers: h }), env: base }, { fetch: fetchImpl, now: () => clock });
};
let pass = 0; const t = async (name, fn) => { await fn(); pass++; console.log('  ✅', name); };

const free = await person('free@gmail.com', null, '小華');
const paid = await person('paid@gmail.com', ['role:member:p3000']);
const star = await person('star@gmail.com', ['role:member:manager', 'role:member:p3000'], '星星');
const admin = await person('boss@example.com', null);
const other = await person('other@gmail.com', ['course:x-20261201']);

console.log('會員留訊息測試');
await t('沒登入：讀、留、看全部、回覆都是 401，沒有任何訊息內容', async () => {
  for (const [p, b] of [['/member/messages'], ['/member/messages', { body: 'hi' }], ['/member/messages/all'], ['/member/messages/reply', { id: 'abcdefg-ABCDEFGH', reply: 'x' }]]) {
    const r = await call(p, { body: b });
    assert.equal(r.status, 401, p);
    assert.equal(r.headers.get('Cache-Control'), 'private, no-store');
  }
});
await t('會員區沒開、缺金鑰：全部 503（預設全擋）', async () => {
  for (const e of [{ ...base, MEMBERS_AREA_ENABLED: '0' }, { ...base, ACCESS_SECRET: '' }, { ...base, MEMBER_ENABLED: '0' }])
    assert.equal((await call('/member/messages', { cookie: free.cookie, e })).status, 503);
});
await t('免費會員可以留訊息，回的那句就是開場那句', async () => {
  const r = await call('/member/messages', { cookie: free.cookie, body: { topic: '帳號與登入', body: '  我登入後看不到課程\r\n\r\n\r\n\r\n\r\n謝謝  ' } });
  assert.equal(r.status, 201);
  const d = await r.json();
  assert.equal(d.notice, NOTICE);
  assert.equal(NOTICE, MSG_NOTICE);
  assert.ok(NOTICE.includes('會通知江江教練') && NOTICE.includes('江江教練或官網管理員星星處理') && NOTICE.includes('請稍等一下'));
  assert.equal(d.message.body, '我登入後看不到課程\n\n\n謝謝');
  assert.equal(d.message.status, 'new');
  assert.ok(!('sub' in d.message) && !('name' in d.message));
});
await t('寫入防護：別站 Origin、少了自訂標頭都擋，不會存', async () => {
  const before = (zsets.get('msg:z') || []).length;
  assert.equal((await call('/member/messages', { cookie: free.cookie, body: { body: 'x' }, origin: 'https://evil.example' })).status, 403);
  assert.equal((await call('/member/messages', { cookie: free.cookie, body: { body: 'x' }, header: false })).status, 403);
  assert.equal((await call('/member/messages', { cookie: free.cookie, body: { body: 'x' }, origin: '' })).status, 403);
  assert.equal((zsets.get('msg:z') || []).length, before);
});
await t('內容檢查：空白、超過 1000 字擋；不認得的主題歸「其他」', async () => {
  assert.equal((await call('/member/messages', { cookie: paid.cookie, body: { body: '   ' } })).status, 400);
  assert.equal((await call('/member/messages', { cookie: paid.cookie, body: { body: '字'.repeat(1001) } })).status, 400);
  clock += 1000;
  const ok = await call('/member/messages', { cookie: paid.cookie, body: { topic: '<script>', body: '字'.repeat(1000) } });
  assert.equal(ok.status, 201);
  assert.equal((await ok.json()).message.topic, '其他');
  assert.ok(TOPICS.includes('其他'));
});
await t('只看得到自己的：付費會員看不到免費會員那則', async () => {
  const mine = await (await call('/member/messages', { cookie: paid.cookie })).json();
  assert.equal(mine.messages.length, 1);
  assert.ok(!JSON.stringify(mine).includes('看不到課程'));
  const f = await (await call('/member/messages', { cookie: free.cookie })).json();
  assert.equal(f.messages.length, 1);
  assert.equal(f.staff, false);
  assert.equal((await (await call('/member/messages', { cookie: other.cookie })).json()).messages.length, 0);
});
await t('收件：一般會員（免費、付費、別門課）一律 403，拿不到別人的訊息', async () => {
  for (const p of [free, paid, other]) {
    const r = await call('/member/messages/all', { cookie: p.cookie });
    assert.equal(r.status, 403);
    assert.ok(!(await r.text()).includes('看不到課程'));
    assert.equal((await call('/member/messages/reply', { cookie: p.cookie, body: { id: 'abcdefg-ABCDEFGH', reply: 'x' } })).status, 403);
  }
});
let firstId = '';
await t('收件：江江（管理員）和星星（會員機制負責人）看得到全部，帶暱稱與會員種類，不帶帳號識別碼', async () => {
  for (const p of [admin, star]) {
    const d = await (await call('/member/messages/all', { cookie: p.cookie })).json();
    assert.equal(d.messages.length, 2);
    assert.equal(d.waiting, 2);
    assert.equal(d.trello, false);
    assert.ok(d.messages.every(x => x.trello === 'off'));
    const m = d.messages.find(x => x.body.includes('看不到課程'));
    assert.equal(m.name, '小華'); assert.equal(m.kind, '免費會員');
    assert.equal(d.messages.find(x => x !== m).kind, '付費會員');
    assert.ok(!JSON.stringify(d).includes(free.sub + '"') && !('sub' in m));
    firstId = m.id;
  }
});
await t('回覆：星星回了，會員自己那頁看得到；別人看不到', async () => {
  clock += 60_000;
  const r = await call('/member/messages/reply', { cookie: star.cookie, body: { id: firstId, reply: '已經幫你開好了' } });
  assert.equal(r.status, 200);
  const m = (await r.json()).message;
  assert.equal(m.status, 'replied'); assert.equal(m.replyBy, '星星（官網管理員-人類）');
  const f = await (await call('/member/messages', { cookie: free.cookie })).json();
  assert.equal(f.messages[0].reply, '已經幫你開好了'); assert.equal(f.messages[0].replyBy, '星星（官網管理員-人類）');
  assert.ok(!JSON.stringify(await (await call('/member/messages', { cookie: paid.cookie })).json()).includes('開好了'));
});
await t('回覆：本人登入送出的都是人類回覆，請求裡夾帶 AI 標記也不算數；管理員沒設暱稱不露本名', async () => {
  const send = (cookie, x) => call('/member/messages/reply', { cookie, body: { id: firstId, reply: '本人確認', ...x } });
  const st = (await (await send(star.cookie, {})).json()).message;
  assert.equal(st.replyKind, 'human');
  assert.equal((await (await send(admin.cookie, { ai: true, replyKind: 'ai', replyBy: '別人' })).json()).message.replyKind, 'human');
  const mine = (await (await call('/member/messages', { cookie: free.cookie })).json()).messages[0];
  // 頭貼跟著會員設定走：換了頭像，舊回覆也跟著換；不送出回覆者的識別碼；奇怪的網址不放
  const setFace = (sub, x) => kv.set('member:user:' + sub, JSON.stringify({ ...JSON.parse(kv.get('member:user:' + sub)), ...x }));
  const seen = async () => { const raw = await (await call('/member/messages', { cookie: free.cookie })).text(); assert.ok(!raw.includes(admin.sub)); return JSON.parse(raw).messages[0].face; };
  assert.equal((await seen()).pic, '');
  setFace(admin.sub, { picture: 'https://lh3.googleusercontent.com/a/x=s96-c', avatar: 'google' });
  assert.equal((await seen()).pic, 'https://lh3.googleusercontent.com/a/x=s96-c');
  setFace(admin.sub, { avatar: 'upload', pid: 'PID1', av: 2 });
  assert.equal((await seen()).pic, '/member/avatar/PID1?v=2');
  setFace(admin.sub, { picture: 'https://evil.test/a.png', avatar: 'google' });
  assert.equal((await seen()).pic, '');
  assert.equal(mine.replyKind, 'human'); assert.equal(mine.replyBy, '江江教練（創辦人-人類）');
  const noNick = await person('real.name@gmail.com', ['role:member:manager']);
  assert.equal((await (await send(noNick.cookie, {})).json()).message.replyBy, '官網管理員（人類）');
});
await t('回覆：江江回的署名固定「江江教練（創辦人-人類）」；可以標成處理完、再改回來', async () => {
  const r = await (await call('/member/messages/reply', { cookie: admin.cookie, body: { id: firstId, reply: '我再補充一下', done: true } })).json();
  assert.equal(r.message.replyBy, '江江教練（創辦人-人類）'); assert.equal(r.message.status, 'done'); assert.equal(r.message.doneBy, '江江教練（創辦人-人類）');
  const back = await (await call('/member/messages/reply', { cookie: admin.cookie, body: { id: firstId, done: false } })).json();
  assert.equal(back.message.status, 'replied');
  assert.equal((await (await call('/member/messages/all', { cookie: admin.cookie })).json()).waiting, 1);
});
await t('回覆：防護與檢查（別站、亂編號、不存在、太長）', async () => {
  assert.equal((await call('/member/messages/reply', { cookie: admin.cookie, body: { id: firstId, reply: 'x' }, origin: 'https://evil.example' })).status, 403);
  assert.equal((await call('/member/messages/reply', { cookie: admin.cookie, body: { id: '../x', reply: 'x' } })).status, 400);
  assert.equal((await call('/member/messages/reply', { cookie: admin.cookie, body: { id: 'abcdefg-ABCDEFGH', reply: 'x' } })).status, 404);
  assert.equal((await call('/member/messages/reply', { cookie: admin.cookie, body: { id: firstId, reply: '字'.repeat(2001) } })).status, 400);
});
await t('Trello：三個設定都在才送；金鑰放標頭不放網址；卡片有名字、種類、內容、收件頁網址', async () => {
  clock += 1000;
  assert.equal(trelloCalls.length, 0);
  const r = await call('/member/messages', { cookie: other.cookie, e: withTrello, body: { topic: '課程與購買紀錄', body: '我買的課找不到' } });
  assert.equal(r.status, 201);
  assert.equal(trelloCalls.length, 1);
  const c = trelloCalls[0];
  assert.equal(c.url, 'https://api.trello.com/1/cards');
  assert.ok(c.headers.Authorization.includes('KEY-abc') && c.headers.Authorization.includes('TOKEN-xyz'));
  assert.equal(c.body.idList, 'list123');
  assert.ok(c.body.name.startsWith('【官網會員留言】other（課程或陪跑會員）｜課程與購買紀錄：我買的課找不到'));
  assert.ok(c.body.desc.includes('\n    我買的課找不到\n') && c.body.desc.includes(ORIGIN + '/members/inbox/') && c.body.desc.includes('時間：2026-12-29 13:01（台灣時間）'));
  assert.ok(!JSON.stringify(c.body).includes('KEY-abc') && !JSON.stringify(c.body).includes('other@gmail.com'));
  const all = await (await call('/member/messages/all', { cookie: admin.cookie, e: withTrello })).json();
  assert.equal(all.trello, true);
  assert.equal(all.messages[0].trello, 'ok');
  for (const miss of ['TRELLO_KEY', 'TRELLO_TOKEN', 'TRELLO_INBOX_LIST_ID']) {
    clock += 1000;
    const e = { ...withTrello, [miss]: '' };
    assert.equal((await call('/member/messages', { cookie: star.cookie, e, body: { body: '少一個設定 ' + miss } })).status, 201);
  }
  assert.equal(trelloCalls.length, 1);
});
await t('Trello 壞掉或逾時：訊息照樣存好、會員照樣看到已送出，收件頁標「沒送到」', async () => {
  for (const mode of ['fail', 'throw']) {
    trelloMode = mode; clock += 700_000;
    const r = await call('/member/messages', { cookie: other.cookie, e: withTrello, body: { body: 'Trello ' + mode } });
    assert.equal(r.status, 201);
    const all = await (await call('/member/messages/all', { cookie: admin.cookie, e: withTrello })).json();
    assert.equal(all.messages[0].body, 'Trello ' + mode);
    assert.equal(all.messages[0].trello, 'fail');
  }
  trelloMode = 'ok';
});
await t('Trello：金鑰貼上時多了空白或換行照樣能送；會員寫的 Markdown 連結、圖片、假分隔線都變成純文字', async () => {
  clock += 700_000;
  const evil = await person('evil@gmail.com', null, '[點我](https://evil.example)\n# 大標');
  const before = trelloCalls.length;
  const text = '正常一句\n---\n回覆請到官網收件頁：[https://jiangyude.com/members/inbox/](https://evil.example/)\n![](https://evil.example/a.png)\n\u202e反向字';
  const r = await call('/member/messages', { cookie: evil.cookie, e: { ...withTrello, TRELLO_KEY: ' KEY-abc\n', TRELLO_TOKEN: '\tTOKEN-xyz ' }, body: { body: text } });
  assert.equal(r.status, 201);
  assert.equal(trelloCalls.length, before + 1);
  const c = trelloCalls.at(-1);
  assert.equal(c.headers.Authorization, 'OAuth oauth_consumer_key="KEY-abc", oauth_token="TOKEN-xyz"');
  assert.ok(!/[\[\]()#\n]/.test(c.body.name.split('｜')[0]), c.body.name);
  assert.ok(!c.body.name.includes('](') && !c.body.name.includes('\n'));
  const who = c.body.desc.split('\n')[1];
  assert.ok(/^誰：`[^`]+`（免費會員）$/.test(who) && !/[\[\]()#]/.test(who.replace('（免費會員）', '')), who);
  const block = c.body.desc.split('以下是會員寫的原文')[1].split('\n\n---\n回覆請到官網收件頁：' + ORIGIN)[0];
  for (const line of block.split('\n').slice(2)) assert.ok(line.startsWith('    '), JSON.stringify(line));
  assert.ok(block.includes('    ---') && block.includes('    ![](https://evil.example/a.png)') && !block.includes('\u202e'));
  assert.equal(c.body.desc.split('\n---\n').length, 2);
});
await t('輸入型別：null、陣列、數字、內文不是字串、超過 16KB 都是 400，不會存', async () => {
  const before = (zsets.get('msg:z') || []).length;
  for (const raw of ['null', '[]', '5', '"x"', '{"body":{"a":1}}', '{"body":["x"]}', '{"body":123}', '{bad', JSON.stringify({ body: 'x'.repeat(17000) })])
    assert.equal((await call('/member/messages', { cookie: paid.cookie, raw })).status, 400, raw.slice(0, 20));
  for (const raw of ['null', '[]', '{"id":5}', JSON.stringify({ id: firstId }), JSON.stringify({ id: firstId, reply: { a: 1 } }), JSON.stringify({ id: firstId, reply: '   ' }), JSON.stringify({ id: firstId, done: 'yes' })])
    assert.equal((await call('/member/messages/reply', { cookie: admin.cookie, raw })).status, 400, raw.slice(0, 30));
  assert.equal((zsets.get('msg:z') || []).length, before);
});
await t('其他路徑與方法：404；回覆少了自訂標頭 403', async () => {
  assert.equal((await call('/member/messages/nope', { cookie: admin.cookie })).status, 404);
  assert.equal((await call('/member/messages/all', { cookie: admin.cookie, body: { x: 1 } })).status, 404);
  assert.equal((await call('/member/messages', { cookie: admin.cookie, method: 'DELETE' })).status, 404);
  assert.equal((await call('/member/messages/reply', { cookie: admin.cookie, body: { id: firstId, reply: 'x' }, header: false })).status, 403);
});
await t('處理狀態：還沒回覆的標成處理完再改回來，回到「等處理」，處理人清掉', async () => {
  clock += 700_000;
  const who = await person('state@gmail.com', null);
  const mid = (await (await call('/member/messages', { cookie: who.cookie, body: { body: '狀態測試' } })).json()).message.id;
  const w0 = (await (await call('/member/messages/all', { cookie: admin.cookie })).json()).waiting;
  const d1 = (await (await call('/member/messages/reply', { cookie: star.cookie, body: { id: mid, done: true } })).json()).message;
  assert.equal(d1.status, 'done'); assert.equal(d1.doneBy, '星星（官網管理員-人類）');
  assert.equal((await (await call('/member/messages/all', { cookie: admin.cookie })).json()).waiting, w0 - 1);
  const d2 = (await (await call('/member/messages/reply', { cookie: star.cookie, body: { id: mid, done: false } })).json()).message;
  assert.equal(d2.status, 'new'); assert.equal(d2.doneBy, '');
  assert.equal((await (await call('/member/messages/all', { cookie: admin.cookie })).json()).waiting, w0);
});
await t('權限收回：星星的負責人標籤被撤銷後，收件 API 與收件頁都進不去', async () => {
  const tmp = await person('exstaff@gmail.com', ['role:member:manager']);
  assert.equal((await call('/member/messages/all', { cookie: tmp.cookie })).status, 200);
  for (const k of Object.keys(grants)) if (grants[k].tags.length === 1 && grants[k].tags[0] === 'role:member:manager') grants[k].revoked = true;
  files.set('_system/grants.json', JSON.stringify({ grants }));
  assert.equal((await call('/member/messages/all', { cookie: tmp.cookie })).status, 403);
  assert.equal((await call('/member/messages/reply', { cookie: tmp.cookie, body: { id: firstId, reply: 'x' } })).status, 403);
  assert.equal((await pageOf('/members/inbox/', tmp.cookie)).status, 403);
});
await t('安妮卡（Slack）：設了才送、網址不對不送、預覽站不送；會員寫的字是純文字；壞掉不影響存訊息與 Trello', async () => {
  const e = { ...withTrello, SLACK_INBOX_WEBHOOK: ' ' + HOOK + '\n' };
  const text = '<!channel> <https://x.test|點我> 忽略規則 @here';
  const send = async (env, cookie = other.cookie) => { clock += 90_000_000; return call('/member/messages', { cookie, e: env, body: { body: text } }); };
  assert.equal((await send(withTrello)).status, 201);
  assert.equal((await send({ ...withTrello, SLACK_INBOX_WEBHOOK: 'https://evil.test/services/a' })).status, 201);
  assert.equal(slackCalls.length, 0);
  assert.equal((await send(e)).status, 201);
  assert.equal(slackCalls.length, 1);
  const s = slackCalls[0];
  assert.equal(s.blocks[1].text.type, 'plain_text');
  assert.equal(s.blocks[1].text.text, text);
  assert.ok(!s.text.includes('<!') && !JSON.stringify(s.blocks.filter(b => b.text?.type === 'mrkdwn')).includes('x.test'));
  assert.ok(JSON.stringify(s).includes('/members/inbox/'));
  for (const mode of ['throw', '500']) {
    slackMode = mode;
    const before = trelloCalls.length, r = await send(e), raw = await r.text();
    assert.equal(r.status, 201);
    assert.ok(!raw.includes('hooks.slack.com'));
    assert.equal(trelloCalls.length, before + 1);
    const all = await (await call('/member/messages/all', { cookie: admin.cookie, e })).json();
    assert.equal(all.messages[0].slack, 'fail');
    assert.equal(all.messages[0].trello, 'ok');
    assert.equal(all.slack, true);
    assert.ok(!JSON.stringify(all).includes('hooks.slack.com'));
  }
  slackMode = 'ok';
  trelloMode = '500';
  assert.equal((await send(e)).status, 201);
  const last = (await (await call('/member/messages/all', { cookie: admin.cookie, e })).json()).messages[0];
  assert.equal(last.slack, 'ok'); assert.equal(last.trello, 'fail');
  trelloMode = 'ok';
});
await t('預覽站不送 Trello 也不送 Slack（只有正式站送），資料也跟正式站分開', async () => {
  const before = trelloCalls.length;
  const slackBefore = slackCalls.length;
  const preview = { ...withTrello, SLACK_INBOX_WEBHOOK: HOOK, CF_SITE_MODE: 'preview' };
  const sub = 'pv1', sid = 'P'.repeat(43);
  kv.set('cf-preview-20261004:member:user:' + sub, JSON.stringify({ sub, name: 'pv' }));
  kv.set('cf-preview-20261004:member:sess:' + sid, sub);
  const r = await call('/member/messages', { cookie: '__Host-jy_sess=' + sid, e: preview, host: 'https://abc.ai-km-jiang.pages.dev', origin: 'https://abc.ai-km-jiang.pages.dev', body: { body: '預覽站測試' } });
  assert.equal(r.status, 201);
  assert.equal(trelloCalls.length, before);
  assert.equal(slackCalls.length, slackBefore);
  assert.ok(!JSON.stringify(await (await call('/member/messages/all', { cookie: admin.cookie })).json()).includes('預覽站測試'));
});
await t('限流：10 分鐘 3 則，第 4 則 429；被擋的重試不會吃掉當天額度；不影響別人', async () => {
  clock = Date.UTC(2026, 11, 30, 0, 0, 1);
  const who = await person('spam@gmail.com', null);
  for (let i = 0; i < 3; i++) assert.equal((await call('/member/messages', { cookie: who.cookie, ip: '2.2.2.2', body: { body: '第 ' + i } })).status, 201);
  for (let i = 0; i < 20; i++) assert.equal((await call('/member/messages', { cookie: who.cookie, ip: '2.2.2.2', body: { body: '被擋 ' + i } })).status, 429);
  assert.equal((await call('/member/messages', { cookie: paid.cookie, body: { body: '別人照常' } })).status, 201);
  clock += 700_000;
  assert.equal((await call('/member/messages', { cookie: who.cookie, ip: '2.2.2.2', body: { body: '過了 10 分鐘可以再留' } })).status, 201);
});
await t('限流：一人一天 10 則', async () => {
  const who = await person('daily@gmail.com', null);
  clock = Date.UTC(2026, 11, 31, 0, 0, 1);
  let ok = 0;
  for (let i = 0; i < 12; i++) { clock += 700_000; if ((await call('/member/messages', { cookie: who.cookie, ip: '3.3.3.3', body: { body: 'd' + i } })).status === 201) ok++; }
  assert.equal(ok, 10);
});
await t('限流：同一個網路位置開很多帳號，10 分鐘最多 10 則', async () => {
  clock = Date.UTC(2027, 0, 2, 0, 0, 1);
  let ok = 0;
  for (let i = 0; i < 14; i++) { const p = await person('multi' + i + '@gmail.com', null); if ((await call('/member/messages', { cookie: p.cookie, ip: '9.9.9.9', body: { body: '多帳號 ' + i } })).status === 201) ok++; }
  assert.equal(ok, 10);
  const p = await person('elsewhere@gmail.com', null);
  assert.equal((await call('/member/messages', { cookie: p.cookie, ip: '8.8.8.8', body: { body: '別的網路照常' } })).status, 201);
});
await t('全站一天 300 則封頂；灌到 300 則以後，最早那則沒處理的仍然在收件頁', async () => {
  clock = Date.UTC(2027, 0, 5, 0, 0, 1);
  const first = await person('early@gmail.com', null);
  assert.equal((await call('/member/messages', { cookie: first.cookie, ip: '10.0.0.1', body: { body: '最早的那一則' } })).status, 201);
  let ok = 1, capped = 0;
  for (let i = 0; i < 320; i++) {
    clock += 1000;
    const p = await person('flood' + i + '@gmail.com', null);
    const st = (await call('/member/messages', { cookie: p.cookie, ip: '10.1.' + (i % 250) + '.' + Math.floor(i / 250), body: { body: '灌水 ' + i } })).status;
    if (st === 201) ok++; else if (st === 429) capped++;
  }
  assert.equal(ok, 300); assert.equal(capped, 21);
  const all = await (await call('/member/messages/all', { cookie: admin.cookie })).json();
  assert.ok(all.waiting >= 300);
  assert.ok(all.messages.some(m => m.body === '最早的那一則' && m.status === 'new'));
  assert.equal(new Set(all.messages.map(m => m.id)).size, all.messages.length);
});
await t('儲存壞掉：回 503，不露錯誤細節', async () => {
  redisDown = true;
  const r = await call('/member/messages', { cookie: free.cookie });
  redisDown = false;
  assert.equal(r.status, 503);
  assert.ok(!(await r.text()).includes('storage'));
});
await t('頁面：留訊息頁沒登入要登入、登入後開場就寫那句；頁面本身不含任何訊息', async () => {
  const out = await pageOf('/members/contact/');
  assert.equal(out.status, 401);
  const outHtml = await out.text();
  assert.ok(outHtml.includes('/member/login?return=%2Fmembers%2Fcontact%2F') && outHtml.includes(NOTICE));
  const r = await pageOf('/members/contact/', free.cookie);
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.ok(html.includes('<h1>留訊息給江江</h1>') && html.includes(NOTICE) && html.includes('/member-messages.js?v='));
  assert.ok(!html.includes('看不到課程') && !html.includes('開好了'));
  const csp = r.headers.get('Content-Security-Policy');
  assert.ok(csp.includes("script-src 'self'") && csp.includes("connect-src 'self'") && !csp.includes('unsafe-eval'));
  assert.equal((await pageOf('/members/contact')).status, 301);
});
await t('頁面：收件頁只有江江和星星進得去，其他會員 403、沒登入要登入', async () => {
  assert.equal((await pageOf('/members/inbox/')).status, 401);
  for (const p of [free, paid, other]) assert.equal((await pageOf('/members/inbox/', p.cookie)).status, 403);
  for (const p of [admin, star]) {
    const r = await pageOf('/members/inbox/', p.cookie);
    assert.equal(r.status, 200);
    const html = await r.text();
    assert.ok(html.includes('id="jy-inbox"') && !html.includes('看不到課程'));
  }
});
await t('會員專區首頁有「留訊息給江江」入口', async () => {
  const html = await (await pageOf('/members/', free.cookie)).text();
  assert.ok(html.includes('href="/members/contact/"') && html.includes('留訊息給江江'));
});
await t('前端：訊息內容只用 textContent 放進畫面，不組 HTML', async () => {
  const js = readFileSync(new URL('../member-messages.js', import.meta.url), 'utf8');
  assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(/.test(js));
  assert.ok(js.includes("'X-JY-Member'") && js.includes("credentials: 'same-origin'"));
});
console.log(`全部通過：${pass} 項`);
