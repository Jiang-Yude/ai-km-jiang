// 通關密語測試（2026-12-08）：假 Upstash（記憶體）＋假 R2＋直接塞 session
// 用法：node tests/member-passcode.test.mjs
import assert from 'node:assert/strict';
import { handleMembers, normCode, validatePasscodes } from '../cloudflare/member-access.mjs';
import { onRequest as joinShort } from '../functions/join/[[path]].js';

const ORIGIN = 'https://jiangyude.com';
const kv = new Map(), zs = new Map();
const run = ([cmd, key, ...a]) => {
  switch (cmd.toUpperCase()) {
    case 'SET': if (a[1] === 'NX' && kv.has(key)) return null; kv.set(key, a[0]); return 'OK';
    case 'GET': return kv.has(key) ? kv.get(key) : null;
    case 'DEL': return kv.delete(key) ? 1 : 0;
    case 'ZREM': return zs.get(key)?.delete(a[0]) ? 1 : 0;
    case 'EXPIRE': return 1;
    case 'INCR': { const v = Number(kv.get(key) || 0) + 1; kv.set(key, String(v)); return v; }
    case 'ZADD': { const m = zs.get(key) || new Map(); m.set(a[1], Number(a[0])); zs.set(key, m); return 1; }
    case 'ZRANGE': if (a[2] === 'REV' && !a.includes('WITHSCORES')) return [...(zs.get(key) || new Map())].sort((x, y) => y[1] - x[1]).map(x => x[0]);
    { const m = [...(zs.get(key) || new Map())].sort((x, y) => x[1] - y[1]); return m.flatMap(([s, t]) => [s, String(t)]); }
    default: throw new Error('unsupported ' + cmd);
  }
};
const fetchImpl = async (url, opt = {}) => Response.json(JSON.parse(opt.body).map(c => ({ result: run(c) })));
const files = new Map();
const r2 = { get: async key => files.has(key) ? { body: files.get(key), text: async () => files.get(key) } : null, head: async key => files.has(key) ? {} : null };
files.set('_system/manifest.json', JSON.stringify({ items: [
  { id: 'wenzao-1209', kind: 'doc', title: '文藻 Agent 課程資料', prefix: 'courses/wenzao-1209/', allow: ['course:wenzao-agent-1209'] },
  { id: 'other', kind: 'doc', title: '別的課', prefix: 'courses/other/', allow: ['course:other'] },
] }));
files.set('members/courses/wenzao-1209/index.html', '<h1>文藻</h1>');
files.set('members/courses/other/index.html', '<h1>別的</h1>');
const T0 = Date.parse('2026-12-09T09:00:00+08:00');
const DAY = 86_400_000;
const codes = {
  wenzao: { code: '文藻 agent', label: '文藻大學 12/09 Agent 課', tags: ['org:wenzao', 'course:wenzao-agent-1209'], until: '2026-12-31T23:59:59+08:00', days: 365 },
  old: { code: '舊密語', label: '舊課', tags: ['course:other'], until: '2026-01-01T23:59:59+08:00', days: 365 },
  off: { code: '停用密語', label: '停用', tags: ['course:other'], until: '2027-01-01T23:59:59+08:00', days: 365, revoked: true },
  bad: { code: 'x', label: '壞', tags: ['nope'], until: 'soon', days: 0 },
};
files.set('_system/passcodes.json', JSON.stringify({ codes }));
const env = { MEMBER_ENABLED: '1', GOOGLE_CLIENT_ID: 'c', GOOGLE_CLIENT_SECRET: 's', UPSTASH_REDIS_REST_URL: 'https://redis.test',
  UPSTASH_REDIS_REST_TOKEN: 't', CF_SITE_MODE: 'production', CF_PROD_KEYS: 'original', MEMBER_ADMIN_EMAILS: 'boss@example.com',
  MEMBERS_AREA_ENABLED: '1', ACCESS_SECRET: 'x'.repeat(40), MEMBER_FILES: r2 };
