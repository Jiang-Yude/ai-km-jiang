// 加入行事曆測試（2026-12-21）｜用法：node tests/course-calendar.test.mjs
import assert from 'node:assert/strict';
import { handleCalendar, calendarKey, validateCalendar } from '../cloudflare/course-calendar.mjs';
import { checkCourses, loadSite } from '../scripts/check-course-calendar.mjs';

const win = loadSite(), A = win.AddToCalendar;
const plain = x => JSON.parse(JSON.stringify(x));
let pass = 0; const t = async (n, f) => { await f(); pass++; console.log('  ✅ ' + n); };
const NOW = Date.parse('2026-12-21T20:00:00+08:00');
const club = win.COURSES.find(c => c.id === '2026-12-10-claude-academy-reading');
const q = u => new URL(u).searchParams;

await t('讀書會：剩 6 場，一次加入整個系列', () => {
  const ev = A.fromCourse(club, NOW); assert.equal(ev.sessions.length, 6);
  const p = q(A.googleUrl(ev));
  assert.equal(p.get('dates'), '20261224T200000/20261224T210000'); assert.equal(p.get('ctz'), 'Asia/Taipei');
  assert.equal(p.get('recur'), 'RRULE:FREQ=WEEKLY;INTERVAL=1;COUNT=6'); assert.match(p.get('details'), /1\/28 Claude Code 101/);
  const ics = A.buildIcs(ev, NOW);
  assert.equal(ics.match(/BEGIN:VEVENT/g).length, 6); assert.match(ics, /DTSTART:20261224T120000Z/); assert.match(ics, /DTEND:20270128T130000Z/);
  assert.match(ics, /SEQUENCE:0/); assert.match(A.buildIcs({ ...ev, unlocked: true, meet: 'https://meet.google.com/x' }, NOW), /SEQUENCE:1/);
  assert.equal(new Set(ics.match(/UID:.*/g)).size, 6);
  for (const l of ics.split('\r\n')) assert.ok(Buffer.byteLength(l) <= 75, l);
});
await t('當場上課中還算，下課後少一場；全部上完按鈕消失', () => {
  assert.equal(A.fromCourse(club, Date.parse('2026-12-24T20:30:00+08:00')).sessions.length, 6);
  assert.equal(A.fromCourse(club, Date.parse('2026-12-24T21:00:00+08:00')).sessions.length, 5);
  assert.equal(A.fromCourse(club, Date.parse('2027-01-28T21:00:00+08:00')), null);
});
const one = { id: '2027-01-10-demo', date: '2027-01-10', time: '20:00', duration_min: 90, title: '測試,課;程', type_label: '付費工作坊', registration: { status: 'open' }, summary: '簡介' };
await t('12/27 已取消不在課程資料、12/23 專場沒有按鈕、標 off 的課沒有按鈕', () => {
  assert.equal(win.COURSES.some(c => c.id === '2026-12-27-ai-editing-desk'), false);
  assert.equal(A.fromCourse(win.COURSES.find(c => c.id === '2026-11-25-wenzao-german-teacher-workshop'), NOW), null);
  assert.equal(A.fromCourse({ ...one, calendar: { off: '停開' } }, NOW), null);
});
await t('以後的單場課：只填日期時間就自動有', () => {
  const ev = A.fromCourse(one, NOW), p = q(A.googleUrl(ev));
  assert.equal(p.get('dates'), '20270110T200000/20270110T213000'); assert.equal(p.get('recur'), null);
  assert.match(A.buildIcs(ev, NOW), /SUMMARY:測試\\,課\\;程/);
});
await t('不規則系列不硬套重複規則；早上的課日期不會跑掉', () => {
  const ev = A.fromCourse({ ...one, time: '07:00～08:00', calendar: { sessions: ['2027-01-10', '2027-01-12', '2027-01-20'] } }, NOW);
  assert.equal(A.repeatRule(ev.sessions), null); assert.equal(q(A.googleUrl(ev, ev.sessions[1])).get('dates'), '20270112T070000/20270112T080000');
});
await t('上線檢查：漏時間、假日期、系列沒填、內頁沒放、付費課露連結都擋', () => {
  const run = (c, page = null) => checkCourses([c], A, () => page, NOW).bad;
  assert.deepEqual(plain(run(one)), []);
  assert.equal(run({ ...one, time: null }).length, 1);
  assert.equal(run({ ...one, duration_min: null }).length, 1);
  assert.equal(run({ ...one, calendar: { sessions: ['2027-02-30'] } }).length, 1);
  assert.equal(run({ ...one, date_label: '1/10 起每週日' }).length, 1);
  assert.equal(run({ ...one, detail_url: 'courses/x/' }, '<p>沒有</p>').length, 1);
  assert.equal(run({ ...one, registration: { status: 'open', url: 'https://meet.google.com/abc' } }).length, 1);
  assert.equal(run({ ...one, time: null, calendar: { off: '時間未定' } }).length, 0);
  assert.equal(run({ ...one, calendar: { off: '' } }).length, 1);
  assert.equal(run({ ...one, time: '14:00～17:90' }).length, 1);
  assert.equal(run({ ...one, date: '2026-12-10', calendar: { sessions: ['2026-12-10', '2027/01/07'] } }).length, 1);
  assert.equal(run({ ...one, date: '2026-12-10', date_label: '12/10 起每週四' }).length, 1);
  assert.equal(run({ ...one, type_label: '收費工作坊', summary: '連結 meet.google.com/abc' }).length, 1);
  assert.equal(run({ ...one, type_label: '免費線上講座', registration: { status: 'open', url: 'https://meet.google.com/abc' } }).length, 0);
  assert.equal(run({ ...one, detail_url: '/courses/x/?a=1' }, `<p data-course-id="${one.id}">add-to-calendar.js add-to-calendar.css courses-data.js</p>`).length, 1);
  assert.equal(run({ ...one, detail_url: 'courses/x/' }).length, 1);
  assert.equal(run({ ...one, calendar: { sessions: ['2027-01-10', { date: '2027-01-17', time: '19:30' }] } }).length, 0);
});

