/* 右上角會員鈕：全站唯一一份（2026-12-29 江江：「登入跟未登入一定要寫得很清楚」「只要改一次就行了」）
   沒登入＝「會員登入」；已登入＝頭像、暱稱、「已登入」。要改字或樣子只改這一檔。
   例外：/members/ 底下的頁不准跑 JS，由 cloudflare/member-access.mjs 的 navMember 在伺服器寫好，兩邊文字要一致（tests/member-nav.test.mjs 會比對）。
   怎麼掛上每一頁：由每頁都有的 mika-chat-widget.js 帶入，不必逐頁加。
   省流量：cookie jy_in 是登入、登出、改暱稱時才換新的記號，不含個資；記號沒變就用這個分頁記住的結果，不重問伺服器。 */
(function () {
  'use strict';
  if (window.jyNav) return;
  var KEY = 'jyNav.v1', MAX_AGE = 30 * 60 * 1000;
  var cur, tries = 0, busy = null, again = false; // cur：目前顯示的人（undefined＝還不知道）
  var TEXT = { out: '會員登入', on: '已登入' };
  var CSS = 'nav.top a.jy-find{display:inline-flex!important;align-items:center;gap:5px;white-space:nowrap}.jy-mw{margin-left:auto;justify-self:end;display:inline-flex;align-items:center;gap:2px}.jy-mw[hidden]{display:none!important}nav.top .container:has(>.jy-mw:not([hidden])){grid-template-columns:auto 1fr auto!important}a.jy-fm{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;color:#3a342d}' +
    'a.nav-member.jy-in,a.jy-m{display:inline-flex!important;align-items:center;gap:7px;white-space:nowrap}' +
    'nav.top a.nav-member.jy-in{background:#eef7f1!important;border-color:#4f9a72!important;color:#1a1612!important;padding:4px 12px 4px 5px!important;vertical-align:middle;margin-block:-6px}' +
    'nav.top ul.nav-menu a.nav-member.jy-in::before{display:none!important}' +
    '.jy-av{width:26px;height:26px;border-radius:50%;background:#fff;display:inline-flex;align-items:center;justify-content:center;overflow:hidden;flex:none;font-size:16px;line-height:1}' +
    '.jy-av img{width:100%;height:100%;object-fit:cover;display:block}.jy-nm{max-width:7em;overflow:hidden;text-overflow:ellipsis;font-weight:700}' +
    '.jy-on{font-size:13px;font-weight:600;color:#2c6e4b}' +
    'a.jy-m{margin-left:auto;justify-self:end;border:1px solid #e0d6c3;border-radius:999px;padding:4px 12px;font-size:15px;font-weight:600;color:#3a342d;text-decoration:none}a.jy-m.jy-in{background:#eef7f1;border-color:#4f9a72;padding:3px 10px 3px 4px}a.jy-m .jy-nm{max-width:5em}a.jy-m[hidden]{display:none!important}@media(max-width:380px){a.jy-m .jy-av{display:none}a.jy-m.jy-in{padding:4px 9px}a.jy-m .jy-nm{max-width:4em}}';
  function mark() { var m = /(?:^|;\s*)jy_in=([a-z0-9]+)/.exec(document.cookie); return m ? m[1] : ''; }
  function read() { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { return null; } }
  function save(v) { try { sessionStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }
  function span(c, t) { var n = document.createElement('span'); n.className = c; if (t) n.textContent = t; return n; }
  function okPic(p) { return /^https:\/\/[a-z0-9.-]+\.googleusercontent\.com\//.test(p) || /^\/member\/avatar\/[A-Za-z0-9_-]{12}\?v=[a-z0-9]+$/.test(p); }
  function fill(a, u) {
    a.textContent = '';
    a.classList.toggle('jy-in', !!u);
    if (!u) { a.textContent = TEXT.out; a.removeAttribute('title'); a.setAttribute('aria-label', TEXT.out); return; }
    var av = span('jy-av'), first = u.emoji || Array.from(u.name || '會')[0];
    if (u.picture && okPic(u.picture)) {
      var i = document.createElement('img'); i.alt = ''; i.referrerPolicy = 'no-referrer'; i.onerror = function () { av.textContent = first; }; i.src = u.picture; av.appendChild(i);
    } else av.textContent = first;
    a.appendChild(av); a.appendChild(span('jy-nm', u.name)); a.appendChild(span('jy-on', TEXT.on));
    a.title = TEXT.on + '：' + u.name; a.setAttribute('aria-label', TEXT.on + '：' + u.name + '，前往會員專區');
  }
  function mobile() {
    // 手機版選單收在漢堡裡，狀態會看不到：在漢堡旁邊多放一顆
    document.querySelectorAll('nav.top .nav-toggle').forEach(function (t) {
      // 導覽列在手機是固定格數，放大鏡和會員鈕要包在同一格，漢堡才不會被擠到下一行
      var box = t.previousElementSibling, m;
      if (!box || !box.classList.contains('jy-mw')) { box = document.createElement('span'); box.className = 'jy-mw'; box.appendChild(glass('jy-fm', false)); t.parentNode.insertBefore(box, t); }
      m = box.querySelector('a.jy-m');
      if (!m) { m = document.createElement('a'); m.className = 'jy-m'; m.href = '/members/'; m.rel = 'nofollow'; box.appendChild(m); if (cur === undefined) m.textContent = '會員'; else fill(m, cur); }
      box.hidden = m.hidden = getComputedStyle(t).display === 'none';
    });
  }
  // 全站搜尋入口（2026-12-29 江江：「導覽列上面要有全站搜尋」）：桌機寫「搜尋」，手機只放放大鏡；會員區那份在 member-access.mjs
  var GLASS = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>';
  function glass(cls, word) { var a = document.createElement('a'); a.className = cls; a.href = '/search.html'; a.setAttribute('aria-label', '搜尋全站'); a.innerHTML = GLASS + (word ? '<span>搜尋</span>' : ''); return a; }
  function finder() {
    document.querySelectorAll('nav.top a.nav-member').forEach(function (a) {
      var li = a.closest('li'); if (!li || li.parentNode.querySelector('.jy-find,a[href="/search.html"]')) return;
      var n = document.createElement('li'); n.appendChild(glass('jy-find', true)); li.parentNode.insertBefore(n, li);
    });
  }
  // 還沒登入的人從文章點「會員登入」「加入付費會員」：把現在這頁帶過去，登入後才回得來（2026-12-29 江江）。首頁和會員頁不用帶
  function back(u) {
    var here = location.pathname, skip = u || here === '/' || here === '/index.html' || /^\/members?(\/|$)/.test(here);
    var to = skip ? '/members/' : '/members/?return=' + encodeURIComponent((here + location.search).slice(0, 300));
    document.querySelectorAll('a[href="/members/"],a[data-jy-back]').forEach(function (a) { a.setAttribute('data-jy-back', ''); a.setAttribute('href', to); });
  }
  function render(u) { cur = u; mobile(); document.querySelectorAll('nav.top a.nav-member,nav.top a.jy-m').forEach(function (a) { fill(a, u); }); back(u); }
  function go() {
    if (busy) { again = true; return busy; } // 同時觸發只問一次，問完再核對一次記號
    var c = read(), stale = false;
    if (c && c.m === mark() && Date.now() - c.t < MAX_AGE) { render(c.u); return Promise.resolve(); }
    busy = fetch('/member/me', { headers: { Accept: 'application/json' }, credentials: 'same-origin' }).then(function (r) {
      if (r.status !== 200) throw new Error('me');
      return r.json();
    }).then(function (d) {
      var u = d.user ? { name: String(d.user.name || ''), picture: String(d.user.picture || ''), emoji: String(d.user.emoji || '') } : null;
      var after = mark();
      // 答案附的記號跟現在的對不上＝問的途中有人登入、登出或換帳號，這份是舊的，丟掉重問
      if (String(d.mark || '') !== after) { stale = true; return; }
      save({ m: after, t: Date.now(), u: u }); render(u);
    }).catch(function () { /* 問不到就維持原樣，不亂寫登入狀態 */ }).then(function () {
      busy = null;
      var r = again || stale; again = false;
      if (r && tries++ < 3) return go();
      tries = 0;
    });
    return busy;
  }
  window.jyNav = go;
  function start() {
    if (!document.querySelector('nav.top a.nav-member')) return;
    var s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
    finder(); mobile(); if (!mark()) back(null); // 先放好放大鏡，不等登入狀態回來
    go();
    window.addEventListener('resize', mobile);
    window.addEventListener('pageshow', function (e) { if (e.persisted) go(); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) go(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
