/* 線上課前台｜2026-12-06 正式版（江江認可的 v2 版面＋真資料）
   江江：「學員登錄之後他就可以看，他可以買，買了就直接跳…用最短的步驟」「盡量不要跳來跳去」。
   做法：同一分頁跳傳送門付款頁，付完傳送門帶回本頁 ?paid=<訂單>，本頁自動查狀態到開課為止。
   後端：cloudflare/course.mjs（/member/course/*）。所有文字一律 textContent，不用 innerHTML。
   v1 版（12-05）的購買防呆照搬：組合裡有已買的卡請改買單張、先修提醒、自備門檻、同意購買說明才開付款頁。 */
(function () {
  'use strict';
  var TOPIC = 'line-ai';
  var TOPIC_NAME = 'LINE 接 AI 應用';
  var LOGIN = '/member/login?return=' + encodeURIComponent('/online-course/');
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function api(path, body) {
    var headers = { Accept: 'application/json' };
    if (body) { headers['Content-Type'] = 'application/json'; headers['X-JY-Member'] = '1'; }
    return fetch(path, { method: body ? 'POST' : 'GET', headers: headers, body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { d._status = r.status; return d; }); });
  }
  function money(n) { return 'NT$' + Number(n).toLocaleString('en-US'); }
  function cover(no) { return 'img/' + no + '.jpg?v=20261207'; }  // 12-07 封面換示意圖，加版本號避免看到快取舊圖
  function loginLink(text) { var a = el('a', 'btn sm', text || '用 Google 登入'); a.href = LOGIN; return a; }

  /* 顯示文案（江江認可的 v2）：只改顯示文字，資料以後端目錄為準；沒有對應文案就用目錄原文 */
  var UNIT_COPY = {
    'line-ai-01-basic': { color: 'var(--mint)', head: '群組訊息自動存進 Google 試算表', desc: '把 LINE 官方帳號接好。之後群組裡的訊息，會自己記進試算表。', tags: [['first', '建議第一張']] },
    'line-ai-02-secretary-gemini': { color: 'var(--sky)', head: '群組講好的約，AI 幫你排進行事曆', desc: 'AI 讀群組訊息，把約定排進行事曆和待辦，每天早晚跟你回報。用 Gemini 做。', tags: [['', '建議先會 01']] },
    'line-ai-03-secretary-chatgpt': { color: 'var(--lav)', head: '同一個小秘書，改用 ChatGPT 做', desc: '做到的事和 02 一樣，適合已經在付費用 ChatGPT Plus 的人。', tags: [['need', '需自備 ChatGPT Plus'], ['', '建議先會 01']] },
    'line-ai-04-drive': { color: 'var(--peach)', head: '群組照片、檔案自動存進雲端硬碟', desc: '照片、檔案丟進群組，就自動存到 Google 雲端硬碟，不會過期。', tags: [['', '建議先會 01']] },
  };
  var Q_COPY = {
    goal: { text: '你想讓 LINE 群組幫你做什麼？', sub: '可以選好幾個', opts: {
      secretary: ['記住約定', '群組講好的約，自動排進行事曆，早晚整理成清單'],
      backup: ['留住照片和檔案', '群組的照片、檔案，自動存進雲端硬碟'],
      video: ['照片變影片', '活動照片丟群組，自動剪成影片'],
      sheet: ['留住訊息', '群組訊息自動存進 Google 試算表'] } },
    ai: { text: '小秘書要用哪個 AI？', sub: '', opts: { gemini: ['Gemini', ''], plus: ['ChatGPT', '我有付費的 Plus'], free: ['ChatGPT', '我沒有 Plus'], undecided: ['還沒決定', ''] } },
    done: { text: '你的群組訊息，現在會自動存進 Google 試算表嗎？', sub: '', opts: { sheet: ['會，已經接好了', ''], oa: ['有 LINE 官方帳號，還沒接', ''], none: ['還沒有 LINE 官方帳號', ''], unsure: ['不確定', ''] } },
  };
  var Q_ORDER = { done: ['sheet', 'oa', 'none', 'unsure'] };
  var COMBO_COPY = {
    'combo:line-secretary-gemini': '群組講好的約，AI 排進行事曆，早晚整理成清單，打開看就不漏',
    'combo:line-secretary-chatgpt': '同一個小秘書，用你已經在付費的 ChatGPT Plus 做',
    'combo:line-photo-backup': '活動照片丟進群組，自動存進雲端硬碟，不怕過期',
  };
  function copyOf(u) { return UNIT_COPY[u.id] || { color: 'var(--mint)', head: u.outcome, desc: u.outcome, tags: [] }; }

  var CAT = null;
  function unitById(id) { return CAT.units.filter(function (u) { return u.id === id; })[0]; }
  function offerById(id) { return CAT.offers.filter(function (o) { return o.id === id; })[0]; }
  function anyForSale() { return CAT.offers.some(function (o) { return o.forSale; }); }
  function tbd() { return el('span', 'tbd', '暫定'); }
  function priceEl(o) { var p = el('div', 'price'); p.appendChild(el('span', '', money(o.price))); if (!o.forSale) p.appendChild(tbd()); return p; }
  function chipFor(u) { var c = el('span', 'chip'); var no = el('span', 'no', u.no); no.style.setProperty('--c', copyOf(u).color); c.appendChild(no); c.appendChild(el('span', '', u.title)); return c; }

  /* ── 看詳情：江江 12-07「不要直接在那一頁就可以點進去買…可以先寫價格，但是點進去看，才會有詳細的一些限制」
     「查證到幾月幾號哪些功能能用、哪些不能用」→ 卡片只放價格＋「看詳情」，詳情裡寫限制與查證日期，購買按鈕放在詳情裡。 ── */
  var CHECKED = '2026-12-07';
  var LIMITS = {
    '02': ['Gemini 目前不會主動跳通知，早晚報告要到 Gemini 的「已排定」看。'],
    '03': ['ChatGPT Plus 每月 20 美元。現在會主動跳提醒，手機關著也會跳。'],
  };
  function detailButton(o, small) {
    var b = el('button', 'btn' + (small ? ' sm ghost' : ''), '看詳情'); b.type = 'button';
    b.addEventListener('click', function () { openDetail(o); });
    return b;
  }
  function openDetail(o) {
    var old = document.querySelector('.oc-detail'); if (old) old.remove();
    var wrap = el('div', 'oc-detail'); wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true');
    var panel = el('div', 'oc-panel'); var close = el('button', 'oc-x', '關閉'); close.type = 'button';
    function shut() { wrap.remove(); document.removeEventListener('keydown', esc); }
    function esc(e) { if (e.key === 'Escape') shut(); }
    close.addEventListener('click', shut); wrap.addEventListener('click', function (e) { if (e.target === wrap) shut(); });
    document.addEventListener('keydown', esc);
    panel.appendChild(close);
    panel.appendChild(el('h3', '', o.kind === 'combo' ? (COMBO_COPY[o.id] || o.title) : o.title));
    panel.appendChild(priceEl(o));
    var units = o.units.map(function (r) { return unitById(r.id); }).filter(Boolean);
    var sec = el('div', 'oc-sec'); sec.appendChild(el('h4', '', '包含'));
    var ul = el('ul'); units.forEach(function (u) { ul.appendChild(el('li', '', u.no + ' ' + u.title + '：' + u.outcome)); }); sec.appendChild(ul); panel.appendChild(sec);
    var fmt = units[0] && units[0].format; if (fmt) { var s2 = el('div', 'oc-sec'); s2.appendChild(el('h4', '', '每堂都有')); s2.appendChild(el('p', '', fmt)); panel.appendChild(s2); }
    var lim = []; units.forEach(function (u) {
      if (u.needs) lim.push(u.no + '：' + u.needs + '。');
      (LIMITS[u.no] || []).forEach(function (t) { lim.push(u.no + '：' + t); });
      if (o.kind !== 'combo') (u.prereq || []).forEach(function (pid) { var pu = unitById(pid); if (pu && !pu.owned) lim.push('建議先會 ' + pu.no + '「' + pu.title + '」。'); });
    });
    var s3 = el('div', 'oc-sec'); s3.appendChild(el('h4', '', '限制和要準備的'));
    if (lim.length) { var ul3 = el('ul'); lim.forEach(function (t) { ul3.appendChild(el('li', '', t)); }); s3.appendChild(ul3); } else s3.appendChild(el('p', '', '沒有額外限制。'));
    s3.appendChild(el('p', 'oc-date', '以上功能狀態查證至 ' + CHECKED + '。AI 工具會更新，簡報會跟著改。'));
    panel.appendChild(s3);
    var foot = el('div', 'oc-buy'); foot.appendChild(buyButton(o, foot, false)); panel.appendChild(foot);
    wrap.appendChild(panel); document.body.appendChild(wrap); close.focus();
  }

  /* ── 購買：按「購買」打開確認框；先修、門檻、同意購買說明，同一分頁跳傳送門 ── */
  function buyButton(o, host, small) {
    var b = el('button', 'btn' + (small ? ' sm' : ''), o.forSale ? '購買 ' + money(o.price) : '尚未開賣');
    b.type = 'button';
    if (!o.forSale) { b.disabled = true; return b; }
    b.addEventListener('click', function () {
      var old = host.querySelector('.buybox'); if (old) { old.remove(); return; }
      host.appendChild(buyBox(o));
    });
    return b;
  }
  function buyBox(o) {
    var box = el('div', 'buybox');
    if (o.ownedAll) {
      var viaMember = o.units.some(function (ref) { var u = unitById(ref.id); return u && u.member; });
      box.appendChild(el('p', 'hint', viaMember ? '你已有會員權限，這些課可以直接看，到下面「我的課程」播放。' : '這些課你都有了，到下面「我的課程」看。'));
      return box;
    }
    var have = o.units.filter(function (u) { return u.owned; });
    if (have.length) { box.appendChild(el('p', 'hint', '你已經有「' + have.map(function (u) { return u.title; }).join('、') + '」，改買剩下的單堂就好，不用重複付。')); return box; }
    o.units.forEach(function (ref) { var u = unitById(ref.id); if (u && u.needs) box.appendChild(el('p', 'warn', u.needs + '。沒有的話，可以改選 Gemini 版。')); });
    // 12-09 江江定：沒買先修課的，按購買先問一句「會了嗎」，答會了才出現付款，不強制
    var tgt = box;
    if (o.kind !== 'combo') {
      var u0 = unitById(o.units[0].id);
      var miss = (u0 && u0.prereq || []).map(unitById).filter(function (pu) { return pu && !pu.owned; });
      if (miss.length) {
        var pu = miss[0], pre = offerById('unit:' + pu.id);
        var ask = el('div', 'preask');
        ask.appendChild(el('p', 'hint', '先確認一下：你' + (pu.check || '已經會 ' + pu.no) + '了嗎？這堂接在 ' + pu.no + '「' + pu.title + '」做好的串接上。'));
        var row = el('div', 'prebtns');
        var yes = el('button', 'btn sm', '會了，繼續購買'); yes.type = 'button';
        var no = el('button', 'btn sm ghost', '還不會，先看 ' + pu.no); no.type = 'button';
        row.appendChild(yes); row.appendChild(no); ask.appendChild(row); box.appendChild(ask);
        tgt = el('div', 'rest'); tgt.hidden = true; box.appendChild(tgt);
        yes.addEventListener('click', function () { ask.remove(); tgt.hidden = false; });
        no.addEventListener('click', function () { if (pre) openDetail(pre); });
      }
    }
    if (!CAT.loggedIn) {
      tgt.appendChild(el('p', 'note', '先用 Google 登入官網會員再購買，買過的課會跟著你的帳號。'));
      tgt.appendChild(loginLink('登入後購買'));
      return box;
    }
    var lab = el('label', 'agree'); var cb = el('input'); cb.type = 'checkbox';
    lab.appendChild(cb); lab.appendChild(el('span', '', '我了解這是線上影音課程，付款後立即開通觀看；付款後 7 天內可以無條件全額退費。'));
    tgt.appendChild(lab);
    var go = el('button', 'btn coral sm', '前往付款 ' + money(o.price)); go.type = 'button'; go.disabled = true;
    var err = el('p', 'err');
    cb.addEventListener('change', function () { go.disabled = !cb.checked; });
    go.addEventListener('click', function () {
      go.disabled = true; err.textContent = '正在建立付款頁…';
      api('/member/course/checkout', { offerId: o.id, agree: true }).then(function (r) {
        if (r._status === 200 && r.checkoutUrl && /^https:\/\/([a-z0-9-]+\.)*portaly\.(ai|cc)\//.test(r.checkoutUrl)) { location.href = r.checkoutUrl; return; }
        err.textContent = r.error || '暫時無法建立付款頁，請稍後再試';
        if (r.checkoutUrl && /^https:\/\/([a-z0-9-]+\.)*portaly\.(ai|cc)\//.test(r.checkoutUrl)) {
          var back = el('a', '', '回去付那一筆'); back.href = r.checkoutUrl; err.appendChild(document.createTextNode(' ')); err.appendChild(back);
        }
        if (r._status === 401) { err.appendChild(document.createTextNode(' ')); err.appendChild(loginLink()); }
        go.disabled = !cb.checked;
      }).catch(function () { err.textContent = '連線失敗，請稍後再試'; go.disabled = !cb.checked; });
    });
    tgt.appendChild(go);
    tgt.appendChild(el('p', 'note', '在同一個分頁打開傳送門付款，付完自動回到這頁。'));
    tgt.appendChild(err);
    return box;
  }

  /* ── 咪卡三題 ── */
  var QS = null, state = { goal: [], ai: '', done: '' }, qNodes = {}, results = {};
  function shown(q) { return !q.when || Object.keys(q.when).every(function (k) { var v = state[k]; v = Array.isArray(v) ? v : v ? [v] : []; return v.some(function (x) { return q.when[k].indexOf(x) >= 0; }); }); }
  function buildQuestions() {
    var box = $('questions');
    QS.questions.forEach(function (q) {
      var copy = Q_COPY[q.id] || { text: q.text, sub: '', opts: {} };
      var card = el('div', 'q'); var title = el('div', 'q-title'); var no = el('span', 'q-no');
      title.appendChild(no); title.appendChild(el('span', '', copy.text)); card.appendChild(title);
      if (copy.sub) card.appendChild(el('p', 'q-sub', copy.sub));
      var opts = el('div', 'opts' + (q.multi ? '' : ' two')); opts.setAttribute('role', 'group'); opts.setAttribute('aria-label', copy.text);
      var labels = {}; q.options.forEach(function (o) { labels[o.value] = o.label; });
      var values = (Q_ORDER[q.id] || q.options.map(function (o) { return o.value; })).filter(function (v) { return v in labels; });
      var btns = values.map(function (v) {
        var c = copy.opts[v] || [labels[v], ''];
        var b = el('button', 'opt' + (q.multi ? ' multi' : '')); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
        var txt = el('span', 'txt'); txt.appendChild(el('b', '', c[0])); if (c[1]) txt.appendChild(el('span', '', c[1]));
        b.appendChild(el('span', 'mark')); b.appendChild(txt);
        b.addEventListener('click', function () { choose(q, v); });
        opts.appendChild(b); return [v, b];
      });
      card.appendChild(opts); box.appendChild(card);
      qNodes[q.id] = { card: card, no: no, btns: btns, q: q };
    });
  }
  function choose(q, v) {
    var was = !!answerKey();
    if (q.multi) { var i = state[q.id].indexOf(v); if (i >= 0) state[q.id].splice(i, 1); else state[q.id].push(v); }
    else state[q.id] = v;
    QS.questions.forEach(function (x) { if (!shown(x)) state[x.id] = x.multi ? [] : ''; });
    sync();
    if (!was && answerKey() && window.matchMedia('(max-width:919px)').matches) $('result').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function answerKey() {
    var ok = QS.questions.every(function (q) { if (!shown(q)) return true; var v = state[q.id]; return Array.isArray(v) ? v.length : !!v; });
    if (!ok) return '';
    return QS.questions.filter(shown).map(function (q) { var v = state[q.id]; return q.id + '=' + (Array.isArray(v) ? v.slice().sort().join(',') : v); }).join('|');
  }
  function sync() {
    var n = 0;
    Object.keys(qNodes).forEach(function (k) {
      var x = qNodes[k], on = shown(x.q);
      x.card.hidden = !on; if (on) x.no.textContent = String(++n);
      x.btns.forEach(function (p) { var v = state[k]; var sel = Array.isArray(v) ? v.indexOf(p[0]) >= 0 : v === p[0]; p[1].setAttribute('aria-pressed', sel ? 'true' : 'false'); });
    });
    renderResult();
  }
  function resultHead() { var who = el('div', 'who'); who.appendChild(el('span', 'avatar', 'AI')); who.appendChild(el('span', '', 'AI 助教的建議')); return who; }
  function renderResult() {
    var box = $('result'); box.textContent = ''; box.appendChild(resultHead());
    var key = answerKey();
    if (!key) {
      var e = el('div', 'empty'); e.appendChild(el('p', '', '答完題目，這裡會列出你要買哪幾堂、一共多少錢。'));
      var ol = el('ol');
      QS.questions.filter(shown).forEach(function (q) { var v = state[q.id]; ol.appendChild(el('li', (Array.isArray(v) ? v.length : v) ? 'ok' : '', { goal: '想做的事', ai: '用哪個 AI', done: '現在做到哪' }[q.id] || q.text)); });
      e.appendChild(ol); box.appendChild(e); return;
    }
    if (results[key]) { drawResult(box, results[key]); return; }
    box.appendChild(el('p', 'tip', 'AI 助教在排…'));
    var answers = {}; QS.questions.filter(shown).forEach(function (q) { answers[q.id] = state[q.id]; });
    api('/member/course/advisor', { topic: TOPIC, answers: answers }).then(function (r) {
      if (r._status !== 200) { if (answerKey() === key) { box.lastChild.textContent = r.error || '暫時排不出來，請稍後再試'; } return; }
      results[key] = r; if (answerKey() === key) renderResult();
    }).catch(function () { if (answerKey() === key) box.lastChild.textContent = '連線失敗，請稍後再試'; });
  }
  function drawResult(box, r) {
    var buy = r.path.filter(function (p) { return p.status === 'recommend'; });
    var offer = r.offer && offerById(r.offer.id);
    var sum = el('div', 'sum');
    if (offer && buy.length) {
      sum.appendChild(el('p', 'say', '買這 ' + buy.length + ' 堂就夠'));
      var total = el('div', 'total'); total.appendChild(el('strong', '', money(offer.price))); if (!offer.forSale) total.appendChild(tbd()); sum.appendChild(total);
    } else if (!buy.length) {
      sum.appendChild(el('p', 'say', '這次不用買'));
      sum.appendChild(el('p', 'tip', '你想做的這件事，已經做到了。想多做一件，回第 1 題再勾一個。'));
    } else {
      sum.appendChild(el('p', 'say', '建議買這 ' + buy.length + ' 堂'));
      sum.appendChild(el('p', 'tip', '到下面「四堂課」單堂買。'));
    }
    box.appendChild(sum);
    var rows = el('ul', 'rows');
    r.path.forEach(function (p) {
      var skip = p.status !== 'recommend';
      var li = el('li', 'row' + (skip ? ' skip' : ''));
      var img = el('img'); img.src = cover(p.no); img.alt = ''; img.loading = 'lazy';
      var mid = el('div'); mid.appendChild(el('div', 't', p.no + ' ' + p.title)); mid.appendChild(el('div', 'why', p.reason + (p.needs ? '（' + p.needs + '）' : '')));
      var uo = offerById('unit:' + p.unit);
      li.appendChild(img); li.appendChild(mid); li.appendChild(el('div', 'p', p.status === 'owned' ? '已擁有' : skip ? '不用買' : uo ? money(uo.price) : ''));
      rows.appendChild(li);
    });
    box.appendChild(rows);
    (r.notes || []).forEach(function (t) { var n = el('p', 'note'); n.appendChild(el('b', '', '關於自動剪片　')); n.appendChild(document.createTextNode(t)); box.appendChild(n); });
    if (offer && r.tip) box.appendChild(el('p', 'tip', r.tip));
    var foot = el('div', 'buy');
    if (offer && buy.length) foot.appendChild(detailButton(offer, false));
    var again = el('button', 'linkbtn', '重新選'); again.type = 'button';
    again.addEventListener('click', function () { QS.questions.forEach(function (q) { state[q.id] = q.multi ? [] : ''; }); sync(); $('pick').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    foot.appendChild(again);
    box.appendChild(foot);
  }

  /* ── 四張卡、組合、之後會有 ── */
  function buildCards() {
    var grid = $('cardGrid'); grid.textContent = '';
    CAT.units.forEach(function (u) {
      var c = copyOf(u), o = offerById('unit:' + u.id);
      var card = el('article', 'card'); card.id = 'card-' + u.no;
      var cov = el('div', 'cover'); var img = el('img'); img.src = cover(u.no); img.alt = u.no + ' ' + u.title + ' 影片封面'; img.loading = 'lazy';
      cov.appendChild(img);
      var body = el('div', 'body'); var name = el('div', 'name'); var no = el('span', 'no', u.no); no.style.setProperty('--c', c.color);
      name.appendChild(no); name.appendChild(el('span', '', u.title));
      var tags = el('div', 'tags'); c.tags.forEach(function (t) { tags.appendChild(el('span', 'tag' + (t[0] ? ' ' + t[0] : ''), t[1])); });
      var foot = el('div', 'foot');
      if (u.owned) { foot.appendChild(el('span', 'mine-badge', '已擁有')); var go = el('a', 'btn sm ghost', '去看'); go.href = '#after'; foot.appendChild(go); }
      else if (o) { foot.appendChild(priceEl(o)); foot.appendChild(detailButton(o, true)); }
      body.appendChild(name); body.appendChild(el('h3', '', c.head)); body.appendChild(el('p', 'desc', c.desc)); body.appendChild(tags); body.appendChild(foot);
      card.appendChild(cov); card.appendChild(body); grid.appendChild(card);
    });
  }
  function formula(parts) { var f = el('div', 'formula'); parts.forEach(function (p, i) { if (i) f.appendChild(el('span', 'op', '＋')); f.appendChild(p); }); return f; }
  function buildCombos() {
    var list = $('comboList'); list.textContent = '';
    CAT.offers.filter(function (o) { return o.kind === 'combo' && o.listed; }).forEach(function (o) {
      var row = el('div', 'combo'); var left = el('div');
      left.appendChild(el('h3', '', COMBO_COPY[o.id] || o.scenario || o.title));
      var f = formula(o.units.map(function (x) { return chipFor(unitById(x.id)); })); f.style.marginTop = '10px'; left.appendChild(f);
      var right = el('div', 'right'); right.appendChild(priceEl(o)); right.appendChild(detailButton(o, true));
      row.appendChild(left); row.appendChild(right); list.appendChild(row);
    });
    (CAT.cross || []).forEach(function (x) {
      var row = el('div', 'combo cross'); var left = el('div');
      var ready = x.cards.filter(function (c) { return c.ready; });
      var parts = x.cards.map(function (c) { return c.ready ? chipFor(unitById(c.id)) : el('span', 'chip soon', c.title + '（製作中）'); });
      left.appendChild(el('h3', '', x.title)); var f = formula(parts); f.style.marginTop = '10px'; left.appendChild(f);
      var sub = el('p', 'sub', (x.note ? x.note + '。' : '') + '剪片那堂上線後再加購。'); sub.style.marginTop = '8px'; left.appendChild(sub);
      var right = el('div', 'right');
      right.appendChild(el('span', 'sub', '現在可以先買 ' + ready.map(function (c) { return unitById(c.id).no; }).join('＋')));
      var sumP = ready.reduce(function (n, c) { var o = offerById('unit:' + c.id); return n + (o ? o.price : 0); }, 0);
      right.appendChild(priceEl({ price: sumP, forSale: anyForSale() }));
      row.appendChild(left); row.appendChild(right); list.appendChild(row);
    });
    var fl = $('futureList'); fl.textContent = '';
    (CAT.future || []).forEach(function (f) { var li = el('li'); li.appendChild(el('b', '', f.title)); li.appendChild(document.createTextNode(f.outcome)); fl.appendChild(li); });
  }

  /* ── 交給 AI（2026-12-16）：產生一年有效的私人連結（12-16 由 7 天改），整段複製貼給自己的 AI。連結只給這個人、這個主題，重產舊的就作廢 ── */
  function agentBox() {
    var box = el('div', 'agent-box');
    box.appendChild(el('h3', '', '交給你的 AI 來做'));
    box.appendChild(el('p', '', '按一下產生你的私人連結，整段複製貼給你的 Codex、Claude 或 Gemini。它會自己讀每堂的操作說明、下載 Skills，陪你一步一步做完。登入、密碼、金鑰還是你自己按。'));
    var acts = el('div', 'acts'); var gen = el('button', 'btn sm', '產生給 AI 的連結'); gen.type = 'button'; acts.appendChild(gen); box.appendChild(acts);
    var msg = el('p', 'msg'); msg.setAttribute('aria-live', 'polite'); box.appendChild(msg);
    gen.addEventListener('click', function () {
      gen.disabled = true; msg.textContent = '產生中…';
      api('/member/course/agent-link', { topic: TOPIC }).then(function (d) {
        gen.disabled = false;
        if (!d.url || !/^https:\/\/[A-Za-z0-9.:-]+\/member\/course\/agent\/jya_[A-Za-z0-9_-]+\/$/.test(d.url)) { msg.textContent = d.error || '暫時產生不了，請稍後再試'; return; }
        var until = new Date(d.expiresAt); var two = function (n) { return (n < 10 ? '0' : '') + n; };
        var prompt = '請讀這個網址，照裡面「給 AI：請這樣做」的步驟，陪我把「' + TOPIC_NAME + '」課做完：\n' + d.url + '\n（這是我的私人課程連結，不要外傳。登入、密碼、金鑰我自己來。）';
        var old = box.querySelector('.agent-out'); if (old) old.remove();
        var out = el('div', 'agent-out');
        var ta = el('textarea'); ta.readOnly = true; ta.rows = 4; ta.value = prompt; out.appendChild(ta);
        var row = el('div', 'acts'); var cp = el('button', 'btn sm', '複製整段'); cp.type = 'button'; row.appendChild(cp); out.appendChild(row);
        cp.addEventListener('click', function () {
          (navigator.clipboard ? navigator.clipboard.writeText(prompt) : Promise.reject()).then(function () { msg.textContent = '已複製，貼給你的 AI 就可以。'; })
            .catch(function () { ta.select(); msg.textContent = '請手動複製上面整段。'; });
        });
        box.insertBefore(out, msg);
        msg.textContent = '連結到 ' + until.getFullYear() + '/' + (until.getMonth() + 1) + '/' + until.getDate() + ' ' + two(until.getHours()) + ':' + two(until.getMinutes()) + ' 失效（課程權限到期會更早失效），再按一次會換新連結、舊的作廢。';
      }).catch(function () { gen.disabled = false; msg.textContent = '連線失敗'; });
    });
    return box;
  }

  function appendTipList(parent, title, items) {
    if (!Array.isArray(items) || !items.length) return;
    var section = el('div');
    var list = el('ul');
    items.forEach(function (item) { list.appendChild(el('li', '', item)); });
    section.append(el('h5', '', title), list);
    parent.appendChild(section);
  }

  function renderTip(body, tip) {
    body.textContent = '';
    if (Array.isArray(tip.paragraphs)) {
      tip.paragraphs.forEach(function (paragraph) { body.appendChild(el('p', '', paragraph)); });
    }
    var columns = el('div', 'tip-columns');
    appendTipList(columns, '你只做', tip.youDo);
    appendTipList(columns, 'AI 幫你做', tip.aiDo);
    if (columns.childElementCount) body.appendChild(columns);
    if (typeof tip.image === 'string' && /^\/member\/course\/tip-img\?id=[a-z0-9-]+$/.test(tip.image)) {
      var img = el('img');
      img.alt = tip.title + '圖卡';
      img.addEventListener('error', function () { img.replaceWith(el('p', 'tip-meta', '圖卡還在準備中')); });
      img.src = tip.image;
      body.appendChild(img);
    }
    if (typeof tip.prompt === 'string' && tip.prompt) {
      var copy = el('button', 'btn ghost sm', '複製');
      copy.type = 'button';
      var status = el('span', 'tip-meta');
      status.setAttribute('role', 'status');
      copy.addEventListener('click', function () {
        (navigator.clipboard ? navigator.clipboard.writeText(tip.prompt) : Promise.reject())
          .then(function () { status.textContent = '已複製'; })
          .catch(function () { status.textContent = '請手動選取並複製上方指令'; });
      });
      body.append(el('pre', '', tip.prompt), copy, status);
    }
    appendTipList(body, '注意事項', tip.notes);
  }

  function loadTips() {
    var list = $('tipsList');
    if (!list) return;
    api('/member/course/tips?topic=' + TOPIC).then(function (data) {
      if (data._status !== 200 || !Array.isArray(data.tips)) throw new Error('tips unavailable');
      list.textContent = data.tips.length ? '' : '目前還沒有更新。';
      data.tips.forEach(function (tip, index) {
        var card = el('article', 'tip-card');
        var date = el('time', 'tip-meta', tip.date);
        date.dateTime = tip.date;
        card.appendChild(date);
        if (index === 0) card.appendChild(el('span', 'mine-badge tip-new', '新'));
        card.append(el('h4', '', tip.title));
        list.appendChild(card);
        if (!tip.unlocked) {
          card.appendChild(el('p', 'tip-meta', '買過 LINE AI 任一堂課，或有課程權限，登入就看得到完整內容'));
          return;
        }
        var open = el('button', 'btn ghost sm', '看完整內容');
        open.type = 'button';
        open.setAttribute('aria-expanded', 'false');
        var body = el('div', 'tip-body');
        body.id = 'tip-content-' + index;
        body.hidden = true;
        open.setAttribute('aria-controls', body.id);
        var status = el('p', 'tip-meta');
        status.setAttribute('role', 'status');
        card.append(open, status, body);
        open.addEventListener('click', function () {
          if (body.childElementCount) {
            body.hidden = !body.hidden;
            open.textContent = body.hidden ? '看完整內容' : '收起完整內容';
            open.setAttribute('aria-expanded', String(!body.hidden));
            return;
          }
          open.disabled = true;
          status.textContent = '載入中…';
          api('/member/course/tip?id=' + encodeURIComponent(tip.id)).then(function (detail) {
            if (detail._status !== 200) { status.textContent = detail.error || '暫時載入不了，請稍後再試。'; return; }
            renderTip(body, detail);
            body.hidden = false;
            open.textContent = '收起完整內容';
            open.setAttribute('aria-expanded', 'true');
            status.textContent = '';
          }).catch(function () { status.textContent = '暫時載入不了，請稍後再試。'; })
            .finally(function () { open.disabled = false; });
        });
      });
    }).catch(function () { list.textContent = '暫時載入不了小技巧，請稍後再試。'; });
  }

  /* ── 我的課程與看課（影片放 Cloudflare R2，經官網會員驗證後串流） ── */
  function loadMy() {
    var list = $('myList'), count = $('myCount');
    api('/member/course/my').then(function (d) {
      list.textContent = ''; count.textContent = '';
      if (d._status === 401) { var e = el('div', 'my-empty'); e.appendChild(el('p', '', '登入後就看得到你買過的課。')); e.appendChild(loginLink()); list.appendChild(e); return; }
      if (d._status !== 200) { list.appendChild(el('p', 'my-empty', '線上課準備中。')); return; }
      var mine = d.courses.filter(function (c) { return c.topic === TOPIC; });
      count.textContent = '已擁有 ' + mine.length + ' 堂';
      if (!mine.length) { var e2 = el('div', 'my-empty'); e2.appendChild(el('p', '', '還沒有買過的課。')); var a = el('a', 'btn sm', '幫我挑要買哪幾堂'); a.href = '#pick'; e2.appendChild(a); list.appendChild(e2); return; }
      list.appendChild(agentBox());  // 12-16 江江：學員把課程交給自己的 AI（Codex 等）讀，AI 自己讀說明、下載 Skills
      mine.forEach(function (c) {
        var u = CAT && unitById(c.unit) || { no: '', title: c.title, outcome: '' };
        var row = el('div', 'owned');
        var box = el('div');
        var pb = el('button', 'playbox'); pb.type = 'button'; pb.setAttribute('aria-label', '播放 ' + u.no + ' ' + c.title);
        var img = el('img'); img.src = cover(u.no); img.alt = u.no + ' ' + c.title + ' 影片封面';
        pb.appendChild(img); pb.appendChild(el('span', 'pl')); pb.appendChild(el('span', 'len', ''));
        box.appendChild(pb);
        var info = el('div');
        info.appendChild(el('span', 'have', c.source === 'member' ? '會員權限' : '已擁有'));  // 12-09：陪跑、江江認證的會員標來源
        info.appendChild(el('h3', '', (u.no ? u.no + ' ' : '') + c.title));
        info.appendChild(el('p', '', (UNIT_COPY[c.unit] || {}).head || u.outcome || ''));
        var acts = el('div', 'acts'); var play = el('button', 'btn sm', '播放影片'); play.type = 'button'; acts.appendChild(play); info.appendChild(acts);
        // 12-13 江江：簡報與技能包補上（買了才看得到，檔案在 R2）
        var more = el('div', 'acts');
        var deck = el('a', 'btn sm ghost', '看網頁簡報'); deck.href = '/member/course/deck/' + encodeURIComponent(c.unit) + '/'; deck.target = '_blank'; deck.rel = 'noopener';
        var kit = el('a', 'btn sm ghost', '下載提示詞 Skills'); kit.href = '/member/course/kit/' + encodeURIComponent(c.unit);
        more.appendChild(deck); more.appendChild(kit); info.appendChild(more);
        var msg = el('p', 'msg'); msg.setAttribute('aria-live', 'polite'); info.appendChild(msg);
        function start() {
          if (!c.playable) { msg.textContent = '影片準備中，上傳後就能看。'; return; }
          play.disabled = true; pb.disabled = true; msg.textContent = '';
          api('/member/course/play?unit=' + encodeURIComponent(c.unit)).then(function (r) {
            if (r.src && /^\/member\/course\/video\?unit=[a-z0-9-]+$/.test(r.src)) {
              var wrap = el('div', 'player'); var v = el('video');
              v.src = r.src; v.controls = true; v.preload = 'metadata'; v.setAttribute('playsinline', '');
              v.setAttribute('controlsList', 'nodownload'); v.addEventListener('contextmenu', function (e) { e.preventDefault(); });
              wrap.appendChild(v); box.replaceChild(wrap, pb); acts.remove(); v.play().catch(function () {});
            } else { msg.textContent = r.error || '暫時無法播放'; play.disabled = false; pb.disabled = false; }
          }).catch(function () { msg.textContent = '連線失敗'; play.disabled = false; pb.disabled = false; });
        }
        pb.addEventListener('click', start); play.addEventListener('click', start);
        row.appendChild(box); row.appendChild(info); list.appendChild(row);
      });
      if (CAT) {
        var owned = {}; mine.forEach(function (c) { owned[c.unit] = 1; });
        var locked = el('div', 'locked');
        CAT.units.filter(function (u) { return !owned[u.id]; }).forEach(function (u) {
          var a = el('a'); a.href = '#card-' + u.no;
          var img = el('img'); img.src = cover(u.no); img.alt = ''; img.loading = 'lazy';
          a.appendChild(img); a.appendChild(el('b', '', u.no + ' 還沒買')); a.appendChild(document.createTextNode(copyOf(u).head));
          locked.appendChild(a);
        });
        if (locked.firstChild) list.appendChild(locked);
      }
    }).catch(function () { list.textContent = ''; list.appendChild(el('p', 'my-empty', '暫時載入不了。')); });
  }

  /* ── 付款返回：?paid=<id> 自動查到開課；?canceled=<id> 顯示沒付成 ── */
  function handleReturn() {
    var q = new URLSearchParams(location.search);
    var paid = q.get('paid'), canceled = q.get('canceled');
    var box = $('banner');
    if (canceled) { box.textContent = '這次沒有付款，課程沒有開通。想買的話，下面再按一次購買就好。'; return; }
    if (!paid || !/^jyc_[A-Za-z0-9_-]{20,40}$/.test(paid)) return;
    box.textContent = '付款確認中，請不要關閉這頁…';
    var tries = 0;
    (function poll() {
      tries++;
      api('/member/course/status?id=' + encodeURIComponent(paid)).then(function (d) {
        if (d.status === 'paid') {
          box.textContent = '付款完成，課程已經開通。下面「我的課程」就看得到，會員專區也會一直留著。';
          history.replaceState(null, '', '/online-course/#after');
          start(); $('after').scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (d.status === 'failed') box.textContent = '這筆付款沒有成功，課程沒有開通。可以回下面再按一次購買。';
        else if (d.status === 'expired') box.textContent = '付款頁已經逾時。如果你其實已經付款，稍後重新整理這頁，網站會再向傳送門確認一次；超過一小時還沒開通，請聯絡江江並附上付款時間。';
        else if (d.status === 'refunded') box.textContent = '這筆訂單已經退款，課程權限已收回。';
        else if (d._status === 404 || d._status === 400) box.textContent = '找不到這筆訂單。請確認登入的是付款時同一個 Google 帳號；有問題請聯絡江江。';
        else if (d._status === 503) box.textContent = '線上課暫時無法使用，請稍後重新整理這頁。';
        else if (d._status === 401) { box.textContent = '請先用付款時同一個 Google 帳號登入，才看得到這筆訂單。已經付款的話，不要再付一次。 '; var back = loginLink(); back.href = '/member/login?return=' + encodeURIComponent('/online-course/?paid=' + paid); box.appendChild(back); }
        else if (tries < 40) setTimeout(poll, tries < 10 ? 3000 : 6000);
        else box.textContent = '銀行還在確認這筆付款。可以先離開，稍後重新整理這頁，網站會再確認一次；超過一小時還沒開通，請聯絡江江並附上付款時間。';
      }).catch(function () { if (tries < 40) setTimeout(poll, 6000); });
    })();
  }

  /* ── 導覽列（手機選單） ── */
  $('navToggle').addEventListener('click', function () {
    var open = $('navMenu').classList.toggle('open');
    $('navToggle').classList.toggle('open', open);
    $('navToggle').setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  function start() {
    var catP = api('/member/course/catalog?topic=' + TOPIC).then(function (d) {
      if (d._status !== 200 || !d.units) {
        var why = d._status === 503 ? '線上課準備中，還沒開賣。' : '暫時載入不了，請稍後再試。';
        $('cardGrid').textContent = ''; $('cardGrid').appendChild(el('p', 'my-empty', why));
        return false;
      }
      CAT = d;
      var sale = anyForSale();
      $('previewBar').hidden = sale;
      $('footNote').textContent = sale ? '' : '還沒開賣；價格都是暫定，之後會調整。';
      buildCards(); buildCombos();
      return true;
    });
    var qP = QS ? Promise.resolve(true) : api('/member/course/advisor?topic=' + TOPIC).then(function (d) {
      if (d._status !== 200 || !d.questions) { $('questions').appendChild(el('p', 'my-empty', '選課小幫手準備中。')); return false; }
      QS = d; QS.questions.forEach(function (q) { state[q.id] = q.multi ? [] : ''; }); buildQuestions(); return true;
    });
    return Promise.all([catP, qP]).then(function (ok) {
      results = {};
      if (ok[0] && ok[1]) sync();
      loadMy();
    }).catch(function () { loadMy(); });
  }

  handleReturn(); start(); loadTips();
})();
