// 會員區權限層測試：假 Upstash（記憶體）＋假 R2＋直接塞 session（登入流程本身由 member.test.mjs 驗）
// 用法：node tests/member-access.test.mjs
import assert from 'node:assert/strict';
import { PAID_ARTICLES, handleMembers, handleMy, validateManifest, parseMemberPath, findItem, tagMatches, sha256 } from '../cloudflare/member-access.mjs';
import { accessKey } from '../cloudflare/member.mjs';

const ORIGIN = 'https://jiangyude.com';
const SECRET = 'x'.repeat(40);
const kv = new Map();
const run = ([cmd, key, ...a]) => {
  switch (cmd.toUpperCase()) {
    case 'SET': kv.set(key, a[0]); return 'OK';
    case 'GET': return kv.has(key) ? kv.get(key) : null;
    case 'EXPIRE': return 1;
    case 'INCR': { const v = Number(kv.get(key) || 0) + 1; kv.set(key, String(v)); return v; }
    default: throw new Error('unsupported ' + cmd);
  }
};
let redisDown = false;
const fetchImpl = async (url, opt = {}) => {
  if (String(url) !== 'https://redis.test/pipeline') throw new Error('unexpected fetch ' + url);
  if (redisDown) return new Response('down', { status: 500 });
  const cmds = JSON.parse(opt.body);
  return Response.json(cmds.map(c => ({ result: run(c) })));
};

const files = new Map();
const grants = {}, links = {};
const saveGrants = () => files.set('_system/grants.json', JSON.stringify({ grants }));
const saveLinks = () => files.set('_system/links.json', JSON.stringify({ links }));
const r2 = { get: async key => files.has(key) ? { body: files.get(key), text: async () => files.get(key) } : null, head: async key => files.has(key) ? {} : null };
const manifest = {
  items: [
    { id: 'aibi-report', kind: 'doc', title: '艾筆會議報告書', prefix: 'partners/aibi/', allow: ['org:aibi'], purpose: ['計畫報告', '亂寫'], status: '已完成' },
    { id: 'aibi-boss', kind: 'notice', title: '艾筆主管才看', prefix: 'partners/aibi-boss/', allow: ['role:aibi:manager'] },
    { id: 'meihua-course', kind: 'doc', title: '美華課程', prefix: 'partners/meihua/', allow: ['org:meihua'] },
    { id: 'meihua-contract', kind: 'todo', title: '美華合約', prefix: 'contracts/meihua/', allow: ['role:meihua:manager'], loginOnly: true },
    { id: 'tang-journey', kind: 'doc', title: '湯老師陪跑', prefix: 'companion/tang/', allow: ['org:tang'], scripts: true },
    { id: 'goh-course', kind: 'doc', title: '勵馨課程資料', prefix: 'courses/goh/', allow: ['course:goh-20261106'] },
    { id: 'rec-1', kind: 'recommend', title: '推薦文章', href: '/articles/hello/', allow: ['course:goh-20261106'] },
    { id: 'bad-empty', kind: 'doc', title: '沒標籤', prefix: 'x/', allow: [] },
    { id: 'bad-prefix', kind: 'doc', title: '前綴錯', prefix: 'partners/aibi', allow: ['org:aibi'] },
  ],
};
files.set('_system/manifest.json', JSON.stringify(manifest));
files.set('members/partners/aibi/index.html', '<h1>艾筆</h1>');
files.set('members/partners/aibi/img/a.png', 'PNG');
files.set('members/partners/aibi/doc.pdf', 'PDF');
files.set('members/partners/aibi-boss/index.html', '<h1>主管</h1>');
files.set('members/partners/meihua/index.html', '<h1>美華</h1>');
files.set('members/contracts/meihua/index.html', '<h1>合約</h1>');
files.set('members/courses/goh/index.html', '<h1>勵馨</h1>');
files.set('members/companion/tang/index.html', '<h1>湯</h1>');
files.set('members/companion/tang/day1.html', '<h1>第一天</h1>');
files.set('members/companion/tang/site.js', 'x');
files.set('members/partners/aibi/evil.exe', 'x');

const env = { MEMBER_ENABLED: '1', GOOGLE_CLIENT_ID: 'c', GOOGLE_CLIENT_SECRET: 's', UPSTASH_REDIS_REST_URL: 'https://redis.test',
  UPSTASH_REDIS_REST_TOKEN: 't', CF_SITE_MODE: 'production', CF_PROD_KEYS: 'original', MEMBER_ADMIN_EMAILS: 'boss@example.com',
  MEMBERS_AREA_ENABLED: '1', ACCESS_SECRET: SECRET, MEMBER_FILES: r2 };

let n = 0;
async function person(email, tags, extra = {}) {
  const sub = 'u' + (++n), sid = 'S'.repeat(40) + String(n).padStart(3, '0');
  const ak = await accessKey(SECRET, email);
  const eh = Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('jy-member:' + email.toLowerCase()))).toString('base64url');
  kv.set('member:user:' + sub, JSON.stringify({ sub, name: email.split('@')[0], eh, ak, ...extra }));
  kv.set('member:sess:' + sid, sub);
  if (tags) { grants[ak] = { label: email.split('@')[0], tags, masked: email[0] + '***@' + email.split('@')[1], revoked: false }; saveGrants(); }
  return { cookie: '__Host-jy_sess=' + sid, ak };
}
const get = (path, { cookie = '', e = env, method = 'GET', ip = '1.1.1.1' } = {}) => {
  const h = new Headers({ 'CF-Connecting-IP': ip }); if (cookie) h.set('Cookie', cookie);
  const req = new Request(ORIGIN + path, { method, headers: h });
  const ctx = { request: req, env: e };
  return path.startsWith('/member/my') ? handleMy(ctx, { fetch: fetchImpl }) : handleMembers(ctx, { fetch: fetchImpl });
};
let pass = 0; const t = async (name, fn) => { await fn(); pass++; console.log('  ✅', name); };

