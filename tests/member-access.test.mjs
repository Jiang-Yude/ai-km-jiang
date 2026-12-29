// 會員區權限層測試：假 Upstash（記憶體）＋假 R2＋直接塞 session（登入流程本身由 member.test.mjs 驗）
// 用法：node tests/member-access.test.mjs
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { returnPath, PAID_ARTICLES, handleMembers, handleMy, validateManifest, parseMemberPath, findItem, tagMatches, sha256 } from '../cloudflare/member-access.mjs';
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
await t('為什麼做會員制度放最前面；五分鐘說明網頁下架，舊網址轉過來；付費會員區佔位', async () => {
  const g = await get('/members/plus'); assert.equal(g.status, 301); assert.equal(g.headers.get('Location'), '/members/plus/');
  const r = await get('/members/plus/'); assert.equal(r.status, 200); const h = await r.text();
  assert.ok(h.includes('還在規劃中，現在還不能加入，也還沒有付款的地方') && !/\d+ 元|年繳|月繳/.test(h));
  for (const u of ['/members/guide', '/members/guide/']) { const o = await get(u); assert.equal(o.status, 302); assert.equal(o.headers.get('Location'), '/members/about/#why-system'); }
  for (const cookie of ['', nobody.cookie, aibi.cookie, admin.cookie]) {
    const m = await (await get('/members/', { cookie })).text();
    assert.ok(!m.includes('/members/guide') && !m.includes('五分鐘看懂'));
    const w = m.indexOf('id="why-system"');
    if (cookie !== '') assert.ok(w < 0 && !m.includes('id="guide"') && !m.includes('id="guide-faq"') && m.includes('href="/members/about/"')); // 登入後不放整段介紹
    else assert.ok(w > 0 && w < m.indexOf('id="old-courses"') && w < m.indexOf('id="guide"') && m.includes('客製化的會員是什麼意思？') && m.includes('href="/articles/your-own-ai-learning-map/"'));
  }
});
// 會員頁最底下的預覽區是示範內容，檢查「這個人自己看到什麼」時要先切掉
const own = h => { const i = h.indexOf('<section class="sec" id="preview"'); return i < 0 ? h : h.slice(0, i); };
await t('預覽區：同一頁點頭像原地展開、舊分頁轉過來、只有示範資料、不讀會員與專案檔', async () => {
  const keys = { free: ['免費會員', '你現在是免費會員'], course: ['系列課程會員', '你上過的課'], paid: ['付費訂閱會員', '付費會員群'], partner: ['合作夥伴', '正在談的'], coach: ['企業陪跑', '四次安排'] };
  for (const [u, to] of [['preview', 'preview'], ['preview/', 'preview'], ['preview/?as=coach', 'pv-coach'], ['preview/coach-site/', 'pv-coach-site'], ['preview/partner-site/', 'pv-partner-site'], ['preview/?as=__proto__', 'preview'], ['preview/?as=admin', 'preview']]) {
    const r = await get('/members/' + u); assert.equal(r.status, 302, u); assert.equal(r.headers.get('Location'), '/members/#' + to, u);
  }
  const reads = []; const e = { ...env, MEMBER_FILES: { get: async x => { reads.push(x); return r2.get(x); }, head: r2.head } };
  await get('/members/', { e }); const before = reads.length; assert.ok(!reads.some(x => /demo/.test(x)), String(before));
  let same = '';
  for (const cookie of ['', nobody.cookie, aibi.cookie, admin.cookie]) {
    const all = await (await get('/members/', { cookie })).text(), i = all.indexOf('<section class="sec" id="preview"'), h = all.slice(i, all.indexOf('</section><', all.lastIndexOf('href="#preview">收起來')));
    assert.ok(i > 0 && all.split('id="preview"').length === 2 && !own(all).includes('class="pvx"')); // 登入前後都放最底下、只出現一次
    if (same) assert.equal(h, same); same = h; // 誰來看都一樣，沒有混進登入者的資料
    for (const [k, [name, want]] of Object.entries(keys)) {
      assert.ok(h.includes(`<a href="#pv-${k}">`) && h.includes(`<b>${name}</b></a>`), k);
      const p = h.slice(h.indexOf(`<div class="pvx" id="pv-${k}">`)), one = p.slice(0, p.indexOf('<div class="pvx"', 9) > 0 ? p.indexOf('<div class="pvx"', 9) : undefined);
      assert.ok(one.includes(want) && one.includes(k === 'partner' ? '真實合作夥伴' : '模擬角色') && one.includes('href="#preview">收起來'), k);
      if (k === 'coach') assert.ok(one.includes('href="#pv-coach-site"') && one.includes('id="pv-coach-site"') && one.includes('李承翰') && one.includes('陪跑建好的流程'));
      if (k === 'partner') assert.ok(one.includes('href="#pv-partner-site"') && one.includes('id="pv-partner-site"') && one.includes('合作夥伴看得到什麼') && one.includes('✅ 專案頁') && !one.includes('推薦你看的文章') && !one.includes('我的紀錄</h2>')); // 真人不編閱讀紀錄
    }
    assert.ok(!/艾筆|美華|湯老師|勵馨|福研|companion\/demo|partners\/demo|courses\/demo|members\/preview|example\.com|undefined|null|\d元|NT\$|最高權限|<h1/.test(h));
    for (const [, src] of h.matchAll(/<img[^>]*src="(\/images\/[^"]+)"/g)) assert.ok(existsSync(new URL('..' + src, import.meta.url)), src);
    for (const [, id] of h.matchAll(/href="#([^"]+)"/g)) assert.ok(h.includes(`id="${id}"`), '#' + id);
    const ids = [...all.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]); assert.equal(new Set(ids).size, ids.length); // id 不重複
  }
  for (const p of ['/members/companion/demo/', '/members/partners/demo/']) assert.notEqual((await get(p)).status, 200);
});
await t('前綴比對以資料夾為界：aibi 不會吃到 aibi-boss', async () => {
  const { items } = validateManifest(manifest);
  assert.equal(findItem(items, 'partners/aibi-boss/index.html').id, 'aibi-boss');
  assert.equal(findItem(items, 'partners/aibi/index.html').id, 'aibi-report');
});
await t('主管標籤只管自己組織', async () => {
  assert.ok(tagMatches(['role:aibi:manager'], ['org:aibi']));
  assert.ok(!tagMatches(['role:aibi:manager'], ['org:meihua']));
  assert.ok(!tagMatches(['role:member:manager'], ['role:member:p3000']));
  assert.ok(tagMatches(['role:member:manager', 'role:member:p3000'], ['role:member:p3000']));
  assert.ok(!tagMatches(['role:aibi:manager'], ['role:meihua:manager']));
});
await t('沒登入：首頁給公開預覽（示意畫面＋Google 登入）、私密 HTML 給登入頁、圖片 PDF 回 401', async () => {
  const r = await get('/members/'); assert.equal(r.status, 200);
  const pub = await r.text();
  assert.match(pub, /使用 Google 登入/); assert.match(pub, /示意畫面｜數字與文章都是示意/); assert.match(pub, /class="nav-member"[^>]*><!--jy-nav--><span class="g"><svg.*?會員登入/s);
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
  assert.equal((await get('/members/partners/aibi/', { cookie: nobody.cookie })).status, 403);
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
await t('右上角會員鈕：沒登入寫會員登入，登入後換成暱稱與已登入，暱稱有跳脫', async () => {
  const nav = h => /<nav class="top">.*?<\/nav>/s.exec(h)[0];
  const out = nav(await (await get('/members/')).text()); assert.ok(out.includes('會員登入') && !out.includes('已登入'));
  const c = await person('nav@example.com', null, { nick: '江江<b>' }), on = nav(await (await get('/members/', { cookie: c.cookie })).text());
  assert.ok(on.includes('nav-member jy-in') && on.includes('江江&lt;b&gt;') && on.includes('已登入') && !on.includes('會員登入') && !on.includes('江江<b>'));
  for (const p of ['/members/about/', '/members/plus/']) assert.ok(nav(await (await get(p, { cookie: c.cookie })).text()).includes('已登入'), p);
  const js = readFileSync(new URL('../member-nav.js', import.meta.url), 'utf8'); // 兩份文字要一致
  assert.ok(js.includes("out: '會員登入', on: '已登入'")); assert.match(readFileSync(new URL('../mika-chat-widget.js', import.meta.url), 'utf8'), /member-nav\.js/);
});
await t('管理員首頁跟一般人同版型、多最高管理者專區，?as 模擬學員與夥伴；非管理員帶 ?as 沒用', async () => {
  const home = own(await (await get('/members/', { cookie: admin.cookie })).text());
  const heads = h => [...h.matchAll(/<section class="sec blk b-(\w+)">/g)].map(m => m[1]);
  assert.deepEqual(heads(home), ['top', 'manager', 'coach', 'partner', 'course', 'paid', 'free']);
  assert.ok(home.includes('<b>最高權限</b>') && home.includes('歡迎你回來，') && home.includes('>改暱稱與頭像</a>') && home.includes('>登出</a>') && home.includes('<title>會員專區</title>'));
  // 每種身分只看到自己的區塊，江江與管理者那兩塊不外流
  const see = async (...tags) => heads(own(await (await get('/members/', { cookie: (await person('blk' + n + '@example.com', tags.length ? tags : null)).cookie })).text()));
  assert.deepEqual(await see(), ['free']);
  assert.deepEqual(await see('role:member:p3000'), ['paid', 'free']);
  assert.deepEqual(await see('role:member:manager'), ['manager', 'free']);
  assert.deepEqual(await see('role:aibi:manager'), ['partner', 'free']);
  assert.deepEqual(await see('org:tang'), ['coach', 'free']);
  assert.deepEqual(await see('org:nothing'), ['partner', 'free']);
  assert.deepEqual(await see('role:nothing:staff'), ['partner', 'free']);
  assert.deepEqual(await see('role:member:p3000', 'org:aibi', 'org:tang', 'course:goh-20261106'), ['coach', 'partner', 'course', 'paid', 'free']);
  for (const c of [nobody, aibi, student, tang]) { const h = own(await (await get('/members/?reader=u1&as=org:aibi', { cookie: c.cookie })).text()); assert.ok(!/最高|blk b-top|blk b-manager|讀者閱讀紀錄|\/members\/inbox\//.test(h)); }
  assert.match(home, /\/stats\.html/);
  const simS = await (await get('/members/?as=course:goh-20261106', { cookie: admin.cookie })).text();
  assert.match(simS, /模擬畫面[\s\S]*勵馨課程資料/);
  assert.ok(!/模擬畫面[\s\S]*艾筆會議報告書[\s\S]*看合作夥伴、陪跑客戶登入後的樣子/.test(simS));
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
  assert.equal((await get('/members/partners/aibi/', { cookie: oldSession.cookie })).status, 403);
});
await t('後台開的權限可以有到期日：到期前看得到、寫明日期，到期或日期壞掉就擋；沒寫維持沒有期限', async () => {
  const ok = async () => (await get('/members/partners/aibi/', { cookie: aibi.cookie })).status;
  grants[aibi.ak].until = '2099-01-05T23:59:59+08:00'; saveGrants();
  assert.equal(await ok(), 200);
  assert.ok((await (await get('/members/', { cookie: aibi.cookie })).text()).includes('2099 年 1 月 5 日'));
  for (const bad of ['2020-01-01T23:59:59+08:00', '亂寫', '', null, 2099, ['2099-01-05T23:59:59+08:00'], '2099-02-31T23:59:59+08:00', '2099-13-01T23:59:59+08:00', '2099-01-05']) { grants[aibi.ak].until = bad; saveGrants(); assert.equal(await ok(), 403, String(bad)); }
  delete grants[aibi.ak].until; saveGrants();
  assert.equal(await ok(), 200);
});
await t('後台權限先到期、密語比較晚：到期日寫比較晚的那個', async () => {
  const late = Date.UTC(2099, 5, 1), p = await person('grant-late@example.com', ['role:member:p3000'], { ptags: [{ t: 'role:member:p3000', exp: late }] });
  grants[p.ak].until = '2099-01-05T23:59:59+08:00'; saveGrants();
  const h = await (await get('/members/', { cookie: p.cookie })).text();
  assert.ok(h.includes('付費會員：2099 年 6 月 1 日') && !h.includes('2099 年 1 月 5 日'));
});
await t('文章列表的付費標記跟真的有上鎖的文章一致，限時免費截止時間也一致', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  const rd = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
  const locked = readdirSync(new URL('../functions/articles', import.meta.url), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort();
  const marked = readdirSync(new URL('../articles', import.meta.url), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).filter(n => { try { return JSON.parse(rd(`articles/${n}/article.json`)).paid === true; } catch { return false; } }).sort();
  assert.deepEqual(marked, locked);
  assert.deepEqual(PAID_ARTICLES.map(([h]) => h.split('/')[2]).sort(), locked);
  for (const n of locked) assert.equal(JSON.parse(rd(`articles/${n}/article.json`)).free_until, (rd(`functions/articles/${n}/[[path]].js`).match(/OPEN_UNTIL = Date\.parse\('([^']+)'\)/) || [])[1], n);
});
await t('撤銷授權：下一次請求就擋', async () => {
  grants[aibi.ak].revoked = true; saveGrants();
  assert.equal((await get('/members/partners/aibi/', { cookie: aibi.cookie })).status, 403);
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
  assert.equal((await get('/members/partners/aibi/', { cookie: fake.cookie })).status, 403);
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
  const h = own(await (await get('/members/', { cookie: buyer.cookie })).text());
  assert.ok(h.includes('你上過的課'));
  assert.ok(h.includes('隱性知識提煉基礎班（2/21 場）'));
  assert.ok(h.includes('2026 年 2 月'));
  assert.ok(h.includes('&lt;script&gt;') && !h.includes('<script>x'));
  assert.ok(!h.includes('bad-date'));
});
await t('舊學員：對不上的人看到「私訊官方 LINE 補綁定」提示，沒有別人的課', async () => {
  const h = own(await (await get('/members/', { cookie: nobody.cookie })).text());
  assert.ok(h.includes('以前上過江江的課？先把紀錄接回來') && h.includes('line.me/R/ti/p/@713kczfc'));
  assert.ok(!h.includes('隱性知識提煉基礎班'));
});
await t('舊學員：舊 session 沒有 ak、紀錄檔壞掉，第二區照樣出現，改中性寫法、不出錯', async () => {
  const neutral = h => {
    const sec = h.slice(h.indexOf('id="old-courses"'), h.indexOf('</section>', h.indexOf('id="old-courses"')));
    assert.ok(h.includes('id="old-courses"') && sec.includes('現在讀不到你的上課紀錄') && sec.includes('>重新登入一次</a>；還是沒看到就私訊我'));
    assert.ok(sec.includes('line.me/R/ti/p/@713kczfc') && sec.includes('data-copy') && !sec.includes('你上過的課都在上面') && !h.includes('你上過的課 <span'));
  };
  let h = own(await (await get('/members/', { cookie: oldSession.cookie })).text());
  neutral(h);
  assert.ok(h.includes('以前上過江江的課？先把紀錄接回來'));
  files.set('_system/legacy.json', '{壞掉');
  const r = await get('/members/', { cookie: buyer.cookie });
  assert.equal(r.status, 200);
  h = own(await r.text());
  neutral(h);
  assert.ok(h.includes('以前上過江江的課？先把紀錄接回來'));
  // 有自己內容（付費會員）又讀不到紀錄：先看自己的，再看到短版標題加中性寫法，常見問題照樣收合
  const p = await person('unreadable-paid@example.com', ['role:member:p3000']);
  h = own(await (await get('/members/', { cookie: p.cookie })).text());
  neutral(h);
  assert.ok(h.includes('你以前上過的課，都接上了嗎？') && h.indexOf('付費會員專區</h2>') < h.indexOf('id="old-courses"') && !h.includes('<details class="fold" open>'));
  files.set('_system/legacy.json', JSON.stringify({ buyers: { ['__proto__']: { courses: [{ t: 'x', d: '2026-01-01' }] } } }));
  h = own(await (await get('/members/', { cookie: nobody.cookie })).text());
  assert.ok(h.includes('以前上過江江的課？先把紀錄接回來'));
  files.delete('_system/legacy.json');
});
await t('舊學員：換了 Email 的人靠手動綁定看到買課 Email 的課，加上自己的課；壞的來源鍵略過', async () => {
  const login = await person('newlogin@gmail.com', null);
  const own2 = { courses: [{ t: 'PDF 翻譯轉檔系統', d: '2026-05-01' }] };
  files.set('_system/legacy.json', JSON.stringify({ ...legacy, buyers: { ...legacy.buyers, [login.ak]: own2 }, binds: { [login.ak]: { froms: [buyer.ak, '__proto__', 'x'] } } }));
  const h = own(await (await get('/members/', { cookie: login.cookie })).text());
  assert.ok(h.includes('隱性知識提煉基礎班（2/21 場）') && h.includes('PDF 翻譯轉檔系統'));
  assert.ok(h.indexOf('隱性知識提煉') < h.indexOf('PDF 翻譯'));
  const h2 = own(await (await get('/members/', { cookie: buyer.cookie })).text());
  assert.ok(!h2.includes('PDF 翻譯轉檔系統'));
  files.delete('_system/legacy.json');
});
await t('舊學員：管理員後台看得到筆數，讀檔壞掉顯示讀取失敗', async () => {
  files.set('_system/legacy.json', JSON.stringify(legacy));
  assert.ok((own(await (await get('/members/', { cookie: admin.cookie })).text())).includes('1 個買課 Email、0 筆手動綁定'));
  files.set('_system/legacy.json', '{壞掉');
  assert.ok((own(await (await get('/members/', { cookie: admin.cookie })).text())).includes('讀取失敗'));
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
  const h = own(await (await get('/members/', { cookie: tang.cookie })).text());
  assert.ok(h.includes('<h2>你正在進行的</h2>') && h.includes('進入我的陪跑網站') && h.includes('第 3 次，共 8 次') && h.includes('12/23 第 4 次會議'));
  assert.ok(h.indexOf('你正在進行的') < h.indexOf('我的資料'));
  assert.ok(h.indexOf('陪跑專區</h2>') > h.indexOf('你正在進行的') && !h.split('陪跑專區</h2>')[1].includes('進入我的陪跑網站'));
  const other = own(await (await get('/members/', { cookie: aibi.cookie })).text());
  assert.ok(!other.includes('湯老師陪跑') && !other.includes('<h2>你正在進行的</h2>'));
  files.set('_system/manifest.json', JSON.stringify(manifest));
});
await t('正在進行：進度格式錯就不顯示數字，項目本身照留；沒標進行中不上第一區塊', async () => {
  const { items, errors } = validateManifest({ items: [
    { id: 'p1', kind: 'doc', title: 'A', prefix: 'companion/a/', allow: ['org:alpha'], status: '陪跑中', progress: { done: 9, total: 3 } },
    { id: 'p2', kind: 'doc', title: 'B', prefix: 'companion/b/', allow: ['org:beta'], progress: { done: '1', total: 2, next: 5 } },
  ] });
  assert.equal(errors.length, 0); assert.equal(items.length, 2);
  assert.equal(items[0].progress, null); assert.equal(items[1].progress, null);
  const h = own(await (await get('/members/', { cookie: tang.cookie })).text());
  assert.ok(!h.includes('<h2>你正在進行的</h2>'));
});
await t('正在進行：管理員模擬某個陪跑客戶時，也看得到他的第一區塊', async () => {
  const m2 = { items: manifest.items.map(it => it.id === 'tang-journey' ? { ...it, status: '陪跑中' } : it) };
  files.set('_system/manifest.json', JSON.stringify(m2));
  const h = await (await get('/members/?as=org%3Atang', { cookie: admin.cookie })).text();
  assert.ok(h.includes('<h2>你正在進行的</h2>') && h.includes('進入我的陪跑網站'));
  files.set('_system/manifest.json', JSON.stringify(manifest));
});
await t('會員頁五區順序：免費會員與訪客 Hero 後直接接五區；有身分或上過課的人先看自己的', async () => {
  const { cookie: freeC } = await person('guide-free@example.com');
  const free = own(await (await get('/members/', { cookie: freeC })).text());
  assert.ok(free.includes('你現在是免費會員'));
  assert.ok(free.includes('歡迎你回來，') && free.includes('改暱稱與頭像') && free.includes('href="/members/profile/#jy-logout">登出</a>') && free.includes('以前上過江江的課？先把紀錄接回來') && !free.includes('你以前上過的課，都接上了嗎？'));
  const { cookie: paidC } = await person('guide-paid@example.com', ['role:member:p3000']);
  const paid = own(await (await get('/members/', { cookie: paidC })).text());
  assert.ok(paid.includes('<b>付費會員</b>') && paid.includes('你以前上過的課，都接上了嗎？') && !paid.includes('以前上過江江的課？先把紀錄接回來') && !paid.includes('你上過的課都在上面'));
  assert.ok(paid.indexOf('付費會員專區</h2>') > 0 && paid.indexOf('付費會員專區</h2>') < paid.indexOf('你以前上過的課，都接上了嗎？</h2>'));
  assert.ok(!free.includes('付費會員專區</h2>'));
  const guest = own(await (await get('/members/')).text());
  assert.ok(guest.includes('以前上過江江的課？先把紀錄接回來') && guest.indexOf('使用 Google 登入') < guest.indexOf('以前上過江江的課？先把紀錄接回來') && guest.split('href="/members/plus/"').length === 4 && !/每個月 \d+ 元|年繳|月繳/.test(guest));
  const ar = await get('/members/about/'); assert.equal(ar.status, 200); assert.equal((await get('/members/about')).status, 301);
  const about = await ar.text();
  for (const h of [free, paid]) assert.ok(!h.includes('id="guide"') && h.includes('href="/members/about/"'));
  // 2026-12-28 登出入口：免費、付費會員首頁都有登出連結；暱稱頭像頁帶新版腳本與提示
  assert.ok(paid.includes('href="/members/profile/#jy-logout">登出</a>'));
  const prof = await (await get('/members/profile/', { cookie: paidC })).text();
  assert.ok(prof.includes('/member-comments.js?v=20261229') && prof.includes('按暱稱旁邊的「登出」'));
  for (const h of [about, guest]) assert.equal(h.split('id="guide"').length, 2);
  for (const raw of [guest]) {
    // 總表的說明浮層（2026-12-21 江江）：先驗每個虛線字都有說明，再去掉浮層比對表格本身
    const h = raw, tips = [...raw.matchAll(/<span class="tip" role="button" tabindex="0" aria-expanded="false">/g)].length;
    assert.equal(tips, 4 + 12 + 14); assert.equal(raw.split('<span class="tb').length - 1, tips); assert.ok(raw.includes('滑鼠移到有虛線的字上面，就有詳細說明。用手機的話，點一下。'));
    const table = raw.slice(raw.indexOf('<table class="wide">'), raw.indexOf('</table>'));
    const plain = table.replace(/<span class="tb(?: big)?">[\s\S]*?<\/span><\/span>(?=<\/t[hd]>)/g, '').replace(/<span class="tip"[^>]*>/g, '');
    const wide = plain + '</tbody></table>';
    assert.deepEqual([...wide.slice(0, wide.indexOf('</thead>')).matchAll(/<th scope="col">(.*?)<\/th>/g)].map(m => m[1].replace('<wbr>', '')), ['內容', '免費會員', '付費會員', '單買課程', '陪跑客戶']);
    for (const x of [about, guest]) assert.ok(!/講座整理|看錄影|電子報|每週挑三篇|每週為你挑|每兩週/.test(x)); // 江江 2026-12-21：不做電子報；2026-12-29 起講座回放的規則寫在「講座和文章怎麼看」
    assert.ok(!about.includes('id="preview"')); // 說明頁不再放一份預覽
    assert.ok(!about.includes('合作夥伴') && !guest.includes('合作夥伴') && !guest.includes('只有你和江江') && !free.includes('只有你和江江')); // 江江 2026-12-21：介紹頁不放合作夥伴，紀錄那段拿掉
    const row = wide.slice(wide.indexOf('<th scope="row">會員專屬影片')); // 只有付費會員與陪跑客戶有
    assert.deepEqual([...row.slice(0, row.indexOf('</tr>')).matchAll(/<td>(.*?)<\/td>/g)].map(m => m[1].includes('✅')), [false, true, false, true]);
    assert.deepEqual([...wide.matchAll(/<th scope="row">([^<]+)/g)].map(m => m[1]), ['官網文章、公開技能包', '留言、收藏、閱讀紀錄', '免費講座直播、免費 LINE 群', '技能包更新', '進階文章', '會員專屬影片', '線上讀書會', '付費會員群', '系列課程', '專案討論群', '客製化工作流', '自己的陪跑頁']);
    // 陪跑客戶（最後一欄）每一列都有，專案頁那列寫陪跑頁
    const last = [...wide.slice(wide.indexOf('<tbody>'), wide.indexOf('</tbody>')).matchAll(/<td>((?:(?!<td>).)*)<\/td><\/tr>/g)].map(m => m[1]);
    assert.ok(last.length === 12 && last.every(c => c.includes('✅')) && last[9] === '✅ 陪跑群' && last[11] === '✅ 陪跑頁', last.join('|'));
    assert.equal(h.split('<table').length, 2); // 總表只有一張，不收合
    for (const [k0, single] of [['進階文章（每月 4 篇）', false], ['線上讀書會（每月 1 場）', false], ['技能包更新（skill）', true], ['付費會員群（準備中）', false], ['專案討論群（準備中）', true]]) {
      const k = k0.replace(/（(.+?)）/, '<small style="display:block;white-space:nowrap;font-weight:400">$1</small>');
      const rw = wide.slice(wide.indexOf(`<th scope="row">${k}</th>`)); assert.ok(wide.includes(`<th scope="row">${k}</th>`), k);
      assert.deepEqual([...rw.slice(0, rw.indexOf('</tr>')).matchAll(/<td>(.*?)<\/td>/g)].map(m => m[1].includes('✅')), [false, k0 !== '專案討論群（準備中）', single, true], k);
    }
    assert.ok(plain.includes('<td>✅ 該系列</td>') && plain.includes('<td>✅ 該課程</td>') && plain.includes('<span class="sr">沒有</span>'));
    // 順序：Hero → 找回舊課 → 總表 → 常見問題 → 其他區塊
    const order = ['class="hero"', 'id="old-courses"', 'id="guide"><h2>2027 年新的會員制度：四種會員差在哪</h2>', 'id="guide-faq"><h2>常見問題</h2>', '為什麼要加入會員', '隱私說明</a></p>'].map(k => h.indexOf(k));
    assert.ok(order[0] > 0 && order.every((v, k) => k === 0 || v > order[k - 1]), order.join());
    assert.equal(h.split('id="old-courses"').length, 2);
    assert.ok(!h.includes('id="notes"') && !h.includes('href="#notes"') && !h.includes('id="guide-kinds"') && !h.includes('註記') && !h.includes('對照表怎麼看')); // 江江 2026-12-21：都整合到總表，滑鼠移上去就有
    const sec = k => h.slice(order[k], h.indexOf('</section>', order[k]));
    const heads = [...table.slice(0, table.indexOf('</thead>')).matchAll(/<th scope="col"><span class="tip"[^>]*>(.*?)<span class="tb big"><i><b>(.*?)<\/b>/g)].map(m => [m[1].replace('<wbr>', ''), m[2]]);
    assert.deepEqual(heads, [['免費會員', '登入就是，不用付錢。'], ['付費會員', '還在規劃中，現在還不能加入。'], ['單買課程', '買哪個系列，就拿哪個系列。'], ['陪跑客戶', '陪跑期間，付費會員的內容和系列課程都看得到。']]);
    const faq = sec(3), notes = table + faq;
    assert.ok(faq.includes('2027 年起買的課，隔年還看得到嗎？') && !sec(2).includes('class="pick"')); // 江江 2026-12-21：這句放總表上面很怪，移到常見問題
    assert.equal(faq.split('<details class="fold"').length, 10); // 9 題
    assert.ok(faq.includes('付費會員怎麼加入？在哪裡付款？') && faq.includes('現在還不能加入，也還沒有付款的地方') && !faq.includes('自動扣'));
    assert.ok(![sec(1), faq].some(x => x.includes('<details class="fold" open'))); // 全部預設收合
    // 精簡後規則一條都不能掉，而且整頁只寫一次
    for (const k of ['技能包和會員專屬影片，有更新就放。進階文章每月 4 篇、線上讀書會每月 1 場（分享這個月 AI 的機制與概念，也可以帶問題來問）。另外有付費會員群，可以在裡面聊天，內容隨時更新，每月 1 號和 16 號出一份 AI 雙週看，群裡會貼一句重點和連結，通知你回來看（準備中）。先從這些開始，之後慢慢追加。',
      '其他身分是往上加的', '只有<b>你買的那個系列</b>用的技能包。', '你拿到的是<b>平常工作用得到的技能包</b>，不用買課就有。', '第一批開放哪幾個，定了會列在這裡。', '是陪跑期間的權限',
      '用公開技能包、參加免費講座直播、加入免費 LINE 群。留言、收藏、閱讀紀錄都能用。', '不含系列課程，課程要另外買。', '到期前會提醒你，不會自動扣款。', '開放前不收錢', '費用和加入方式定了，會寫在',
      '還有這堂課的專案討論群', '部分課程會附相關的進階文章，例如剪輯課。', '買了課程，不等於加入付費會員。', '<b>買進階版，簡易版也能用</b>', '用 Muse AI，NT$1,200', '上架，價格也寫在那裡。',
      '沒有觀看期限', '會自動給你、通知你，不用再付錢', '不會自動給，也不會通知', '跟付費會員的費用是分開的', '不續訂，原本拿到的照樣可以看', '到 2028 年 2 月底前', '不用整堂重買，買過舊版的人有升級價', '不管你是上個月買還是前年買，內容重疊多少，就少付多少', '由江江判斷，改版時會公布', '不想升級，原本買的照樣可以一直看', '你只付二代版一半的價格',
      '不用另外付月費', '和你們自己的陪跑群組。', '從正式開課第一天起算', '2 月到 12 月 31 日，保留付費會員的內容，不含系列課程。', '送你 2027 年一整年的付費會員，不含系列課程。']) assert.ok(notes.includes(k) && h.split(k).length === 2, k);
    assert.ok(!/讀書交流會|助教|線上問答|最新技能包|課程群(?!組)|向下兼容|整理中|還在整理/.test(h) && !h.includes('課程現在就能'));
    const who = k => { const i = table.indexOf(`<i><b>${k}</b></i>`); assert.ok(i > 0, k); return table.slice(i, table.indexOf('</th>', i)); };
    assert.ok(!who('買哪個系列，就拿哪個系列。').includes('讀書會'));
    assert.ok(!/5,000|500 元|[五七八]折/.test(h)); // 江江舉例的金額折數沒定價，不能上頁面
    // 傳送門一律帶 Portaly；每一題內文第一次提到都有可點網址，網址不換行拆開，標題不放連結
    assert.ok(!/傳送門(?! Portaly)/.test(h));
    const url = '<span style="white-space:nowrap">（link.jiangyude.com）</span></a>';
    assert.ok(who('買哪個系列，就拿哪個系列。').includes('傳送門 Portaly' + url));
    for (const d of faq.split('<details').slice(1).filter(d => d.includes('傳送門'))) {
      assert.ok(d.slice(d.indexOf('</summary>')).includes('傳送門 Portaly' + url) && !d.slice(0, d.indexOf('</summary>')).includes('<a '), d.slice(0, 80));
    }
    // 找回舊課：外面只留兩句和 LINE 按鈕，其餘收合
    assert.ok(sec(1).indexOf('linebtn') < sec(1).indexOf('<details') && sec(1).indexOf('data-copy hidden') > sec(1).indexOf('<details') && h.split('data-copy hidden').length === 2);
    assert.ok(h.includes('官網是<b>認 Email</b> 的') && h.includes('目前先看得到你上過哪些課和購買時間') && h.includes('當初買課的 Email（忘了可以留空）：＿＿＿') && h.includes('你在哪個課程群組'));
    assert.ok(/class="gbtn linebtn" href="https:\/\/line\.me\/R\/ti\/p\/@713kczfc"[^>]*>私訊江江官方 LINE（@713kczfc）/.test(h));
    assert.ok(h.includes('只拿 Email、名字和 Google 頭像') && h.includes('有付費會員身分才看得到全文') && !h.includes('登入之後才看得到'));
  }
});
await t('講座和文章怎麼看：規則只寫在免費資源頁，會員頁留連結；限時免費的網址與截止時間跟 PAID_VIDEOS 一致', async () => {
  const { PAID_VIDEOS, endZh } = await import('../cloudflare/member-access.mjs');
  const { readFileSync } = await import('node:fs');
  const sk = readFileSync(new URL('../skills.html', import.meta.url), 'utf8');
  const k = ['id="how-to-watch"', '<b>講座當天：免費</b>', '<b>講座結束後：付費會員專屬</b>', '<b>有時候：限時免費</b>', 'id="web-tools"'].map(x => sk.indexOf(x));
  assert.ok(k[0] > 0 && k.every((v, i) => !i || v > k[i - 1]), k.join());
  const boxes = [...sk.matchAll(/<div class="hwn" data-until="([^"]+)" hidden>.*?href="([^"]+)">([^<]+)<\/a><br>看到 ([^（]+)（/g)];
  const lim = PAID_VIDEOS.filter(v => v[2]);
  assert.deepEqual(boxes.map(b => [b[2], b[3], Date.parse(b[1]), b[4]]), lim.map(([h, x, u]) => [h, x, u, endZh(u - 60e3)]));
  for (const path of ['/members/', '/members/about/']) {
    const h = await (await get(path)).text();
    assert.ok(h.includes('href="/skills#how-to-watch"') && !h.includes('<b>講座當天：免費</b>'), path);
    assert.ok(h.includes('不會，只有標「限時免費」的例外。') && h.includes('到期後會變成付費會員專屬') && h.includes('限時免費時<wbr>可看'));
  }
});
await t('快訊認身分：沒登入與免費看限時免費，付費不看；剪輯課排最前；管理者全看；更新紀錄自動產生、不含未來日期', async () => {
  const on = Date.parse('2026-12-30T12:00:00+08:00'), off = Date.parse('2027-01-06T00:00:00+08:00');
  const items = [['article', '/articles/a/', '新文章甲｜副標', '2026-12-28'], ['article', '/articles/ai-teaching-video-own-workstation/', '付費乙', '2026-12-20'], ['skill', '/skills#x', '技能丙', '2026-10-01'], ['article', '/articles/f/', '未來丁', '2027-03-01'], ['article', '/articles/o/', '太舊戊', '2026-01-01'], ['course', '/courses/c/', '課程己', '2026-12-29'], ['article', '//evil.example/', '壞網址', '2026-12-29']]
    .map(([type, url, title, date]) => ({ type, url, title, date }));
  const e = { ...env, ASSETS: { fetch: async () => new Response(JSON.stringify({ items })) } };
  const news = async (cookie, now, path = '/members/') => { const h = await (await handleMembers({ request: new Request(ORIGIN + path, { headers: { 'CF-Connecting-IP': '1.1.1.1', ...(cookie ? { Cookie: cookie } : {}) } }), env: e }, { fetch: fetchImpl, now: () => now })).text(); const i = h.indexOf('id="news"'); return path === '/members/' ? h.slice(i, h.indexOf('</section>', i)) : h; };
  const free = await person('news-free@example.com'), paid = await person('news-paid@example.com', ['role:member:p3000']), cut = await person('news-cut@example.com', ['course:ai-editing-desk']), boss = await person('boss@example.com');
  for (const c of ['', free.cookie]) { const n = await news(c, on); assert.ok(n.includes('>限時免費<') && n.includes('12/31（四）晚上 8 點') && n.includes('新文章甲') && n.includes('最近三十天更新了 2 篇') && !n.includes('>進階文章<') && !n.includes('>剪輯課<')); assert.equal(n.split('<small>').length, 4); }
  assert.ok(!(await news(free.cookie, off)).includes('>限時免費<') && (await news(free.cookie, off)).includes('1/7（四）'));
  const p = await news(paid.cookie, on); assert.ok(!p.includes('>限時免費<') && p.includes('>進階文章<'));
  const k = await news(cut.cookie, on); assert.ok(k.indexOf('>剪輯課<') > 0 && k.indexOf('>剪輯課<') < k.indexOf('>限時免費<') && !k.includes('>進階文章<'));
  const b = await news(boss.cookie, on); for (const x of ['>剪輯課<', '>限時免費<', '>進階文章<', '>接下來上課<']) assert.ok(b.includes(x), x);
  const u = await news('', on); assert.ok(!['技能丙', '未來丁', '太舊戊', '課程己', 'evil'].some(x => u.includes(x))); // 三十天外、未來、課程、站外網址都不列
  const me = async c => JSON.parse(await news(c, on, '/members/me.json')).paid;
  assert.deepEqual([await me(''), await me(free.cookie), await me(paid.cookie), await me(boss.cookie)], [false, false, true, false]);
});
await t('會員機制介紹：只有購課紀錄、沒有標籤的人先看到自己的課；密語開通的付費會員也算付費會員', async () => {
  const b = await person('guide-buyer@example.com');
  files.set('_system/legacy.json', JSON.stringify({ buyers: { [b.ak]: { courses: [{ t: '介紹順序測試課', d: '2026-02-21' }] } } }));
  const h = own(await (await get('/members/', { cookie: b.cookie })).text());
  assert.ok(h.indexOf('介紹順序測試課') > 0 && h.indexOf('介紹順序測試課') < h.indexOf('你以前上過的課，都接上了嗎？</h2>'));
  assert.ok(!h.includes('以前上過江江的課？先把紀錄接回來') && !h.includes('付費會員專區</h2>'));
  assert.ok(h.includes('上面少了哪一堂，私訊我') && h.includes('目前還不能在官網重看教材') && h.includes('data-copy hidden') && !h.includes('紀錄已經放進官網') && h.split('你以前上過的課，都接上了嗎？').length === 2);
  files.delete('_system/legacy.json');
  const p = await person('guide-pass@example.com', null, { ptags: [{ t: 'role:member:p3000', exp: Date.now() + 86400000 }] });
  const ph = own(await (await get('/members/', { cookie: p.cookie })).text());
  assert.ok(ph.includes('<b>付費會員</b>') && ph.includes('付費會員專區</h2>'));
  const at = Date.UTC(2099, 0, 4, 17); // 台灣時間 1 月 5 日凌晨
  const lim = await person('guide-until@example.com', null, { ptags: [{ t: 'role:member:p3000', exp: at }, { t: 'course:x-1', exp: at, l: '測試課<' }] });
  const lh = own(await (await get('/members/', { cookie: lim.cookie })).text());
  assert.ok(lh.includes('付費會員：2099 年 1 月 5 日 01:00 到期（台灣時間）') && lh.includes('測試課&lt;：2099') && !lh.includes('付費會員看得到的內容'));
  const both = await person('guide-both@example.com', ['role:member:p3000'], { ptags: [{ t: 'role:member:p3000', exp: at }] });
  assert.ok(!own(await (await get('/members/', { cookie: both.cookie })).text()).includes('2099 年')); // 有無期限的就不寫到期
  const fr = own(await (await get('/members/', { cookie: nobody.cookie })).text());
  assert.ok(fr.includes(`文章 ${PAID_ARTICLES.length} 篇`) && fr.includes('現在還不能加入') && fr.includes('href="/members/videos/muse-1227/"'));
  const dn = await get('/members/partners/aibi/', { cookie: nobody.cookie }), dt = await dn.text();
  assert.ok(dn.status === 403 && dt.includes('你現在登入的是') && dt.includes('換一個 Google 帳號登入') && dt.includes('return=%2Fmembers%2Fpartners%2Faibi%2F'));
  const gone = await (await get('/members/partners/nope/', { cookie: nobody.cookie })).text();
  assert.equal(gone.replaceAll('nope', 'aibi'), dt); // 存不存在看起來一樣
});
await t('付費文章清單：跟 functions/articles 的付費閘門一致', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  const root = new URL('../functions/articles/', import.meta.url);
  const gated = readdirSync(root, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name)
    .filter(d => existsSync(new URL(d + '/[[path]].js', root)) && readFileSync(new URL(d + '/[[path]].js', root), 'utf8').includes('role:member:p3000')).map(d => `/articles/${d}/`).sort();
  assert.deepEqual(PAID_ARTICLES.map(a => a[0]).sort(), gated);
});
await t('為什麼要加入會員：沒登入的介紹頁看得到免費更新、向下兼容；登入後只留說明連結', async () => {
  const pub = own(await (await get('/members/')).text());
  assert.ok(pub.includes('為什麼要加入會員') && pub.includes('買進階版，簡易版也能用') && pub.includes('免費更新'));
  const h = own(await (await get('/members/', { cookie: tang.cookie })).text());
  assert.ok(!h.includes('為什麼要加入會員') && h.includes('會員制度說明'));
});
await t('從文章點會員登入：登入按鈕帶著原本那頁；外站、會員頁自己、怪字元都不收；已登入不受影響', async () => {
  const art = '/articles/orca-learn-mechanism-not-install/', want = '/member/login?return=' + encodeURIComponent(art);
  const h = await (await get('/members/?return=' + encodeURIComponent(art))).text();
  assert.ok(h.includes(want) && !h.includes('/member/login?return=' + encodeURIComponent('/members/') + '"'));
  for (const bad of ['https://evil.example/', '//evil.example/', '/\\\\evil.example', '/members/inbox/', '/member/logout', 'javascript:alert(1)', '/a\nb', '/' + 'x'.repeat(400)])
    assert.equal(returnPath(bad), '', bad);
  assert.equal(returnPath('/search.html?q=AI'), '/search.html?q=AI');
  const xss = await (await get('/members/?return=' + encodeURIComponent('/a"><script>x</script>'))).text();
  assert.ok(!xss.includes('<script>x'));
  const inn = await (await get('/members/?return=' + encodeURIComponent(art), { cookie: tang.cookie })).text();
  assert.ok(!inn.includes(want));
});
console.log(`全部通過：${pass} 項`);
