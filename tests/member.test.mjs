// 會員登入與留言板的端到端測試：假 Google（自己產 RSA 金鑰簽 id_token）＋假 Upstash（記憶體）
// 用法：node tests/member.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { handleMember, verifyIdToken } from '../cloudflare/member.mjs';

const enc = new TextEncoder();
const b64url = b => Buffer.from(b).toString('base64url');
const ORIGIN = 'https://jiangyude.com';
const CLIENT = 'test-client.apps.googleusercontent.com';

// ── 假 Upstash（只實作會用到的指令）──
function fakeRedis() {
  const kv = new Map(), hashes = new Map(), zsets = new Map(), sets = new Map(), ttl = new Map();
  const h = k => hashes.get(k) || hashes.set(k, new Map()).get(k);
  const z = k => zsets.get(k) || zsets.set(k, new Map()).get(k);
  const run = ([cmd, key, ...a]) => {
    switch (cmd.toUpperCase()) {
      case 'SET': if (a.includes('NX') && kv.has(key)) return null; kv.set(key, a[0]); if (a[1] === 'EX') ttl.set(key, Number(a[2])); return 'OK';
      case 'GET': return kv.has(key) ? kv.get(key) : null;
      case 'GETDEL': { const v = kv.has(key) ? kv.get(key) : null; kv.delete(key); return v; }
      case 'DEL': return kv.delete(key) ? 1 : 0;
      case 'EXPIRE': ttl.set(key, Number(a[0])); return 1;
      case 'INCR': { const v = Number(kv.get(key) || 0) + 1; kv.set(key, String(v)); return v; }
      case 'SADD': { const s = sets.get(key) || sets.set(key, new Set()).get(key); s.add(a[0]); return 1; }
      case 'HSET': h(key).set(a[0], a[1]); return 1;
      case 'HGET': return h(key).get(a[0]) ?? null;
      case 'HMGET': return a.map(f => h(key).get(f) ?? null);
      case 'HDEL': return h(key).delete(a[0]) ? 1 : 0;
      case 'ZADD': z(key).set(a[1], Number(a[0])); return 1;
      case 'ZREM': return z(key).delete(a[0]) ? 1 : 0;
      case 'ZRANGE': {
        const arr = [...z(key).entries()].sort((x, y) => x[1] - y[1]).map(x => x[0]);
        let s = Number(a[0]), e = Number(a[1]);
        if (s < 0) s = Math.max(0, arr.length + s); if (e < 0) e = arr.length + e;
        return arr.slice(s, e + 1);
      }
      default: throw new Error('unsupported ' + cmd);
    }
  };
  return { kv, hashes, zsets, run };
}

