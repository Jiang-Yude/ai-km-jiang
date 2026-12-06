/* 線上課前台｜2026-12-05（同日改按需購買版：能力卡、情境組合、咪卡三題選卡）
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

  /* ── 能力卡、情境組合、之後會有（2026-12-05 按需購買版）──
     江江：「重點不是買整套…按需購買」「課程跟課程之間可以連接…像卡片筆記法」。
     目錄 API 會列出所有卡與方案；forSale:false＝還沒開賣，價格是暫定。 */
  var CAT = null;
  function money(o) { return o.price ? 'NT$' + o.price : '價格未定'; }
  function priceEl(o) { var s = el('span', o.forSale ? 'price' : 'muted-price', money(o) + (o.forSale ? '' : '（暫定）')); return s; }
  function unitById(id) { return CAT && CAT.units.filter(function (u) { return u.id === id; })[0]; }
  function offerById(id) { return CAT && CAT.offers.filter(function (o) { return o.id === id; })[0]; }
  function chips(list) {
    var box = el('div', 'chips');
    list.forEach(function (c, i) {
      if (i) box.appendChild(el('span', 'plus', '＋'));
      var u = unitById(c.id);
      var label = (u && u.no ? u.no + ' ' : '') + c.title;
      var ch = el('span', 'chip' + (c.ready === false ? ' soon' : '') + (c.owned ? ' mine' : ''), label + (c.ready === false ? '（開發中）' : '') + (c.owned ? '（已擁有）' : ''));
      box.appendChild(ch);
    });
    return box;
  }
  /* 購買區：未開賣顯示暫定、組合裡有已買的卡就請改買單張、先修與門檻提醒、同意後前往付款 */
  function buyArea(o, card) {
    var wrap = el('div');
    if (o.ownedAll) { wrap.appendChild(el('p', 'owned', '這些卡你都有了，到下面「我的課程」看。')); return wrap; }
    var have = o.units.filter(function (u) { return u.owned; });
    if (have.length && o.kind === 'combo') {
      wrap.appendChild(el('p', 'hint', '你已經有「' + have.map(function (u) { return u.title; }).join('、') + '」，改買剩下的單張就好，不用重複付。'));
      return wrap;
    }
    // 先修提醒（不強制）與自備門檻
    o.units.forEach(function (ref) {
      var u = unitById(ref.id); if (!u) return;
      if (u.needs) wrap.appendChild(el('p', 'warn', '⚠ ' + u.needs + '。沒有的話，可以改選 Gemini 版。'));
    });
    if (o.kind !== 'combo') {
      var u0 = unitById(o.units[0].id);
      (u0 && u0.prereq || []).forEach(function (pid) {
        var pu = unitById(pid); if (!pu || pu.owned) return;
        wrap.appendChild(el('p', 'hint', '建議先會 ' + pu.no + '「' + pu.title + '」。如果你' + (pu.check || '已經會了') + '，可以直接買這張。'));
      });
    }
    if (!o.forSale) { var b0 = el('button', 'btn', '尚未開賣'); b0.type = 'button'; b0.disabled = true; wrap.appendChild(b0); return wrap; }
    if (!CAT.loggedIn) { wrap.appendChild(el('p', 'note', '先登入官網會員再購買，買完的卡會跟著你的帳號。')); wrap.appendChild(loginLink('登入後購買')); return wrap; }
    var lab = el('label', 'agree'); var cb = el('input'); cb.type = 'checkbox';
    lab.appendChild(cb);
    lab.appendChild(el('span', null, '我了解這是線上影音課程，付款後立即開通觀看；退款方式依購買頁說明。'));
    wrap.appendChild(lab);
    var buy = el('button', 'btn', '前往付款 ' + money(o)); buy.type = 'button'; buy.disabled = true;
    var msg = el('div', 'msg');
    cb.addEventListener('change', function () { buy.disabled = !cb.checked; });
    buy.addEventListener('click', function () {
      buy.disabled = true; msg.textContent = '正在建立付款頁…';
      api('/member/course/checkout', { offerId: o.id, agree: true }).then(function (r) {
        if (r._status === 200 && r.checkoutUrl && /^https:\/\/([a-z0-9-]+\.)*portaly\.(ai|cc)\//.test(r.checkoutUrl)) { location.href = r.checkoutUrl; return; }
        msg.textContent = r.error || '暫時無法建立付款頁，請稍後再試'; buy.disabled = !cb.checked;
      }).catch(function () { msg.textContent = '連線失敗，請稍後再試'; buy.disabled = !cb.checked; });
    });
    wrap.appendChild(buy); wrap.appendChild(el('p', 'note', '同一個分頁打開傳送門付款，付完自動回到這頁。')); wrap.appendChild(msg);
    return wrap;
  }
  function renderCatalog() {
    var combos = clear($('oc-combo')), cards = clear($('oc-cards')), fut = clear($('oc-future')), cross = clear($('oc-cross')), draft = clear($('oc-draft'));
    if (!CAT.offers.some(function (o) { return o.forSale; })) draft.appendChild(el('p', 'draft-note', '還沒開賣：下面的價格都是暫定，開賣前會再調整。'));
    CAT.offers.filter(function (o) { return o.kind === 'combo' && o.listed; }).forEach(function (o) {
      var c = el('div', 'card'); var g = el('div', 'grow');
      g.appendChild(el('h3', null, o.title));
      if (o.scenario) g.appendChild(el('p', null, o.scenario));
      g.appendChild(chips(o.units));
      c.appendChild(g); c.appendChild(priceEl(o)); c.appendChild(buyArea(o, c)); combos.appendChild(c);
    });
    if (!combos.firstChild) combos.appendChild(el('p', 'note', '組合整理中。'));
    CAT.units.forEach(function (u) {
      var o = offerById('unit:' + u.id); if (!o) return;
      var c = el('div', 'card'); var g = el('div', 'grow');
      var h = el('h3'); h.appendChild(el('span', 'no', u.no)); h.appendChild(document.createTextNode(u.title)); g.appendChild(h);
      if (u.owned) g.appendChild(el('span', 'tag owned', '已擁有'));
      g.appendChild(el('p', null, '學完能做到：' + u.outcome));
      g.appendChild(el('p', 'note', u.format));
      if (u.prereq.length) g.appendChild(el('p', 'note', '建議先會：' + u.prereq.map(function (id) { var p = unitById(id); return p ? p.no : id; }).join('、')));
      if (u.needs) g.appendChild(el('span', 'tag recommend', u.needs));
      c.appendChild(g); c.appendChild(priceEl(o));
      if (u.owned) c.appendChild(el('p', 'owned', '到下面「我的課程」開始看。')); else c.appendChild(buyArea(o, c));
      cards.appendChild(c);
    });
    (CAT.cross || []).forEach(function (x) {
      var c = el('div', 'card'); c.appendChild(el('h3', null, '組合示意：' + x.title)); c.appendChild(chips(x.cards));
      if (x.note) c.appendChild(el('p', 'note', x.note));
      c.appendChild(el('p', 'note', '現在能先買已上線的卡，把照片自動存好；剪片那張上線後再加購。'));
      cross.appendChild(c);
    });
    (CAT.future || []).forEach(function (f) {
      var c = el('div', 'card'); c.appendChild(el('h3', null, f.title)); c.appendChild(el('p', null, f.outcome)); c.appendChild(el('span', 'tag skip', '開發中'));
      fut.appendChild(c);
    });
  }
  var catReady = null;
  function loadShop() {
    catReady = api('/member/course/catalog?topic=' + TOPIC).then(function (d) {
      if (d._status !== 200 || !d.units) {
        ['oc-combo', 'oc-cards'].forEach(function (id) { clear($(id)).appendChild(el('p', 'note', d._status === 503 ? '線上課準備中，還沒開賣。' : '暫時載入不了，請稍後再試。')); });
        return;
      }
      CAT = d; renderCatalog();
    }).catch(function () { clear($('oc-cards')).appendChild(el('p', 'note', '暫時載入不了，請稍後再試。')); });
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
            if (r.src && /^\/member\/course\/video\?unit=[a-z0-9-]+$/.test(r.src)) {
              var wrap = el('div', 'player'); var v = el('video');
              v.src = r.src; v.controls = true; v.preload = 'metadata'; v.setAttribute('playsinline', '');
              v.setAttribute('controlsList', 'nodownload'); v.addEventListener('contextmenu', function (e) { e.preventDefault(); });
              wrap.appendChild(v); card.replaceChild(wrap, play); v.play().catch(function () {});
            } else { msg.textContent = r.error || '暫時無法播放'; play.disabled = false; }
          }).catch(function () { msg.textContent = '連線失敗'; play.disabled = false; });
        });
        card.appendChild(play); card.appendChild(msg); box.appendChild(card);
      });
    }).catch(function () { clear(box).appendChild(el('p', 'note', '暫時載入不了。')); });
  }

  /* ── 咪卡三題選卡（規則式）：目標可複選；選了小秘書才問 AI 題；結果直接給吻合的方案 ── */
  var LABEL = { recommend: '要買', owned: '已擁有', skip: '可跳過' };
  function loadMika() {
    var box = $('oc-mika');
    api('/member/course/advisor?topic=' + TOPIC).then(function (d) {
      clear(box);
      if (d._status !== 200 || !d.questions) { box.appendChild(el('p', 'note', '選卡小幫手準備中。')); return; }
      var answers = {};
      var go = el('button', 'btn', '幫我排'); go.type = 'button'; go.disabled = true;
      var rows = [];
      function shown(q) { return !q.when || Object.keys(q.when).every(function (k) { var v = answers[k]; v = Array.isArray(v) ? v : v ? [v] : []; return v.some(function (x) { return q.when[k].indexOf(x) >= 0; }); }); }
      function refresh() {
        rows.forEach(function (r) { var on = shown(r.q); r.wrap.hidden = !on; if (!on) { delete answers[r.q.id]; r.bs.forEach(function (x) { x.setAttribute('aria-pressed', 'false'); }); } });
        go.disabled = d.questions.some(function (q) { if (!shown(q)) return false; var v = answers[q.id]; return !v || (Array.isArray(v) && !v.length); });
      }
      d.questions.forEach(function (q) {
        var wrap = el('div', 'q'); wrap.appendChild(el('p', null, q.text));
        var opts = el('div', 'opts'); opts.setAttribute('role', 'group'); opts.setAttribute('aria-label', q.text);
        var bs = [];
        q.options.forEach(function (o) {
          var b = el('button', null, o.label); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
          b.addEventListener('click', function () {
            if (q.multi) {
              var cur = answers[q.id] || []; var i = cur.indexOf(o.value);
              if (i >= 0) cur.splice(i, 1); else cur.push(o.value);
              answers[q.id] = cur; b.setAttribute('aria-pressed', String(i < 0));
            } else { answers[q.id] = o.value; bs.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); }
            refresh();
          });
          bs.push(b); opts.appendChild(b);
        });
        wrap.appendChild(opts); box.appendChild(wrap); rows.push({ q: q, wrap: wrap, bs: bs });
      });
      var out = el('div');
      go.addEventListener('click', function () {
        go.disabled = true;
        // 等目錄載好再顯示推薦（推薦結果要用目錄裡的價格與購買區）
        Promise.all([api('/member/course/advisor', { topic: TOPIC, answers: answers }), catReady]).then(function (all) { var r = all[0];
          go.disabled = false; clear(out);
          if (r._status !== 200) { out.appendChild(el('p', 'msg', r.error || '暫時排不出來')); return; }
          var res = el('div', 'result');
          res.appendChild(el('h3', null, '咪卡建議你'));
          var ol = el('ol', 'path');
          r.path.forEach(function (p) {
            var li = el('li', null, (p.no ? p.no + ' ' : '') + p.title);
            li.appendChild(el('span', 'tag ' + p.status, LABEL[p.status] || ''));
            li.appendChild(el('div', 'note', p.reason + (p.needs ? '（' + p.needs + '）' : '')));
            ol.appendChild(li);
          });
          res.appendChild(ol);
          (r.notes || []).forEach(function (n) { res.appendChild(el('p', 'hint', n)); });
          res.appendChild(el('p', 'note', r.tip));
          var o = r.offer && CAT ? offerById(r.offer.id) : null;
          if (o) {
            res.appendChild(el('p', null, '這次要買：' + o.title));
            res.appendChild(priceEl(o)); res.appendChild(buyArea(o, res));
          }
          res.appendChild(el('p', 'note', '想自己調整？到下面「所有能力卡」單張挑。'));
          out.appendChild(res);
        }).catch(function () { go.disabled = false; clear(out).appendChild(el('p', 'msg', '連線失敗')); });
      });
      box.appendChild(go); box.appendChild(out); refresh();
    }).catch(function () { clear(box).appendChild(el('p', 'note', '選卡小幫手準備中。')); });
  }

  handleReturn(); loadShop(); loadMika(); loadMy();
})();
