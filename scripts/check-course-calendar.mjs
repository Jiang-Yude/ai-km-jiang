// 加入行事曆檢查（2026-12-21 江江：「這不是一次性的，以後我公布所有的課程活動都要有」）。
// 每一門還沒上完的公開課都要能產生行事曆按鈕；真的不要放，在 courses-data.js 寫 calendar.off 理由。
// 擋：①時間缺或寫錯，按鈕出不來 ②官網內頁沒放按鈕 ③會議連結寫在免費課以外的公開資料裡（repo 是公開的）④系列場次漏填或日期寫錯 ⑤列表頁漏載元件
// 誠實邊界：站外報名頁、只在 R2 的會員內頁檢查不到；時間填得對不對要人看。
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { CAL_ID_RE } from '../cloudflare/course-calendar.mjs';

const MEET = /(meet\.google\.com|zoom\.us|teams\.microsoft\.com|teams\.live\.com|webex\.com)\/\w/i;
const realDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && !Number.isNaN(Date.parse(d + 'T00:00:00Z')) && new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) === d;
export function checkCourses(courses, A, readPage, now = Date.now()) {
  const bad = [], ok = [];
  for (const c of courses) {
    const cal = c.calendar || {}, secret = cal.member === true || !/免費/.test(c.type_label || '');
    const rel = (c.detail_url || '').replace(/^https:\/\/(www\.)?jiangyude\.com/, '').split(/[?#]/)[0].replace(/^\//, '');
    const page = /^courses\/.+/.test(rel) ? readPage(rel) : null;
    if (secret && (MEET.test(JSON.stringify(c)) || (page && MEET.test(page)))) bad.push(`${c.id}：會議連結寫在公開資料裡，移到 R2（scripts/member-access.mjs calendar）`);
    if (cal.off !== undefined && !(typeof cal.off === 'string' && cal.off.trim())) bad.push(`${c.id}：calendar.off 要寫理由`);
    if (cal.member === true && !CAL_ID_RE.test(c.id)) bad.push(`${c.id}：會員版行事曆的課程 id 要是 YYYY-MM-DD-小寫英數`);
    if (!A.wants(c)) continue;
    const days = cal.sessions ? cal.sessions.map(s => typeof s === 'string' ? s : s && s.date) : [c.date];
    const wrong = days.filter(d => !realDate(d));
    if (wrong.length && (cal.sessions || c.date)) { bad.push(`${c.id}：日期寫錯 ${wrong.join('、')}`); continue; }
    // 系列課第一場過了也要抓得到漏填：釘選中，或開課 180 天內
    const series = /起|每週|共.{1,3}場|共.{1,3}堂/.test(c.date_label || '') && !cal.sessions;
    const dates = days.filter(realDate).map(d => Date.parse(d + 'T23:59:59+08:00'));
    if (series && (c.pinned || !dates.length || dates[0] > now - 180 * 864e5) && (c.registration || {}).status !== 'ended') { bad.push(`${c.id}：看起來是系列課（${c.date_label}），要填 calendar.sessions`); continue; }
    const all = A.sessionsOf(c);
    if (dates.length && Math.max(...dates) < now) continue; // 上完了
    if (!all.length) { bad.push(`${c.id}：缺日期或起訖時間。time 寫「14:00～17:00」，或「20:00」加 duration_min；系列課填 calendar.sessions`); continue; }
    const ev = A.fromCourse(c, now);
    if (!ev) continue;
    if (page === null && /^courses\/.+/.test(rel)) bad.push(`${c.id}：找不到內頁 ${rel}`);
    const box = page && (page.match(/<[a-z]+\b[^>]*>/gi) || []).some(t => /class="[^"]*\batc\b/.test(t) && t.includes(`data-course-id="${c.id}"`));
    if (page !== null && !(box && /courses-data\.js/.test(page) && /add-to-calendar\.js/.test(page) && /add-to-calendar\.css/.test(page)))
      bad.push(`${c.id}：內頁 ${c.detail_url} 沒放行事曆按鈕（一個 data-course-id 的 .atc，加 courses-data.js、add-to-calendar.js、add-to-calendar.css）`);
    ok.push(`${c.id}（${ev.sessions.length} 場）`);
  }
  return { bad, ok };
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export function loadSite() {
  const win = {}; win.window = win;
  vm.createContext(win);
  for (const f of ['courses-data.js', 'add-to-calendar.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), win);
  return win;
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const win = loadSite();
  const { bad, ok } = checkCourses(win.COURSES, win.AddToCalendar, u => {
    const f = path.join(root, u.split(/[?#]/)[0], /\.html$/.test(u) ? '' : 'index.html');
    return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null;
  });
  for (const f of fs.readdirSync(root).filter(f => f.endsWith('.html'))) {
    const h = fs.readFileSync(path.join(root, f), 'utf8'), at = h.indexOf('src="courses-render.js');
    if (at >= 0 && !(h.includes('add-to-calendar.css') && h.includes('src="add-to-calendar.js') && h.indexOf('src="add-to-calendar.js') < at)) bad.push(`${f}：有課程卡，但沒在 courses-render.js 之前載入 add-to-calendar`);
  }
  for (const b of bad) console.log('  ❌ ' + b);
  if (bad.length) process.exit(1);
  console.log('  ✅ 有行事曆按鈕的課：' + (ok.join('、') || '目前沒有未上完的公開課'));
}
