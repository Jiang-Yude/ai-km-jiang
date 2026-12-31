/* 短網址與導流數據後台（江江自己用）。
   所有從 API 來的字只走 textContent，不組 HTML 字串。路由用 location.hash。 */
(function () {
  'use strict';

  var API = '/admin/go/api/';
  var SITE = /(^|\.)jiangyude\.com$/.test(location.hostname) ? 'https://jiangyude.com' : location.origin; // 候選站、本機用自己的網址，才掃得到測試資料
  var TZ = 'Asia/Taipei';
  var CODE_RE = /^[a-z0-9][a-z0-9-]{1,30}$/;
  // 管道固定七個加一般連結；順序固定，QR 放最前面
  var CH = [
    ['qr', '簡報 QR'], ['direct', '一般連結'], ['threads', '脆'], ['line', 'LINE'],
    ['fb', 'Facebook'], ['ig', 'Instagram'], ['yt', 'YouTube'], ['mail', '電子報']
  ];
  var CH_NAME = {};
  CH.forEach(function (c) { CH_NAME[c[0]] = c[1]; });
  var DEV_NAME = { ios: 'iPhone、iPad', android: 'Android', desktop: '電腦', other: '其他' };
  var APP_NAME = { browser: '一般瀏覽器', line: 'LINE 裡面', fb: 'Facebook 裡面', ig: 'Instagram 裡面', threads: '脆裡面', other: '其他 App' };
  var REF_NAME = { none: '沒有上一頁', threads: '脆', fb: 'Facebook', ig: 'Instagram', line: 'LINE', yt: 'YouTube', google: 'Google', site: '江江官網', other: '其他網站' };
  var WD = ['週一', '週二', '週三', '週四', '週五', '週六', '週日'];
  var C = { k2: '#2f7fb5', k3: '#b8791f', grid: '#ece4d4', soft: '#faf5ec', seq: ['#bcd8ea', '#8ebdd9', '#5c9cc4', '#2f7fb5', '#1d5a83'] };

  var app = document.getElementById('app');
  var tipEl = document.getElementById('tip');
  var toastEl = document.getElementById('toast');
  var S = { links: null, today: '', view: 0, saved: '', redraw: [], live: null, first: true };

  /* ── 小工具 ── */
  function h(tag, attrs) {
    var el = document.createElement(tag), i, k;
    if (attrs) for (k in attrs) {
      if (attrs[k] == null || attrs[k] === false) continue;
      if (k === 'class') el.className = attrs[k];
      else if (k === 'on') for (i in attrs.on) el.addEventListener(i, attrs.on[i]);
      else if (k === 'value') el.value = attrs[k];
      else if (k === 'checked' || k === 'open' || k === 'hidden' || k === 'disabled' || k === 'readOnly') el[k] = !!attrs[k];
      else el.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    }
    for (i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) c.forEach(function (x) { add(el, x); });
    else el.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
  }
  var SVGNS = 'http://www.w3.org/2000/svg';
  function s(tag, attrs, text) {
    var el = document.createElementNS(SVGNS, tag), k;
    for (k in attrs) if (attrs[k] != null) el.setAttribute(k, attrs[k]);
    if (text != null) el.textContent = String(text);
    return el;
  }
  function num(n) { return (Number(n) || 0).toLocaleString('zh-TW'); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function isDay(d) { return /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')); }
  function dayUTC(d) { var p = d.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  function addDays(d, n) { return new Date(dayUTC(d) + n * 864e5).toISOString().slice(0, 10); }
  function wd(d) { return WD[(new Date(dayUTC(d)).getUTCDay() + 6) % 7]; }
  function md(d) { var p = d.split('-'); return (+p[1]) + '/' + (+p[2]); }
  function mdw(d) { return md(d) + '（' + wd(d) + '）'; }
  function todayTW() {
    try { return new Intl.DateTimeFormat('sv-SE', { timeZone: TZ }).format(new Date()); }
    catch (e) { return new Date(Date.now() + 8 * 36e5).toISOString().slice(0, 10); }
  }
  function isoDayTW(iso) {
    var t = Date.parse(iso);
    return isNaN(t) ? '' : new Date(t + 8 * 36e5).toISOString().slice(0, 10);
  }
  function clockTW(iso) {
    var t = Date.parse(iso);
    return isNaN(t) ? '' : new Date(t + 8 * 36e5).toISOString().slice(11, 16);
  }
  function ago(iso) {
    var t = Date.parse(iso);
    if (!iso || isNaN(t)) return '還沒有人來';
    var m = Math.floor((Date.now() - t) / 6e4);
    if (m < 1) return '剛剛';
    if (m < 60) return m + ' 分鐘前';
    if (m < 60 * 24) return Math.floor(m / 60) + ' 小時前';
    var d = Math.round((dayUTC(todayTW()) - dayUTC(isoDayTW(iso))) / 864e5);
    if (d <= 1) return '昨天 ' + clockTW(iso);
    if (d < 30) return d + ' 天前';
    return isoDayTW(iso).replace(/-/g, '/');
  }
  function shortUrl(code, ch) { return SITE + '/go/' + code + (ch && ch !== 'direct' ? '/' + ch : ''); }
  function safeHref(u) { return /^https?:\/\//i.test(String(u || '')) ? u : null; }
  function sum(o) { var t = 0, k; for (k in o) t += Number(o[k]) || 0; return t; }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toast.t);
    toast.t = setTimeout(function () { toastEl.classList.remove('on'); }, 2200);
  }
  function copy(text, what) {
    function ok() { toast('已複製' + (what ? '：' + what : '')); }
    function old() {
      var ta = h('textarea', { class: 'vh', value: text });
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); ok(); } catch (e) { toast('複製失敗，請長按網址自己複製'); }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, old);
    else old();
  }
  function download(name, blob) {
    var url = URL.createObjectURL(blob);
    var a = h('a', { href: url, download: name, class: 'vh' });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  /* ── 提示框（圖表滑過或點到時顯示數字）── */
  function showTip(lines, x, y) {
    tipEl.textContent = '';
    lines.forEach(function (l) { tipEl.appendChild(h('div', null, l)); });
    tipEl.hidden = false;
    var w = tipEl.offsetWidth, ht = tipEl.offsetHeight;
    var left = Math.min(window.innerWidth - w - 8, Math.max(8, x - w / 2));
    var top = y - ht - 14; if (top < 8) top = y + 18;
    tipEl.style.left = left + 'px'; tipEl.style.top = top + 'px';
  }
  function hideTip() { tipEl.hidden = true; }
  function bindTip(el, lines) {
    el.addEventListener('pointermove', function (e) { showTip(lines, e.clientX, e.clientY); });
    el.addEventListener('pointerdown', function (e) { showTip(lines, e.clientX, e.clientY); });
    el.addEventListener('pointerleave', hideTip);
  }
  window.addEventListener('scroll', hideTip, { passive: true });

  /* ── API ── */
  function api(path, body) {
    return fetch(API + path, {
      method: body ? 'POST' : 'GET', credentials: 'same-origin', cache: 'no-store',
      headers: body ? { 'X-JY-Member': '1', 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok || !j || !j.ok) { var e = new Error((j && j.error) || ''); e.status = r.status; throw e; }
        return j;
      });
    }, function () { var e = new Error(''); e.status = 0; throw e; });
  }
  function loginUrl() { return '/member/login?return=' + encodeURIComponent(location.pathname); }
  function errText(e) {
    if (e.status === 401) return ['登入過期了', '為了安全，登入一段時間後會自動失效。重新登入就能繼續。'];
    if (e.status === 403) return ['這個帳號進不了後台', e.message || '這一頁只有管理員能看。請換成管理員帳號登入。'];
    if (e.status === 404) return ['找不到這條短網址', e.message || '代號可能打錯了，或是這條還沒建立。'];
    if (e.status === 0) return ['連不上伺服器', '可能是網路斷了。確認網路後再試一次。'];
    return ['資料暫時拿不到', e.message || '伺服器現在沒有回應，等一下再試。'];
  }
  function errorView(e, retry) {
    var t = errText(e), acts = h('div', { class: 'acts' });
    if (e.status === 401 || e.status === 403) acts.appendChild(h('a', { class: 'btn pri', href: loginUrl() }, '重新登入'));
    else if (retry) acts.appendChild(h('button', { class: 'btn pri', type: 'button', on: { click: retry } }, '再試一次'));
    if (location.hash.replace(/^#\/?/, '')) acts.appendChild(h('a', { class: 'btn', href: '#/' }, '回全部短網址'));
    return h('div', { class: 'state', role: 'alert' }, h('p', { class: 'state-t' }, t[0]), h('p', null, t[1]), acts);
  }
  function loadingView(msg) {
    return h('div', { class: 'state plain', role: 'status' }, h('p', null, h('span', { class: 'spin', 'aria-hidden': 'true' }), msg || '載入中'));
  }
  function show(node, title) {
    app.textContent = '';
    add(app, node);
    document.title = (title ? title + '｜' : '') + '短網址與導流數據';
  }
  function focusTop() {
    if (S.first) { S.first = false; return; }
    window.scrollTo(0, 0);
    var t = app.querySelector('h1');
    if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
  }
  function getLinks(force) {
    if (S.links && !force) return Promise.resolve(S.links);
    return api('links').then(function (j) {
      S.links = Array.isArray(j.links) ? j.links : [];
      S.today = isDay(j.today) ? j.today : todayTW();
      return S.links;
    });
  }
  function putLink(link) {
    if (!S.links) return;
    var i = S.links.findIndex(function (l) { return l.code === link.code; });
    if (i >= 0) S.links[i] = Object.assign({}, S.links[i], link); else S.links.unshift(link);
  }

  /* ── 圖表：直條（可疊兩段）。items: [{x:刻度字, a:下段, b:上段, tip:[字]}] ── */
  function scaleOf(max) {
    var top = Math.max(4, max), steps = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000], step = steps[steps.length - 1], i;
    for (i = 0; i < steps.length; i++) if (top / steps[i] <= 4) { step = steps[i]; break; }
    top = Math.ceil(top / step) * step;
    var ticks = []; for (i = 0; i <= top; i += step) ticks.push(i);
    return { top: top, ticks: ticks };
  }
  function topBar(x, y, w, ht, fill) {
    var r = Math.min(4, w / 2, ht);
    return s('path', { fill: fill, d: 'M' + x + ' ' + (y + ht) + 'V' + (y + r) + 'q0 ' + (-r) + ' ' + r + ' ' + (-r) + 'h' + (w - 2 * r) + 'q' + r + ' 0 ' + r + ' ' + r + 'V' + (y + ht) + 'z' });
  }
  function colChart(host, items, o) {
    o = o || {};
    host.textContent = '';
    var W = Math.max(260, Math.floor(host.clientWidth)), H = o.h || 230, L = 40, R = 10, T = 26, B = 30;
    var max = 0, peak = -1;
    items.forEach(function (it, i) { var v = it.a + (it.b || 0); if (v > max) { max = v; peak = i; } });
    var sc = scaleOf(max), pw = W - L - R, ph = H - T - B, band = pw / items.length;
    var bw = band >= 6 ? Math.min(24, band - 2) : Math.max(1, band - 1);
    var svg = s('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': o.label || '' });
    function Y(v) { return T + ph - (v / sc.top) * ph; }
    sc.ticks.forEach(function (t) {
      svg.appendChild(s('line', { x1: L, x2: W - R, y1: Y(t), y2: Y(t), stroke: t ? C.grid : '#d8cdb8', 'stroke-width': 1 }));
      svg.appendChild(s('text', { x: L - 8, y: Y(t) + 5, 'text-anchor': 'end' }, num(t)));
    });
    var lastX = -1e9, gap = o.gap || 62;
    items.forEach(function (it, i) {
      var cx = L + band * i + band / 2, x = cx - bw / 2, v = it.a + (it.b || 0);
      if (v > 0) {
        var ha = (it.a / sc.top) * ph, hb = ((it.b || 0) / sc.top) * ph;
        if (it.a > 0 && it.b > 0) {
          var g = hb > 3 && ha > 3 ? 2 : 0; // 兩段之間留 2px 底色當分隔
          svg.appendChild(s('rect', { x: x, y: Y(it.a), width: bw, height: ha, fill: o.colorA || C.k2 }));
          svg.appendChild(topBar(x, Y(v), bw, Math.max(1, hb - g), o.colorB || C.k3));
        } else {
          svg.appendChild(topBar(x, Y(v), bw, Math.max(2, ha + hb), it.a > 0 ? (o.colorA || C.k2) : (o.colorB || C.k3)));
        }
      }
      if (it.x && (cx - lastX >= gap)) {
        var anchor = cx < L + 22 ? 'start' : (cx > W - R - 22 ? 'end' : 'middle');
        svg.appendChild(s('text', { x: anchor === 'middle' ? cx : (anchor === 'start' ? x : x + bw), y: H - 8, 'text-anchor': anchor }, it.x));
        lastX = cx;
      }
    });
    if (peak >= 0 && max > 0) { // 只標最高那一根，其他數字用滑過看
      var px = L + band * peak + band / 2;
      svg.appendChild(s('text', { class: 'pk', x: Math.min(W - R - 14, Math.max(L + 14, px)), y: Y(max) - 7, 'text-anchor': 'middle' }, num(max)));
    }
    items.forEach(function (it, i) {
      var r = s('rect', { class: 'hit', x: L + band * i, y: T, width: band, height: ph });
      bindTip(r, it.tip);
      svg.appendChild(r);
    });
    host.appendChild(svg);
  }

  // 清單上的 14 天小走勢。刻度至少到 5，免得只有 1 次也畫成頂天的一根。
  function spark(days, today) {
    var map = {}, i, total = 0, max = 0, maxD = '';
    (days || []).forEach(function (d) { if (d && isDay(d.d)) map[d.d] = Number(d.n) || 0; });
    var W = 180, H = 44, bw = 9, gapX = (W - 14 * bw) / 13;
    var arr = [];
    for (i = 13; i >= 0; i--) { var d = addDays(today, -i), n = map[d] || 0; arr.push(n); total += n; if (n > max) { max = n; maxD = d; } }
    var top = Math.max(5, max);
    var svg = s('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img',
      'aria-label': total ? '最近 14 天共 ' + total + ' 次，最多的一天是 ' + md(maxD) + '，' + max + ' 次' : '最近 14 天沒有人打開' });
    arr.forEach(function (n, j) {
      var x = j * (bw + gapX);
      if (n > 0) { var ht = Math.max(3, (n / top) * (H - 4)); svg.appendChild(topBar(x, H - 2 - ht, bw, ht, C.k2)); }
      else svg.appendChild(s('rect', { x: x, y: H - 4, width: bw, height: 2, fill: '#d8cdb8' }));
    });
    return { svg: svg, total: total };
  }

  // 橫條排行。合計不到 20 不顯示百分比，免得 1 次就寫成 100%。
  function hbar(obj, names, cap) {
    var rows = [], k, total = 0, zero = [];
    for (k in (obj || {})) {
      var v = Number(obj[k]) || 0, nm = typeof names === 'function' ? names(k) : (names[k] || k);
      if (v > 0) { rows.push([nm, v]); total += v; } else zero.push(nm);
    }
    if (!rows.length) return h('p', { class: 'faint' }, '這段期間沒有資料。');
    rows.sort(function (a, b) { return b[1] - a[1]; });
    if (cap > 0 && rows.length > cap) {
      var rest = rows.slice(cap - 1).reduce(function (t, r) { return t + r[1]; }, 0);
      rows = rows.slice(0, cap - 1); rows.push(['其他', rest]);
    }
    var max = rows.reduce(function (m, r) { return Math.max(m, r[1]); }, 0), box = h('div', { class: 'hbar' });
    rows.forEach(function (r) {
      var fl = h('span', { class: 'fl' }); fl.style.width = (r[1] / max * 100).toFixed(1) + '%';
      box.appendChild(h('div', { class: 'r' }, h('span', { class: 'lb' }, r[0]), h('span', { class: 'tr' }, fl),
        h('span', { class: 'vv num' }, num(r[1]) + ' 次', total >= 20 ? h('small', null, Math.round(r[1] / total * 100) + '%') : null)));
    });
    var out = [box];
    if (zero.length && cap === 'zero') out.push(h('p', { class: 'rest' }, '還沒有人來的：' + zero.join('、')));
    return out;
  }

  // 星期 × 時段。格子太少時改用文字列出，免得一大片空格只有兩三點。
  function heat(host, week) {
    host.textContent = '';
    var cells = [], max = 0, r, c;
    for (r = 0; r < 7; r++) for (c = 0; c < 24; c++) {
      var v = Number(week && week[r] && week[r][c]) || 0;
      if (v > 0) { cells.push([r, c, v]); if (v > max) max = v; }
    }
    if (!cells.length) { host.appendChild(h('p', { class: 'faint' }, '這段期間沒有資料。')); return; }
    if (cells.length <= 3) {
      host.appendChild(h('ul', { class: 'plainlist' }, cells.map(function (x) { return h('li', null, WD[x[0]] + ' ' + x[1] + ' 點：' + num(x[2]) + ' 次'); })));
      host.appendChild(h('p', { class: 'rest' }, '次數還少，累積多一點會改成一張星期和時段的格子圖。'));
      return;
    }
    var W = Math.max(260, Math.floor(host.clientWidth)), L = 46, cw = (W - L) / 24, ch = Math.max(20, Math.min(34, cw)), T = 24, H = T + ch * 7 + 4;
    var svg = s('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': '星期和時段的次數分布，最多的一格 ' + max + ' 次' });
    [0, 6, 12, 18, 23].forEach(function (hr) { svg.appendChild(s('text', { x: L + cw * hr + cw / 2, y: 16, 'text-anchor': hr === 23 ? 'end' : 'middle' }, hr + ' 點')); });
    for (r = 0; r < 7; r++) {
      svg.appendChild(s('text', { x: 0, y: T + ch * r + ch / 2 + 5 }, WD[r]));
      for (c = 0; c < 24; c++) {
        var n = Number(week[r] && week[r][c]) || 0;
        var fill = n ? C.seq[Math.min(4, Math.ceil(n / max * 5) - 1)] : C.soft;
        var rect = s('rect', { x: L + cw * c + 1, y: T + ch * r + 1, width: Math.max(2, cw - 2), height: ch - 2, rx: 3, fill: fill });
        bindTip(rect, [WD[r] + ' ' + c + ' 點到 ' + (c + 1) + ' 點', num(n) + ' 次']);
        svg.appendChild(rect);
      }
    }
    host.appendChild(svg);
    var leg = h('div', { class: 'heat-leg' }, '少');
    C.seq.forEach(function (col) { var i = h('i'); i.style.background = col; leg.appendChild(i); });
    add(leg, ['多', '　最多的一格 ' + num(max) + ' 次']);
    host.appendChild(leg);
  }

  /* ── QR：四格白邊、純黑白 ── */
  function qrMatrix(text) {
    if (typeof window.qrcode !== 'function') return null;
    var q = window.qrcode(0, 'M'); q.addData(text); q.make();
    return { n: q.getModuleCount(), dark: function (r, c) { return q.isDark(r, c); } };
  }
  function qrPath(m) {
    var d = '', r, c, run;
    for (r = 0; r < m.n; r++) for (c = 0; c < m.n; c++) {
      if (!m.dark(r, c)) continue;
      run = 1; while (c + run < m.n && m.dark(r, c + run)) run++;
      d += 'M' + (c + 4) + ' ' + (r + 4) + 'h' + run + 'v1h-' + run + 'z'; c += run - 1;
    }
    return d;
  }
  function qrSvgEl(m) {
    var size = m.n + 8, svg = s('svg', { viewBox: '0 0 ' + size + ' ' + size, 'shape-rendering': 'crispEdges', role: 'img', 'aria-label': '簡報用的 QR code' });
    svg.appendChild(s('rect', { width: size, height: size, fill: '#fff' }));
    svg.appendChild(s('path', { d: qrPath(m), fill: '#000' }));
    return svg;
  }
  function qrSvgBlob(m) {
    var size = m.n + 8;
    return new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 ' + size + ' ' + size +
      '" shape-rendering="crispEdges"><rect width="' + size + '" height="' + size + '" fill="#fff"/><path fill="#000" d="' + qrPath(m) + '"/></svg>\n'], { type: 'image/svg+xml' });
  }
  function qrPng(m, done) {
    var size = m.n + 8, px = Math.ceil(1200 / size), cv = document.createElement('canvas'), r, c;
    cv.width = cv.height = size * px; // 每格取整數像素，邊長至少 1200
    var g = cv.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#000';
    for (r = 0; r < m.n; r++) for (c = 0; c < m.n; c++) if (m.dark(r, c)) g.fillRect((c + 4) * px, (r + 4) * px, px, px);
    cv.toBlob(done, 'image/png');
  }
  function shareKit(link) {
    var qrUrl = shortUrl(link.code, 'qr'), m = null;
    try { m = qrMatrix(qrUrl); } catch (e) { m = null; }
    var box = h('div', { class: 'qr-box' });
    if (m) {
      box.appendChild(qrSvgEl(m));
      box.appendChild(h('div', { class: 'acts' },
        h('button', { class: 'btn pri', type: 'button', on: { click: function () { qrPng(m, function (b) { if (b) download('QR-' + link.code + '.png', b); else toast('這個瀏覽器存不了 PNG，請改下載 SVG'); }); } } }, '下載 PNG'),
        h('button', { class: 'btn', type: 'button', on: { click: function () { download('QR-' + link.code + '.svg', qrSvgBlob(m)); } } }, '下載 SVG')));
      box.appendChild(h('p', { class: 'faint' }, 'PNG 邊長至少 1200 像素，四周的白邊已經留好，放進簡報時請不要裁掉。'));
    } else {
      box.appendChild(h('p', { class: 'note bad' }, 'QR 產生器沒有載到。重新整理這一頁再試。'));
    }
    var ul = h('ul', { class: 'urls' });
    CH.forEach(function (c) {
      var u = shortUrl(link.code, c[0]);
      ul.appendChild(h('li', null, h('b', null, c[1]), h('code', null, u.replace(/^https:\/\//, '')),
        h('button', { class: 'btn', type: 'button', 'aria-label': '複製' + c[1] + '的網址', on: { click: function () { copy(u, c[1]); } } }, '複製')));
    });
    return h('div', { class: 'kit' }, box,
      h('div', null, h('p', { class: 'read faint' }, '每個管道用自己的網址，數據頁才分得出人從哪裡來。全部都會到同一個目的地。'), ul));
  }

  /* ── 清單 ── */
  function viewList() {
    var v = ++S.view;
    show(loadingView('正在讀取短網址'), '');
    getLinks(true).then(function (links) {
      if (v !== S.view) return;
      if (!links.length) { show(emptyView(), ''); focusTop(); return; }
      var st = { q: '', sort: 'new' };
      var total14 = links.reduce(function (t, l) { return t + sum((l.days || []).reduce(function (o, d, i) { o[i] = d.n; return o; }, {})); }, 0);
      var listBox = h('div');
      var head = h('div', { class: 'head' },
        h('div', null, h('h1', null, '短網址'), h('p', { class: 'num' }, '共 ' + links.length + ' 條，最近 14 天一共被打開 ' + num(total14) + ' 次。')),
        h('a', { class: 'btn pri big', href: '#/new' }, h('span', { class: 'plus', 'aria-hidden': 'true' }, '+'), '新增短網址'));
      var tools = h('div', { class: 'tools' });
      if (links.length >= 6) {
        tools.appendChild(h('label', null, h('span', { class: 'vh' }, '搜尋'), h('input', { type: 'search', placeholder: '找名稱或代號', on: { input: function (e) { st.q = e.target.value.trim().toLowerCase(); draw(); } } })));
        tools.appendChild(h('label', null, '排序', h('select', { on: { change: function (e) { st.sort = e.target.value; draw(); } } },
          h('option', { value: 'new' }, '新建的在前'), h('option', { value: 'last' }, '最近有人來的在前'), h('option', { value: 'n' }, '次數多的在前'))));
      }
      function draw() {
        var arr = links.filter(function (l) { return !st.q || (String(l.name) + ' ' + l.code + ' ' + (l.note || '')).toLowerCase().indexOf(st.q) >= 0; });
        if (st.sort === 'last') arr = arr.slice().sort(function (a, b) { return String(b.last || '').localeCompare(String(a.last || '')); });
        if (st.sort === 'n') arr = arr.slice().sort(function (a, b) { return (b.n || 0) - (a.n || 0); });
        listBox.textContent = '';
        if (!arr.length) { listBox.appendChild(h('p', { class: 'state plain' }, '找不到符合的短網址。')); return; }
        listBox.appendChild(h('div', { class: 'lhead', 'aria-hidden': 'true' }, h('span', null, '名稱'), h('span', null, '次數與人數'), h('span', null, '最近 14 天'), h('span', null, '最後一次')));
        listBox.appendChild(h('ul', { class: 'list' }, arr.map(rowOf)));
      }
      show([head, tools.childNodes.length ? tools : null, listBox], '');
      draw(); focusTop();
    }).catch(function (e) { if (v === S.view) show(errorView(e, viewList), ''); });
  }
  function rowOf(l) {
    var sp = spark(l.days, S.today), hrefL = '#/l/' + encodeURIComponent(l.code);
    return h('li', { class: 'row' + (l.off ? ' off' : '') },
      h('div', { class: 'row-main' },
        h('a', { class: 'row-name', href: hrefL }, l.name || l.code), l.off ? [' ', h('span', { class: 'tag' }, '已停用')] : null,
        h('div', { class: 'row-sub num' }, (isDay(l.date) ? mdw(l.date) + '　' : '') + '/go/' + l.code),
        h('div', { class: 'row-links' }, h('a', { href: hrefL }, '看數據'), h('a', { href: hrefL + '/share' }, 'QR 與網址'), l.off ? null : h('a', { href: hrefL + '/live' }, '現場模式'))),
      h('div', { class: 'row-n num' }, h('b', null, num(l.n)), ' 次', h('span', null, '大約 ' + num(l.people) + ' 人')),
      h('div', { class: 'row-spark' }, sp.svg, h('span', { class: 'k-m num' }, '近 14 天 ' + num(sp.total) + ' 次')),
      h('div', { class: 'row-last' }, h('span', { class: 'k-m' }, '最後一次'), l.last ? ago(l.last) : '還沒有人來'));
  }
  function emptyView() {
    return h('div', { class: 'state empty' },
      h('h1', { class: 'state-t' }, '還沒有短網址'),
      h('p', null, '建一條短網址，放進簡報的 QR 或貼到社群，就能知道多少人來、從哪裡來。'),
      h('ol', { class: 'steps' },
        h('li', null, h('div', null, h('b', null, '貼上要帶大家去的網址，取個名字'), h('span', null, '例如報名頁、講義、LINE 官方帳號。名字寫場次，之後好找。'))),
        h('li', null, h('div', null, h('b', null, '把 QR 放進簡報，網址貼到脆、LINE'), h('span', null, '存好就會給你 QR 圖和每個管道專用的網址。'))),
        h('li', null, h('div', null, h('b', null, '回來看數據'), h('span', null, '多少人掃、哪個管道來、簡報講到哪一刻大家在掃。')))),
      h('div', { class: 'acts' }, h('a', { class: 'btn pri big', href: '#/new' }, h('span', { class: 'plus', 'aria-hidden': 'true' }, '+'), '建立第一條短網址')));
  }

  /* ── 新增與編輯 ── */
  function slug(x) { return String(x || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
  function suggest(name, to, taken) {
    var base = slug(name);
    if (base.length < 3 || !/[a-z]{2}/.test(base)) { // 名稱多半是中文，抽不出像樣的英文就改看目的地網址
      try {
        var u = new URL(to), seg = u.pathname.split('/').filter(Boolean).pop() || '';
        base = slug(seg.replace(/\.[a-z0-9]+$/i, ''));
        if (base.length < 3) base = slug(u.hostname.replace(/^www\./, '').split('.')[0]);
      } catch (e) { base = ''; }
    }
    if (base.length < 2) return '';
    base = base.slice(0, 20).replace(/-+$/, '');
    var c = base, i = 2;
    while (taken[c]) c = base + '-' + (i++);
    return c;
  }
  function viewForm(code) {
    var v = ++S.view;
    show(loadingView(), '');
    getLinks(false).then(function (links) {
      if (v !== S.view) return;
      var old = code ? links.find(function (l) { return l.code === code; }) : null;
      if (code && !old) { var e = new Error(''); e.status = 404; show(errorView(e), ''); return; }
      drawForm(old, links);
    }).catch(function (e) { if (v === S.view) show(errorView(e, function () { viewForm(code); }), ''); });
  }
  function field(id, label, input, hint) {
    var err = h('p', { class: 'err', id: id + '-err', hidden: true });
    input.id = id;
    input.setAttribute('aria-describedby', id + '-hint ' + id + '-err');
    return { box: h('div', { class: 'fld' }, h('label', { for: id }, label), input.parentNode || input, h('p', { class: 'hint', id: id + '-hint' }, hint), err), input: input, err: err };
  }
  function setErr(f, msg) {
    f.err.textContent = msg || ''; f.err.hidden = !msg;
    if (msg) f.input.setAttribute('aria-invalid', 'true'); else f.input.removeAttribute('aria-invalid');
  }
  function drawForm(old, links) {
    var isNew = !old, taken = {}, touched = false;
    links.forEach(function (l) { taken[l.code] = 1; });
    var fTo = field('f-to', '目的地網址', h('input', { class: 'inp', type: 'url', inputmode: 'url', autocomplete: 'off', placeholder: 'https://', value: old ? old.to : '', required: true }),
      isNew ? '掃 QR 或點網址的人會被帶到這裡。' : '目的地可以改。改了以後，已經印出去的 QR 和貼出去的網址會帶大家到新的地方，不用重做。');
    var fName = field('f-name', '名稱', h('input', { class: 'inp', type: 'text', maxlength: '60', autocomplete: 'off', placeholder: '例如：12/20 台北場 報名頁', value: old ? old.name : '', required: true }),
      '只有你看得到。寫場次或用途，之後在清單上好認。');
    var codeInp = h('input', { class: 'inp', type: 'text', maxlength: '31', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', value: old ? old.code : '', readOnly: !isNew });
    h('div', { class: 'code-box' }, h('span', { 'aria-hidden': 'true' }, 'jiangyude.com/go/'), codeInp);
    var fCode = field('f-code', '代號', codeInp,
      isNew ? '網址最後那一段。會照名稱或目的地先幫你想一個，可以自己改。小寫英文、數字、減號，2 到 31 個字。存好以後就不能改。'
        : '代號建立後不能改，因為印出去的 QR 和貼出去的網址都靠它。想換代號請另外新增一條。');
    var fDate = field('f-date', '日期', h('input', { class: 'inp', type: 'date', value: old && isDay(old.date) ? old.date : '' }), '演講或活動那一天。填了以後，數據頁可以一鍵只看當天。');
    var fCrowd = field('f-crowd', '現場大約人數', h('input', { class: 'inp', type: 'number', min: '0', max: '100000', step: '1', inputmode: 'numeric', value: old && old.crowd ? old.crowd : '' }), '填了才算得出掃描率：用 QR 掃進來的人數除以現場人數。可以活動結束後再回來補。');
    var fNote = field('f-note', '備註', h('textarea', { class: 'inp', maxlength: '300', value: old ? (old.note || '') : '' }), '給自己看的，例如主辦單位、簡報第幾頁放 QR。');
    var utm = h('input', { type: 'checkbox', id: 'f-utm', checked: old ? !!old.utm : false });
    var more = h('details', { class: 'more', open: !!(old && (old.date || old.crowd || old.note || old.utm)) },
      h('summary', null, '更多', h('small', null, '日期、現場人數、備註、UTM，都可以不填')),
      h('div', { class: 'in' }, fDate.box, fCrowd.box, fNote.box,
        h('div', { class: 'fld' }, h('label', { class: 'chk', for: 'f-utm' }, utm, h('span', null, h('b', null, '轉過去時自動加上 UTM'),
          h('span', { class: 'hint' }, '會在目的地網址後面加上 utm_source、utm_medium、utm_campaign。目的地有裝 GA 這類分析工具時才用得到。'))))));
    var top = h('div', { class: 'note bad', role: 'alert', hidden: true });
    var btn = h('button', { class: 'btn pri big', type: 'submit' }, isNew ? '建立，拿 QR 和網址' : '儲存');

    function autoCode() { if (isNew && !touched) { fCode.input.value = suggest(fName.input.value, fTo.input.value.trim(), taken); } }
    fName.input.addEventListener('input', autoCode);
    fTo.input.addEventListener('input', autoCode);
    fTo.input.addEventListener('blur', function () {
      var x = fTo.input.value.trim();
      if (x && !/^[a-z][a-z0-9+.-]*:/i.test(x)) { fTo.input.value = 'https://' + x; autoCode(); }
    });
    fCode.input.addEventListener('input', function () { touched = true; var x = fCode.input.value.toLowerCase().replace(/\s+/g, '-'); if (x !== fCode.input.value) fCode.input.value = x; setErr(fCode, ''); });

    function validate() {
      var bad = null, to = fTo.input.value.trim(), nm = fName.input.value.trim(), cd = fCode.input.value.trim(), u = null;
      try { u = new URL(to); } catch (e) { u = null; }
      setErr(fTo, !to ? '請貼上要帶大家去的網址。' : (!u || u.protocol !== 'https:' ? '這不像一個完整的網址，要用 https:// 開頭。' : ''));
      if (!fTo.err.hidden) bad = bad || fTo;
      setErr(fName, nm ? '' : '請取個名稱，之後在清單上才認得出來。');
      if (!nm) bad = bad || fName;
      if (isNew) {
        setErr(fCode, !cd ? '請填代號。' : (!CODE_RE.test(cd) ? '代號只能用小寫英文、數字和減號，2 到 31 個字，第一個字不能是減號。' : (taken[cd] ? '這個代號已經用過了，換一個。' : '')));
        if (!fCode.err.hidden) bad = bad || fCode;
      }
      var cr = fCrowd.input.value.trim();
      setErr(fCrowd, cr && (!/^\d+$/.test(cr) || Number(cr) > 100000) ? '現場人數請填 0 到 100000 的整數，不知道就留空。' : '');
      if (!fCrowd.err.hidden) { bad = bad || fCrowd; more.open = true; }
      if (bad) { bad.input.focus(); return null; }
      return { isNew: isNew, code: cd, to: to, name: nm, date: fDate.input.value || '', crowd: cr ? parseInt(cr, 10) : 0, note: fNote.input.value.trim(), utm: !!utm.checked };
    }
    var form = h('form', { class: 'form', novalidate: true, on: { submit: function (ev) {
      ev.preventDefault();
      var body = validate(); if (!body) return;
      top.hidden = true; btn.disabled = true; btn.textContent = '儲存中';
      var sv = S.view;
      api('save', body).then(function (j) {
        putLink(j.link);
        if (sv !== S.view) { toast('已存好：' + j.link.name); return; } // 存檔途中離開這頁，就不要硬跳回來
        S.saved = isNew ? 'new' : 'edit';
        location.hash = '#/l/' + encodeURIComponent(j.link.code) + (isNew ? '/share' : '');
      }).catch(function (e) {
        btn.disabled = false; btn.textContent = isNew ? '建立，拿 QR 和網址' : '儲存';
        var t = errText(e); top.textContent = '';
        add(top, [h('b', null, e.status === 401 ? '登入過期了，還沒存進去' : (e.status ? '沒有存成功' : t[0])), e.status === 401 ? '你填的內容還在。先在新分頁重新登入，回到這一頁再按一次儲存。 ' : (e.message || t[1])]);
        if (e.status === 401) top.appendChild(h('a', { href: loginUrl(), target: '_blank', rel: 'noopener' }, '開新分頁登入'));
        top.hidden = false; top.scrollIntoView({ block: 'center' });
        if (e.status === 409 && isNew) { setErr(fCode, e.message || '這個代號已經用過了，換一個。'); fCode.input.focus(); }
      });
    } } },
      top, fTo.box, fName.box, fCode.box, more,
      h('div', { class: 'acts full' }, btn, h('a', { class: 'btn big', href: old ? '#/l/' + encodeURIComponent(old.code) : '#/' }, '取消')));
    var hist = null;
    if (old && Array.isArray(old.hist) && old.hist.length) {
      hist = h('div', { class: 'panel', style: null }, h('h2', null, '目的地改過的紀錄'),
        h('ul', { class: 'hist' }, old.hist.map(function (x) { return h('li', null, isoDayTW(x.at).replace(/-/g, '/') + ' ' + clockTW(x.at) + '　' + x.to); })));
      hist.style.marginTop = '28px'; hist.style.maxWidth = '720px';
    }
    show([h('a', { class: 'back', href: old ? '#/l/' + encodeURIComponent(old.code) : '#/' }, old ? '‹ 回數據頁' : '‹ 全部短網址'),
      h('div', { class: 'head' }, h('div', null, h('h1', null, isNew ? '新增短網址' : '編輯短網址'), h('p', null, isNew ? '必填只有目的地和名稱。' : old.name))), form, hist], isNew ? '新增短網址' : '編輯');
    focusTop();
    if (isNew) fTo.input.focus();
  }

  /* ── 單條數據 ── */
  function rangeOf(key, link, today, custom) {
    if (todayTW() > today) today = S.today = todayTW(); // 分頁開著跨過午夜
    if (key === 'day' && isDay(link.date)) return { from: link.date, to: link.date };
    if (key === 'custom' && custom) return custom;
    if (key === 'all') {
      var c = isoDayTW(link.created) || addDays(today, -365), lo = addDays(today, -365);
      return { from: c < lo ? lo : c > today ? today : c, to: today };
    }
    var n = parseInt(key, 10) || 30;
    return { from: addDays(today, -(n - 1)), to: today };
  }
  function viewDetail(code, openShare) {
    var v = ++S.view, saved = S.saved; S.saved = '';
    var st = { key: '30', custom: null, data: null };
    show(loadingView('正在讀取數據'), '');
    getLinks(false).then(function (links) {
      if (v !== S.view) return;
      var link = links.find(function (l) { return l.code === code; });
      if (!link) { var e = new Error(''); e.status = 404; throw e; }
      var body = h('div'), rangeBox = h('div', { class: 'range', role: 'group', 'aria-label': '日期區間' }), headBox = h('div');
      function load() {
        var r = rangeOf(st.key, link, S.today, st.custom), my = ++S.view; v = my;
        body.textContent = ''; body.appendChild(loadingView('正在讀取數據'));
        drawRange();
        api('stats?code=' + encodeURIComponent(code) + '&from=' + r.from + '&to=' + r.to).then(function (j) {
          if (my !== S.view) return;
          if (j.link) { link = Object.assign({}, link, j.link); putLink(link); }
          st.data = j; drawHead(); drawBody(j, r);
        }).catch(function (e) {
          if (my !== S.view) return;
          body.textContent = ''; body.appendChild(errorView(e, load));
        });
      }
      function pick(k) { return function () { st.key = k; load(); }; }
      function drawRange() {
        rangeBox.textContent = '';
        var opts = [['7', '最近 7 天'], ['30', '最近 30 天'], ['90', '最近 90 天'], ['all', '建立到現在']];
        if (isDay(link.date) && link.date <= S.today) opts.unshift(['day', '活動當天 ' + md(link.date)]);
        opts.forEach(function (o) { rangeBox.appendChild(h('button', { class: 'btn' + (st.key === o[0] ? ' on' : ''), type: 'button', 'aria-pressed': st.key === o[0] ? 'true' : 'false', on: { click: pick(o[0]) } }, o[1])); });
        var r = rangeOf(st.key, link, S.today, st.custom);
        var a = h('input', { type: 'date', value: r.from, max: S.today, 'aria-label': '開始日期' }), b = h('input', { type: 'date', value: r.to, max: S.today, 'aria-label': '結束日期' });
        function go() {
          if (!isDay(a.value) || !isDay(b.value)) return;
          var f = a.value, t = b.value; if (f > t) { var x = f; f = t; t = x; }
          if (dayUTC(t) - dayUTC(f) > 365 * 864e5) { f = addDays(t, -365); toast('一次最多看 366 天，已經幫你縮短'); }
          st.key = 'custom'; st.custom = { from: f, to: t }; load();
        }
        a.addEventListener('change', go); b.addEventListener('change', go);
        rangeBox.appendChild(h('span', { class: 'custom' }, '自訂', a, '到', b));
      }
      function drawHead() {
        headBox.textContent = '';
        var to = safeHref(link.to), enc = encodeURIComponent(link.code);
        add(headBox, [
          h('a', { class: 'back', href: '#/' }, '‹ 全部短網址'),
          h('div', { class: 'head' },
            h('div', { style: null },
              h('h1', null, link.name || link.code, link.off ? [' ', h('span', { class: 'tag' }, '已停用')] : null),
              h('p', { class: 'meta num' }, (isDay(link.date) ? mdw(link.date) + '　' : '') + (link.crowd ? '現場約 ' + num(link.crowd) + ' 人　' : '') + 'jiangyude.com/go/' + link.code),
              h('p', { class: 'meta' }, '帶到 ', to ? h('a', { href: to, target: '_blank', rel: 'noopener noreferrer' }, link.to) : link.to),
              link.note ? h('p', { class: 'meta' }, '備註：' + link.note) : null),
            h('div', { class: 'acts' },
              link.off ? null : h('a', { class: 'btn pri', href: '#/l/' + enc + '/live' }, '現場模式'),
              h('a', { class: 'btn', href: '#/l/' + enc + '/edit' }, '編輯'),
              h('button', { class: 'btn', type: 'button', on: { click: function () { if (st.data) exportCsv(st.data, link); } } }, '匯出 CSV')))]);
        if (saved) { headBox.insertBefore(h('div', { class: 'note ok', role: 'status' }, h('b', null, saved === 'new' ? '建好了' : '存好了'), saved === 'new' ? 'QR 和各管道的網址在下面，可以直接複製或下載。' : '改過的內容已經生效。'), headBox.firstChild.nextSibling); }
        if (link.off) headBox.appendChild(h('div', { class: 'note bad' }, h('b', null, '這條短網址停用中'), '現在掃 QR 或點網址的人不會被帶到目的地，會看到一頁「這個連結已停用」的說明和回官網的連結。要恢復請到這一頁最下面。'));
      }
      function drawBody(j, r) {
        body.textContent = ''; S.redraw = [];
        var kit = h('details', { class: 'more', open: !!(openShare || saved === 'new') }, h('summary', null, 'QR 與各管道網址', h('small', null, '複製網址、下載 QR')), h('div', { class: 'in' }, shareKit(link)));
        kit.style.marginBottom = '22px';
        body.appendChild(kit);
        body.appendChild(h('p', { class: 'verdict num' }, verdict(j, link, r)));
        body.appendChild(tiles(j, link));
        if (Number(j.n) > 0) {
          if (Array.isArray(j.slots) && j.slots.length && isDay(j.slotDay)) body.appendChild(slotPanel(j));
          if (r.from !== r.to) body.appendChild(dayPanel(j, r));
          body.appendChild(h('div', { class: 'cols2' },
            h('section', { class: 'panel' }, h('h2', null, '從哪個管道來'), h('p', { class: 'read' }, '看的是大家用了哪一條網址。'), hbar(orderCh(j.channels), CH_NAME, 'zero')),
            h('section', { class: 'panel' }, h('h2', null, '用什麼裝置'), h('p', { class: 'read' }, '手機還是電腦。'), hbar(j.devices, DEV_NAME))));
          body.appendChild(h('div', { class: 'cols2' },
            h('section', { class: 'panel' }, h('h2', null, '在哪個 App 裡打開'), h('p', { class: 'read' }, '在 LINE、脆這些 App 裡點連結，通常會直接在 App 裡面開。'), hbar(j.apps, APP_NAME)),
            h('section', { class: 'panel' }, h('h2', null, '上一頁是哪裡'), h('p', { class: 'read' }, '掃 QR 和從通訊軟體點進來，通常沒有上一頁。'), hbar(j.refs, REF_NAME))));
          var hm = h('div', { class: 'chart' });
          body.appendChild(h('div', { class: 'cols2' },
            h('section', { class: 'panel' }, h('h2', null, '星期和時段'), h('p', { class: 'read' }, '台灣時間。顏色越深次數越多，滑過或點一下看數字。'), hm),
            h('section', { class: 'panel' }, h('h2', null, '國家或地區'), h('p', { class: 'read' }, '只記到國家或地區，沒有存 IP。'), hbar(j.countries, regionName, 8))));
          S.redraw.push(function () { heat(hm, j.week); });
        }
        body.appendChild(h('section', { class: 'panel' }, h('h2', null, '機器人另外算'),
          h('p', { class: 'num' }, '這段期間有 ' + num(j.bots) + ' 次是平台自動來抓預覽，例如把網址貼到 LINE、脆的時候。這些沒有算進上面的次數和人數。')));
        body.appendChild(offPanel(link, function (l2) { link = l2; drawHead(); drawBody(j, r); }));
        S.redraw.forEach(function (f) { f(); });
        if (openShare) { openShare = false; kit.scrollIntoView({ block: 'start' }); }
      }
      show([headBox, rangeBox, body], link.name || code);
      drawHead(); load(); focusTop();
    }).catch(function (e) { if (v === S.view) show(errorView(e, function () { S.links = null; viewDetail(code, openShare); }), ''); });
  }
  function regionName(code) {
    if (!code || code === 'XX' || code === 'T1') return '不明';
    if (!/^[A-Z]{2}$/.test(code)) return code;
    try { return new Intl.DisplayNames(['zh-Hant-TW'], { type: 'region' }).of(code) || code; } catch (e) { return code; }
  }
  function orderCh(o) { var out = {}; CH.forEach(function (c) { out[c[0]] = Number(o && o[c[0]]) || 0; }); return out; }
  function topOf(obj, names) {
    var best = [], max = 0, k;
    for (k in obj) { var v = Number(obj[k]) || 0; if (v > max) { max = v; best = [names[k] || k]; } else if (v === max && v > 0) best.push(names[k] || k); }
    return { names: best, n: max };
  }
  // 白話結論：只講數字看得出來的事，不猜原因
  function verdict(j, link, r) {
    var span = r.from === r.to ? mdw(r.from) + '這一天' : md(r.from) + ' 到 ' + md(r.to) + ' ', n = Number(j.n) || 0, out = [];
    if (!n) return span + '還沒有人打開。' + (Number(j.bots) > 0 ? '只有平台自動抓預覽 ' + num(j.bots) + ' 次。' : '');
    out.push(span + '被打開 ' + num(n) + ' 次，大約 ' + num(j.people) + ' 人。');
    var tc = topOf(orderCh(j.channels), CH_NAME);
    if (tc.n > 0) out.push(tc.names.length === 1 ? '最多的是「' + tc.names[0] + '」，' + num(tc.n) + ' 次。' : '「' + tc.names.slice(0, 3).join('」「') + '」一樣多，各 ' + num(tc.n) + ' 次。');
    var days = (j.days || []).filter(function (d) { return d.n > 0; });
    if (days.length > 1) { var pd = days.reduce(function (a, b) { return b.n > a.n ? b : a; }); out.push('最多的一天是 ' + mdw(pd.d) + '，' + num(pd.n) + ' 次。'); }
    var sl = (j.slots || []).filter(function (x) { return x.d === j.slotDay; });
    if (sl.length) { var ps = sl.reduce(function (a, b) { return b.n > a.n ? b : a; }); if (ps.n >= 3) out.push((r.from === r.to ? '' : md(j.slotDay) + ' ') + '最密集的 10 分鐘從 ' + ps.t + ' 開始，' + num(ps.n) + ' 次。'); }
    if (link.crowd > 0) out.push('你填的現場人數約 ' + num(link.crowd) + ' 人，用 QR 掃進來的大約 ' + num(j.qrPeople) + ' 人。');
    return out.join('');
  }
  function tiles(j, link) {
    var box = h('div', { class: 'tiles' });
    box.appendChild(h('div', { class: 'tile' }, h('p', { class: 'l' }, '次數'), h('p', { class: 'n num' }, num(j.n), h('small', null, '次')), h('p', { class: 'd' }, '每打開一次算一次。')));
    box.appendChild(h('div', { class: 'tile' }, h('p', { class: 'l' }, '大約人數'), h('p', { class: 'n num' }, num(j.people), h('small', null, '人')), h('p', { class: 'd' }, '用瀏覽器裡的隨機編號估算，同一個人換手機或瀏覽器會重算。')));
    var crowd = Number(link.crowd) || 0, qp = Number(j.qrPeople) || 0;
    if (crowd > 0) {
      var big = crowd >= 10 && qp <= crowd; // 人數太少或超過現場人數時不換算成百分比
      box.appendChild(h('div', { class: 'tile' }, h('p', { class: 'l' }, '掃描率'),
        big ? h('p', { class: 'n num' }, Math.round(qp / crowd * 100), h('small', null, '%')) : h('p', { class: 'n num' }, num(qp), h('small', null, '／' + num(crowd) + ' 人')),
        h('p', { class: 'd num' }, qp > crowd ? '用 QR 掃進來的人數比你填的現場人數多，這格只列出兩個數字。' : 'QR 掃進來大約 ' + num(qp) + ' 人，除以現場 ' + num(crowd) + ' 人。')));
    } else {
      box.appendChild(h('div', { class: 'tile soft' }, h('p', { class: 'l' }, '掃描率'), h('p', { class: 'd' }, '填了現場大約人數，這裡就會算出現場有多少比例的人掃了 QR。'),
        h('p', null, h('a', { href: '#/l/' + encodeURIComponent(link.code) + '/edit' }, '去填現場人數'))));
    }
    return box;
  }
  function tmin(t) { var p = String(t).split(':'); return (+p[0]) * 60 + (+p[1]); }
  function slotItems(slots, day, from, to) {
    var map = {}, items = [], m;
    slots.forEach(function (x) { if (x.d === day) map[tmin(x.t)] = x; });
    for (m = from; m < to; m += 10) {
      var x = map[m] || { n: 0, qr: 0 }, qr = Math.min(Number(x.qr) || 0, Number(x.n) || 0), other = (Number(x.n) || 0) - qr, t = pad(Math.floor(m / 60)) + ':' + pad(m % 60);
      items.push({ x: m % 60 === 0 ? t : '', a: qr, b: other, tip: [t + ' 起 10 分鐘', '共 ' + num(qr + other) + ' 次', 'QR ' + num(qr) + '、其他管道 ' + num(other)] });
    }
    return items;
  }
  function slotLegend() {
    var a = h('i'), b = h('i'); a.style.background = C.k2; b.style.background = C.k3;
    return h('div', { class: 'legend' }, h('span', null, a, '簡報 QR'), h('span', null, b, '其他管道'));
  }
  function slotPanel(j) {
    var mins = j.slots.filter(function (x) { return x.d === j.slotDay; }).map(function (x) { return tmin(x.t); });
    var lo = Math.max(0, Math.floor((Math.min.apply(null, mins) - 20) / 60) * 60), hi = Math.min(1440, Math.ceil((Math.max.apply(null, mins) + 30) / 60) * 60);
    if (hi - lo < 120) hi = Math.min(1440, lo + 120);
    if (hi - lo < 120) lo = hi - 120;
    var host = h('div', { class: 'chart' }), items = slotItems(j.slots, j.slotDay, lo, hi);
    S.redraw.push(function () { colChart(host, items, { label: mdw(j.slotDay) + ' 每 10 分鐘的次數', gap: 64 }); });
    return h('section', { class: 'panel' }, h('h2', { class: 'num' }, mdw(j.slotDay) + '，每 10 分鐘'),
      h('p', { class: 'read' }, '對照簡報時間，看哪一刻大家在掃。只畫這段期間次數最多的那一天，台灣時間。'), slotLegend(), host);
  }
  function dayPanel(j, r) {
    var map = {}, items = [], d, n = Math.round((dayUTC(r.to) - dayUTC(r.from)) / 864e5) + 1, weekly = n > 92;
    (j.days || []).forEach(function (x) { if (isDay(x.d)) map[x.d] = x; });
    if (!weekly) {
      for (d = r.from; d <= r.to; d = addDays(d, 1)) {
        var x = map[d] || { n: 0, people: 0 };
        items.push({ x: md(d), a: Number(x.n) || 0, b: 0, tip: [mdw(d), num(x.n) + ' 次，大約 ' + num(x.people) + ' 人'] });
      }
    } else {
      for (d = r.from; d <= r.to; d = addDays(d, 7)) {
        var t = 0, e = addDays(d, 6) > r.to ? r.to : addDays(d, 6), k;
        for (k = d; k <= e; k = addDays(k, 1)) t += map[k] ? Number(map[k].n) || 0 : 0;
        items.push({ x: md(d), a: t, b: 0, tip: [md(d) + ' 到 ' + md(e), num(t) + ' 次'] });
      }
    }
    var host = h('div', { class: 'chart' });
    S.redraw.push(function () { colChart(host, items, { label: (weekly ? '每週' : '每天') + '被打開的次數', gap: 58 }); });
    return h('section', { class: 'panel' }, h('h2', null, weekly ? '每週趨勢' : '每日趨勢'),
      h('p', { class: 'read' }, (weekly ? '區間比較長，改成一週一根。' : '一天一根。') + '滑過或點一下看數字。'), host);
  }
  function offPanel(link, done) {
    var box = h('section', { class: 'panel' }), msg = h('p', { class: 'err', role: 'alert', hidden: true });
    function send(off, btn) {
      var sv = S.view; btn.disabled = true; msg.hidden = true;
      api('off', { code: link.code, off: off }).then(function (j) {
        var l2 = Object.assign({}, link, j.link); putLink(l2); toast(off ? '已停用' : '已恢復');
        if (sv === S.view) done(l2);
        else if (location.hash.indexOf('#/l/' + encodeURIComponent(link.code)) === 0) route(); // 等待時換了區間：重抓，不拿舊數字蓋
      }).catch(function (e) { btn.disabled = false; var t = errText(e); msg.textContent = t[0] + '。' + (e.message || t[1]); msg.hidden = false; });
    }
    if (link.off) {
      add(box, [h('h2', null, '恢復這條短網址'), h('p', { class: 'read' }, '恢復後，原本的 QR 和網址馬上可以用，會照常帶到目的地並繼續記錄。'),
        h('div', { class: 'acts' }, h('button', { class: 'btn pri', type: 'button', on: { click: function (e) { send(false, e.currentTarget); } } }, '恢復使用')), msg]);
      return box;
    }
    var ask = h('div', { class: 'acts', hidden: true });
    var first = h('button', { class: 'btn warn', type: 'button', on: { click: function () { first.hidden = true; ask.hidden = false; ask.firstChild.focus(); } } }, '停用這條短網址');
    add(ask, [h('button', { class: 'btn warn', type: 'button', on: { click: function (e) { send(true, e.currentTarget); } } }, '確定停用'),
      h('button', { class: 'btn', type: 'button', on: { click: function () { ask.hidden = true; first.hidden = false; first.focus(); } } }, '先不要')]);
    add(box, [h('h2', null, '停用這條短網址'),
      h('p', { class: 'read' }, '停用後，掃 QR 或點網址的人不會被帶到目的地，會看到一頁「這個連結已停用」的說明，上面有回官網的連結。已經累積的數據會留著，之後可以隨時恢復，代號和 QR 都不變。'),
      h('div', { class: 'acts' }, first), ask, msg]);
    return box;
  }

  /* ── 匯出 CSV（防公式注入：= + - @ 開頭的字前面加單引號）── */
  function cell(x) {
    var t = x == null ? '' : String(x);
    if (typeof x !== 'number' && /^[=+\-@\t\r]/.test(t)) t = "'" + t;
    return /[",\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  }
  function exportCsv(j, link) {
    var rows = [], k;
    function sec(title, head, list) { rows.push([title]); rows.push(head); list.forEach(function (r) { rows.push(r); }); rows.push([]); }
    function kv(o, names) { var out = []; for (k in (o || {})) out.push([typeof names === 'function' ? names(k) : (names[k] || k), Number(o[k]) || 0]); return out; }
    sec('摘要', ['項目', '內容'], [['名稱', link.name], ['代號', link.code], ['目的地', link.to], ['活動日期', link.date || ''], ['現場大約人數', link.crowd || ''], ['備註', link.note || ''],
      ['區間開始', j.from], ['區間結束', j.to], ['次數', Number(j.n) || 0], ['大約人數', Number(j.people) || 0], ['QR 掃描人數', Number(j.qrPeople) || 0], ['機器人次數（沒有算進次數）', Number(j.bots) || 0]]);
    sec('每日', ['日期', '次數', '大約人數'], (j.days || []).map(function (d) { return [d.d, Number(d.n) || 0, Number(d.people) || 0]; }));
    sec('每 10 分鐘（' + (j.slotDay || '') + '）', ['日期', '開始時間', '次數', '其中 QR'], (j.slots || []).map(function (x) { return [x.d, x.t, Number(x.n) || 0, Number(x.qr) || 0]; }));
    sec('管道', ['管道', '次數'], kv(orderCh(j.channels), CH_NAME));
    sec('裝置', ['裝置', '次數'], kv(j.devices, DEV_NAME));
    sec('在哪個 App 裡打開', ['App', '次數'], kv(j.apps, APP_NAME));
    sec('上一頁', ['來源', '次數'], kv(j.refs, REF_NAME));
    sec('國家或地區', ['國家或地區', '次數'], kv(j.countries, regionName));
    sec('每小時（台灣時間）', ['幾點', '次數'], (j.hours || []).map(function (n, i) { return [i + ' 點', Number(n) || 0]; }));
    sec('星期 × 時段', ['星期'].concat(Array.apply(null, Array(24)).map(function (_, i) { return i + ' 點'; })), (j.week || []).map(function (r, i) { return [WD[i]].concat((r || []).map(function (n) { return Number(n) || 0; })); }));
    var csv = '\ufeff' + rows.map(function (r) { return r.map(cell).join(','); }).join('\r\n');
    download('導流數據-' + link.code + '-' + j.from + '-' + j.to + '.csv', new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    toast('已下載 CSV');
  }

  /* ── 現場模式：每 10 秒更新，分頁沒在看就停 ── */
  function stopLive() {
    if (!S.live) return;
    S.live.stopped = true; clearTimeout(S.live.timer);
    document.removeEventListener('visibilitychange', S.live.onVis);
    document.body.classList.remove('live-on');
    S.live = null;
  }
  function viewLive(code) {
    var v = ++S.view, L = { timer: 0, last: null, stopped: false, req: 0 };
    function again() { clearTimeout(L.timer); if (!document.hidden) L.timer = setTimeout(tick, 10000); }
    S.live = L; document.body.classList.add('live-on');
    var enc = encodeURIComponent(code);
    var title = h('h1', null, '現場模式'), numEl = h('div', { class: 'live-num num' }, '…'), lab = h('div', { class: 'live-lab' }, '今天被打開的次數'), sub = h('div', { class: 'live-sub num' });
    var strip = h('div', { class: 'chart' }), stripCap = h('p', null), dot = h('span', { class: 'dot', 'aria-hidden': 'true' }), stText = h('span', null, '連線中'), status = h('div', { class: 'live-status num', role: 'status' }, dot, stText);
    var fsBtn = document.documentElement.requestFullscreen ? h('button', { class: 'btn', type: 'button', on: { click: function () {
      if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(function () { toast('這個瀏覽器不能切全螢幕'); });
    } } }, '全螢幕') : null;
    show(h('section', { class: 'live' },
      h('div', { class: 'live-top' }, title, h('div', { class: 'acts' }, fsBtn, h('a', { class: 'btn', href: '#/l/' + enc, on: { click: function () { if (document.fullscreenElement) document.exitFullscreen(); } } }, '離開現場模式'))),
      h('div', { class: 'live-mid' }, numEl, lab, sub),
      h('div', { class: 'live-strip' }, strip, stripCap), status), '現場模式');
    var lastItems = null;
    S.redraw = [function () { if (lastItems) colChart(strip, lastItems, { h: 150, label: '最近 2 小時每 10 分鐘的次數', gap: 64 }); }];
    function setStatus(kind, text) { dot.className = 'dot' + (kind ? ' ' + kind : ''); stText.textContent = text; status.className = 'live-status num' + (kind === 'bad' ? ' bad' : ''); }
    function tick() {
      if (v !== S.view || L.stopped) return;
      var day = todayTW(), my = ++L.req; // 只認最後一次送出的回應
      api('stats?code=' + enc + '&from=' + day + '&to=' + day).then(function (j) {
        if (v !== S.view || L.stopped || my !== L.req) return;
        var n = Number(j.n) || 0, link = j.link || {};
        title.textContent = link.name || code;
        if (L.last !== null && n !== L.last) { numEl.classList.remove('bump'); void numEl.offsetWidth; numEl.classList.add('bump'); }
        numEl.textContent = num(n); L.last = n;
        var parts = ['大約 ' + num(j.people) + ' 人', 'QR 掃進來大約 ' + num(j.qrPeople) + ' 人'];
        if (link.crowd >= 10 && j.qrPeople <= link.crowd) parts.push('現場 ' + num(link.crowd) + ' 人，掃描率 ' + Math.round(j.qrPeople / link.crowd * 100) + '%');
        else if (link.crowd > 0) parts.push('現場 ' + num(link.crowd) + ' 人');
        sub.textContent = ''; parts.forEach(function (t) { sub.appendChild(h('span', null, t)); });
        var now = new Date(Date.now() + 8 * 36e5), m = now.getUTCHours() * 60 + Math.floor(now.getUTCMinutes() / 10) * 10 + 10, lo = Math.max(0, m - 120);
        lastItems = slotItems(j.slotDay === day ? (j.slots || []) : [], day, lo, lo + 120 > 1440 ? 1440 : lo + 120);
        stripCap.textContent = '最近 2 小時，每 10 分鐘一根。累計一共 ' + num(link.n != null ? link.n : n) + ' 次。';
        S.redraw[0]();
        setStatus('', '每 10 秒更新一次，上次更新 ' + pad(now.getUTCHours()) + ':' + pad(now.getUTCMinutes()) + ':' + pad(now.getUTCSeconds()));
        if (link.off) setStatus('bad', '這條短網址停用中，現在掃的人到不了目的地。');
        again();
      }).catch(function (e) {
        if (v !== S.view || L.stopped || my !== L.req) return;
        if (e.status === 401 || e.status === 403 || e.status === 404) { L.stopped = true; stopLive(); show(errorView(e), ''); return; }
        setStatus('bad', (e.status === 0 ? '連不上伺服器' : '資料暫時拿不到') + '，畫面上是上一次的數字。10 秒後自動再試。');
        again();
      });
    }
    L.onVis = function () {
      clearTimeout(L.timer);
      if (document.hidden) L.req++; // 作廢還沒回來的那次
      if (document.hidden) setStatus('paused', '這個分頁沒在看，先暫停更新。切回來會馬上更新。');
      else tick();
    };
    document.addEventListener('visibilitychange', L.onVis);
    if (document.hidden) L.onVis(); else tick();
  }

  /* ── 路由 ── */
  function route() {
    stopLive(); hideTip(); S.redraw = [];
    var p = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(function (x) { try { return decodeURIComponent(x); } catch (e) { return x; } });
    if (!p.length) return viewList();
    if (p[0] === 'new') return viewForm(null);
    if (p[0] === 'l' && p[1]) {
      if (p[2] === 'live') return viewLive(p[1]);
      if (p[2] === 'edit') return viewForm(p[1]);
      return viewDetail(p[1], p[2] === 'share');
    }
    location.hash = '#/';
  }
  var rz = 0, lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastW) return; // 手機捲動時網址列收合只變高度，不重畫
    lastW = window.innerWidth; clearTimeout(rz);
    rz = setTimeout(function () { hideTip(); S.redraw.forEach(function (f) { f(); }); }, 150);
  });
  window.addEventListener('hashchange', route);
  route();
})();