let n = 0;
async function person(name, extra = {}) {
  const sub = 'u' + (++n), sid = 'S'.repeat(40) + String(n).padStart(3, '0');
  const email = extra.email || name.toLowerCase() + '@x.com';
  const eh = Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('jy-member:' + email))).toString('base64url');
  kv.set('member:user:' + sub, JSON.stringify({ sub, name, eh }));
  kv.set('member:sess:' + sid, sub);
  return { sub, cookie: '__Host-jy_sess=' + sid };
}
const user = sub => JSON.parse(kv.get('member:user:' + sub));
const call = (path, { cookie, method = 'GET', body, origin = ORIGIN, now = T0 } = {}) => {
  const headers = { ...(cookie ? { Cookie: cookie } : {}), ...(origin ? { Origin: origin } : {}), ...(body ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) };
  return handleMembers({ request: new Request(ORIGIN + path, { method, headers, body }), env }, { fetch: fetchImpl, now: () => now });
};
const post = (who, fields, opt = {}) => call('/members/join/', { cookie: who.cookie, method: 'POST', body: new URLSearchParams(fields).toString(), ...opt });
let pass = 0;
const t = async (name, fn) => { await fn(); pass++; console.log('  ✅ ' + name); };

await t('密語比對忽略空白、大小寫、全半形', () => {
  assert.equal(normCode('文藻 agent'), normCode('文藻Agent'));
  assert.equal(normCode('文藻 agent'), normCode('  文藻　ＡＧＥＮＴ '));
  assert.notEqual(normCode('文藻 agent'), normCode('文藻 agen'));
});
await t('格式錯、停用的密語不載入', () => {
  const v = validatePasscodes({ codes });
  assert.deepEqual(v.map(x => x.slug).sort(), ['old', 'wenzao']);
});
await t('短網址 /join/wenzao 轉到加入頁並帶代號', async () => {
  for (const p of ['/join/wenzao', '/join/wenzao/', '/join/wenzao?openExternalBrowser=1']) {
    const r = joinShort({ request: new Request(ORIGIN + p) });
    assert.equal(r.status, 302); assert.equal(r.headers.get('Location'), '/members/join/?c=wenzao');
  }
  assert.equal(joinShort({ request: new Request(ORIGIN + '/join/Bad_Slug') }).headers.get('Location'), '/members/join/');
});
await t('沒登入：顯示課名與 Google 登入，登入後回到同一頁', async () => {
  const r = await call('/members/join/?c=wenzao');
  assert.equal(r.status, 200);
  const h = await r.text();
  assert.match(h, /文藻大學 12\/09 Agent 課/);
  assert.match(h, /\/member\/login\?return=%2Fmembers%2Fjoin%2F%3Fc%3Dwenzao/);
});
await t('/members/join 沒斜線補斜線並保留參數', async () => {
  const r = await call('/members/join?c=wenzao');
  assert.equal(r.status, 301); assert.equal(r.headers.get('Location'), '/members/join/?c=wenzao');
});
const a = await person('Amy');
await t('登入：表單已帶入密語，只准送回本站、不跑腳本', async () => {
  const r = await call('/members/join/?c=wenzao', { cookie: a.cookie });
  assert.equal(r.status, 200);
  assert.match(r.headers.get('Content-Security-Policy'), /form-action 'self'/);
  assert.match(r.headers.get('Content-Security-Policy'), /script-src 'none'/);
  const h = await r.text();
  assert.match(h, /name="code" maxlength="60" value="文藻 agent"/);
  assert.match(h, /action="\/members\/join\/"/);
});
await t('沒加入前看不到文藻資料', async () => {
  assert.ok([401, 403].includes((await call('/members/courses/wenzao-1209/', { cookie: a.cookie })).status));
});
await t('別站送來的表單擋掉', async () => {
  assert.equal((await post(a, { code: '文藻 agent' }, { origin: 'https://evil.example' })).status, 403);
  assert.equal((await post(a, { code: '文藻 agent' }, { origin: null })).status, 403);
  assert.equal(user(a.sub).ptags, undefined);
});
await t('密語打錯：留在表單、說明原因、不給標籤', async () => {
  const r = await post(a, { code: '文藻 agnet', nick: '' });
  assert.equal(r.status, 400); assert.match(await r.text(), /通關密語不對/);
  assert.equal(user(a.sub).ptags, undefined);
});
await t('密語對（空白大小寫不同）＋暱稱：加入成功並列出開通的資料', async () => {
  const r = await post(a, { code: '文藻Agent', nick: '艾米老師' });
  assert.equal(r.status, 200);
  const h = await r.text();
  assert.match(h, /你已經加入「文藻大學 12\/09 Agent 課」/); assert.match(h, /文藻 Agent 課程資料/); assert.doesNotMatch(h, /別的課/);
  const u = user(a.sub);
  assert.equal(u.nick, '艾米老師');
  assert.deepEqual(u.ptags.map(p => p.t).sort(), ['course:wenzao-agent-1209', 'org:wenzao']);
  assert.equal(u.ptags[0].exp, T0 + 365 * DAY);
  assert.ok(zs.get('member:pc:wenzao').has(a.sub));
});
await t('加入後看得到文藻資料、看不到別的課', async () => {
  assert.equal((await call('/members/courses/wenzao-1209/', { cookie: a.cookie })).status, 200);
  assert.equal((await call('/members/courses/other/', { cookie: a.cookie })).status, 403);
});
await t('會員首頁顯示加入的課名、有輸入密語的入口', async () => {
  const h = await (await call('/members/', { cookie: a.cookie })).text();
  assert.match(h, /文藻大學 12\/09 Agent 課/); assert.match(h, /href="\/members\/join\/"/);
});
await t('效期一年過後自動失效', async () => {
  assert.ok([401, 403].includes((await call('/members/courses/wenzao-1209/', { cookie: a.cookie, now: T0 + 366 * DAY })).status));
});
const b = await person('Ben');
await t('暱稱被占用：擋下、不給標籤', async () => {
  const r = await post(b, { code: '文藻 agent', nick: '艾米老師' });
  assert.equal(r.status, 409); assert.equal(user(b.sub).ptags, undefined);
});
await t('冒用站方暱稱擋下', async () => {
  assert.equal((await post(b, { code: '', nick: '江江教練' })).status, 400);
});
await t('只填暱稱、密語留空：存暱稱、回會員專區', async () => {
  const r = await post(b, { code: '', nick: '班' });
  assert.equal(r.status, 303); assert.equal(r.headers.get('Location'), '/members/');
  assert.equal(user(b.sub).nick, '班'); assert.equal(user(b.sub).ptags, undefined);
});
await t('過了收件期的密語不收', async () => {
  assert.equal((await post(b, { code: '舊密語' })).status, 400);
  assert.equal((await post(b, { code: '文藻 agent' }, { now: Date.parse('2027-01-01T00:00:01+08:00') })).status, 400);
});
await t('停用的密語不收', async () => {
  assert.equal((await post(b, { code: '停用密語' })).status, 400);
});
await t('沒登入送表單：不寫入，回登入頁', async () => {
  const r = await call('/members/join/', { method: 'POST', body: 'code=wenzao' });
  assert.equal(r.status, 200); assert.match(await r.text(), /使用 Google 登入/);
});
await t('名單只有管理員看得到', async () => {
  assert.equal((await call('/members/join/?list=wenzao', { cookie: a.cookie })).status, 403);
  const boss = await person('Boss', { email: 'boss@example.com' });
  const r = await call('/members/join/?list=wenzao', { cookie: boss.cookie });
  assert.equal(r.status, 200);
  const h = await r.text(); assert.match(h, /共 1 人/); assert.match(h, /艾米老師/);
});
await t('一直猜密語：十分鐘超過十次擋下', async () => {
  const c = await person('Guess');
  let last;
  for (let i = 0; i < 11; i++) last = await post(c, { code: '猜' + i });
  assert.equal(last.status, 429);
});
await t('其他路徑仍只收 GET、HEAD', async () => {
  assert.equal((await call('/members/', { cookie: a.cookie, method: 'POST', body: 'x=1' })).status, 405);
});
await t('沒登入的頁面不印出密語本身', async () => {
  assert.doesNotMatch(await (await call('/members/join/?c=wenzao')).text(), /文藻 agent/);
});
await t('再輸入一次較短效期的同標籤密語：效期不縮短', async () => {
  codes.short = { code: '短期體驗', label: '短期', tags: ['org:wenzao'], until: '2026-12-31T23:59:59+08:00', days: 7 };
  files.set('_system/passcodes.json', JSON.stringify({ codes }));
  assert.equal((await post(a, { code: '短期體驗' }, { now: T0 + DAY })).status, 200);
  const org = user(a.sub).ptags.find(p => p.t === 'org:wenzao');
  assert.equal(org.exp, T0 + 365 * DAY);
});
await t('過期的舊密語跟新密語同字：新的照收', async () => {
  codes.again = { code: '舊密語', label: '新梯次', tags: ['course:other'], until: '2027-06-30T23:59:59+08:00', days: 30 };
  files.set('_system/passcodes.json', JSON.stringify({ codes }));
  const d = await person('Dora');
  const r = await post(d, { code: '舊密語' });
  assert.equal(r.status, 200); assert.match(await r.text(), /新梯次/);
});
await t('送超大資料擋掉（有沒有帶長度標頭都擋）', async () => {
  const e = await person('Eve');
  const big = 'code=' + 'x'.repeat(5000);
  assert.equal((await post(e, { code: 'x'.repeat(5000) })).status, 403);
  const stream = new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode(big)); c.close(); } });
  const r = await handleMembers({ request: new Request(ORIGIN + '/members/join/', { method: 'POST', body: stream, duplex: 'half',
    headers: { Cookie: e.cookie, Origin: ORIGIN, 'Content-Type': 'application/x-www-form-urlencoded' } }), env }, { fetch: fetchImpl, now: () => T0 });
  assert.equal(r.status, 403);
});
const TOPIC = '/members/join/?topic=' + encodeURIComponent('數位商會');
await t('從數位商會頁進來沒登入：說明主題會先填好，登入後回到同一頁', async () => {
  const h = await (await call(TOPIC)).text();
  assert.match(h, /加入江江教練會員/); assert.match(h, /「數位商會」會先填在/);
  assert.ok(h.includes('/member/login?return=' + encodeURIComponent(TOPIC)));
});
const f = await person('Fay');
await t('登入後主題只預填、還沒存', async () => {
  const h = await (await call(TOPIC, { cookie: f.cookie })).text();
  assert.match(h, /name="topics"[^>]*value="數位商會"/); assert.equal(kv.has('member:interest:' + f.sub), false);
});
await t('不填密語只存主題，會員首頁看得到主題與消息', async () => {
  const r = await post(f, { code: '', nick: '', topics: '數位商會、AI 剪輯，數位 商會' });
  assert.equal(r.status, 303);
  assert.deepEqual(JSON.parse(kv.get('member:interest:' + f.sub)).t, ['數位商會', 'AI 剪輯']);
  const h = await (await call('/members/', { cookie: f.cookie })).text();
  assert.match(h, /我有興趣的主題/); assert.match(h, /href="\/cases\/digital-chamber-v3"/);
  assert.equal(user(f.sub).ptags, undefined);
});
await t('再從別的主題連結進來：舊的保留、新的加上', async () => {
  const h = await (await call('/members/join/?topic=OPC', { cookie: f.cookie })).text();
  assert.match(h, /value="數位商會、AI 剪輯、OPC"/);
});
await t('舊表單沒有主題欄位：不動已存的主題', async () => {
  await post(f, { code: '', nick: '' }); assert.ok(kv.has('member:interest:' + f.sub));
  assert.match(await (await post(f, { code: '打錯的密語' })).text(), /name="topics"[^>]*value="數位商會、AI 剪輯"/);
  const h = await (await call('/members/join/?topic=' + encodeURIComponent('帳號異常請重新驗證'))).text();
  assert.doesNotMatch(h, /帳號異常/);
});
await t('主題太長、太多擋下並保留輸入；特殊字元不會變成標籤', async () => {
  const g = await person('Gus');
  assert.equal((await post(g, { topics: '字'.repeat(21) })).status, 400);
  const r = await post(g, { topics: Array.from({ length: 11 }, (_, i) => 'k' + i).join('、') });
  assert.equal(r.status, 400); assert.match(await r.text(), /k0、k1/);
  assert.equal(kv.has('member:interest:' + g.sub), false);
  assert.doesNotMatch(await (await call('/members/join/?topic=' + encodeURIComponent('<b>"x'), { cookie: g.cookie })).text(), /value="[^"]*<b>/);
  assert.equal((await post(g, { topics: Array.from({ length: 10 }, (_, i) => '字'.repeat(19) + i).join('、'), code: '文藻 agent', nick: '暱'.repeat(20) })).status, 200);
});
await t('主題彙整只有管理員看得到', async () => {
  const boss = await person('Boss2', { email: 'boss@example.com' });
  assert.match(await (await call('/members/', { cookie: boss.cookie })).text(), /<b>數位商會<\/b> <small>1 人：Fay/);
  assert.doesNotMatch(await (await call('/members/', { cookie: f.cookie })).text(), /會員有興趣的主題/);
});
await t('清空再送出就刪除', async () => {
  assert.equal((await post(f, { topics: '' })).status, 303);
  assert.equal(kv.has('member:interest:' + f.sub), false); assert.equal(zs.get('member:interest-index').has(f.sub), false);
});
console.log(`全部通過：${pass} 項`);
