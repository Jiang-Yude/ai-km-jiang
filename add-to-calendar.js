/*
 * 加入行事曆元件 add-to-calendar.js  v1.1（2026-12-21）
 * 規格正本：主知識庫 webpage-builder/references/33-element-add-to-calendar.md
 *
 * 用法一（官網課程，資料只寫在 courses-data.js）：
 *   <div class="atc" data-course-id="2026-12-10-claude-academy-reading"></div>
 *   頁面要先載入 courses-data.js 再載入本檔。按鈕、整個系列、課程結束後消失，都自動處理。
 * 用法二（其他活動頁）：
 *   <div class="atc" data-title="活動名稱" data-start="2026-12-27T14:00" data-end="2026-12-27T17:00"
 *        data-location="地點" data-details="說明" data-url="活動頁網址"
 *        data-sessions='[{"start":"2027-01-07T20:00","end":"2027-01-07T21:00","title":"第二堂"}]'></div>
 *   data-sessions 有填就用它當整個系列；整天活動加 data-allday，start／end 只寫日期。
 *
 * 時間一律當台灣時間（沒有日光節約）。不需要後端，.ics 在瀏覽器當場產生。
 * 上課連結這類只給有權限的人看的東西，不准寫在這裡或 courses-data.js（repo 是公開的）；
 * 課程設 calendar.member:true，登入且有權限的人由 /member/calendar 補上。
 */
