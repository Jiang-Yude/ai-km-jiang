/* 頁面最底下的「隱私說明」：滑過去（手機點一下）跳出浮動視窗，全站唯一一份（2026-12-31 江江：登入鈕旁不放，最底下一個隱私說明就好）。
   要改字：這裡的 HTML、CSS 和 cloudflare/member-access.mjs 的 PRIVACY_FOOT 要一致（tests/privacy-note.test.mjs 會比對）。
   怎麼掛上每一頁：由每頁都有的 mika-chat-widget.js 帶入。/members/ 底下不跑 JS，由伺服器寫好。
   不擋登入、不自動跳出、不記錄任何東西。 */
(function () {
  'use strict';
  if (window.jyPrivacyNote) return;
  window.jyPrivacyNote = true;
  var CSS = '.jy-priv{position:relative;display:inline-block}.jy-priv details{display:inline-block}.jy-priv summary{list-style:none;padding:12px 0;margin:-12px 0;cursor:pointer;text-decoration:underline;text-underline-offset:3px}.jy-priv summary::-webkit-details-marker{display:none}.jy-priv summary:focus-visible{outline:3px solid #a08144;outline-offset:2px}.jy-pop{position:absolute;bottom:100%;left:0;z-index:9999;box-sizing:border-box;width:320px;max-width:calc(100vw - 32px);padding:16px 18px;background:#fff;color:#1a1612;border:1px solid #e8dfc9;border-radius:14px;box-shadow:0 8px 28px rgba(26,22,18,.22);font-size:16px;line-height:1.7;font-weight:400;text-align:left;white-space:normal;visibility:hidden;opacity:0;transition:opacity .15s}.jy-priv details[open]+.jy-pop,.jy-pop:focus-within{visibility:visible;opacity:1}@media(hover:hover){.jy-priv:hover .jy-pop{visibility:visible;opacity:1}}.jy-pop a{display:block;font-size:16px!important;padding:0!important;border:0!important;background:none!important;margin-top:8px;color:#1a1612!important;font-weight:700;text-decoration:underline}';
  var HTML = '<details><summary>隱私說明</summary></details><span class="jy-pop">登入後，我會收到你的 Google 名字、頭像和 Email，也會記下你讀過哪些文章，用來認出你、開通權限、推薦文章。不賣，也不拿去打廣告。<a href="/privacy/">看完整說明</a></span>';
  function start() {
    if (location.pathname.indexOf('/privacy') === 0) return;
    var all = Array.prototype.filter.call(document.querySelectorAll('footer'), function (f) { return !f.closest('blockquote,article article'); });
    var f = all[all.length - 1];
    if (!f || f.querySelector('.jy-priv')) return;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var w = document.createElement('span'); w.className = 'jy-priv'; w.innerHTML = HTML;
    var old = Array.prototype.filter.call(f.querySelectorAll('a[href]'), function (a) { return a.host === location.host && /^\/privacy(\/|$)/.test(a.pathname); })[0], box = f.querySelector('.footer-links,.foot-links');
    // 跟旁邊的連結長得一樣
    var near = old || (box && box.querySelector('a'));
    if (near) { var c = getComputedStyle(near); w.style.color = c.color; w.style.fontWeight = c.fontWeight; w.style.fontSize = c.fontSize; w.style.lineHeight = c.lineHeight; w.style.padding = c.padding; }
    if (old) old.replaceWith(w);
    else if (box) box.appendChild(w);
    else { var p = document.createElement('p'); p.style.cssText = 'margin:10px 0 0;font-size:15px'; p.appendChild(w); f.appendChild(p); }
    var d = w.firstChild, pop = w.lastChild;
    // 用畫面座標定位：有些頁尾會裁掉超出的部分，這樣才不會被切；也不超出畫面左右
    function side() {
      var r = w.getBoundingClientRect(), vw = document.documentElement.clientWidth;
      pop.style.position = 'fixed';
      pop.style.left = Math.max(16, Math.min(r.left, vw - 16 - pop.offsetWidth)) + 'px';
      pop.style.bottom = (window.innerHeight - r.top) + 'px';
    }
    side(); window.addEventListener('resize', side); window.addEventListener('scroll', side, { passive: true });
    w.addEventListener('mouseenter', side); w.addEventListener('focusin', side);
    // 收起來：再點一次、點旁邊、按 Esc（滑鼠或焦點還停在視窗上也收）
    function show() { pop.style.display = ''; }
    d.addEventListener('toggle', function () { if (d.open) show(); side(); });
    w.addEventListener('mouseleave', show);
    document.addEventListener('click', function (e) { if (!w.contains(e.target)) d.open = false; });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || getComputedStyle(pop).visibility === 'hidden') return;
      if (pop.contains(document.activeElement)) d.firstChild.focus();
      d.open = false; if (w.matches(':hover')) pop.style.display = 'none';
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
