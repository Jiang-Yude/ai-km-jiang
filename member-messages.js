// 會員留訊息給江江：留訊息頁（#jy-contact）與收件頁（#jy-inbox）共用｜2026-12-29
// 只在 /members/contact/ 與 /members/inbox/ 載入；資料全部來自站內 /member/messages*。
// 所有訊息內容都用 textContent 放進畫面，不組 HTML，留言裡寫什麼都只會被當成文字。
(function () {
  'use strict';
  var contact = document.getElementById('jy-contact');
  var inbox = document.getElementById('jy-inbox');
  if (!contact && !inbox) return;

  function api(path, body) {
    var headers = { 'Accept': 'application/json' };
    if (body) { headers['Content-Type'] = 'application/json'; headers['X-JY-Member'] = '1'; }
    return fetch(path, { method: body ? 'POST' : 'GET', headers: headers, body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { d._status = r.status; return d; }); })
      .catch(function () { return { _status: 0, error: '連不上官網，請檢查網路後再試一次' }; });
  }
  function fmt(ts) {
    try { return new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(ts)); }
    catch (e) { return ''; }
  }
  function el(tag, text, style) {
    var n = document.createElement(tag);
    if (text !== undefined && text !== null) n.textContent = text;
    if (style) n.style.cssText = style;
    return n;
  }
  var CARD = 'background:#fff;border:1px solid #e6dccb;border-radius:14px;padding:16px 18px;margin:14px 0';
  var FIELD = 'display:block;width:100%;box-sizing:border-box;font:inherit;padding:10px 12px;border:1px solid #d9cfbb;border-radius:10px;background:#fff;color:#1a1612';
  var BTN = 'font:inherit;font-weight:700;cursor:pointer;border:0;border-radius:12px;padding:10px 20px;background:#e85a4f;color:#fff';
  var BTN2 = 'font:inherit;cursor:pointer;border:1px solid #d9cfbb;border-radius:12px;padding:8px 16px;background:#fff;color:#1a1612';
  var BODY = 'white-space:pre-wrap;overflow-wrap:anywhere;margin:8px 0';
  var STATUS = { 'new': '等待處理', replied: '已回覆', done: '已處理完' };

  // 江江 2026-12-29：「人類回覆跟 AI 回覆的價值是有差的」，人類或 AI 直接寫在署名括號裡（伺服器給的），這裡不再加字

  function replyBox(m, margin) {
    var r = el('div', null, 'border-left:4px solid #e85a4f;padding:4px 0 4px 14px;' + margin);
    var top = el('div', null, 'display:flex;align-items:center;gap:12px');
    var f = m.face || {}, ROUND = 'width:52px;height:52px;border-radius:50%;flex:none;';
    if (f.pic) {
      var pic = el('img', null, ROUND + 'object-fit:cover');
      pic.width = pic.height = 52; pic.alt = ''; pic.referrerPolicy = 'no-referrer'; pic.src = f.pic;
      pic.onerror = function () { pic.remove(); };
      top.appendChild(pic);
    } else if (f.emoji) top.appendChild(el('span', f.emoji, ROUND + 'display:grid;place-items:center;font-size:28px;background:#faf3e6'));
    var who = el('div', null, 'min-width:0;overflow-wrap:anywhere;line-height:1.5');
    who.appendChild(el('b', m.replyBy || '回覆', 'display:block'));
    who.appendChild(el('small', fmt(m.replyTs)));
    top.appendChild(who); r.appendChild(top);
    r.appendChild(el('p', m.reply, BODY));
    return r;
  }

  function messageCard(m) {
    var card = el('div', null, CARD);
    card.appendChild(el('small', fmt(m.ts) + '｜' + m.topic + '｜' + (STATUS[m.status] || m.status)));
    card.appendChild(el('p', m.body, BODY));
    if (m.reply) {
      card.appendChild(replyBox(m, 'margin-top:10px'));
    }
    return card;
  }

  // ───────── 留訊息頁 ─────────
  function renderContact(d) {
    contact.textContent = '';
    if (d._status === 401) { contact.appendChild(el('p', '請先登入再留訊息。')); return; }
    if (d._status !== 200) { contact.appendChild(el('p', d.error || '現在載入不了，請稍後再試。')); return; }
    var form = el('form', null, CARD);
    var l1 = el('label', '這則訊息跟什麼有關', 'display:block;font-weight:700;margin-bottom:6px');
    var sel = el('select', null, FIELD);
    (d.topics || []).forEach(function (t) { var o = el('option', t); o.value = t; sel.appendChild(o); });
    var l2 = el('label', '想跟江江說的話', 'display:block;font-weight:700;margin:14px 0 6px');
    var ta = el('textarea', null, FIELD + ';min-height:160px;resize:vertical');
    var max = d.max || 1000;
    ta.placeholder = '把狀況寫清楚一點，例如哪一堂課、哪一篇文章、看到什麼畫面。';
    sel.id = 'jy-msg-topic'; l1.htmlFor = sel.id; ta.id = 'jy-msg-body'; l2.htmlFor = ta.id;
    var count = el('small', '0／' + max + ' 字', 'display:block;margin:6px 0 0');
    ta.addEventListener('input', function () {
      var n = Array.from(ta.value).length;
      count.textContent = n + '／' + max + ' 字' + (n > max ? '（超過了，請刪短一點）' : '');
      count.style.color = n > max ? '#c0392b' : '';
    });
    var hint = el('p', null, 'margin:10px 0');
    hint.appendChild(el('small', '請不要寫密碼、信用卡號或身分證字號。只有江江和一起處理會員的夥伴看得到這些訊息，回覆會出現在這一頁，記得回來看。'));
    var btn = el('button', '送出訊息', BTN); btn.type = 'submit';
    var note = el('p', '', 'margin:12px 0 0;font-weight:700'); note.setAttribute('role', 'status');
    [l1, sel, l2, ta, count, hint, btn, note].forEach(function (n) { form.appendChild(n); });
    var listTitle = el('h2', '我留過的訊息');
    var list = el('div');
    function drawList(items) {
      list.textContent = '';
      if (!items.length) { list.appendChild(el('p', '還沒有留過訊息。')); return; }
      items.forEach(function (m) { list.appendChild(messageCard(m)); });
    }
    var mine = (d.messages || []).slice();
    drawList(mine);
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var text = ta.value.trim();
      if (!text) { note.textContent = '還沒寫內容。'; ta.focus(); return; }
      if (Array.from(text).length > max) { note.textContent = '超過 ' + max + ' 字了，請刪短一點再送。'; ta.focus(); return; }
      btn.disabled = true; note.textContent = '送出中…';
      api('/member/messages', { topic: sel.value, body: text }).then(function (res) {
        btn.disabled = false;
        if (res._status === 201 && res.message) {
          ta.value = ''; count.textContent = '0／' + max + ' 字'; count.style.color = '';
          note.textContent = '已送出。' + (res.notice || '');
          mine.unshift(res.message); drawList(mine);
        } else if (res._status === 401) note.textContent = '登入過期了，請重新整理這一頁再登入一次。你寫的內容還在上面，可以先複製起來。';
        else note.textContent = res.error || '沒有送出去，請稍後再試。';
      });
    });
    contact.appendChild(form);
    if (d.staff) { var p = el('p'); var a = el('a', '看全部會員的訊息（收件頁）'); a.href = '/members/inbox/'; p.appendChild(a); contact.appendChild(p); }
    contact.appendChild(listTitle); contact.appendChild(list);
  }

  // ───────── 收件頁（江江與會員機制負責人）─────────
  function renderInbox(d) {
    inbox.textContent = '';
    if (d._status !== 200) { inbox.appendChild(el('p', d._status === 403 ? '這一頁只有處理會員訊息的人看得到。' : (d.error || '現在載入不了，請稍後再試。'))); return; }
    var waiting = d.waiting;
    var counter = el('p', '', 'font-weight:700');
    function drawCounter() { counter.textContent = '還沒處理：' + waiting + ' 則｜這一頁列出：' + d.messages.length + ' 則'; }
    drawCounter();
    inbox.appendChild(counter);
    if (!d.trello) inbox.appendChild(el('p', 'Trello 通知還沒接上：新訊息只會出現在這一頁，不會自動開卡。', 'background:#fff3cd;border-radius:10px;padding:10px 14px'));
    if (!d.messages.length) { inbox.appendChild(el('p', '目前沒有任何訊息。')); return; }
    d.messages.forEach(function (m0) {
      var m = m0;
      var card = el('div', null, CARD);
      var draft = '';
      function draw() {
        card.textContent = '';
        card.style.borderColor = m.status === 'new' ? '#e85a4f' : '#e6dccb';
        card.appendChild(el('b', m.name + '（' + m.kind + '）'));
        card.appendChild(el('small', '　' + fmt(m.ts) + '｜' + m.topic + '｜' + (STATUS[m.status] || m.status) + (m.status === 'done' && m.doneBy ? '（' + m.doneBy + '）' : '') + (m.trello === 'fail' ? '｜Trello 沒送到' : '') + (m.slack === 'fail' ? '｜安妮卡沒送到' : '')));
        card.appendChild(el('p', m.body, BODY));
        if (m.reply) {
          card.appendChild(replyBox(m, 'margin:10px 0'));
        }
        var ta = el('textarea', null, FIELD + ';min-height:90px;resize:vertical;margin-top:8px');
        var maxReply = d.maxReply || 2000;
        ta.value = draft;
        ta.addEventListener('input', function () { draft = ta.value; });
        ta.placeholder = m.reply ? '要改回覆就在這裡重寫，送出後會蓋掉上面那一則。' : '寫回覆，會員回到官網就看得到。';
        ta.setAttribute('aria-label', '回覆 ' + m.name);
        var row = el('div', null, 'display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:10px');
        var send = el('button', '送出回覆', BTN); send.type = 'button';
        var done = el('button', m.status === 'done' ? '改回還沒處理完' : '標成處理完', BTN2); done.type = 'button';
        var note = el('small', ''); note.setAttribute('role', 'status');
        function post(payload) {
          send.disabled = done.disabled = true; note.textContent = '處理中…';
          api('/member/messages/reply', payload).then(function (res) {
            if (res._status === 200 && res.message) {
              if (m.status === 'new' && res.message.status !== 'new') waiting = Math.max(0, waiting - 1);
              if (m.status !== 'new' && res.message.status === 'new') waiting += 1;
              if (payload.reply) draft = '';
              m = res.message; drawCounter(); draw();
            }
            else { send.disabled = done.disabled = false; note.textContent = res.error || '沒有存到，請再試一次。'; }
          });
        }
        send.addEventListener('click', function () {
          var text = ta.value.trim();
          if (!text) { note.textContent = '還沒寫回覆。'; ta.focus(); return; }
          if (Array.from(text).length > maxReply) { note.textContent = '超過 ' + maxReply + ' 字了，請刪短一點。'; ta.focus(); return; }
          post({ id: m.id, reply: text });
        });
        done.addEventListener('click', function () { post({ id: m.id, done: m.status !== 'done' }); });
        row.appendChild(send); row.appendChild(done); row.appendChild(note);
        card.appendChild(ta); card.appendChild(row);
      }
      draw();
      inbox.appendChild(card);
    });
  }

  if (contact) api('/member/messages').then(renderContact);
  if (inbox) api('/member/messages/all').then(renderInbox);
})();