// ─── 會員版 ───
const kv = new Map(), files = new Map(), T0 = NOW, bytes = s => new TextEncoder().encode(s);
let down = false;
const fetchImpl = async (u, o) => down ? new Response('x', { status: 500 }) : Response.json(JSON.parse(o.body).map(([c, k]) => ({ result: c.toUpperCase() === 'GET' ? kv.get(k) ?? null : 1 })));
const env = { MEMBER_ENABLED: '1', GOOGLE_CLIENT_ID: 'c', GOOGLE_CLIENT_SECRET: 's', UPSTASH_REDIS_REST_URL: 'https://redis.test', UPSTASH_REDIS_REST_TOKEN: 't', CF_SITE_MODE: 'production', CF_PROD_KEYS: 'original',
  MEMBER_ADMIN_EMAILS: 'boss@example.com', MEMBERS_AREA_ENABLED: '1', ACCESS_SECRET: 'x'.repeat(40), MEMBER_FILES: { get: async k => files.has(k) ? { text: async () => files.get(k) } : null } };
let n = 0;
async function person(email, ptags) {
  const sub = 'u' + (++n), sid = 'S'.repeat(40) + String(n).padStart(3, '0');
  const eh = Buffer.from(await crypto.subtle.digest('SHA-256', bytes('jy-member:' + email))).toString('base64url');
  kv.set('member:user:' + sub, JSON.stringify({ sub, name: sub, eh, ptags })); kv.set('member:sess:' + sid, sub);
  return '__Host-jy_sess=' + sid;
}
const call = async (cookie, { id = one.id, e = env, method = 'GET' } = {}) => {
  const r = await handleCalendar({ request: new Request('https://jiangyude.com/member/calendar?id=' + encodeURIComponent(id), { method, headers: cookie ? { Cookie: cookie } : {} }), env: e }, { fetch: fetchImpl, now: () => T0 });
  return { status: r.status, h: r.headers, body: await r.json() };
};
const MEET = 'https://meet.google.com/aaa-bbbb-ccc', tag = (x, exp = T0 + 1e9) => [{ t: x, exp, l: 'x' }];
files.set(calendarKey(one.id), JSON.stringify({ allow: ['course:demo', 'role:member:p3000'], meet: MEET, location: '台北', details: '帶筆電' }));
const student = await person('s@x.com', tag('course:demo')), paid = await person('p@x.com', tag('role:member:p3000')), other = await person('o@x.com', tag('course:else')),
  free = await person('f@x.com'), old = await person('old@x.com', tag('course:demo', T0 - 1)), boss = await person('boss@example.com');
await t('這門課的學員、付費會員、江江拿得到 Meet 連結，而且不准快取', async () => {
  for (const c of [student, paid, boss]) { const r = await call(c); assert.equal(r.body.unlocked, true); assert.equal(r.body.meet, MEET); assert.match(r.h.get('Cache-Control'), /no-store/); }
});
await t('沒登入、免費會員、別門課的人、過期的人拿不到，回應裡沒有連結', async () => {
  for (const [c, login] of [[null, false], [free, true], [other, true], [old, true]]) { const r = await call(c); assert.deepEqual(r.body, { unlocked: false, login }); }
});
await t('沒設定、設定壞掉、路徑亂填、服務中斷、會員區關閉都不外洩', async () => {
  assert.equal((await call(student, { id: '2027-01-11-none' })).body.unlocked, false);
  files.set(calendarKey('2027-01-12-bad'), '{壞'); assert.equal((await call(student, { id: '2027-01-12-bad' })).body.unlocked, false);
  for (const id of ['../grants', '', 'x']) assert.equal((await call(student, { id })).status, 400);
  assert.equal((await call(student, { method: 'POST' })).status, 405);
  assert.equal((await call(student, { e: { ...env, MEMBERS_AREA_ENABLED: '0' } })).body.unlocked, false);
  down = true; const r = await call(student); assert.ok(!JSON.stringify(r.body).includes('meet.google')); down = false;
  assert.equal(validateCalendar({ allow: ['course:x1'], meet: 'javascript:alert(1)' }), null); assert.equal(validateCalendar({ allow: [], meet: MEET }), null);
});
console.log('全部通過 ' + pass + ' 項');
