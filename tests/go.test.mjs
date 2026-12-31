// 可追蹤短網址測試：FAKE_UPSTASH_PY=<裝了 fakeredis[lua] 的 python> node tests/go.test.mjs
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { handleGo, handleGoAdmin, isBot, inApp, refOf, withUtm } from '../cloudflare/go.mjs';
const emailHash = async m => Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('jy-member:' + m))).toString('base64url'); // 與 member.mjs 同算法
const srv = spawn(process.env.FAKE_UPSTASH_PY || 'python3', [fileURLToPath(new URL('./fake-upstash.py', import.meta.url))], { stdio: ['ignore', 'pipe', 'inherit'] });
const port = await new Promise((ok, no) => { srv.stdout.on('data', d => { const m = /PORT=(\d+)/.exec(d); if (m) ok(m[1]); }); srv.on('exit', () => no(new Error('假資料庫沒起來'))); });
const O = 'https://jiangyude.com', sid = 's'.repeat(43), sid2 = 't'.repeat(43);
const env = { MEMBER_ENABLED: '1', GOOGLE_CLIENT_ID: 'c', GOOGLE_CLIENT_SECRET: 's', MEMBER_ADMIN_EMAILS: 'admin@example.com', UPSTASH_REDIS_REST_URL: `http://127.0.0.1:${port}`, UPSTASH_REDIS_REST_TOKEN: 't', CF_SITE_MODE: 'production', CF_PROD_KEYS: 'original' };
const raw = (...c) => fetch(env.UPSTASH_REDIS_REST_URL + '/pipeline', { method: 'POST', body: JSON.stringify(c) }).then(r => r.json());
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 Version/19.0 Mobile/15E148 Safari/604.1';
let now = Date.parse('2026-12-31T06:31:00Z'), down = false, store = new Map(); // 台灣 14:31
const deps = { now: () => now, fetch: (...a) => down ? Promise.reject(new Error('down')) : fetch(...a), cache: { match: async k => store.get(k)?.clone(), put: async (k, v) => { store.set(k, v); } } };
const go = (p, h = {}, method = 'GET', cf = { country: 'TW' }) => { const request = new Request(O + p, { method, headers: { 'User-Agent': IPHONE, ...h } }); Object.defineProperty(request, 'cf', { value: cf }); return handleGo({ env, request }, deps); };
const adm = async (p, body, h = {}, host = O) => { const r = await handleGoAdmin({ env, request: new Request(host + '/admin/go/' + p, body ? { method: 'POST', body: JSON.stringify(body), headers: { Origin: host, 'X-JY-Member': '1', Cookie: '__Host-jy_sess=' + sid, ...h } } : { headers: { Cookie: '__Host-jy_sess=' + sid, ...h } }) }, deps); return { status: r.status, headers: r.headers, body: /json/.test(r.headers.get('content-type') || '') ? await r.json() : await r.text() }; };
const stats = async (q = '') => (await adm('api/stats?code=talk-1231' + q)).body;
try {
  for (const [s, sub, mail] of [[sid, 'a', 'admin@example.com'], [sid2, 'b', 'other@example.com']]) await raw(['SET', 'member:sess:' + s, sub], ['SET', 'member:user:' + sub, JSON.stringify({ sub, name: sub, eh: await emailHash(mail) })]);

  // 權限
  assert.equal((await adm('', null, { Cookie: '' })).headers.get('location'), '/member/login?return=/admin/go/');
  assert.equal((await adm('api/links', null, { Cookie: '' })).status, 401);
  assert.equal((await adm('api/links', null, { Cookie: '__Host-jy_sess=' + sid2 })).status, 403, '一般會員不能進');
  const base = { isNew: true, code: 'talk-1231', to: 'https://www.threads.com/@someone', name: '跨年講座', crowd: 40, date: '2026-12-31', utm: false };
  assert.equal((await adm('api/save', base, { Origin: 'https://evil.example' })).status, 403);
  assert.equal((await adm('api/save', base, { 'X-JY-Member': '' })).status, 403);
  // 建立
  assert.equal((await adm('api/save', base)).status, 200);
  assert.equal((await adm('api/save', base)).status, 409, '代號不能重複');
  for (const to of ['javascript:alert(1)', 'http://a.com', 'https://u:p@a.com', O + '/go/talk-1231', '//a.com', '']) assert.equal((await adm('api/save', { ...base, code: 'bad1', to })).status, 400, to);
  for (const code of ['A_b', '-a', 'a', 'x'.repeat(40), '__proto__']) assert.equal((await adm('api/save', { ...base, code })).status, 400, code);

  // 掃描：40 個人在同一個會場 Wi-Fi、一分鐘內掃，全部要算到
  const talks = await Promise.all(Array.from({ length: 40 }, () => go('/go/talk-1231/qr', { 'CF-Connecting-IP': '203.0.113.9' })));
  assert.ok(talks.every(r => r.status === 302 && r.headers.get('location') === base.to && /no-store/.test(r.headers.get('cache-control'))));
  let s = await stats(); assert.equal(s.n, 40); assert.equal(s.people, 40); assert.equal(s.qrPeople, 40);
  // 同一人再掃兩次：次數加 2，人數不變
  const ck = talks[0].headers.get('set-cookie').split(';')[0];
  for (let i = 0; i < 2; i++) { const r = await go('/go/TALK-1231/qr/', { Cookie: ck }); assert.equal(r.headers.get('set-cookie'), null); }
  s = await stats(); assert.equal(s.n, 42); assert.equal(s.people, 40);
  assert.deepEqual(s.slots, [{ d: '2026-12-31', t: '14:30', n: 42, qr: 42 }]); assert.equal(s.hours[14], 42); assert.equal(s.week[3][14], 42, '2026-12-31 是週四');
  // 機器人、HEAD、預先載入都不算次數
  for (const ua of ['facebookexternalhit/1.1;line-poker/1.0', 'Slackbot-LinkExpanding 1.0', 'Twitterbot/1.0', '']) await go('/go/talk-1231', { 'User-Agent': ua });
  await go('/go/talk-1231', {}, 'HEAD'); await go('/go/talk-1231', { 'Sec-Purpose': 'prefetch;prerender' });
  s = await stats(); assert.equal(s.n, 42); assert.equal(s.bots, 4);
  // 管道、App、來源
  await go('/go/talk-1231/line', { 'User-Agent': IPHONE + ' Line/15.0.0' }); await go('/go/talk-1231/threads', { 'User-Agent': 'Mozilla/5.0 (Linux; Android 16) Barcelona 380 Instagram', Referer: 'https://l.threads.com/?u=secret' });
  s = await stats(); assert.equal(s.channels.qr, 42); assert.equal(s.channels.line, 1); assert.equal(s.channels.threads, 1); assert.equal(s.apps.line, 1); assert.equal(s.apps.threads, 1);
  assert.equal(s.refs.threads, 1); assert.equal(s.devices.ios, 43); assert.equal(s.devices.android, 1); assert.equal(s.countries.TW, 44); assert.equal(s.qrPeople, 40); assert.equal(s.people, 42);
  // 跨日：台灣午夜換日，兩天的人數聯集不重複算
  now = Date.parse('2026-12-31T16:01:00Z'); await go('/go/talk-1231/qr', { Cookie: ck });
  s = await stats(); assert.equal(s.to, '2027-01-01'); assert.equal(s.days.at(-1).n, 1); assert.equal(s.n, 45); assert.equal(s.people, 42);
  assert.equal((await stats('&from=2027-01-01&to=2027-01-01')).n, 1); assert.ok((await adm('api/stats?code=talk-1231&from=2026-02-31&to=2026-12-31')).status === 400); assert.equal((await adm('api/stats?code=talk-1231&from=2020-01-01')).status, 400);
  // 改目的地：QR 不用換，數字延續
  const e = await adm('api/save', { ...base, isNew: false, to: 'https://example.com/a?x=1&y=%E4%B8%AD#h', utm: true }); assert.equal(e.body.link.hist[0].to, base.to); assert.equal(e.body.link.n, 45);
  assert.equal((await go('/go/talk-1231/qr', { Cookie: ck })).headers.get('location'), 'https://example.com/a?x=1&y=%E4%B8%AD&utm_source=slides&utm_medium=qr&utm_campaign=talk-1231#h');
  // 資料庫斷線：現場仍能轉走
  down = true; assert.match((await go('/go/talk-1231/qr')).headers.get('location'), /^https:\/\/example\.com/); assert.equal((await go('/go/never-seen')).status, 503); assert.equal((await adm('api/links')).status, 503); down = false;
  assert.equal((await adm('api/stats?code=talk-1231&to=bad')).status, 400);
  // 停用、不存在、網址亂打
  await adm('api/off', { code: 'talk-1231', off: true }); assert.equal((await go('/go/talk-1231/qr')).status, 410);
  down = true; assert.equal((await go('/go/talk-1231/qr')).status, 410, '斷線時停用的也不能放行'); down = false;
  await adm('api/off', { code: 'talk-1231', off: false }); assert.equal((await go('/go/talk-1231')).status, 302);
  for (const p of ['/go/nope-x', '/go/', '/go/talk-1231/evil', '/go/talk-1231/qr/x', '/go/%3Cscript%3E']) assert.equal((await go(p)).status, 404, p);
  assert.equal((await go('/go/talk-1231', {}, 'POST')).status, 405);
  // 清單；資料庫裡不留 IP、來源全址、User-Agent
  const l = (await adm('api/links')).body.links; assert.equal(l.length, 1); assert.equal(l[0].n, 47); assert.equal(l[0].days.length, 14); assert.equal(l[0].days.at(-1).d, '2027-01-01');
  const keys = (await raw(['KEYS', 'go:*']))[0].result, dump = JSON.stringify(await raw(...keys.filter(k => !k.startsWith('go:uv')).map(k => ['HGETALL', k])));
  assert.ok(!/203\.0\.113|secret|Mozilla/.test(dump + keys)); assert.ok(!dump.includes(ck.split('=')[1]));
  assert.ok((await raw(['TTL', 'go:d:talk-1231:2026-12-31']))[0].result > 0);
  // 預覽站資料隔離（含多鍵人數聯集）
  const P = 'https://x.pages.dev'; await raw(['SET', 'cf-preview-20261004:member:sess:' + sid, 'a'], ['SET', 'cf-preview-20261004:member:user:a', JSON.stringify({ sub: 'a', eh: await emailHash('admin@example.com') })]);
  assert.equal((await adm('api/links', null, {}, P)).body.links.length, 0); await adm('api/save', base, {}, P);
  for (const t of ['2026-12-30T05:00:00Z', '2026-12-31T05:00:00Z']) { now = Date.parse(t); await handleGo({ env, request: new Request(P + '/go/talk-1231', { headers: { 'User-Agent': IPHONE } }) }, deps); }
  assert.equal((await adm('api/stats?code=talk-1231', null, {}, P)).body.people, 2);
  // 小函式
  assert.equal(isBot('Mozilla/5.0 (Linux; Android 14; CUBOT KINGKONG) Chrome/130 Mobile'), false); assert.equal(isBot(IPHONE + ' Line/15.0.0'), false); assert.equal(isBot('Googlebot/2.1'), true);
  assert.equal(inApp('Mozilla/5.0 [FBAN/FBIOS;FBAV/500]'), 'fb'); assert.equal(refOf('https://evilthreads.com/', 'jiangyude.com'), 'other'); assert.equal(withUtm('https://a.com/?utm_source=x', 'c1', 'qr'), 'https://a.com/?utm_source=x&utm_medium=qr&utm_campaign=c1');
  console.log('全部通過');
} finally { srv.kill(); }