const aibi = await person('Alice@Aibi.com', ['org:aibi']);
const aibiBoss = await person('boss2@aibi.com', ['org:aibi', 'role:aibi:manager']);
const meihua = await person('m@meihua.tw', ['org:meihua']);
const meihuaBoss = await person('mb@meihua.tw', ['org:meihua', 'role:meihua:manager']);
const student = await person('s@gmail.com', ['course:goh-20261106']);
const tang = await person('t@gmail.com', ['org:tang']);
const nobody = await person('n@gmail.com', null);
const admin = await person('boss@example.com', null);
const oldSession = await person('old@aibi.com', ['org:aibi'], { ak: undefined });
kv.set('member:user:u' + n, JSON.stringify({ sub: 'u' + n, name: 'old' })); // 舊 session 沒有 ak

console.log('會員區權限測試');
await t('manifest：空標籤、前綴沒有 / 結尾、亂寫的用途都被丟掉', async () => {
  const { items, errors } = validateManifest(manifest);
  assert.deepEqual(items.map(i => i.id), ['aibi-report', 'aibi-boss', 'meihua-course', 'meihua-contract', 'tang-journey', 'goh-course', 'rec-1']);
  assert.equal(errors.length, 2);
  assert.deepEqual(items[0].purpose, ['計畫報告']);
});
await t('路徑：編碼過的點斜線、雙斜線、底線開頭、點開頭都擋', async () => {
  for (const p of ['/members/%2e%2e/x', '/members/a%2fb', '/members//x', '/members/_system/manifest.json', '/members/.env', '/members/a/../b', '/members/a\\b'])
    assert.ok(parseMemberPath(p) && parseMemberPath(p).bad || p === '/members/a/../b' && parseMemberPath(p).bad, p);
  assert.deepEqual(parseMemberPath('/members/partners/aibi/'), { rel: 'partners/aibi/' });
  assert.deepEqual(parseMemberPath('/members/companion/tang/' + encodeURIComponent('合作·湯老師：頁｜a.html')), { rel: 'companion/tang/合作·湯老師：頁｜a.html' });
  assert.ok(parseMemberPath('/members/a/%E0%A4%A').bad);
});
await t('五分鐘說明：不用登入就能看，CSP 只放行頁內那一段，會員頁登入前後都有入口', async () => {
  const { GUIDE_HASH } = await import('../cloudflare/member-guide.mjs');
  const { createHash } = await import('node:crypto');
  const go = await get('/members/guide'); assert.equal(go.status, 301); assert.equal(go.headers.get('Location'), '/members/guide/');
  const r = await get('/members/guide/'); assert.equal(r.status, 200);
  const h = await r.text(), js = [...h.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)];
  assert.equal(js.length, 1); assert.equal('sha256-' + createHash('sha256').update(js[0][1]).digest('base64'), GUIDE_HASH);
  const csp = r.headers.get('Content-Security-Policy');
  assert.ok(csp.includes(`script-src '${GUIDE_HASH}';`) && csp.includes("connect-src 'none'") && !/script-src[^;]*(unsafe|self|http)/.test(csp), csp);
  assert.ok(h.includes('href="/members/#guide"') && !/claude\.ai|data-site/.test(h));
  for (const cookie of ['', nobody.cookie, aibi.cookie, admin.cookie]) {
    const m = await (await get('/members/', { cookie })).text();
    assert.equal(m.split('href="/members/guide/"').length, 2); assert.ok(m.includes('五分鐘看懂 2027 會員制度') && m.includes('選你的身分，看走進來有什麼'));
    const k = m.indexOf('id="old-courses"'); if (k > 0) assert.ok(m.indexOf('href="/members/guide/"') < k);
  }
});
await t('前綴比對以資料夾為界：aibi 不會吃到 aibi-boss', async () => {
  const { items } = validateManifest(manifest);
  assert.equal(findItem(items, 'partners/aibi-boss/index.html').id, 'aibi-boss');
  assert.equal(findItem(items, 'partners/aibi/index.html').id, 'aibi-report');
});
await t('主管標籤只管自己組織', async () => {
  assert.ok(tagMatches(['role:aibi:manager'], ['org:aibi']));
  assert.ok(!tagMatches(['role:aibi:manager'], ['org:meihua']));
  assert.ok(!tagMatches(['role:aibi:manager'], ['role:meihua:manager']));
});
await t('沒登入：首頁給公開預覽（示意畫面＋Google 登入）、私密 HTML 給登入頁、圖片 PDF 回 401', async () => {
  const r = await get('/members/'); assert.equal(r.status, 200);
  const pub = await r.text();
  assert.match(pub, /使用 Google 登入/); assert.match(pub, /示意畫面｜數字與文章都是示意/); assert.match(pub, /class="nav-member"[^>]*><span class="g"><svg/);
  // 會員頁只准跑「複製私訊範本」那一段：CSP 用雜湊放行，內容跟雜湊要對得上，仍不准連線
  const { COPY_JS, COPY_HASH } = await import('../cloudflare/member-access.mjs');
  const { createHash } = await import('node:crypto');
  assert.equal('sha256-' + createHash('sha256').update(COPY_JS).digest('base64'), COPY_HASH);
  assert.equal(pub.split('<script').length, 2); assert.ok(pub.includes(`<script>${COPY_JS}</script>`));
  const csp = r.headers.get('Content-Security-Policy');
  assert.ok(csp.includes(`script-src '${COPY_HASH}';`) && csp.includes("connect-src 'none'") && !/script-src[^;]*(unsafe|self|http)/.test(csp), csp);
  assert.ok(!/艾筆|勵馨|meihua|aibi/.test(pub), '公開預覽不露任何私密項目');
  const sub = await get('/members/partners/aibi/'); assert.match(await sub.text(), /這頁要先登入/);
  assert.equal((await get('/members/partners/aibi/')).status, 401);
  assert.equal((await get('/members/partners/aibi/img/a.png')).status, 401);
  assert.equal((await get('/members/partners/aibi/doc.pdf')).status, 401);
  assert.equal((await get('/member/my')).status, 401);
});
await t('登入但沒授權：當成沒身分', async () => {
  assert.equal((await get('/members/partners/aibi/', { cookie: nobody.cookie })).status, 401);
});
await t('艾筆成員：看得到艾筆（含圖片、PDF），看不到主管頁、美華、合約', async () => {
  const r = await get('/members/partners/aibi/', { cookie: aibi.cookie });
  assert.equal(r.status, 200); assert.equal(await r.text(), '<h1>艾筆</h1>');
  assert.equal((await get('/members/partners/aibi/img/a.png', { cookie: aibi.cookie })).status, 200);
  assert.equal((await get('/members/partners/aibi/doc.pdf', { cookie: aibi.cookie })).status, 200);
  assert.equal((await get('/members/partners/aibi-boss/', { cookie: aibi.cookie })).status, 403);
  assert.equal((await get('/members/partners/meihua/', { cookie: aibi.cookie })).status, 403);
  assert.equal((await get('/members/contracts/meihua/', { cookie: aibi.cookie })).status, 403);
});
await t('不存在與沒權限一樣回 403；不在白名單的副檔名擋', async () => {
  assert.equal((await get('/members/partners/nope/', { cookie: aibi.cookie })).status, 403);
  assert.equal((await get('/members/partners/aibi/missing.html', { cookie: aibi.cookie })).status, 403);
  assert.equal((await get('/members/partners/aibi/evil.exe', { cookie: aibi.cookie })).status, 403);
  assert.equal((await get('/members/_system/manifest.json', { cookie: admin.cookie })).status, 403);
});
await t('艾筆主管：看得到主管頁；美華主管看得到合約', async () => {
  assert.equal((await get('/members/partners/aibi-boss/', { cookie: aibiBoss.cookie })).status, 200);
  assert.equal((await get('/members/contracts/meihua/', { cookie: meihuaBoss.cookie })).status, 200);
  assert.equal((await get('/members/contracts/meihua/', { cookie: meihua.cookie })).status, 403);
});
await t('學員：看得到課程與推薦，看不到夥伴頁', async () => {
  assert.equal((await get('/members/courses/goh/', { cookie: student.cookie })).status, 200);
  const my = await (await get('/member/my', { cookie: student.cookie })).json();
  assert.deepEqual(my.items.doc.map(x => x.id), ['goh-course']);
  assert.deepEqual(my.items.recommend.map(x => x.href), ['/articles/hello/']);
  assert.equal(my.items.notice.length + my.items.todo.length, 0);
  assert.ok(!JSON.stringify(my).includes('s@gmail.com'));
});
await t('管理員首頁三大區，?as 模擬學員與夥伴；非管理員帶 ?as 沒用', async () => {
  const home = await (await get('/members/', { cookie: admin.cookie })).text();
  assert.match(home, /1\. 學員看到的樣子[\s\S]*2\. 工作夥伴看到的樣子[\s\S]*3\. 江江後台/);
  assert.match(home, /\/stats\.html/);
  const simS = await (await get('/members/?as=course:goh-20261106', { cookie: admin.cookie })).text();
  assert.match(simS, /模擬畫面[\s\S]*勵馨課程資料/);
  assert.ok(!/模擬畫面[\s\S]*艾筆會議報告書[\s\S]*3\. 江江後台/.test(simS));
  const simP = await (await get('/members/?as=org:aibi', { cookie: admin.cookie })).text();
  assert.match(simP, /模擬畫面[\s\S]*艾筆會議報告書/);
  const stu = await (await get('/members/?as=org:aibi', { cookie: student.cookie })).text();
  assert.ok(!stu.includes('艾筆') && !stu.includes('模擬畫面') && !stu.includes('stats.html'));
});
await t('管理員看全部', async () => {
  const my = await (await get('/member/my', { cookie: admin.cookie })).json();
  assert.equal(my.who.admin, true);
  assert.equal(Object.values(my.items).flat().length, 7);
  assert.equal((await get('/members/contracts/meihua/', { cookie: admin.cookie })).status, 200);
});
await t('舊 session 沒有 ak：沒有授權（要重新登入）', async () => {
  assert.equal((await get('/members/partners/aibi/', { cookie: oldSession.cookie })).status, 401);
});
await t('撤銷授權：下一次請求就擋', async () => {
  grants[aibi.ak].revoked = true; saveGrants();
  assert.equal((await get('/members/partners/aibi/', { cookie: aibi.cookie })).status, 401);
  grants[aibi.ak].revoked = false; saveGrants();
});
await t('安全標頭：no-store、Vary、noindex、no-referrer、HTML 嚴格 CSP 禁腳本與連線', async () => {
  const r = await get('/members/partners/aibi/', { cookie: aibi.cookie });
  assert.equal(r.headers.get('Cache-Control'), 'private, no-store');
  assert.equal(r.headers.get('Vary'), 'Cookie');
  assert.equal(r.headers.get('X-Robots-Tag'), 'noindex, nofollow');
  assert.equal(r.headers.get('Referrer-Policy'), 'no-referrer');
  assert.match(r.headers.get('Content-Security-Policy'), /script-src 'none'.*connect-src 'none'/);
  const my = await get('/member/my', { cookie: aibi.cookie });
  assert.equal(my.headers.get('Cache-Control'), 'private, no-store');
});

