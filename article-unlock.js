// 付費文章的「只看這一篇」：付一次 100 元解鎖（只在有開賣的付費文章、還沒有觀看權的人看到）｜2027-01-02
// 狀態全部問 /member/article/*，這裡不自己判斷有沒有付款；文字都用 textContent 放進畫面
(function () {
  'use strict';
  var me = document.currentScript, slug = me && me.getAttribute('data-slug');
  var lock = document.querySelector('.lockbox .bd, .paywall-box');
  if (!slug || !lock) return;
  var here = '/articles/' + slug + '/', q = new URLSearchParams(location.search), paid = q.get('unlock') || '', canceled = q.has('unlockcancel'), wantOpen = q.has('unlockopen');
  function el(tag, text, css) { var n = document.createElement(tag); if (text) n.textContent = text; if (css) n.style.cssText = css; return n; }
  function api(path, body) {
    return fetch('/member/article/' + path, { method: body ? 'POST' : 'GET', credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json', 'X-JY-Member': '1' } : {}, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { d._status = r.status; return d; }); })
      .catch(function () { return { _status: 0, error: '連不上官網，請檢查網路後再試一次' }; });
  }
  var BTN = 'font:inherit;font-weight:700;cursor:pointer;border:1px solid #b5342b;border-radius:12px;padding:11px 20px;background:#fff;color:#a52d25;display:inline-block;text-decoration:none';
  var GO = 'font:inherit;font-weight:700;cursor:pointer;border:0;border-radius:12px;padding:12px 22px;background:#b5342b;color:#fff;display:inline-block;text-decoration:none';
  var box = el('div', '', 'margin:18px 0 0;padding:18px 20px;border:1px solid #e0cfa8;border-radius:14px;background:#fff;text-align:left;color:#1a1612'); box.id = 'jy-unlock';
  box.setAttribute('aria-live', 'polite');
  function login(ret, text) { var a = el('a', text, GO); a.href = '/member/login?return=' + encodeURIComponent(ret); a.rel = 'nofollow'; return a; }
  function say(text, bad) { var p = el('p', text, 'margin:0 0 12px;padding:10px 14px;border-radius:10px;font-weight:700;background:' + (bad ? '#fdeceb;color:#8f2a22' : '#e2f1ea;color:#245f48')); p.setAttribute('role', bad ? 'alert' : 'status'); return p; }
  function show() { if (!box.parentNode) lock.appendChild(box); }
  function opened() { location.replace(here); }
  function offer(d, note) {
    box.textContent = '';
    if (!d.sell) { if (note) { show(); box.appendChild(note); } return; }
    show(); if (note) box.appendChild(note);
    box.appendChild(el('p', '只想看這一篇？請江江喝一杯手沖咖啡', 'margin:0;font-weight:900;font-size:1.1em'));
    box.appendChild(el('p', '請江江喝一杯手沖咖啡 ' + d.price + ' 元，這一篇就為你打開，只付一次，不會每月扣款。想看全部的付費文章，加入每月 250 元的付費會員比較划算。', 'margin:4px 0 12px'));
    var open = el('button', '請江江喝一杯手沖咖啡 NT$' + d.price, BTN); open.type = 'button'; box.appendChild(open);
    open.onclick = function () {
      open.remove();
      if (!d.loggedIn) { box.appendChild(el('p', '先用 Google 登入，付款後打開的文章會跟著你的帳號。', 'margin:0 0 10px')); box.appendChild(login(here + '?unlockopen=1', '登入後繼續')); return; }
      var lab = el('label', '', 'display:flex;gap:10px;align-items:flex-start;margin:0 0 12px;cursor:pointer'), cb = el('input', '', 'width:22px;height:22px;flex:none;margin-top:3px;color-scheme:light;accent-color:#b5342b'); cb.type = 'checkbox';
      lab.appendChild(cb); lab.appendChild(el('span', '我了解付款後馬上能看全文。付款後 7 天內可以全額退費，退費後這一篇會再鎖起來。')); box.appendChild(lab);
      var err = el('div'), go = el('button', '前往付款 NT$' + d.price, GO); go.type = 'button'; box.appendChild(err); box.appendChild(go);
      go.onclick = function () {
        err.textContent = '';
        if (!cb.checked) { err.appendChild(say('請先勾選上面的說明，再付款', true)); cb.focus(); return; }
        go.disabled = true; go.textContent = '正在打開付款頁…';
        api('checkout', { slug: slug, agree: true }).then(function (r) {
          if (/^https:\/\/([a-z0-9-]+\.)*portaly\.(ai|cc)\//.test(r.checkoutUrl || '') && r._status === 200) { location.assign(r.checkoutUrl); return; }
          if (r.owned) { opened(); return; }
          go.disabled = false; go.textContent = '前往付款 NT$' + d.price;
          err.appendChild(say(r.error || '付款頁暫時開不起來，請稍後再試', true));
          if (r._status === 401) err.appendChild(login(here + '?unlockopen=1', '重新登入'));
        });
      };
    };
    if (wantOpen && d.loggedIn) { wantOpen = false; open.click(); box.scrollIntoView({ block: 'center' }); }
  }
  function load(note) {
    api('state?slug=' + encodeURIComponent(slug)).then(function (d) {
      if (d._status !== 200) { if (note) { box.textContent = ''; box.appendChild(note); show(); } return; }
      // 已經買了卻還看到付費框（剛補查到付款）：重新打開一次就是全文；只試一次，不會一直重整
      var k = 'jyUnlocked:' + slug, again = ''; try { again = sessionStorage.getItem(k); sessionStorage.setItem(k, d.unlocked ? '1' : ''); } catch (e) { again = '1'; }
      if (d.unlocked) { if (!again) opened(); else { box.textContent = ''; box.appendChild(say('這一篇你已經買了，請重新整理。還是看不到，請私訊江江官方 LINE（@713kczfc）。')); show(); } return; }
      offer(d, note);
    });
  }
  var tries = 0;
  function poll() {
    api('status?id=' + encodeURIComponent(paid)).then(function (d) {
      if (d.status === 'paid') { opened(); return; }
      var back = function (text) { history.replaceState(null, '', here); load(say(text, true)); };
      if (d.status === 'failed' || d.status === 'expired') return back('這次付款沒有完成，這一篇還沒打開。');
      if (d.status === 'refunded') return back('這筆已經退費，這一篇鎖起來了。');
      if (d._status === 400 || d._status === 404) return back('找不到這筆付款。請確認登入的是付款時同一個 Google 帳號。');
      if (d._status === 401) { box.textContent = ''; box.appendChild(say('請用付款時同一個 Google 帳號登入，就能看到全文。已經付款的話，不要再付一次。', true)); box.appendChild(login(here + '?unlock=' + paid, '重新登入')); return; }
      if (++tries < 40) { setTimeout(poll, tries < 10 ? 3000 : 6000); return; }
      box.textContent = ''; box.appendChild(say('付款還在確認，請先不要重複付款。過幾分鐘再重新整理這一頁。'));
    });
  }
  if (/^jyc_[A-Za-z0-9_-]{20,40}$/.test(paid)) { box.appendChild(el('p', '正在確認付款，請稍等，不要重複付款…', 'margin:0')); show(); box.scrollIntoView({ block: 'center' }); poll(); }
  else { if (canceled) history.replaceState(null, '', here); load(canceled ? say('你離開了付款頁，這次沒有付款。') : null); }
})();
