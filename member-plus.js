// 付費會員頁的付款、取消、恢復（只在 /members/plus/ 載入）｜2027-01-02
// 狀態全部問 /member/sub/*，這裡不自己判斷有沒有付款；文字都用 textContent 放進畫面
(function () {
  'use strict';
  var box = document.getElementById('jy-plus');
  if (!box) return;
  var q = new URLSearchParams(location.search), payId = q.get('sub') || '', canceled = q.has('subcancel');
  function api(path, body) {
    return fetch('/member/sub/' + path, { method: body ? 'POST' : 'GET', credentials: 'same-origin',
      headers: body ? { 'Content-Type': 'application/json', 'X-JY-Member': '1' } : {}, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { d._status = r.status; return d; }); })
      .catch(function () { return { _status: 0, error: '連不上官網，請檢查網路後再試一次' }; });
  }
  function el(tag, text, css) { var n = document.createElement(tag); if (text) n.textContent = text; if (css) n.style.cssText = css; return n; }
  function day(t) { return new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', year: 'numeric', month: 'numeric', day: 'numeric' }).format(new Date(t)); }
  var MAIN = 'font:inherit;font-weight:700;cursor:pointer;border:0;border-radius:12px;padding:12px 22px;background:#b5342b;color:#fff;margin:6px 10px 6px 0';
  var SUB = 'font:inherit;cursor:pointer;border:1px solid #d9cfbb;border-radius:12px;padding:11px 20px;background:#fff;color:#1a1612;margin:6px 10px 6px 0';
  function btn(text, css, fn) { var b = el('button', text, css); b.type = 'button'; b.onclick = function () { fn(b); }; return b; }
  function say(text, bad) { var p = el('p', text, 'padding:10px 14px;border-radius:10px;font-weight:700;background:' + (bad ? '#fdeceb;color:#8f2a22' : '#e2f1ea;color:#245f48')); p.setAttribute('role', bad ? 'alert' : 'status'); return p; }
  function row(a, b) { var d = el('p', '', 'display:flex;justify-content:space-between;gap:16px;margin:0;padding:9px 0;border-bottom:1px solid #e8dfc9'); d.appendChild(el('span', a)); d.appendChild(el('b', b)); return d; }
  function act(b, path, note) {
    b.disabled = true; b.textContent = '處理中…';
    api(path, {}).then(function (d) { if (d._status === 200) draw(d, note); else api('my').then(function (m) { draw(m, '', d.error || '沒有成功，請再試一次'); }); });
  }
  function buy(d) {
    box.appendChild(row('今天付', 'NT$' + d.price)); box.appendChild(row('之後', '每月自動扣 NT$' + d.price)); box.appendChild(row('取消', '隨時可以'));
    var lab = el('label', '', 'display:flex;gap:10px;align-items:flex-start;margin:16px 0 8px;cursor:pointer'), cb = el('input', '', 'width:22px;height:22px;flex:none;margin-top:4px');
    cb.type = 'checkbox'; lab.appendChild(cb);
    lab.appendChild(el('span', '我了解每月會自動扣款 ' + d.price + ' 元，也看過下面的取消和退費說明。')); box.appendChild(lab);
    var err = el('div'), b = btn('前往付款 NT$' + d.price, MAIN, function () {
      err.textContent = '';
      if (!cb.checked) { err.appendChild(say('請先勾選上面的說明，再付款', true)); cb.focus(); return; }
      b.disabled = true; b.textContent = '正在打開付款頁…';
      api('checkout', { agree: true }).then(function (r) {
        if (r.checkoutUrl) { location.assign(r.checkoutUrl); return; }
        b.disabled = false; b.textContent = '前往付款 NT$' + d.price; err.appendChild(say(r.error || '付款頁暫時開不起來，請稍後再試', true));
      });
    });
    box.appendChild(err); box.appendChild(b);
  }
  function draw(d, note, bad) {
    box.textContent = '';
    if (note) box.appendChild(say(note));
    if (bad) box.appendChild(say(bad, true));
    if (d._status !== 200) { if (!bad) box.appendChild(say(d.error || '暫時讀不到資料，請重新整理', true)); return; }
    var m = d.monthly;
    if (!m) {
      if (d.member && d.paidUntil) box.appendChild(row('付費會員看到', day(d.paidUntil)));
      if (d.canBuy) buy(d); else if (!d.member) box.appendChild(el('p', d.reason || '付費會員目前沒有開放加入'));
      return;
    }
    box.appendChild(row('方案', '每月 NT$' + m.price));
    if (m.cancelAtPeriodEnd) { box.appendChild(row('看到', day(d.paidUntil))); box.appendChild(row('之後', '不再扣款')); }
    else if (m.status === 'past_due') box.appendChild(say('這個月扣款沒有成功，傳送門會再試。請確認信用卡能不能用。', true));
    else { box.appendChild(row('這一期到', day(d.paidUntil))); box.appendChild(row('下次扣款', day(m.nextCharge))); }
    var a = el('p'); var go = el('a', '看會員文章和影片', MAIN + ';display:inline-block;text-decoration:none'); go.href = '/members/'; a.appendChild(go); box.appendChild(a);
    if (m.cancelAtPeriodEnd) box.appendChild(btn('恢復訂閱', SUB, function (b) { act(b, 'resume', '已恢復，' + day(d.paidUntil) + ' 會照常扣款'); }));
    else box.appendChild(btn('取消訂閱', SUB, function (b) {
      var w = el('div', '', 'border:1px solid #d9cfbb;border-radius:12px;padding:12px 16px;margin-top:10px');
      w.appendChild(el('p', '確定要取消嗎？取消後看到 ' + day(d.paidUntil) + '，之後不再扣款。', 'margin:0 0 6px'));
      w.appendChild(btn('確定取消', MAIN, function (c) { act(c, 'cancel', '已取消，之後不再扣款'); })); w.appendChild(btn('先不要', SUB, function () { w.remove(); b.hidden = false; }));
      b.hidden = true; box.appendChild(w);
    }));
  }
  var tries = 0;
  function poll() {
    api('status?id=' + encodeURIComponent(payId)).then(function (d) {
      if (d._status === 200 && d.payment === 'active') { history.replaceState(null, '', '/members/plus/'); draw(d, '付款完成，你已經是付費會員'); return; }
      if (d._status === 200 && ['failed', 'expired'].indexOf(d.payment) >= 0) { history.replaceState(null, '', '/members/plus/'); draw(d, '', '這次付款沒有完成，可以再試一次'); return; }
      if (d._status === 404) { api('my').then(function (m) { draw(m); }); return; }
      if (d._status === 401) { box.textContent = ''; box.appendChild(say('登入過期了，重新登入就能看到付款結果。已經付款的話，不要再付一次。', true));
        var a = el('a', '重新登入', MAIN + ';display:inline-block;text-decoration:none'); a.href = '/member/login?return=' + encodeURIComponent('/members/plus/?sub=' + payId); box.appendChild(a); return; }
      if (++tries < 24) { setTimeout(poll, 5000); return; }
      box.textContent = ''; box.appendChild(say('付款還在確認，請先不要重複付款。過幾分鐘再重新整理這一頁。'));
    });
  }
  if (/^jym_/.test(payId)) { box.textContent = ''; box.appendChild(el('p', '正在確認付款，請稍等，不要重複付款…')); poll(); }
  else api('my').then(function (d) { if (canceled) history.replaceState(null, '', '/members/plus/'); draw(d, '', canceled ? '你離開了付款頁，這次沒有完成付款' : ''); });
})();