// 專屬連結
const token = 'T'.repeat(43);
const lh = await sha256(token);
links[lh] = { label: '美華窗口', items: ['meihua-course', 'meihua-contract'], exp: Date.now() + 86400e3, revoked: false }; saveLinks();
let linkCookie = '';
await t('專屬連結：轉址洗掉 k、發 __Host- cookie（Path=/）', async () => {
  const r = await get('/members/partners/meihua/?k=' + token);
  assert.equal(r.status, 302); assert.equal(r.headers.get('Location'), '/members/partners/meihua/');
  const sc = r.headers.get('Set-Cookie');
  assert.match(sc, /^__Host-jy_link=[A-Za-z0-9_-]{43}; Path=\/; HttpOnly; Secure; SameSite=Lax; Max-Age=\d+$/);
  linkCookie = sc.split(';')[0];
});
await t('專屬連結：只看連結列的項目；合約（loginOnly）進不來', async () => {
  assert.equal((await get('/members/partners/meihua/', { cookie: linkCookie })).status, 200);
  assert.equal((await get('/members/contracts/meihua/', { cookie: linkCookie })).status, 403);
  assert.equal((await get('/members/partners/aibi/', { cookie: linkCookie })).status, 403);
  const my = await (await get('/member/my', { cookie: linkCookie })).json();
  assert.equal(my.who.viaLink, true);
  assert.deepEqual(Object.values(my.items).flat().map(x => x.id), ['meihua-course']);
});
await t('登入（沒權限）＋連結：合約仍然進不來', async () => {
  assert.equal((await get('/members/contracts/meihua/', { cookie: nobody.cookie + '; ' + linkCookie })).status, 403);
});
await t('錯的 k：只洗掉、不發 cookie', async () => {
  const r = await get('/members/partners/meihua/?k=' + 'W'.repeat(43));
  assert.equal(r.status, 302); assert.equal(r.headers.get('Set-Cookie'), null);
});
await t('連結撤銷、過期：下一次請求就擋', async () => {
  links[lh].revoked = true; saveLinks();
  assert.equal((await get('/members/partners/meihua/', { cookie: linkCookie })).status, 401);
  links[lh].revoked = false; links[lh].exp = Date.now() - 1; saveLinks();
  assert.equal((await get('/members/partners/meihua/', { cookie: linkCookie })).status, 401);
});
await t('猜 k 太多次：429', async () => {
  let last;
  for (let i = 0; i < 31; i++) last = await get('/members/?k=' + 'Z'.repeat(43), { ip: '9.9.9.9' });
  assert.equal(last.status, 429);
});
await t('預設全擋：少開關、少密鑰、密鑰太短、少 R2、會員登入關閉，整區都不開', async () => {
  for (const patch of [{ MEMBERS_AREA_ENABLED: '0' }, { MEMBERS_AREA_ENABLED: undefined }, { ACCESS_SECRET: undefined }, { ACCESS_SECRET: 'short' },
    { MEMBER_FILES: undefined }, { MEMBER_ENABLED: '0' }]) {
    const e = { ...env, ...patch };
    assert.equal((await get('/members/partners/aibi/', { cookie: admin.cookie, e })).status, 503);
    assert.equal((await get('/member/my', { cookie: admin.cookie, e })).status, 503);
  }
});
await t('Redis 壞掉：回 503，不放行', async () => {
  redisDown = true;
  assert.equal((await get('/members/partners/aibi/', { cookie: aibi.cookie })).status, 503);
  redisDown = false;
});
await t('授權表用 __proto__ 之類的鍵也不會被當成授權', async () => {
  const fake = await person('p@x.com', null, { ak: '__proto__' });
  assert.equal((await get('/members/partners/aibi/', { cookie: fake.cookie })).status, 401);
});
await t('scripts 項目：同站腳本可跑但只能連本站；沒標的照樣禁腳本', async () => {
  const r = await get('/members/companion/tang/', { cookie: tang.cookie });
  assert.equal(r.status, 200);
  assert.match(r.headers.get('Content-Security-Policy'), /script-src https:\/\/jiangyude\.com\/members\/companion\/tang\/ 'unsafe-inline'; connect-src https:\/\/jiangyude\.com\/members\/companion\/tang\/; frame-src https:\/\/www\.youtube\.com[^;]*; form-action 'none'/);
  files.set('members/partners/aibi/x.js', 'x');
  assert.equal((await get('/members/partners/aibi/x.js', { cookie: aibi.cookie })).status, 403);
  const js = await get('/members/companion/tang/site.js', { cookie: tang.cookie });
  assert.equal(js.status, 200); assert.match(js.headers.get('Content-Type'), /javascript/);
  assert.match((await get('/members/partners/aibi/', { cookie: aibi.cookie })).headers.get('Content-Security-Policy'), /script-src 'none'/);
});
await t('省略 .html 的網址：有檔就給，沒權限照擋', async () => {
  const r = await get('/members/companion/tang/day1', { cookie: tang.cookie });
  assert.equal(r.status, 200); assert.equal(await r.text(), '<h1>第一天</h1>');
  assert.equal((await get('/members/companion/tang/day1', { cookie: aibi.cookie })).status, 302);
  assert.equal((await get('/members/companion/tang/day1/', { cookie: aibi.cookie })).status, 403);
});
await t('只收 GET、HEAD', async () => {
  assert.equal((await get('/members/partners/aibi/', { cookie: aibi.cookie, method: 'POST' })).status, 405);
  const h = await get('/members/partners/aibi/', { cookie: aibi.cookie, method: 'HEAD' });
  assert.equal(h.status, 200);
});
await t('資料夾網址沒斜線：補斜線轉址', async () => {
  const r = await get('/members/partners/aibi', { cookie: aibi.cookie });
  assert.equal(r.status, 302); assert.equal(r.headers.get('Location'), '/members/partners/aibi/');
});
// 舊學員購課紀錄（2026-12-19）
const buyer = await person('Buyer@Gmail.com', null);
const legacy = { buyers: {
  [buyer.ak]: { courses: [{ t: '隱性知識提煉基礎班（2/21 場）', d: '2026-02-21' }, { t: '<script>x</script>', d: 'bad-date' }, { d: '2026-01-01' }] },
} };
await t('舊學員：登入 Email 對上就列出「你上過的課」，課名跳脫、壞日期不顯示、缺課名略過', async () => {
  files.set('_system/legacy.json', JSON.stringify(legacy));
  const h = await (await get('/members/', { cookie: buyer.cookie })).text();
  assert.ok(h.includes('你上過的課'));
  assert.ok(h.includes('隱性知識提煉基礎班（2/21 場）'));
  assert.ok(h.includes('2026 年 2 月'));
  assert.ok(h.includes('&lt;script&gt;') && !h.includes('<script>x'));
  assert.ok(!h.includes('bad-date'));
});
await t('舊學員：對不上的人看到「私訊官方 LINE 補綁定」提示，沒有別人的課', async () => {
  const h = await (await get('/members/', { cookie: nobody.cookie })).text();
  assert.ok(h.includes('以前上過江江的課？先把紀錄接回來') && h.includes('line.me/R/ti/p/@713kczfc'));
  assert.ok(!h.includes('隱性知識提煉基礎班'));
});
await t('舊學員：舊 session 沒有 ak、紀錄檔壞掉，第二區照樣出現，改中性寫法、不出錯', async () => {
  const neutral = h => {
    const sec = h.slice(h.indexOf('id="old-courses"'), h.indexOf('id="guide"'));
    assert.ok(h.includes('id="old-courses"') && sec.includes('現在讀不到你的上課紀錄') && sec.includes('>重新登入一次</a>；還是沒看到就私訊我'));
    assert.ok(sec.includes('line.me/R/ti/p/@713kczfc') && sec.includes('data-copy') && !sec.includes('你上過的課都在上面') && !h.includes('你上過的課 <span'));
  };
  let h = await (await get('/members/', { cookie: oldSession.cookie })).text();
  neutral(h);
  assert.ok(h.includes('以前上過江江的課？先把紀錄接回來'));
  files.set('_system/legacy.json', '{壞掉');
  const r = await get('/members/', { cookie: buyer.cookie });
  assert.equal(r.status, 200);
  h = await r.text();
  neutral(h);
  assert.ok(h.includes('以前上過江江的課？先把紀錄接回來'));
  // 有自己內容（付費會員）又讀不到紀錄：先看自己的，再看到短版標題加中性寫法，常見問題照樣收合
  const p = await person('unreadable-paid@example.com', ['role:member:p3000']);
  h = await (await get('/members/', { cookie: p.cookie })).text();
  neutral(h);
  assert.ok(h.includes('你以前上過的課，都接上了嗎？') && h.indexOf('付費會員的內容</h2>') < h.indexOf('id="old-courses"') && !h.includes('<details class="fold" open>'));
  files.set('_system/legacy.json', JSON.stringify({ buyers: { ['__proto__']: { courses: [{ t: 'x', d: '2026-01-01' }] } } }));
  h = await (await get('/members/', { cookie: nobody.cookie })).text();
  assert.ok(h.includes('以前上過江江的課？先把紀錄接回來'));
  files.delete('_system/legacy.json');
});
await t('舊學員：換了 Email 的人靠手動綁定看到買課 Email 的課，加上自己的課；壞的來源鍵略過', async () => {
  const login = await person('newlogin@gmail.com', null);
  const own2 = { courses: [{ t: 'PDF 翻譯轉檔系統', d: '2026-05-01' }] };
  files.set('_system/legacy.json', JSON.stringify({ ...legacy, buyers: { ...legacy.buyers, [login.ak]: own2 }, binds: { [login.ak]: { froms: [buyer.ak, '__proto__', 'x'] } } }));
  const h = await (await get('/members/', { cookie: login.cookie })).text();
  assert.ok(h.includes('隱性知識提煉基礎班（2/21 場）') && h.includes('PDF 翻譯轉檔系統'));
  assert.ok(h.indexOf('隱性知識提煉') < h.indexOf('PDF 翻譯'));
  const h2 = await (await get('/members/', { cookie: buyer.cookie })).text();
  assert.ok(!h2.includes('PDF 翻譯轉檔系統'));
  files.delete('_system/legacy.json');
});
await t('舊學員：管理員後台看得到筆數，讀檔壞掉顯示讀取失敗', async () => {
  files.set('_system/legacy.json', JSON.stringify(legacy));
  assert.ok((await (await get('/members/', { cookie: admin.cookie })).text()).includes('1 個買課 Email、0 筆手動綁定'));
  files.set('_system/legacy.json', '{壞掉');
  assert.ok((await (await get('/members/', { cookie: admin.cookie })).text()).includes('讀取失敗'));
  files.delete('_system/legacy.json');
});
await t('舊學員：購課紀錄不開任何私密項目（不是授權）', async () => {
  files.set('_system/legacy.json', JSON.stringify(legacy));
  const r = await get('/members/courses/goh/', { cookie: buyer.cookie });
  assert.equal(r.status, (await get('/members/courses/goh/', { cookie: nobody.cookie })).status);
  assert.notEqual(r.status, 200);
  files.delete('_system/legacy.json');
});
await t('正在進行：陪跑中的陪跑網站排在會員首頁第一區塊，進度與下一步照 manifest 顯示', async () => {
  const m2 = { items: manifest.items.map(it => it.id === 'tang-journey' ? { ...it, status: '陪跑中', progress: { done: 3, total: 8, next: '12/23 第 4 次會議' } } : it) };
  files.set('_system/manifest.json', JSON.stringify(m2));
  const h = await (await get('/members/', { cookie: tang.cookie })).text();
  assert.ok(h.includes('你正在進行的') && h.includes('進入我的陪跑網站') && h.includes('第 3 次，共 8 次') && h.includes('12/23 第 4 次會議'));
  assert.ok(h.indexOf('你正在進行的') < h.indexOf('給你的資料'));
  assert.ok(h.indexOf('你正在進行的') < h.indexOf('我的資料'));
  assert.ok(h.indexOf('已經完成的課程與服務') > h.indexOf('你正在進行的') && !h.split('已經完成的課程與服務')[1].includes('進入我的陪跑網站'));
  const other = await (await get('/members/', { cookie: aibi.cookie })).text();
  assert.ok(!other.includes('湯老師陪跑') && !other.includes('你正在進行的'));
  files.set('_system/manifest.json', JSON.stringify(manifest));
});
await t('正在進行：進度格式錯就不顯示數字，項目本身照留；沒標進行中不上第一區塊', async () => {
  const { items, errors } = validateManifest({ items: [
    { id: 'p1', kind: 'doc', title: 'A', prefix: 'companion/a/', allow: ['org:alpha'], status: '陪跑中', progress: { done: 9, total: 3 } },
    { id: 'p2', kind: 'doc', title: 'B', prefix: 'companion/b/', allow: ['org:beta'], progress: { done: '1', total: 2, next: 5 } },
  ] });
  assert.equal(errors.length, 0); assert.equal(items.length, 2);
  assert.equal(items[0].progress, null); assert.equal(items[1].progress, null);
  const h = await (await get('/members/', { cookie: tang.cookie })).text();
  assert.ok(!h.includes('你正在進行的'));
});
await t('正在進行：管理員模擬某個陪跑客戶時，也看得到他的第一區塊', async () => {
  const m2 = { items: manifest.items.map(it => it.id === 'tang-journey' ? { ...it, status: '陪跑中' } : it) };
  files.set('_system/manifest.json', JSON.stringify(m2));
  const h = await (await get('/members/?as=org%3Atang', { cookie: admin.cookie })).text();
  assert.ok(h.includes('你正在進行的') && h.includes('進入我的陪跑網站'));
  files.set('_system/manifest.json', JSON.stringify(manifest));
});
await t('會員頁五區順序：免費會員與訪客 Hero 後直接接五區；有身分或上過課的人先看自己的', async () => {
  const { cookie: freeC } = await person('guide-free@example.com');
  const free = await (await get('/members/', { cookie: freeC })).text();
  assert.ok(free.includes('你現在是免費會員'));
  assert.ok(free.includes('歡迎回來') && free.includes('改暱稱與頭像') && free.includes('以前上過江江的課？先把紀錄接回來') && !free.includes('你以前上過的課，都接上了嗎？'));
  const { cookie: paidC } = await person('guide-paid@example.com', ['role:member:p3000']);
  const paid = await (await get('/members/', { cookie: paidC })).text();
  assert.ok(paid.includes('你是付費會員') && paid.includes('你以前上過的課，都接上了嗎？') && !paid.includes('以前上過江江的課？先把紀錄接回來') && !paid.includes('你上過的課都在上面'));
  assert.ok(paid.indexOf('付費會員的內容') > 0 && paid.indexOf('付費會員的內容') < paid.indexOf('你以前上過的課，都接上了嗎？</h2>'));
  assert.ok(!free.includes('付費會員的內容</h2>'));
  const guest = await (await get('/members/')).text();
  assert.ok(guest.includes('以前上過江江的課？先把紀錄接回來') && guest.indexOf('使用 Google 登入') < guest.indexOf('以前上過江江的課？先把紀錄接回來') && guest.includes('每月 250 元'));
  for (const h of [free, paid, guest]) assert.equal(h.split('id="guide"').length, 2);
  for (const h of [free, paid, guest]) {
    const at = ['免費會員', '付費會員', '單買課程', '合作夥伴', '陪跑客戶'].map(k => h.indexOf(`<h3>${k}</h3>`));
    assert.ok(at[0] > 0 && at.every((v, k) => k === 0 || v > at[k - 1]));
    const wide = h.slice(h.indexOf('<table class="wide">'));
    assert.deepEqual([...wide.slice(0, wide.indexOf('</thead>')).matchAll(/<th scope="col">(.*?)<\/th>/g)].map(m => m[1].replace('<wbr>', '')), ['內容', '免費會員', '付費會員', '單買課程', '合作夥伴', '陪跑客戶']);
    const row = wide.slice(wide.indexOf('<th scope="row">免費講座回放')); // 只有付費會員與陪跑客戶有（江江 2026-12-21：合作夥伴不用回放）
    assert.deepEqual([...row.slice(0, row.indexOf('</tr>')).matchAll(/<td>(.*?)<\/td>/g)].map(m => m[1].includes('✅')), [false, true, false, false, true]);
    assert.deepEqual([...wide.matchAll(/<th scope="row">([^<]+)/g)].map(m => m[1]), ['官網文章、公開技能包', '留言、收藏、閱讀紀錄', '免費講座直播、免費 LINE 群', '免費講座回放', '進階文章', '線上讀書會', 'skill 更新', '電子報', '系列課程', '課程群', '陪跑專屬技能包', '自己的專案頁']);
    const mate = h.slice(h.indexOf('<h3>合作夥伴</h3>'), h.indexOf('<h3>陪跑客戶</h3>')); assert.ok(mate.includes('專案簡報') && !mate.includes('回放'));
    assert.ok(h.includes('部分課程會附相關的進階文章，例如剪輯課。'));
    // 陪跑客戶（最後一欄）每一列都有，專案頁那列寫陪跑頁
    const last = [...wide.slice(wide.indexOf('<tbody>'), wide.indexOf('</tbody>')).matchAll(/<td>((?:(?!<td>).)*)<\/td><\/tr>/g)].map(m => m[1]);
    assert.equal(last.length, 12);
    assert.ok(!h.includes('免費會員和付費會員差在哪') && !h.includes('五種身分的完整對照表') && !h.includes('✅ 買的那個系列'));
    assert.equal(h.split('五種會員差在哪</h2>').length, 2); // 總表只有一張，直接放在頁面上、不收合
    assert.equal(h.split('<table').length, 2);
    assert.ok(h.includes('付費會員每月 250 元，還沒開放付款，開始日期定了會公告。'));
    // 付費會員內容（江江 2026-12-21 14:07）：卡片與常見問題同一套；助教、開始日期還沒定，不能上頁面
    assert.equal(h.split('進階文章每月 4 篇、線上讀書會每月 1 場（分享這個月 AI 的機制與概念，也可以帶問題來問）。skill 更新和會員期間的免費講座回放，有更新就放。電子報每週 1 封通知（從江江這週的脆文和官網文章推薦三篇，寄到你的 Email）。先從這些開始，之後慢慢追加。').length, 3);
    assert.equal(h.split('先從這些開始，之後慢慢追加。').length, 3); assert.ok(!/讀書交流會|助教|線上問答/.test(h));
    assert.ok(!h.includes('最新技能包') && h.includes('<td>✅ 該系列</td>') && h.includes('<td>✅ 該課程</td>') && h.includes('付費會員的 skill 更新，跟系列課程附的技能包不一樣。'));
    for (const [k0, single] of [['進階文章（每月 4 篇）', false], ['線上讀書會（每月 1 場）', true], ['skill 更新', true], ['電子報（每週 1 封通知）', false], ['課程群', true]]) {
      const k = k0.replace(/（(.+?)）/, '<small style="display:block;white-space:nowrap;font-weight:400">$1</small>');
      const rw = wide.slice(wide.indexOf(`<th scope="row">${k}</th>`)); assert.ok(wide.includes(`<th scope="row">${k}</th>`), k);
      assert.deepEqual([...rw.slice(0, rw.indexOf('</tr>')).matchAll(/<td>(.*?)<\/td>/g)].map(m => m[1].includes('✅')), [false, k !== '課程群', single, false, true], k);
    }
    assert.ok(last.every(c => c.includes('✅')) && last[11] === '✅ 陪跑頁', last.join('|'));
    assert.ok(!h.includes('<span class="no">') && h.includes('<span class="sr">沒有</span>') && h.split('有打勾就是有').length === 2);
    assert.equal(h.split('左右滑可以看其他身分').length, 2);
    assert.ok(h.includes('1 月全部都有；2 月到 12 月 31 日，保留付費會員的內容，不含系列課程。') && !h.includes('另送') && h.includes('陪跑客戶打勾的是陪跑期間的權限'));
    assert.ok(h.includes('陪跑期間全部都有，含一年付費會員（從正式開課第一天起算）') && h.includes('送你 2027 年一整年的付費會員，不含系列課程。'));
    // 五區順序：Hero → 找回舊課 → 2027 總表 → 五種會員的意思 → 常見問題 → 其他區塊；各區標題直接看得到，不包在收合裡
    const order = ['class="hero"', 'id="old-courses"><h2>', 'id="guide"><h2>2027 年新的會員制度：五種會員差在哪</h2>', 'id="guide-kinds"><h2>這五種會員，分別是什麼意思</h2>', 'id="guide-faq"><h2>常見問題</h2>', '為什麼要加入會員', '你的紀錄只有你和江江看得到'].map(k => h.indexOf(k));
    assert.ok(!h.includes('會員怎麼分，各拿到什麼') && !h.includes('都算數') && !h.includes('會員機制介紹'));
    assert.ok(h.indexOf('<h3>免費會員</h3>') > order[3] && h.indexOf('<table') > order[2] && h.indexOf('<table') < order[3]);
    assert.ok(order[0] > 0 && order.every((v, k) => k === 0 || v > order[k - 1]), order.join());
    assert.equal(h.split('id="old-courses"').length, 2);
    const faq = h.slice(order[4], h.indexOf('</section>', order[4]));
    assert.equal(faq.split('<details class="fold"').length, 18); // 17 題
    assert.equal(faq.split('<details class="fold" open>').length, h === paid ? 1 : 5); // 第一組 4 題預設展開
    assert.equal(faq.split('>答案</b>').length, 18);
    assert.equal(faq.split('>怎麼做</b>').length, 11); // 10 題有怎麼做
    assert.ok(faq.includes('>舉例</b>'))
    assert.equal(faq.split('<h3 class="h4s">').length, 5); // 四組
    // 買課期限（江江 2026-12-21 定）：買的內容加一年內更新一直可看，滿一年後的新更新不含；舊課只寫看得到紀錄
    const top = h.slice(order[2], h.indexOf('<table'));
    assert.ok(top.includes('2027 年起買的課，隔年一樣看得到。') && top.indexOf('2027 年起買的課') < top.indexOf('2027 年開始'));
    assert.ok(faq.indexOf('2027 年買的課，2028 年還能看嗎？') > 0 && faq.indexOf('2027 年買的課，2028 年還能看嗎？') < faq.indexOf('課程更新要再付錢嗎？'));
    assert.ok(faq.includes('2025、2026 年的舊課，目前先看得到上課紀錄。') && faq.includes('滿一年後的小更新，付一點這門課的續訂費就能拿到，跟月費 250 是分開的') && !h.includes('整理中') && !h.includes('還在整理'));
    assert.ok(faq.indexOf('課程出了二代版，買過的人要整堂重買嗎？') > faq.indexOf('課程更新要再付錢嗎？') && faq.includes('>不想升級</b>'));
    assert.ok(faq.includes('不管你是上個月買還是前年買，算法都一樣。') && !h.includes('一年內的更新') && !h.includes('今年買的課') && faq.includes('不會自動給，也不會通知；想要小更新，再付這門課的續訂費，跟月費 250 是分開的。')); // 免費更新只限這一版
    assert.ok(!/5,000|500 元|[五七八]折/.test(h)); // 江江舉例的金額折數沒定價，不能上頁面
    // 傳送門一律帶 Portaly；第二區與每一題內文第一次提到都有可點網址，網址不換行拆開
    assert.ok(!/傳送門(?! Portaly)/.test(h));
    const url = '<span style="white-space:nowrap">（link.jiangyude.com）</span></a>';
    assert.ok(h.includes('rel="noopener">江江的傳送門 Portaly' + url));
    for (const d of faq.split('<details').slice(1).filter(d => d.includes('傳送門'))) {
      const inner = d.slice(d.indexOf('</summary>'));
      assert.ok(inner.includes('傳送門 Portaly' + url) && !d.slice(0, d.indexOf('</summary>')).includes('<a '), d.slice(0, 80));
    }
    assert.ok(h.includes('目前先看得到你上過哪些課和購買時間。') && h.includes('忘記 Email'));
    assert.ok(h.indexOf('月費 250 是每個月的新內容，不含系列課程。') > order[2] && h.indexOf('想把一個主題完整學會，買那一堂課程。') < h.indexOf('<table'));
    const buy = h.slice(h.indexOf('<h3>單買課程</h3>'), h.indexOf('<h3>合作夥伴</h3>')); // 免費更新、向下兼容只出現在這張卡
    for (const k of ['<b>一直看得到</b>', '<b>一年內免費更新</b>', '<b>這個系列的 skill 更新</b>', '<b>課程群</b>：這門課自己的課程群。', '<b>線上讀書會</b>：也可以參加', '<b>想要二代版</b>', '<b>買進階版，簡易版也能用</b>']) assert.ok(buy.includes(k) && h.split(k).length === 2, k);
    assert.ok(buy.includes('如果出了二代版，算新的課程，買過舊版的人有升級價。') && !h.includes('課程現在就能') && !h.includes('向下兼容') && h.includes('上架，價格也寫在那裡。') && h.includes('課程開賣時，會在'));
    assert.ok(/免費、付費、買課程<\/h3><details class="fold"><summary>我該選哪一種？/.test(h));
    assert.ok(h.includes('官網是<b>認 Email</b> 的') && h.includes('href="https://link.jiangyude.com"') && h.includes('href="/members/">會員專區</a>'));
    assert.ok(/class="gbtn linebtn" href="https:\/\/line\.me\/R\/ti\/p\/@713kczfc"[^>]*>私訊江江官方 LINE（@713kczfc）/.test(h));
    assert.equal(h.split('data-copy hidden').length, 2); assert.ok(h.includes('當初買課的 Email（忘了可以留空）：＿＿＿'));
    assert.ok(h.includes('只拿 Email、名字和 Google 頭像') && h.includes('你在哪個課程群組'));
    assert.ok(h.includes('有付費會員身分才看得到全文') && !h.includes('登入之後才看得到'));
  }
});
await t('會員機制介紹：只有購課紀錄、沒有標籤的人先看到自己的課；密語開通的付費會員也算付費會員', async () => {
  const b = await person('guide-buyer@example.com');
  files.set('_system/legacy.json', JSON.stringify({ buyers: { [b.ak]: { courses: [{ t: '介紹順序測試課', d: '2026-02-21' }] } } }));
  const h = await (await get('/members/', { cookie: b.cookie })).text();
  assert.ok(h.indexOf('介紹順序測試課') > 0 && h.indexOf('介紹順序測試課') < h.indexOf('你以前上過的課，都接上了嗎？</h2>'));
  assert.ok(!h.includes('以前上過江江的課？先把紀錄接回來') && !h.includes('付費會員的內容</h2>'));
  assert.ok(h.includes('你上過的課都在上面') && h.includes('data-copy hidden') && !h.includes('紀錄已經放進官網') && h.split('你以前上過的課，都接上了嗎？').length === 2);
  files.delete('_system/legacy.json');
  const p = await person('guide-pass@example.com', null, { ptags: [{ t: 'role:member:p3000', exp: Date.now() + 86400000 }] });
  const ph = await (await get('/members/', { cookie: p.cookie })).text();
  assert.ok(ph.includes('你是付費會員') && ph.includes('付費會員的內容</h2>'));
});
await t('付費文章清單：跟 functions/articles 的付費閘門一致', async () => {
  const { readdirSync, readFileSync, existsSync } = await import('node:fs');
  const root = new URL('../functions/articles/', import.meta.url);
  const gated = readdirSync(root, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name)
    .filter(d => existsSync(new URL(d + '/[[path]].js', root)) && readFileSync(new URL(d + '/[[path]].js', root), 'utf8').includes('role:member:p3000')).map(d => `/articles/${d}/`).sort();
  assert.deepEqual(PAID_ARTICLES.map(a => a[0]).sort(), gated);
});
await t('為什麼要加入會員：沒登入的介紹頁與登入後首頁都看得到免費更新、向下兼容', async () => {
  const pub = await (await get('/members/')).text();
  assert.ok(pub.includes('為什麼要加入會員') && pub.includes('買進階版，簡易版也能用') && pub.includes('免費更新'));
  const h = await (await get('/members/', { cookie: tang.cookie })).text();
  assert.ok(h.includes('為什麼要加入會員') && h.includes('Muse AI'));
});
console.log(`全部通過：${pass} 項`);
