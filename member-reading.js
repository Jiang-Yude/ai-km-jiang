/* 文章閱讀紀錄｜2026-12-05
   江江：「他读过的自动记录，然后他也可以手动选择…读到一半的，我觉得记个十篇就好了…可以回去再看」
   只有登入會員才記；沒登入、會員功能沒開、推薦功能沒開，整支什麼都不做。
   載入：由 member-comments.js 帶進來（每篇文章都已載入它），不逐篇改 HTML。
   判定（參考各平台做法，研究在知識庫 _agent/tmp/2026-12-05 會員課程串接架構/gamify/2026-12-05-1420…）：
   - 看過：分頁在前景、有在動，累計 5 秒才記（Medium 也是 5 秒），排除誤點。
   - 讀到哪：正文（<main>）捲到的最遠位置，0 到 100。過一半算「讀到一半」。
   - 系統判讀完：捲到 90%（GA4 的捲完門檻），而且「有在讀」的秒數達預估閱讀時間的四成（最少 15 秒），擋一口氣拉到底。
     「有在讀」照 Chartbeat：捲動、移滑鼠、按鍵、觸控後 5 秒內算在讀，切走分頁就停。
     預估閱讀時間用中文每分鐘 400 字暫定（江江 2026-12-05：先上預覽實測再調），改 CPM 就好。
   - 本人勾「我讀完了」在留言區上方的回饋列（member-comments.js），跟系統判定分開存。 */