const { publicKey, privateKey } = await crypto.subtle.generateKey(
  { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jwk = { ...(await crypto.subtle.exportKey('jwk', publicKey)), kid: 'k1' };
async function signIdToken(payload) {
  const head = b64url(JSON.stringify({ alg: 'RS256', kid: 'k1', typ: 'JWT' })), body = b64url(JSON.stringify(payload));
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', privateKey, enc.encode(head + '.' + body));
  return head + '.' + body + '.' + b64url(sig);
}

const db = fakeRedis();
let nextClaims = null, redisDown = false;
const fetchImpl = async (url, opt = {}) => {
  url = String(url);
  if (url === 'https://redis.test/pipeline') {
    if (redisDown) throw new Error('redis down');
    const cmds = JSON.parse(opt.body);
    assert.ok(cmds.every(c => c[1].startsWith('member:') || c[1].startsWith('comments:')), 'production prefix');
    return Response.json(cmds.map(c => ({ result: db.run(c) })));
  }
  if (url === 'https://www.googleapis.com/oauth2/v3/certs') return Response.json({ keys: [jwk] });
  if (url === 'https://oauth2.googleapis.com/token') {
    const p = new URLSearchParams(opt.body);
    assert.equal(p.get('client_id'), CLIENT); assert.equal(p.get('code'), 'good-code'); assert.ok(p.get('code_verifier'));
    return Response.json({ id_token: await signIdToken(nextClaims) });
  }
  throw new Error('unexpected fetch ' + url);
};

const baseEnv = { MEMBER_ENABLED: '1', GOOGLE_CLIENT_ID: CLIENT, GOOGLE_CLIENT_SECRET: 's', UPSTASH_REDIS_REST_URL: 'https://redis.test',
  UPSTASH_REDIS_REST_TOKEN: 't', CF_SITE_MODE: 'production', CF_PROD_KEYS: 'original', MEMBER_ADMIN_EMAILS: 'boss@example.com',
  ASSETS: { fetch: async req => new Response('', { status: new URL(req.url).pathname === '/articles/hello/' ? 200 : 404 }) } };
const call = (path, { method = 'GET', env = baseEnv, cookie = '', body, headers = {} } = {}) => {
  const h = new Headers(headers); if (cookie) h.set('Cookie', cookie);
  return handleMember({ request: new Request(ORIGIN + path, { method, headers: h, body }), env }, { fetch: fetchImpl });
};
const write = (path, cookie, data, extra = {}) => call(path, { method: 'POST', cookie, body: JSON.stringify(data),
  headers: { Origin: ORIGIN, 'X-JY-Member': '1', 'Content-Type': 'application/json', ...extra } });

let pass = 0; const t = async (name, fn) => { await fn(); pass++; console.log('  ✅', name); };

async function login(claims) {
  const r = await call('/member/login?return=/articles/hello/');
  assert.equal(r.status, 302);
  const loc = new URL(r.headers.get('Location'));
  assert.equal(loc.origin + loc.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
  assert.equal(loc.searchParams.get('code_challenge_method'), 'S256');
  assert.equal(loc.searchParams.get('redirect_uri'), ORIGIN + '/member/callback');
  nextClaims = { iss: 'https://accounts.google.com', aud: CLIENT, exp: Math.floor(Date.now() / 1000) + 600, nonce: loc.searchParams.get('nonce'), email_verified: true, ...claims };
  const oc = r.headers.get('Set-Cookie');
  assert.match(oc, /^__Host-jy_oauth_[A-Za-z0-9_-]{16}=[A-Za-z0-9_-]{20,64}; Path=\/; HttpOnly; Secure; SameSite=Lax; Max-Age=600$/);
  const noBind = await call(`/member/callback?state=${loc.searchParams.get('state')}&code=good-code`);
  assert.ok(noBind.status === 400 && !noBind.headers.get('Set-Cookie') && !noBind.headers.get('Location'), '沒有發起瀏覽器的 cookie 不能完成登入');
  const why = await noBind.text(); assert.ok(why.includes('Cookie') && why.includes('無痕') && why.includes('line.me'));
  const cb = await call(`/member/callback?state=${loc.searchParams.get('state')}&code=good-code`, { cookie: oc.split(';')[0] });
  assert.equal(cb.status, 302); assert.equal(cb.headers.get('Location'), '/articles/hello/');
  assert.match(cb.headers.get('Set-Cookie'), /__Host-jy_oauth_[A-Za-z0-9_-]{16}=; Path=\/; HttpOnly; Secure; SameSite=Lax; Max-Age=0/);
  const sc = cb.headers.get('Set-Cookie');
  assert.match(sc, /^__Host-jy_sess=[A-Za-z0-9_-]{43}; Path=\/; HttpOnly; Secure; SameSite=Lax/);
  return { cookie: sc.split(';')[0], state: loc.searchParams.get('state'), oauth: oc.split(';')[0] };
}

console.log('會員與留言測試');
await t('未啟用：config 回 enabled:false、其他端點 503', async () => {
  const env = { ...baseEnv, MEMBER_ENABLED: '0' };
  assert.deepEqual(await (await call('/member/config', { env })).json(), { enabled: false, reco: false });
  assert.equal((await call('/member/login', { env })).status, 503);
  assert.equal((await call('/member/comments?page=/articles/hello/', { env })).status, 503);
});
await t('正式網域沒確認正式模式時不啟用', async () => {
  const env = { ...baseEnv, CF_SITE_MODE: 'preview' };
  assert.deepEqual(await (await call('/member/config', { env })).json(), { enabled: false, reco: false });
});
await t('啟用：config 回 enabled:true', async () => assert.deepEqual(await (await call('/member/config')).json(), { enabled: true, reco: false }));

const alice = await login({ sub: 'alice', name: '愛麗絲', email: 'Alice@example.com', picture: 'https://lh3.googleusercontent.com/a/x' });
await t('Google 登入成功、state 只能用一次', async () => {
  const again = await call(`/member/callback?state=${alice.state}&code=good-code`, { cookie: alice.oauth });
  assert.equal(again.status, 400); assert.equal(again.headers.get('Set-Cookie'), null);
  const back = await call(`/member/callback?state=${alice.state}&code=good-code`, { cookie: alice.cookie });
  assert.equal(back.headers.get('Location'), '/members/'); // 已登入的人按上一頁
  // Google 那邊出錯（連線失敗、憑證驗不過）也給說明頁，不建登入狀態
  const lg = await call('/member/login'), st = new URL(lg.headers.get('Location')).searchParams.get('state');
  const boom = await call(`/member/callback?state=${st}&code=boom`, { cookie: lg.headers.get('Set-Cookie').split(';')[0] });
  assert.equal(boom.status, 400); assert.equal(boom.headers.get('Set-Cookie'), null); assert.ok((await boom.text()).includes('登入沒有完成'));
  // 查登入狀態時資料庫剛好壞掉，也要給說明頁，不能整個炸掉
  redisDown = true;
  try { const down = await call(`/member/callback?state=${alice.state}&code=good-code`, { cookie: alice.cookie }); assert.equal(down.status, 400); assert.ok((await down.text()).includes('登入沒有完成')); } finally { redisDown = false; }
});
await t('/member/me 回公開欄位、不含 email', async () => {
  const me = await (await call('/member/me', { cookie: alice.cookie })).json();
  assert.equal(me.user.name, '愛麗絲'); assert.equal(me.user.avatar, 'google'); assert.equal(me.user.admin, false);
  assert.ok(!JSON.stringify(me).includes('example.com'));
});
await t('id_token 驗證：aud、nonce、簽章錯都擋', async () => {
  const good = { iss: 'accounts.google.com', aud: CLIENT, exp: Math.floor(Date.now() / 1000) + 60, nonce: 'n', email_verified: true, sub: 'x' };
  const opts = { clientId: CLIENT, nonce: 'n', fetchImpl, now: Date.now() };
  await verifyIdToken(await signIdToken(good), opts);
  await assert.rejects(verifyIdToken(await signIdToken({ ...good, aud: 'other' }), opts), /aud/);
  await assert.rejects(verifyIdToken(await signIdToken({ ...good, nonce: 'm' }), opts), /nonce/);
  await assert.rejects(verifyIdToken(await signIdToken({ ...good, email_verified: false }), opts), /verified/);
  const tok = await signIdToken(good); const forged = tok.slice(0, tok.lastIndexOf('.') + 1) + b64url(new Uint8Array(256));
  await assert.rejects(verifyIdToken(forged, opts), /signature/);
});
await t('return 參數不能跳去別的網站（對照 CVE-2026-63094 開放轉址偷 token）', async () => {
  for (const bad of ['//evil.com/x', 'https://evil.com', '/\\evil.com', '\\\\evil.com', 'javascript:alert(1)', '/%0d%0aSet-Cookie:x']) {
    const r = await call('/member/login?return=' + encodeURIComponent(bad));
    const state = new URL(r.headers.get('Location')).searchParams.get('state');
    const ret = JSON.parse(db.kv.get('member:oauth:' + state)).ret;
    assert.ok(ret === '/' || (ret.startsWith('/') && !ret.startsWith('//') && !/[\r\n\\]/.test(ret)), bad + ' -> ' + ret);
  }
});
await t('App 內建瀏覽器登入：LINE 自動轉外部瀏覽器一次，轉不出去或 FB、IG 給說明頁，不建登入狀態', async () => {
  const line = { 'User-Agent': 'Mozilla/5.0 (iPhone) Safari Line/14.1.0' }, states = () => [...db.kv.keys()].filter(k => k.startsWith('member:oauth:')).length, n0 = states();
  const r = await call('/member/login?return=' + encodeURIComponent('/articles/hello/?a=1&b=2'), { headers: line });
  assert.equal(r.status, 302); const loc = new URL(r.headers.get('Location'), ORIGIN);
  assert.ok(loc.pathname === '/member/login' && loc.searchParams.get('openExternalBrowser') === '1' && loc.searchParams.get('return') === '/articles/hello/?a=1&b=2');
  const again = await call(loc.pathname + loc.search, { headers: line }); assert.equal(again.status, 200); // 不會一直轉
  for (const ua of ['x [FBAN/FBIOS;FBAV/400]', 'x Instagram 300.0', 'x Barcelona 410.0.0 (iPhone)', 'x Threads 410.0']) {
    const h = await (await call('/member/login?return=' + encodeURIComponent('/a"><script>'), { headers: { 'User-Agent': ua } })).text();
    assert.ok(h.includes('請用 Safari 或 Chrome 登入') && !h.includes('<script'));
  }
  assert.equal(new URL((await call('/member/login?return=//evil.com', { headers: line })).headers.get('Location'), ORIGIN).searchParams.get('return'), '/');
  assert.equal(states(), n0);
  assert.match((await call('/member/login', { headers: { 'User-Agent': 'Mozilla/5.0 Chrome/140 Safari/537' } })).headers.get('Location'), /^https:\/\/accounts\.google\.com\//);
});
await t('登入狀態記號 jy_in：登入、登出會換新，內容只有時間戳；/member/me 只回報不改寫', async () => {
  const c = await login({ sub: 'mark', name: '記號', email: 'mark@example.com' });
  const me = await call('/member/me', { cookie: c.cookie + '; jy_in=abc' }); assert.equal(me.headers.get('Set-Cookie'), null);
  const d = await me.json(); assert.equal(d.mark, 'abc'); assert.equal(d.user.name, '記號');
  const g = await call('/member/me'); assert.equal(g.headers.get('Set-Cookie'), null); assert.deepEqual(await g.json(), { user: null, mark: '' });
  const src = readFileSync(new URL('../cloudflare/member.mjs', import.meta.url), 'utf8'); assert.equal(src.split('markCookie(now)').length - 1, 4); // 登入、頭像、暱稱、登出
});
await t('重新登入：留住通關密語開通的權限、暱稱，不留舊的 ak', async () => {
  const claims = { sub: 'relogin', name: '重登', email: 'relogin@example.com' };
  await login(claims); const k = 'member:user:relogin', exp = Date.now() + 9e8;
  db.kv.set(k, JSON.stringify({ ...JSON.parse(db.kv.get(k)), nick: '小測', ptags: [{ t: 'role:member:p3000', exp }], ak: 'old' }));
  await login(claims); const u = JSON.parse(db.kv.get(k));
  assert.deepEqual(u.ptags, [{ t: 'role:member:p3000', exp }]); assert.equal(u.nick, '小測'); assert.equal(u.ak, undefined);
});
await t('資料庫裡不存 email 明文', async () => {
  const raw = db.kv.get('member:user:alice');
  assert.ok(!/example\.com/i.test(raw) && JSON.parse(raw).eh);
});
await t('別的 OAuth 用戶端的 id_token 不能拿來登入（對照 CVE-2026-111639）', async () => {
  const r = await call('/member/login?return=/articles/hello/');
  const loc = new URL(r.headers.get('Location'));
  nextClaims = { iss: 'https://accounts.google.com', aud: 'attacker-client', exp: Math.floor(Date.now() / 1000) + 600, nonce: loc.searchParams.get('nonce'), email_verified: true, sub: 'victim' };
  const cb = await call(`/member/callback?state=${loc.searchParams.get('state')}&code=good-code`, { cookie: r.headers.get('Set-Cookie').split(';')[0] });
  assert.equal(cb.status, 400); assert.equal(cb.headers.get('Set-Cookie'), null); assert.equal(cb.headers.get('Location'), null);
  assert.ok(!db.kv.has('member:user:victim')); // 帳號也不能被建出來
});

let firstId;
await t('未登入不能留言、缺標頭或錯 Origin 被擋', async () => {
  assert.equal((await write('/member/comments', '', { page: '/articles/hello/', body: 'hi' })).status, 401);
  assert.equal((await write('/member/comments', alice.cookie, { page: '/articles/hello/', body: 'hi' }, { 'X-JY-Member': '0' })).status, 403);
  assert.equal((await write('/member/comments', alice.cookie, { page: '/articles/hello/', body: 'hi' }, { Origin: 'https://evil.com' })).status, 403);
});
await t('留言成功；空白、超長、不存在的頁面被擋', async () => {
  const r = await write('/member/comments', alice.cookie, { page: '/articles/hello/', body: '  謝謝分享 <script>alert(1)</script>\u202e  ' });
  assert.equal(r.status, 201);
  const c = (await r.json()).comment; firstId = c.id;
  assert.equal(c.body, '謝謝分享 <script>alert(1)</script>');
  assert.equal((await write('/member/comments', alice.cookie, { page: '/articles/hello/', body: '   ' })).status, 400);
  assert.equal((await write('/member/comments', alice.cookie, { page: '/articles/hello/', body: '字'.repeat(1001) })).status, 400);
  assert.equal((await write('/member/comments', alice.cookie, { page: '/articles/nope/', body: 'x' })).status, 400);
  assert.equal((await write('/member/comments', alice.cookie, { page: '/stats.html', body: 'x' })).status, 400);
});
await t('任何人都看得到留言，列表不洩漏 email 與 sub', async () => {
  const d = await (await call('/member/comments?page=/articles/hello/')).json();
  assert.equal(d.comments.length, 1);
  assert.equal(d.comments[0].mine, false);
  assert.ok(!JSON.stringify(d).includes('example.com') && !JSON.stringify(d).includes('alice'));
});
await t('頻率限制：10 分鐘第 6 則被擋', async () => {
  for (let i = 0; i < 4; i++) assert.equal((await write('/member/comments', alice.cookie, { page: '/articles/hello/', body: '第' + i })).status, 201);
  assert.equal((await write('/member/comments', alice.cookie, { page: '/articles/hello/', body: 'spam' })).status, 429);
});

await t('改暱稱與頭像：舊留言跟著更新；擋冒名、超長、亂填頭像', async () => {
  const set = d => write('/member/profile', alice.cookie, d);
  assert.equal((await set({ nick: '江江本人', avatar: 'initial' })).status, 400);
  assert.equal((await set({ nick: '管理員小幫手', avatar: 'initial' })).status, 400);
  assert.equal((await set({ nick: '字'.repeat(21), avatar: 'initial' })).status, 400);
  assert.equal((await set({ nick: '小愛', avatar: 'e:💣' })).status, 400);
  assert.equal((await set({ nick: '小愛', avatar: 'https://evil.com/x.png' })).status, 400);
  const ok = await (await set({ nick: '  小愛 <b>  ', avatar: 'e:🦊' })).json();
  assert.equal(ok.user.name, '小愛 b'); assert.equal(ok.user.emoji, '🦊'); assert.equal(ok.user.picture, '');
  const list = await (await call('/member/comments?page=/articles/hello/')).json();
  assert.ok(list.comments.length && list.comments.every(c => c.name === '小愛 b' && c.emoji === '🦊'));
  const back = await (await set({ nick: '', avatar: 'google' })).json();
  assert.equal(back.user.name, '愛麗絲'); assert.equal(back.user.picture, 'https://lh3.googleusercontent.com/a/x');
});
await t('沒有 Google 照片的人不能選 google 頭像；重新登入保留暱稱', async () => {
  const carol = await login({ sub: 'carol', name: 'Carol', email: 'c@example.com' });
  assert.equal((await write('/member/profile', carol.cookie, { nick: '', avatar: 'google' })).status, 400);
  assert.equal((await write('/member/profile', carol.cookie, { nick: '卡蘿', avatar: 'e:🐼' })).status, 200);
  const again = await login({ sub: 'carol', name: 'Carol', email: 'c@example.com' });
  const me = await (await call('/member/me', { cookie: again.cookie })).json();
  assert.equal(me.user.name, '卡蘿'); assert.equal(me.user.emoji, '🐼');
});
await t('管理員可以用含「江江」的暱稱', async () => {
  const b2 = await login({ sub: 'boss', name: '江昱德', email: 'boss@example.com' });
  assert.equal((await write('/member/profile', b2.cookie, { nick: '江江教練', avatar: 'initial' })).status, 200);
});
await t('暱稱先搶先贏；拆字冒名「江 江」也擋；Google 名稱叫江江教練的一般人顯示成讀者', async () => {
  const dave = await login({ sub: 'dave', name: 'Dave', email: 'd@example.com' });
  assert.equal((await write('/member/profile', dave.cookie, { nick: '卡蘿', avatar: 'initial' })).status, 409);
  assert.equal((await write('/member/profile', dave.cookie, { nick: ' 卡 蘿 ', avatar: 'initial' })).status, 409);
  assert.equal((await write('/member/profile', dave.cookie, { nick: '江 江教練', avatar: 'initial' })).status, 400);
  assert.equal((await write('/member/profile', dave.cookie, { nick: '江．江', avatar: 'initial' })).status, 400);
  assert.equal((await write('/member/profile', dave.cookie, { nick: '大衛', avatar: 'initial' })).status, 200);
  assert.equal((await write('/member/profile', dave.cookie, { nick: '大衛', avatar: 'e:🐱' })).status, 200);
  const carol = await login({ sub: 'carol', name: 'Carol', email: 'c@example.com' });
  assert.equal((await write('/member/profile', carol.cookie, { nick: '小卡', avatar: 'initial' })).status, 200);
  assert.equal((await write('/member/profile', dave.cookie, { nick: '卡蘿', avatar: 'initial' })).status, 409); // 60 秒保護期內
  db.kv.set('member:nick:卡蘿', 'carol|0'); // 模擬超過 60 秒
  assert.equal((await write('/member/profile', dave.cookie, { nick: '卡蘿', avatar: 'initial' })).status, 200);
  assert.equal((await write('/member/profile', dave.cookie, { nick: '江\u2060江', avatar: 'initial' })).status, 400);
  assert.equal((await write('/member/profile', dave.cookie, { nick: '江\u115F江', avatar: 'initial' })).status, 400);
  assert.equal((await write('/member/profile', dave.cookie, { nick: '江\u3164江教練', avatar: 'initial' })).status, 400);
  assert.equal((await write('/member/profile', dave.cookie, { nick: '江\uFE0F江教練', avatar: 'initial' })).status, 400);
  // 舊資料：有暱稱但沒有占用紀錄、Google 名稱含站方字眼且沒有 staff 旗標
  db.kv.set('member:user:legacy', JSON.stringify({ sub: 'legacy', name: '江江教練', nick: '', avatar: 'initial' }));
  db.kv.set('member:user:legacy2', JSON.stringify({ sub: 'legacy2', name: 'L2', nick: '老會員', avatar: 'initial' }));
  db.kv.set('member:sess:legacysessAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA', 'legacy');
  const lme = await (await call('/member/me', { cookie: '__Host-jy_sess=legacysessAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' })).json();
  assert.equal(lme.user.name, '讀者');
  db.kv.set('member:sess:legacy2sessBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB', 'legacy2');
  assert.equal((await write('/member/profile', '__Host-jy_sess=legacy2sessBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB', { nick: '老會員', avatar: 'e:🐱' })).status, 200);
  assert.equal((await write('/member/profile', dave.cookie, { nick: '老會員', avatar: 'initial' })).status, 409);
  const fake = await login({ sub: 'fake', name: '江江教練', email: 'fake@example.com' });
  const me = await (await call('/member/me', { cookie: fake.cookie })).json();
  assert.equal(me.user.name, '讀者');
  const boss = await (await call('/member/me', { cookie: (await login({ sub: 'boss', name: '江昱德', email: 'boss@example.com' })).cookie })).json();
  assert.equal(boss.user.name, '江江教練');
});

// 最小的真 PNG（1x1）與 JPEG 檔頭
const PNG1 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
await t('上傳頭像：存成隨機代號網址，留言跟著換，回應頭安全', async () => {
  const r = await write('/member/avatar', alice.cookie, { image: 'data:image/png;base64,' + PNG1 });
  assert.equal(r.status, 200);
  const u = (await r.json()).user;
  assert.equal(u.avatar, 'upload'); assert.match(u.picture, /^\/member\/avatar\/[A-Za-z0-9_-]{12}\?v=/);
  assert.ok(!u.picture.includes('alice'));
  const img = await call(u.picture);
  assert.equal(img.status, 200); assert.equal(img.headers.get('Content-Type'), 'image/png');
  assert.equal(img.headers.get('X-Content-Type-Options'), 'nosniff'); assert.match(img.headers.get('Content-Security-Policy'), /sandbox/);
  const list = await (await call('/member/comments?page=/articles/hello/')).json();
  assert.ok(list.comments.some(c => c.picture === u.picture));
});
await t('上傳頭像：假裝成圖片的 HTML／SVG、格式不符、太大都擋', async () => {
  const b = s => Buffer.from(s).toString('base64');
  assert.equal((await write('/member/avatar', alice.cookie, { image: 'data:image/png;base64,' + b('<html><script>alert(1)</script></html>') })).status, 400);
  assert.equal((await write('/member/avatar', alice.cookie, { image: 'data:image/svg+xml;base64,' + b('<svg onload=alert(1)>') })).status, 400);
  assert.equal((await write('/member/avatar', alice.cookie, { image: 'data:image/jpeg;base64,' + PNG1 })).status, 400);
  const big = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(301 * 1024)]).toString('base64');
  assert.equal((await write('/member/avatar', alice.cookie, { image: 'data:image/jpeg;base64,' + big })).status, 413);
  assert.equal((await write('/member/avatar', '', { image: 'data:image/png;base64,' + PNG1 })).status, 401);
});
await t('管理員可以移除別人的頭像，一般人不行', async () => {
  const b2 = await login({ sub: 'boss', name: '江昱德', email: 'boss@example.com' });
  const list = await (await call('/member/comments?page=/articles/hello/')).json();
  const target = list.comments.find(c => c.picture.startsWith('/member/avatar/'));
  const carol2 = await login({ sub: 'carol', name: 'Carol', email: 'c@example.com' });
  assert.equal((await write('/member/comments/reset-avatar', carol2.cookie, { page: '/articles/hello/', id: target.id })).status, 403);
  assert.equal((await write('/member/comments/reset-avatar', b2.cookie, { page: '/articles/hello/', id: target.id })).status, 200);
  assert.equal((await call(target.picture)).status, 404);
  const after = await (await call('/member/comments?page=/articles/hello/')).json();
  assert.ok(after.comments.filter(c => c.id === target.id).every(c => c.picture === ''));
});

const bob = await login({ sub: 'bob', name: 'Bob', email: 'bob@example.com' });
const boss = await login({ sub: 'boss', name: '江江', email: 'boss@example.com' });
await t('別人不能刪我的留言', async () => {
  assert.equal((await write('/member/comments/delete', bob.cookie, { page: '/articles/hello/', id: firstId })).status, 403);
});
await t('管理員可以隱藏，隱藏後一般人看不到、管理員看得到', async () => {
  const r = await (await write('/member/comments/delete', boss.cookie, { page: '/articles/hello/', id: firstId })).json();
  assert.equal(r.hidden, true);
  const pub = await (await call('/member/comments?page=/articles/hello/')).json();
  assert.ok(!pub.comments.some(c => c.id === firstId));
  const adm = await (await call('/member/comments?page=/articles/hello/', { cookie: boss.cookie })).json();
  assert.ok(adm.comments.find(c => c.id === firstId).hidden); assert.equal(adm.user.admin, true);
});
await t('本人可以刪掉自己的留言', async () => {
  const r = await write('/member/comments/delete', alice.cookie, { page: '/articles/hello/', id: firstId });
  assert.equal((await r.json()).deleted, true);
  assert.equal(db.hashes.get('comments:h:/articles/hello/').has(firstId), false);
});
await t('登出後 session 失效', async () => {
  const r = await write('/member/logout', alice.cookie, {});
  assert.match(r.headers.get('Set-Cookie'), /Max-Age=0/);
  assert.equal((await (await call('/member/me', { cookie: alice.cookie })).json()).user, null);
});
await t('預覽網域使用隔離前綴', async () => {
  const seen = [];
  const env = { ...baseEnv };
  const r = await handleMember({ request: new Request('https://abc.ai-km-jiang.pages.dev/member/me', { headers: { Cookie: '__Host-jy_sess=' + 'a'.repeat(43) } }), env },
    { fetch: async (u, o) => { seen.push(...JSON.parse(o.body).map(c => c[1])); return Response.json([{ result: null }]); } });
  assert.equal(r.status, 200); assert.ok(seen.every(k => k.startsWith('cf-preview-20261004:member:')));
});
console.log(`\n🟢 MEMBER TEST PASS：${pass} 項`);
