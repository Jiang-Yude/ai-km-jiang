/* 登入前的隱私提醒＋頁尾「隱私說明」連結：全站唯一一份（2026-12-31 江江：登入前要不要提醒大家會收集什麼資訊）。
   要改字：這裡的 NOTE 和 cloudflare/member-access.mjs 的 PRIVACY_NOTE 要一致（tests/privacy-note.test.mjs 會比對）。
   怎麼掛上每一頁：由每頁都有的 mika-chat-widget.js 帶入。/members/ 底下不跑 JS，由伺服器寫好。
   只加字和連結，不擋登入、不跳視窗、不記錄任何東西。 */
(function () {
  'use strict';
  if (window.jyPrivacyNote) return;
  window.jyPrivacyNote = true;
  var NOTE = '登入後，我會收到你的 Google 名字、頭像和 Email，用來認出你、開通權限、推薦文章。不賣，也不拿去打廣告。';
  var LINK = '看隱私說明', FOOT = '隱私說明', HREF = '/privacy/';
  function link(text) { var a = document.createElement('a'); a.href = HREF; a.textContent = text; return a; }
  // 同一個付費框、留言區或段落裡有好幾顆登入鈕時，只在第一顆下面放一次
  function notes() {
    document.querySelectorAll('a[href^="/member/login"]').forEach(function (a) {
      var area = a.closest('.lockbox,.paywall-box,#jy-comments,section') || a.parentElement;
      if (!area || area.querySelector('.jy-pnote')) return;
      var p = document.createElement('p'); p.className = 'jy-pnote';
      p.style.cssText = 'margin:10px auto 14px;font-size:16px;line-height:1.7;font-weight:400;color:inherit;max-width:34em';
      p.appendChild(document.createTextNode(NOTE));
      var l = link(LINK); l.style.cssText = 'color:inherit;text-decoration:underline;font-weight:700;white-space:nowrap'; p.appendChild(l);
      var at = a.closest('p') || a; at.parentNode.insertBefore(p, at.nextSibling);
      if (getComputedStyle(at).textAlign === 'center' || getComputedStyle(at).justifyContent === 'center') p.style.textAlign = 'center';
    });
  }
  function foot() {
    var all = Array.prototype.filter.call(document.querySelectorAll('footer'), function (f) { return !f.closest('blockquote,article article'); });
    var f = all[all.length - 1];
    if (!f || f.querySelector('a[href*="/privacy"]')) return;
    var box = f.querySelector('.footer-links,.foot-links');
    if (box) { box.appendChild(link(FOOT)); return; }
    var p = document.createElement('p'); p.style.cssText = 'margin:10px 0 0;font-size:15px';
    var l = link(FOOT); l.style.color = 'inherit'; p.appendChild(l); f.appendChild(p);
  }
  function start() {
    notes(); foot();
    // 留言區、線上課的登入鈕是後來才畫出來的，畫面有變動再補一次
    if (!('MutationObserver' in window)) return;
    // 只看新加進來的東西裡有沒有登入鈕，沒有就不重掃整頁
    var SEL = 'a[href^="/member/login"]';
    new MutationObserver(function (list) {
      if (list.some(function (m) { return Array.prototype.some.call(m.addedNodes, function (x) { return x.nodeType === 1 && (x.matches(SEL) || x.querySelector(SEL)); }); })) notes();
    })
      .observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