(function () {
  'use strict';
  var page = location.pathname;
  if (!/^\/(articles|ai-trends)\/[a-z0-9][a-z0-9-]*\/$/.test(page)) return;
  if (window.__jyReading) return;
  window.__jyReading = true;

  var CPM = 400, MIN_ACTIVE = 15, SEEN_AFTER = 5, IDLE_MS = 5000;

  function call(path, body, keep) {
    var opt = { method: body ? 'POST' : 'GET', credentials: 'same-origin', headers: { 'Accept': 'application/json' } };
    if (body) { opt.headers['Content-Type'] = 'application/json'; opt.headers['X-JY-Member'] = '1'; opt.body = JSON.stringify(body); opt.keepalive = !!keep; }
    return fetch(path, opt).then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { d._status = r.status; return d; }); });
  }
  function tell(read) { try { window.dispatchEvent(new CustomEvent('jy-read', { detail: read })); } catch (e) {} }

  call('/member/config').then(function (cfg) {
    if (!cfg || cfg.enabled !== true || cfg.reco !== true) return null;
    return call('/member/reco/state?page=' + encodeURIComponent(page));
  }).then(function (st) {
    if (st && st._status === 200 && st.user) run(st.read || {});
  }).catch(function () { /* 連不上就不記 */ });

  function run(read) {
    var main = document.querySelector('main') || document.body;
    function posNow() {
      var r = main.getBoundingClientRect();
      if (r.height <= 0) return 0;
      var p = Math.round((window.innerHeight - r.top) / r.height * 100);
      return Math.max(0, Math.min(100, p));
    }
    var chars = ((main.innerText || main.textContent || '').replace(/\s+/g, '')).length;
    var need = Math.max(MIN_ACTIVE, Math.round(chars / CPM * 60 * 0.4));
    var maxPos = 0, active = 0, activeUntil = Date.now() + IDLE_MS;
    var halfSent = !!read.half, autoDone = !!read.auto, lastSent = read.pos || 0, busy = false;
    // 這次打開要送的兩件事，成功才算數，失敗照退避再試（Codex 二審 FIX）：
    // seenOk＝看過（伺服器 30 分鐘內重送不重記，超過就更新「上次看過」時間）；
    // touchOk＝以前讀過的文章，送一次目前位置，更新「最近讀的時間」，重讀的才會排回繼續閱讀前面
    var seenOk = false, touchOk = !(read.half || read.pos > 0);
    // 送失敗不每秒重送（Codex 審 FIX）：401／403／400 整個停；429 冷卻 10 分鐘；其他錯誤 15 秒起加倍退避，連錯 5 次就停。離頁送出也守同一套
    var stopped = false, retryAt = 0, backoff = 15000, fails = 0;
    function failed(status) {
      if (status === 401 || status === 403 || status === 400) { stopped = true; return; }
      if (++fails >= 5) { stopped = true; return; }
      retryAt = Date.now() + (status === 429 ? 600000 : backoff);
      backoff = Math.min(backoff * 2, 300000);
    }
    function ok() { fails = 0; backoff = 15000; }
    function ready() { return !stopped && !busy && Date.now() >= retryAt; }

    function poke() { activeUntil = Date.now() + IDLE_MS; maxPos = Math.max(maxPos, posNow()); }
    ['scroll', 'wheel', 'mousemove', 'keydown', 'touchstart', 'click'].forEach(function (ev) {
      window.addEventListener(ev, poke, { passive: true });
    });
    maxPos = posNow();

    function sendSeen() {
      busy = true;
      call('/member/reco/seen', { page: page }).then(function (r) {
        busy = false;
        if (r._status !== 200) return failed(r._status);
        ok(); seenOk = true;
      }).catch(function () { busy = false; failed(0); });
    }
    // keep＝離頁時送（keepalive，等不到回應，先把 lastSent 記上，避免 visibilitychange、pagehide 各送一次）
    function send(keep, touch) {
      var isAuto = !autoDone && maxPos >= 90 && active >= need;
      if (!isAuto && !touch && maxPos <= lastSent + (keep ? 4 : 0)) return;
      busy = true;
      var body = { page: page, pos: maxPos };
      if (isAuto) body.auto = true;
      var sentPos = maxPos, before = lastSent;
      if (keep) lastSent = Math.max(lastSent, sentPos);
      // 失敗就把 lastSent 退回去，回到這頁時照退避重送（Codex 三審 P2）
      var undo = function () { if (keep && lastSent === Math.max(before, sentPos)) lastSent = before; };
      call('/member/reco/progress', body, keep).then(function (r) {
        busy = false;
        if (r._status !== 200) { undo(); return failed(r._status); }
        ok();
        if (touch) touchOk = true;
        lastSent = Math.max(lastSent, sentPos);
        if (r.read) { autoDone = !!r.read.auto; halfSent = !!r.read.half; tell(r.read); }
      }).catch(function () { busy = false; undo(); failed(0); });
    }

    // 計時器不在離頁時清掉：頁面從上一頁快取回來會接著跑；分頁在背景時本來就不累計（Codex 審 FIX）
    setInterval(function () {
      if (document.visibilityState !== 'visible' || Date.now() > activeUntil) return;
      active++;
      if (active < SEEN_AFTER || !ready()) return;
      if (!seenOk) return sendSeen();
      if (!touchOk) return send(false, true);
      if (!halfSent && maxPos >= 50) send(false);
      else if (!autoDone && maxPos >= 90 && active >= need) send(false);
    }, 1000);

    function flush() { if (seenOk && ready()) send(true); }
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(); });
    window.addEventListener('pagehide', flush);
    // 從上一頁快取回來：重新送「看過」（伺服器會擋 30 分鐘內重複）
    window.addEventListener('pageshow', function (e) { if (e.persisted) { seenOk = false; activeUntil = Date.now() + IDLE_MS; } });

    // 上次讀到一半：畫面下方小條「上次讀到 45%，接著讀」，點了跳過去；12 秒或往下讀就收起來
    if (!read.auto && !read.manual && read.pos >= 10 && maxPos < read.pos - 5) resumeBar(read.pos);
    function resumeBar(p) {
      var bar = document.createElement('div');
      bar.setAttribute('role', 'status');
      bar.style.cssText = 'position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:50;background:#1a1612;color:#fefcf8;border-radius:999px;padding:8px 10px 8px 18px;font-size:15px;display:flex;gap:10px;align-items:center;box-shadow:0 6px 20px rgba(0,0,0,.18);max-width:calc(100% - 32px);white-space:nowrap';
      var t = document.createElement('span'); t.textContent = '上次讀到 ' + p + '%';
      var go = document.createElement('button'); go.type = 'button'; go.textContent = '接著讀';
      go.style.cssText = 'font:inherit;background:#fefcf8;color:#1a1612;border:0;border-radius:999px;padding:4px 14px;cursor:pointer';
      var x = document.createElement('button'); x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', '關閉');
      x.style.cssText = 'font:inherit;background:transparent;color:#fefcf8;border:0;font-size:18px;cursor:pointer;padding:0 6px';
      function close() { if (bar.parentNode) bar.parentNode.removeChild(bar); window.removeEventListener('scroll', onScroll); }
      function onScroll() { if (posNow() >= p) close(); }
      go.addEventListener('click', function () {
        var r = main.getBoundingClientRect();
        window.scrollTo({ top: window.scrollY + r.top + r.height * p / 100 - window.innerHeight, behavior: 'smooth' });
        close();
      });
      x.addEventListener('click', close);
      window.addEventListener('scroll', onScroll, { passive: true });
      bar.appendChild(t); bar.appendChild(go); bar.appendChild(x);
      document.body.appendChild(bar);
      setTimeout(close, 12000);
    }
  }
})();