(function (root) {
  'use strict';
  var TZ = '+08:00', DAY = 864e5, SITE = 'https://jiangyude.com';

  function pad(n) { return String(n).padStart(2, '0'); }
  function parseLocal(s) {
    if (!s) return null;
    var iso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s) ? s + ':00' : s;
    if (!/(Z|[+-]\d{2}:?\d{2})$/i.test(iso)) iso += TZ;
    var d = new Date(iso);
    return isNaN(d.getTime()) ? null : d;
  }
  function stamp(d) { return d.toISOString().replace(/[-:]|\.\d{3}/g, ''); }
  function tw(d) { return new Date(d.getTime() + 8 * 36e5); }              // 用 getUTC* 讀到台灣時間
  function localStamp(d) { return stamp(tw(d)).slice(0, 15); }              // 20261224T200000
  function label(d) { var t = tw(d); return (t.getUTCMonth() + 1) + '/' + t.getUTCDate(); }
  function hm(d) { var t = tw(d); return pad(t.getUTCHours()) + ':' + pad(t.getUTCMinutes()); }
  function weekday(d) { return '日一二三四五六'[tw(d).getUTCDay()]; }

  // ─── 課程資料 → 活動 ───
  // time 收「14:00～17:00」「20:00」這兩種寫法；只有開始時間時用 duration_min 算結束。
  function parseTime(time, minutes) {
    var m = String(time || '').match(/(\d{1,2}):(\d{2})(?:\s*[～~\-–至到]\s*(\d{1,2}):(\d{2}))?/);
    if (!m) return null;
    var s = +m[1] * 60 + +m[2], e = m[3] ? +m[3] * 60 + +m[4] : (minutes > 0 ? s + minutes : null);
    if (+m[1] > 23 || +m[2] > 59 || (m[3] && (+m[4] > 59 || e > 1440)) || e === null || e <= s) return null;
    return { start: s, end: e };
  }
  function sessionsOf(c) {
    var cal = c.calendar || {}, list = cal.sessions || (c.date ? [{ date: c.date }] : []);
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var s = typeof list[i] === 'string' ? { date: list[i] } : list[i];
      var t = parseTime(s.time || c.time, s.duration_min || c.duration_min || cal.duration_min);
      var base = /^\d{4}-\d{2}-\d{2}$/.test(s.date || '') ? parseLocal(s.date + 'T00:00') : null;
      if (!t || !base || localStamp(base).slice(0, 8) !== s.date.replace(/-/g, '')) return []; // 有一場壞就整組不出，交給上線檢查擋
      out.push({ start: new Date(base.getTime() + t.start * 6e4), end: new Date(base.getTime() + t.end * 6e4), title: s.title || '' });
    }
    return out.sort(function (a, b) { return a.start - b.start; });
  }
  // 專場、Podcast、籌備中的預設不放；要放就在 calendar 寫 show:true。calendar.off 寫理由＝不放。
  function wants(c) {
    var cal = c.calendar || {}, r = c.registration || {};
    if (cal.off || c.phase === 'incubating') return false;
    return cal.show === true || !(r.status === 'private' || /外部|Podcast/.test(c.type_label || ''));
  }
  function fromCourse(c, now) {
    if (!c || !wants(c)) return null;
    var all = sessionsOf(c), live = all.filter(function (s) { return s.end > now; });
    if (!live.length) return null;
    var cal = c.calendar || {}, url = c.detail_url || '/courses.html';
    if (!/^https?:/.test(url)) url = SITE + '/' + url.replace(/^\//, '');
    return { id: c.id, title: c.title, url: url, location: cal.location || c.venue_label || '',
      details: cal.details || c.summary || '', sessions: live, member: cal.member === true };
  }

  // ─── 一般頁面的 data-* → 活動 ───
  function fromDataset(el, now) {
    var ds = el.dataset, page = root.location ? root.location.href.split('#')[0] : '';
    var ev = { id: ds.id || '', title: ds.title || document.title, url: ds.url || page, location: ds.location || '', details: ds.details || '', icsHref: ds.icsHref || '', sessions: [] };
    if (el.hasAttribute('data-allday')) {
      var re = /^\d{4}-\d{2}-\d{2}$/;
      if (!re.test(ds.start || '')) return null;
      var a = parseLocal(ds.start + 'T00:00'), b = parseLocal((re.test(ds.end || '') ? ds.end : ds.start) + 'T00:00');
      if (!a || !b || b < a) return null;
      ev.allday = true;
      ev.sessions = [{ start: a, end: new Date(b.getTime() + DAY), title: '' }]; // 整天活動結束日要 +1
    } else {
      var list;
      try { list = ds.sessions ? JSON.parse(ds.sessions) : [{ start: ds.start, end: ds.end }]; } catch (e) { return null; }
      if (!Array.isArray(list)) return null;
      for (var i = 0; i < list.length; i++) {
        var s = parseLocal(list[i].start), t = parseLocal(list[i].end) || (s && new Date(s.getTime() + 36e5));
        if (!s || t <= s) return null;
        ev.sessions.push({ start: s, end: t, title: list[i].title || '' });
      }
      ev.sessions.sort(function (x, y) { return x.start - y.start; });
    }
    ev.sessions = ev.sessions.filter(function (s) { return s.end > now; });
    return ev;
  }

  // ─── 整個系列：間隔固定、時間一樣，就用一條重複規則一次加完 ───
  function repeatRule(list) {
    if (list.length < 2) return '';
    var gap = list[1].start - list[0].start, len = list[0].end - list[0].start;
    if (gap < DAY || gap % DAY) return null;
    for (var i = 1; i < list.length; i++) if (list[i].start - list[i - 1].start !== gap || list[i].end - list[i].start !== len) return null;
    var d = gap / DAY;
    return 'RRULE:FREQ=' + (d % 7 ? 'DAILY;INTERVAL=' + d : 'WEEKLY;INTERVAL=' + d / 7) + ';COUNT=' + list.length;
  }
  function describe(ev, s) {
    var out = [];
    if (ev.meet) out.push('上課連結：' + ev.meet);
    if (s && s.title) out.push('這堂：' + s.title);
    if (ev.details) out.push(ev.details);
    if (!s && ev.sessions.length > 1) out.push('場次：\n' + ev.sessions.map(function (x) { return label(x.start) + (x.title ? ' ' + x.title : ''); }).join('\n'));
    out.push('活動資訊：' + ev.url);
    return out.join('\n\n');
  }
  function googleUrl(ev, one) {
    var s = one || ev.sessions[0], rule = one ? '' : repeatRule(ev.sessions);
    var dates = ev.allday ? localStamp(s.start).slice(0, 8) + '/' + localStamp(s.end).slice(0, 8) : localStamp(s.start) + '/' + localStamp(s.end);
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(ev.title) + '&dates=' + dates +
      '&ctz=Asia%2FTaipei' + (rule ? '&recur=' + encodeURIComponent(rule) : '') +
      '&location=' + encodeURIComponent(ev.location || ev.meet || '') + '&details=' + encodeURIComponent(describe(ev, one));
  }

  // ─── .ics（Apple、Outlook）：每場一筆，檔案含整個系列 ───
  function esc(t) { return String(t || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function fold(line) { // 每行最多 75 bytes，不切斷中文字
    var out = [], cur = '', n = 0;
    Array.from(line).forEach(function (ch) {
      var cp = ch.codePointAt(0), b = cp < 128 ? 1 : cp < 2048 ? 2 : cp < 65536 ? 3 : 4;
      if (n + b > 75) { out.push(cur); cur = ' ' + ch; n = 1 + b; } else { cur += ch; n += b; }
    });
    out.push(cur);
    return out.join('\r\n');
  }
  function buildIcs(ev, now) {
    var key = ev.id || Array.from(ev.title).reduce(function (h, c) { return (h * 31 + c.codePointAt(0)) >>> 0; }, 7).toString(36);
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//jiang//add-to-calendar 1.1//ZH-TW', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    ev.sessions.forEach(function (s) {
      var many = ev.sessions.length > 1 || s.title;
      L.push('BEGIN:VEVENT', 'UID:' + key + '-' + localStamp(s.start) + '@jiangyude.com', 'DTSTAMP:' + stamp(new Date(now || Date.now())),
        'SEQUENCE:' + (ev.unlocked ? 1 : 0)); // 先加過簡介版、登入後再加，行事曆才會更新成有上課連結的版本
      if (ev.allday) L.push('DTSTART;VALUE=DATE:' + localStamp(s.start).slice(0, 8), 'DTEND;VALUE=DATE:' + localStamp(s.end).slice(0, 8));
      else L.push('DTSTART:' + stamp(s.start), 'DTEND:' + stamp(s.end));
      L.push('SUMMARY:' + esc(ev.title), 'LOCATION:' + esc(ev.location || ev.meet), 'DESCRIPTION:' + esc(describe(ev, many ? s : null)), 'URL:' + ev.url,
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(ev.title), 'TRIGGER:-PT1H', 'END:VALARM', 'END:VEVENT');
    });
    L.push('END:VCALENDAR');
    return L.map(fold).join('\r\n') + '\r\n';
  }

  var api = { fromCourse: fromCourse, sessionsOf: sessionsOf, wants: wants, repeatRule: repeatRule, googleUrl: googleUrl, buildIcs: buildIcs, init: function () {} };
  root.AddToCalendar = api;
  if (!root.document || !root.document.createElement) return;

  // ─── 畫面 ───
  function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function gLink(ev, one, cls, text) {
    var a = make('a', cls, text);
    a.href = googleUrl(ev, one); a.target = '_blank'; a.rel = 'noopener';
    return a;
  }
  function download(ev) {
    if (ev.icsHref) { location.href = ev.icsHref; return; }
    var a = make('a');
    a.href = URL.createObjectURL(new Blob([buildIcs(ev)], { type: 'text/calendar;charset=utf-8' }));
    a.download = (ev.title.replace(/[\\/:*?"<>|]/g, '').trim().slice(0, 40) || 'event') + '.ics';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 6e4); // iOS 下載確認框要時間
  }
  function paint(el, ev, access) {
    var n = ev.sessions.length, rule = repeatRule(ev.sessions), first = ev.sessions[0];
    el.textContent = '';
    if (rule === null) { // 日期不規則：Google 一次只收一場，逐場列出；.ics 仍是一次全部
      var box = make('details', 'atc-more');
      box.appendChild(make('summary', 'atc-btn', '加入 Google 行事曆（' + n + ' 場，逐場加）'));
      ev.sessions.forEach(function (s) { box.appendChild(gLink(ev, s, 'atc-one', label(s.start) + '（' + weekday(s.start) + '）' + hm(s.start) + (s.title ? ' ' + s.title : ''))); });
      el.appendChild(box);
    } else el.appendChild(gLink(ev, null, 'atc-btn atc-google', '加入 Google 行事曆'));
    var b = make('button', 'atc-btn atc-ics', '加入 Apple／Outlook 行事曆');
    b.type = 'button'; b.addEventListener('click', function () { download(ev); });
    el.appendChild(b);
    if (n > 1) el.appendChild(make('p', 'atc-tip', (rule ? '按一次就加入接下來 ' + n + ' 場' : 'Apple／Outlook 按一次加入全部 ' + n + ' 場') + '（' + label(first.start) + ' 到 ' + label(ev.sessions[n - 1].start) + '）'));
    if (access === 'open') el.appendChild(make('p', 'atc-tip', '已帶入你的上課資料，加進行事曆就看得到'));
    else if (access === 'login') {
      var p = make('p', 'atc-tip', '已報名？'), a = make('a', '', '先登入再加，會帶上課連結');
      a.href = '/member/login?return=' + encodeURIComponent(location.pathname); p.appendChild(a); el.appendChild(p);
    } else if (access === 'none') el.appendChild(make('p', 'atc-tip', '這個帳號還沒有這堂課的上課資料，已報名請私訊江江官方 LINE'));
    if (/Line\/|FBAN|FBAV|Instagram|Threads|Barcelona/i.test(navigator.userAgent || ''))
      el.appendChild(make('p', 'atc-tip', '在 LINE 或社群 App 裡按了沒反應，請點右上角改用瀏覽器開啟'));
  }
  var asked = {};
  function memberInfo(id) {
    return asked[id] || (asked[id] = fetch('/member/calendar?id=' + encodeURIComponent(id), { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }));
  }
  function render(el) {
    if (el.dataset.atcReady) return;
    var now = Date.now(), id = el.dataset.courseId, ev;
    if (id) ev = fromCourse((root.COURSES || []).find(function (c) { return c.id === id; }), now);
    else {
      ev = fromDataset(el, now);
      if (!ev) console.warn('[add-to-calendar] 日期格式不對：', el.dataset.start || el.dataset.sessions);
    }
    el.dataset.atcReady = '1';
    if (!ev || !ev.sessions.length) { el.style.display = 'none'; return; }
    paint(el, ev, '');
    if (ev.member) memberInfo(id).then(function (m) {
      if (m.unlocked) {
        ev.unlocked = true; ev.meet = m.meet || ''; ev.location = m.location || ev.location;
        if (m.details) ev.details = m.details;
        paint(el, ev, 'open');
      } else if (m.unlocked === false) paint(el, ev, m.login ? 'none' : 'login');
    });
  }
  api.init = function () { document.querySelectorAll('.atc').forEach(render); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', api.init); else api.init();
})(typeof window !== 'undefined' ? window : globalThis);
