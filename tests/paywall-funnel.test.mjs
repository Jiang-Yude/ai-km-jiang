// 付費框三步的測試：看到（/api/view）、按登入與登入成功（/member/*）、後台讀回（stats-admin）
// 用法（直接載入原始檔，不必先建置）：node tests/paywall-funnel.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { handleMember } from '../cloudflare/member.mjs';
import { serve } from '../cloudflare/runtime.mjs';
const require = createRequire(import.meta.url);
const O = 'https://jiangyude.com', A = '/articles/ai-safety-rules-file/', B = '/articles/ai-loop-safety-recovery/';
export const db = { kv: new Map(), h: new Map(), down: false };
const run = ([c, k, ...a]) => {
  switch (c.toUpperCase()) {
    case 'INCR': db.kv.set(k, String(Number(db.kv.get(k) || 0) + 1)); return Number(db.kv.get(k));
    case 'SET': db.kv.set(k, a[0]); return 'OK';
    case 'GET': return db.kv.get(k) ?? null;
    case 'GETDEL': { const v = db.kv.get(k) ?? null; db.kv.delete(k); return v; }
    case 'EXPIRE': case 'SADD': case 'ZADD': case 'PFADD': case 'PFCOUNT': return 1;
    case 'EVAL': return a[2] === '1' ? 0 : 1; // 密碼對回 0，錯回 1
    case 'HINCRBY': { const m = db.h.get(k) || db.h.set(k, new Map()).get(k); m.set(a[0], (m.get(a[0]) || 0) + Number(a[1])); return m.get(a[0]); }
    case 'HGETALL': return [...(db.h.get(k) || [])].flat().map(String);
    case 'ZRANGE': return k === 'idx:days' ? ['2026-12-29'] : k === 'idx:months' ? ['2026-12'] : [];
    case 'KEYS': case 'LRANGE': return [];
    case 'MGET': return [k, ...a].map(() => null);
    default: throw new Error('unsupported ' + c);
  }
};
const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(new Date());
const { publicKey, privateKey } = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jwk = { ...(await crypto.subtle.exportKey('jwk', publicKey)), kid: 'k1' };
const b = x => Buffer.from(x).toString('base64url');
let nonce = '';
const net = async (url, opt = {}) => {
  url = String(url);
  if (url.endsWith('/pipeline')) { const cmds = JSON.parse(opt.body); if (db.down && cmds.some(c => c[0] === 'HINCRBY')) throw new Error('down'); return Response.json(cmds.map(c => ({ result: run(c) }))); }
  if (url.includes('/certs')) return Response.json({ keys: [jwk] });
  if (url.includes('oauth2.googleapis.com/token')) {
    const t = Math.floor(Date.now() / 1000), s = b(JSON.stringify({ alg: 'RS256', kid: 'k1' })) + '.' + b(JSON.stringify({ iss: 'https://accounts.google.com', aud: 'cid', sub: '42', email: 'reader@example.com', email_verified: true, name: '讀者甲', nonce, iat: t, exp: t + 600 }));
    return Response.json({ id_token: s + '.' + b(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', privateKey, new TextEncoder().encode(s))) });
  }
  throw new Error('unexpected ' + url);
};
const env = { MEMBER_ENABLED: '1', GOOGLE_CLIENT_ID: 'cid', GOOGLE_CLIENT_SECRET: 's', UPSTASH_REDIS_REST_URL: 'https://r.test', UPSTASH_REDIS_REST_TOKEN: 't', CF_SITE_MODE: 'production', CF_PROD_KEYS: 'original', STATS_PASSWORD_B64: Buffer.from('test-only').toString('base64') };
const load = f => (e, fetch) => { const m = { exports: {} }; new Function('module', 'require', 'process', 'fetch', readFileSync(new URL('../api/' + f, import.meta.url), 'utf8'))(m, require, { env: e }, fetch); return m.exports; };
const api = (name, body, h = {}) => serve(name, load(name + '.js'), { env, request: new Request(O + '/api/' + name, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.9', ...h } }) }, net);
const mem = (path, h = {}) => handleMember({ env, request: new Request(O + path, { headers: h }) }, { fetch: net });
const got = f => db.h.get('member:paywall:' + day)?.get(f) || 0;
const login = async (q, h) => {
  const r = await mem('/member/login?return=' + encodeURIComponent(A) + q, h);
  const u = new URL(r.headers.get('location'), O); if (u.host !== 'accounts.google.com') return r;
  nonce = u.searchParams.get('nonce');
  return mem('/member/callback?code=good&state=' + u.searchParams.get('state'), { Cookie: r.headers.get('set-cookie').split(';')[0] });
};

assert.equal((await api('view', { step: 'seen', path: A, src: B })).status, 200);
assert.equal(got('seen|' + A), 1); assert.equal(got(`src|${A}|${B}`), 1);
assert.equal(db.kv.get('page:' + A), undefined, '「看到」不能灌到瀏覽數');
await api('view', { step: 'seen', path: A, src: B }, { 'User-Agent': 'Googlebot' }); assert.equal(got('seen|' + A), 1, '機器人不算');
await api('view', { step: 'seen', path: A, src: 'https://evil.example/?email=a@b.c' }); assert.equal(got(`src|${A}|site`), 1, '外來網址不原樣存');
assert.equal((await api('view', { step: 'ok', path: A })).status, 400, '前端不能自己報登入成功');
assert.equal((await api('view', { step: 'seen', path: '/courses/x/' })).status, 400);
for (let i = 0; i < 40; i++) await api('view', { step: 'seen', path: A, src: 'direct' }); assert.ok(got('seen|' + A) <= 31, '同一 IP 有上限');
assert.equal((await api('view', { step: 'seen', path: '/articles/not-a-paid-article/' })).status, 400, '只收付費文');
assert.ok(![...db.kv.keys()].some(k => k.startsWith('viewrate:')), '不吃瀏覽數的額度');
await api('view', { path: A, increment: true }, { 'CF-Connecting-IP': '203.0.113.10' }); assert.equal(db.kv.get('page:' + A), '1', '原本的瀏覽數照舊');

let r = await login('&from=paywall'); assert.equal(r.status, 302); assert.equal(r.headers.get('location'), A);
assert.equal(got('click|' + A), 1); assert.equal(got('ok|' + A), 1);
await login(''); assert.equal(got('click|' + A), 1, '留言區登入不算'); assert.equal(got('ok|' + A), 1);
r = await login('&from=paywall', { 'User-Agent': 'Mozilla Line/14' }); assert.match(r.headers.get('location'), /from=paywall&openExternalBrowser=1/); assert.equal(got('click|' + A), 2);
await login('&from=paywall&openExternalBrowser=1'); assert.equal(got('click|' + A), 2, 'LINE 轉出去的第二次不重複算'); assert.equal(got('ok|' + A), 2);
await mem('/member/login?from=paywall&return=' + encodeURIComponent('//evil.example/')); assert.equal(got('click|/'), 0);
for (let i = 0; i < 40; i++) await mem('/member/login?from=paywall&return=' + encodeURIComponent('/articles/content-loop-playbook/'), { 'CF-Connecting-IP': '198.51.100.7' });
assert.ok(got('click|/articles/content-loop-playbook/') < 40, '狂打登入網址有上限');
await mem('/member/login?from=paywall&return=' + encodeURIComponent('/articles/aut-walkthrough-playbook/'), { 'User-Agent': 'Googlebot', 'CF-Connecting-IP': '198.51.100.8' }); assert.equal(got('click|/articles/aut-walkthrough-playbook/'), 0);
db.down = true; r = await login('&from=paywall'); assert.equal(r.status, 302); assert.equal(r.headers.get('location'), A, '記不成也要能登入'); db.down = false;
assert.ok(!/42|讀者甲|reader@/.test(JSON.stringify([...db.h.get('member:paywall:' + day)])), '計數裡沒有個人資料');

const s = await (await api('stats-admin', { pw: 'test-only', from: '2026-12-29', to: day })).json();
assert.equal(s.paywall[A].click, 2); assert.equal(s.paywall[A].ok, 2); assert.equal(s.paywall[A].src[B], 1);
const no = await api('stats-admin', { pw: 'nope' }); assert.equal(no.status, 403); assert.equal((await no.json()).paywall, undefined, '沒密碼看不到');
console.log('paywall-funnel OK');
