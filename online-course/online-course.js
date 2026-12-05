/* 線上課前台｜2026-12-05
   江江：「學員先登入官網會員，在官網按購買，跳傳送門付款，付完回官網課程就開好」「盡量不要跳來跳去」。
   做法：同一分頁跳傳送門付款頁，付完傳送門帶回本頁 ?paid=<訂單>，本頁自動查狀態到開課為止。
   後端：cloudflare/course.mjs（/member/course/*）。所有文字一律 textContent，不用 innerHTML。 */
(function () {
  'use strict';
  var TOPIC = 'line-ai';
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function api(path, body) {
    var headers = { Accept: 'application/json' };
    if (body) { headers['Content-Type'] = 'application/json'; headers['X-JY-Member'] = '1'; }
    return fetch(path, { method: body ? 'POST' : 'GET', headers: headers, body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { d._status = r.status; return d; }); });
  }
  function clear(n) { n.textContent = ''; return n; }
  var LOGIN = '/member/login?return=' + encodeURIComponent('/online-course/');
  function loginLink(text) { var a = el('a', 'btn', text || '用 Google 登入'); a.href = LOGIN; return a; }

  /* ── 付款返回：?paid=<id> 自動查到開課；?canceled=<id> 顯示沒付成 ── */
  function handleReturn() {
    var q = new URLSearchParams(location.search);
    var paid = q.get('paid'), canceled = q.get('canceled');
    var box = $('oc-banner');
    if (canceled) { box.appendChild(el('p', 'banner', '這次沒有付款，課程沒有開通。想買的話，下面再按一次購買就好。')); return; }
    if (!paid || !/^jyc_[A-Za-z0-9_-]{20,40}$/.test(paid)) return;
    var p = el('p', 'banner', '付款確認中，請不要關閉這頁…'); box.appendChild(p);
    var tries = 0;
    (function poll() {
      tries++;
      api('/member/course/status?id=' + encodeURIComponent(paid)).then(function (d) {
        if (d.status === 'paid') {
          p.textContent = '付款完成，課程已經開通 🎉 下面「我的課程」就看得到，會員專區也會一直留著。';
          history.replaceState(null, '', '/online-course/');
          loadShop(); loadMy();
        } else if (d.status === 'failed') {
          p.textContent = '這筆付款沒有成功，課程沒有開通。可以回下面再按一次購買。';
        } else if (d.status === 'expired') {
          p.textContent = '付款頁已經逾時。如果你其實已經付款，稍後重新整理這頁，網站會再向傳送門確認一次；超過一小時還沒開通，請聯絡江江並附上付款時間。';
        } else if (d.status === 'refunded') {
          p.textContent = '這筆訂單已經退款，課程權限已收回。';
        } else if (d._status === 404 || d._status === 400) {
          p.textContent = '找不到這筆訂單。請確認登入的是付款時同一個 Google 帳號；有問題請聯絡江江。';
        } else if (d._status === 503) {
          p.textContent = '線上課暫時無法使用，請稍後重新整理這頁。';
        } else if (d._status === 401) {
          p.textContent = '請先用付款時同一個 Google 帳號登入，才看得到這筆訂單。'; p.appendChild(document.createTextNode(' ')); p.appendChild(loginLink());
        } else if (tries < 40) setTimeout(poll, tries < 10 ? 3000 : 6000);
        else p.textContent = '銀行還在確認這筆付款。可以先離開，稍後重新整理這頁，網站會再確認一次；超過一小時還沒開通，請聯絡江江並附上付款時間。';
      }).catch(function () { if (tries < 40) setTimeout(poll, 6000); });
    })();
  }

  /* ── 課程方案與購買 ── */
  function loadShop() {
    var box = $('oc-shop');
    api('/member/course/catalog?topic=' + TOPIC).then(function (d) {
      clear(box);
      if (d._status === 503) { box.appendChild(el('p', 'note', '線上課準備中，還沒開賣。')); return; }
      if (!d.offers || !d.offers.length) { box.appendChild(el('p', 'note', '課程還在錄製與整理中，開賣後會在這裡出現。')); return; }
      d.offers.forEach(function (o) {
        var c = el('div', 'card');
        var h = el('h3', null, o.title); c.appendChild(h);
        c.appendChild(el('span', 'price', 'NT$' + o.price));
        var ul = el('ul');
        o.units.forEach(function (u) { var li = el('li', null, u.title); if (u.owned) li.appendChild(el('span', 'owned', '（已擁有）')); ul.appendChild(li); });
        c.appendChild(ul);
        if (o.ownedAll) { c.appendChild(el('p', 'owned', '這個方案的單元你都已經有了。')); box.appendChild(c); return; }
        if (!d.loggedIn) { var p0 = el('p', 'note', '先登入官網會員再購買，買完的課會跟著你的帳號。'); c.appendChild(p0); c.appendChild(loginLink('登入後購買')); box.appendChild(c); return; }
        var lab = el('label', 'agree'); var cb = el('input'); cb.type = 'checkbox';
        lab.appendChild(cb);
        lab.appendChild(el('span', null, '我了解這是線上影音課程，付款後立即開通觀看；退款方式依購買頁說明。'));
        c.appendChild(lab);
        var buy = el('button', 'btn', '前往付款'); buy.type = 'button'; buy.disabled = true;
        var msg = el('div', 'msg');
        cb.addEventListener('change', function () { buy.disabled = !cb.checked; });
        buy.addEventListener('click', function () {
          buy.disabled = true; msg.textContent = '正在建立付款頁…';
          api('/member/course/checkout', { offerId: o.id, agree: true }).then(function (r) {
            if (r._status === 200 && r.checkoutUrl && /^https:\/\/([a-z0-9-]+\.)*portaly\.(ai|cc)\//.test(r.checkoutUrl)) { location.href = r.checkoutUrl; return; }
            msg.textContent = r.error || '暫時無法建立付款頁，請稍後再試'; buy.disabled = !cb.checked;
          }).catch(function () { msg.textContent = '連線失敗，請稍後再試'; buy.disabled = !cb.checked; });
        });
        c.appendChild(buy); c.appendChild(el('p', 'note', '會在同一個分頁打開傳送門付款，付完自動回到這頁。')); c.appendChild(msg);
        box.appendChild(c);
      });
    }).catch(function () { clear(box).appendChild(el('p', 'note', '暫時載入不了，請稍後再試。')); });
  }

  /* ── 我的課程與看課 ── */
  function loadMy() {
    var box = $('oc-my');
    api('/member/course/my').then(function (d) {
      clear(box);
      if (d._status === 401) { box.appendChild(el('p', 'note', '登入後就看得到你買過的課。')); box.appendChild(loginLink()); return; }
      if (d._status !== 200) { box.appendChild(el('p', 'note', '線上課準備中。')); return; }
      if (!d.courses.length) { box.appendChild(el('p', 'note', '還沒有買過的課。')); return; }
      d.courses.forEach(function (c) {
        var card = el('div', 'card'); card.appendChild(el('h3', null, c.title));
        if (c.minutes) card.appendChild(el('span', 'note', c.minutes + ' 分鐘'));
        if (!c.playable) { card.appendChild(el('p', 'note', '影片準備中，上傳後就能看。')); box.appendChild(card); return; }
        var play = el('button', 'btn ghost', '播放'); play.type = 'button';
        var msg = el('div', 'msg');
        play.addEventListener('click', function () {
          play.disabled = true;
          api('/member/course/play?unit=' + encodeURIComponent(c.unit)).then(function (r) {
            if (r.iframe && /^https:\/\/customer-[a-z0-9]+\.cloudflarestream\.com\//.test(r.iframe)) {
              var wrap = el('div', 'player'); var f = el('iframe');
              f.src = r.iframe; f.allow = 'accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true; f.title = c.title;
              wrap.appendChild(f); card.replaceChild(wrap, play);
            } else { msg.textContent = r.error || '暫時無法播放'; play.disabled = false; }
          }).catch(function () { msg.textContent = '連線失敗'; play.disabled = false; });
        });
        card.appendChild(play); card.appendChild(msg); box.appendChild(card);
      });
    }).catch(function () { clear(box).appendChild(el('p', 'note', '暫時載入不了。')); });
  }

  /* ── 咪卡三題選課（規則式） ── */
  var LABEL = { recommend: '建議', owned: '已買', skip: '可跳過' };
  function loadMika() {
    var box = $('oc-mika');
    api('/member/course/advisor?topic=' + TOPIC).then(function (d) {
      clear(box);
      if (d._status !== 200 || !d.questions) { box.appendChild(el('p', 'note', '選課小幫手準備中。')); return; }
      var answers = {};
      var go = el('button', 'btn', '幫我排'); go.type = 'button'; go.disabled = true;
      d.questions.forEach(function (q) {
        var wrap = el('div', 'q'); wrap.appendChild(el('p', null, q.text));
        var opts = el('div', 'opts'); opts.setAttribute('role', 'group'); opts.setAttribute('aria-label', q.text);
        var bs = [];
        q.options.forEach(function (o) {
          var b = el('button', null, o.label); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
          b.addEventListener('click', function () {
            answers[q.id] = o.value; bs.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
            go.disabled = d.questions.some(function (qq) { return !answers[qq.id]; });
          });
          bs.push(b); opts.appendChild(b);
        });
        wrap.appendChild(opts); box.appendChild(wrap);
      });
      var out = el('div');
      go.addEventListener('click', function () {
        go.disabled = true;
        api('/member/course/advisor', { topic: TOPIC, answers: answers }).then(function (r) {
          go.disabled = false; clear(out);
          if (r._status !== 200) { out.appendChild(el('p', 'msg', r.error || '暫時排不出來')); return; }
          if (!r.path.length) { out.appendChild(el('p', 'note', '目前的課程還沒有對應你目標的單元，之後錄好會補上。')); return; }
          var ol = el('ol', 'path');
          r.path.forEach(function (p) {
            var li = el('li', null, p.title);
            li.appendChild(el('span', 'tag ' + p.status, LABEL[p.status] || ''));
            li.appendChild(el('div', 'note', p.reason + (p.forSale || p.status === 'owned' ? '' : '（尚未開賣）')));
            ol.appendChild(li);
          });
          out.appendChild(ol); out.appendChild(el('p', 'note', r.tip));
        }).catch(function () { go.disabled = false; clear(out).appendChild(el('p', 'msg', '連線失敗')); });
      });
      box.appendChild(go); box.appendChild(out);
    }).catch(function () { clear(box).appendChild(el('p', 'note', '選課小幫手準備中。')); });
  }

  handleReturn(); loadMika(); loadShop(); loadMy();
})();
