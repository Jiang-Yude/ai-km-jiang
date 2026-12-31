/* 網頁版幾何 QR code 產生器。MIT，江江教練 github.com/Jiang-Yude/qr-code-art
   做法：網址只佔前面一小段，後面的補位可以自由填，拿來排圖案。造型版用版本 5 到 7，標準版用 3 到 8、照規格填補位碼；糾錯 L。標準版放得下約 190 個字母，造型版約 95 個。全部在瀏覽器裡算，網址不外傳。 */
(function (root) {
  "use strict";
  // 版本：[每塊資料碼字數...], 每塊糾錯碼字數（糾錯等級 L）
  var SPEC = { 2: [[34], 10], 3: [[55], 15], 4: [[80], 20], 5: [[108], 26], 6: [[68, 68], 18], 7: [[78, 78], 20], 8: [[97, 97], 24] };
  var ALIGN = { 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42] };
  var EXP = [], LOG = [], x = 1, i;
  for (i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
  function mul(a, b) { return a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0; }
  function rs(data, nec) {
    var g = [1], i, j;
    for (i = 0; i < nec; i++) { var ng = new Array(g.length + 1).fill(0); for (j = 0; j < g.length; j++) { ng[j] ^= g[j]; ng[j + 1] ^= mul(g[j], EXP[i]); } g = ng; }
    var r = data.concat(new Array(nec).fill(0));
    for (i = 0; i < data.length; i++) { var f = r[i]; if (f) for (j = 0; j < g.length; j++) r[i + j] ^= mul(g[j], f); }
    return r.slice(data.length);
  }
  var MASK = [
    function (r, c) { return (r + c) % 2 === 0; }, function (r) { return r % 2 === 0; }, function (r, c) { return c % 3 === 0; },
    function (r, c) { return (r + c) % 3 === 0; }, function (r, c) { return ((r >> 1) + Math.floor(c / 3)) % 2 === 0; },
    function (r, c) { return (r * c) % 2 + (r * c) % 3 === 0; }, function (r, c) { return ((r * c) % 2 + (r * c) % 3) % 2 === 0; },
    function (r, c) { return ((r * c) % 3 + (r + c) % 2) % 2 === 0; }];
  function bch(v, poly, len) { var d = v << len; var top = Math.floor(Math.log2(poly)); while (d && Math.floor(Math.log2(d)) >= top) d ^= poly << (Math.floor(Math.log2(d)) - top); return (v << len) | d; }
  function frame(ver, mask) {
    var n = 17 + 4 * ver, m = [], r, c, k;
    for (r = 0; r < n; r++) m.push(new Array(n).fill(null));
    [[0, 0], [0, n - 7], [n - 7, 0]].forEach(function (p) {
      for (r = -1; r < 8; r++) for (c = -1; c < 8; c++) {
        var y = p[0] + r, z = p[1] + c; if (y < 0 || z < 0 || y >= n || z >= n) continue;
        m[y][z] = (r >= 0 && r <= 6 && (c === 0 || c === 6)) || (c >= 0 && c <= 6 && (r === 0 || r === 6)) || (r >= 2 && r <= 4 && c >= 2 && c <= 4);
      }
    });
    ALIGN[ver].forEach(function (a) { ALIGN[ver].forEach(function (b) { if (m[a][b] !== null) return; for (r = -2; r <= 2; r++) for (c = -2; c <= 2; c++) m[a + r][b + c] = Math.max(Math.abs(r), Math.abs(c)) !== 1; }); });
    for (k = 8; k < n - 8; k++) { if (m[k][6] === null) m[k][6] = k % 2 === 0; if (m[6][k] === null) m[6][k] = k % 2 === 0; }
    var f = bch((1 << 3) | mask, 0x537, 10) ^ 0x5412;
    for (k = 0; k < 15; k++) {
      var b = ((f >> k) & 1) === 1;
      if (k < 6) m[k][8] = b; else if (k < 8) m[k + 1][8] = b; else m[n - 15 + k][8] = b;
      if (k < 8) m[8][n - k - 1] = b; else if (k < 9) m[8][15 - k] = b; else m[8][14 - k] = b;
    }
    m[n - 8][8] = true;
    if (ver >= 7) { var v = bch(ver, 0x1f25, 12); for (k = 0; k < 18; k++) { var q = ((v >> k) & 1) === 1; m[Math.floor(k / 3)][k % 3 + n - 11] = q; m[k % 3 + n - 11][Math.floor(k / 3)] = q; } }
    var order = [], inc = -1, row = n - 1;
    for (var k0 = n - 1; k0 > 0; k0 -= 2) {
      var col = k0 <= 6 ? k0 - 1 : k0;
      for (;;) { for (c = 0; c < 2; c++) if (m[row][col - c] === null) order.push([row, col - c]); row += inc; if (row < 0 || row >= n) { row -= inc; inc = -inc; break; } }
    }
    return { m: m, order: order, n: n };
  }
  function bytes(s) { return Array.from(new TextEncoder().encode(s)); }
  function pickVersion(len, plain) { for (var v = plain ? 3 : 5; v <= (plain ? 8 : 7); v++) { var cap = SPEC[v][0].reduce(function (a, b) { return a + b; }, 0); if (len + 2 <= cap * (plain ? 1 : 0.62)) return v; } return 0; }
  function build(url, ver, mask, target) {
    var fr = frame(ver, mask), n = fr.n, order = fr.order, sizes = SPEC[ver][0], nec = SPEC[ver][1], mf = MASK[mask], raw = bytes(url);
    var nd = sizes.reduce(function (a, b) { return a + b; }, 0), lab = [], j = 0, inter = [], i, k;
    sizes.forEach(function (s) { var a = []; for (k = 0; k < s; k++) a.push(j++); lab.push(a); });
    for (i = 0; i < sizes[sizes.length - 1]; i++) lab.forEach(function (a) { if (i < a.length) inter.push(a[i]); });
    var pos = []; inter.forEach(function (b, f) { pos[b] = f; });
    var bits = [0, 1, 0, 0]; function put(v, l) { for (var q = l - 1; q >= 0; q--) bits.push((v >> q) & 1); }
    put(raw.length, 8); raw.forEach(function (b) { put(b, 8); }); bits.push(0, 0, 0, 0); while (bits.length % 8) bits.push(0);
    var zone = fr.m.map(function (r) { return r.map(function () { return "func"; }); });
    order.forEach(function (p) { zone[p[0]][p[1]] = "code"; });
    if (!target) for (j = bits.length / 8, k = 0; j < nd; j++, k ^= 1) put(k ? 0x11 : 0xec, 8);
    for (j = bits.length / 8; j < nd; j++) for (k = 0; k < 8; k++) { var p = order[pos[j] * 8 + k]; bits.push((target(p[0], p[1], n) ? 1 : 0) ^ (mf(p[0], p[1]) ? 1 : 0)); zone[p[0]][p[1]] = "free"; }
    var data = []; for (i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(""), 2));
    var ecs = lab.map(function (a) { return rs(a.map(function (b) { return data[b]; }), nec); }), out = inter.map(function (b) { return data[b]; });
    for (i = 0; i < nec; i++) ecs.forEach(function (e) { out.push(e[i]); });
    var M = fr.m.map(function (r) { return r.slice(); });
    order.forEach(function (p, idx) { var by = out[idx >> 3], b = by === undefined ? 0 : (by >> (7 - idx % 8)) & 1; M[p[0]][p[1]] = (b === 1) !== mf(p[0], p[1]); });
    return { M: M, zone: zone, n: n, mask: mask, version: ver };
  }
  // 避開大塊同色與假定位框：四項扣分裡取連續同色與 2x2，挑最低的遮罩
  function penalty(M) {
    var n = M.length, s = 0, r, c;
    for (r = 0; r < n; r++) for (var d = 0; d < 2; d++) { var run = 1; for (c = 1; c < n; c++) { var a = d ? M[c][r] : M[r][c], b = d ? M[c - 1][r] : M[r][c - 1]; if (a === b) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else run = 1; } }
    for (r = 1; r < n; r++) for (c = 1; c < n; c++) if (M[r][c] === M[r - 1][c] && M[r][c] === M[r][c - 1] && M[r][c] === M[r - 1][c - 1]) s += 3;
    return s;
  }
  function best(url, target, plain) { var v = pickVersion(bytes(url).length, plain); if (!v) return null; var b = null; for (var k = 0; k < 8; k++) { var q = build(url, v, k, target), s = penalty(q.M); if (!b || s < b.s) b = { s: s, q: q }; } return b.q; }

  function rng(a) { return function () { a |= 0; a = a + 0x6d2b79f5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  var rings = function (r, c, n) { return Math.round(hyp(r - n / 2, c - n / 2)) % 3 === 0; };
  function rect(x, X, Y, U, w, h, up, dn, lf, rt) { var x0 = lf ? X : X + (1 - w) / 2 * U, x1 = rt ? X + U : X + (1 + w) / 2 * U, y0 = up ? Y : Y + (1 - h) / 2 * U, y1 = dn ? Y + U : Y + (1 + h) / 2 * U; x.fillRect(x0, y0, x1 - x0 + .4, y1 - y0 + .4); }
  function disc(x, a, b, r) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
  var STYLES = {
    "標準版": { eye: "square", plain: true, t: null, cell: function (o) { o.x.fillStyle = o.ink; o.x.fillRect(o.X, o.Y, o.U, o.U); } },
    "幾何拼塊": { eye: "square", t: rings, cell: function (o) { var x = o.x, k, q; q = o.rnd(); x.fillStyle = q < .68 ? o.ink : q < .84 ? o.acc : o.third; k = o.rnd(); var X = o.X, Y = o.Y, U = o.U;
      if (k < .3) x.fillRect(X, Y, U + .4, U + .4); else if (k < .55) disc(x, X + U / 2, Y + U / 2, U * .46); else { var a = Math.floor(o.rnd() * 4), cx = X + (a === 1 || a === 2 ? U : 0), cy = Y + (a >= 2 ? U : 0); x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, U, a * Math.PI / 2, (a + 1) * Math.PI / 2); x.fill(); } } },
    "律動柵欄": { eye: "square", band: .07, t: function (r, c) { return (c + Math.floor(r / 3) * 2) % 6 < 3; }, cell: function (o) { o.x.fillStyle = o.free && (o.c + Math.floor(o.r / 3) * 2) % 12 < 3 ? o.acc : o.ink; rect(o.x, o.X, o.Y, o.U, o.free ? .72 : .44, 1, 0, 0, 0, 0); } },
    "折光菱紋": { eye: "square", t: function (r, c) { return (Math.abs(r % 8 - 4) + c) % 4 < 2; }, cell: function (o) { var s = (o.free ? .5 : .38) * o.U, a = o.X + o.U / 2, b = o.Y + o.U / 2, x = o.x; x.fillStyle = o.free && Math.floor(o.r / 4) % 3 === 1 ? o.acc : o.ink; x.beginPath(); x.moveTo(a, b - s); x.lineTo(a + s, b); x.lineTo(a, b + s); x.lineTo(a - s, b); x.fill(); } },
    "十字樑柱": { eye: "square", t: function (r, c) { return r % 4 === 0 || c % 4 === 0; }, cell: function (o) { o.x.fillStyle = o.free && o.r % 4 === 0 && o.c % 4 === 0 ? o.acc : o.ink; rect(o.x, o.X, o.Y, o.U, .36, 1); rect(o.x, o.X, o.Y, o.U, 1, .36); } },
    "節點連線": { eye: "circle", t: function (r, c) { return r % 3 === 0 || c % 3 === 0; }, cell: function (o) { var x = o.x, U = o.U, a = o.X + U / 2, b = o.Y + U / 2; x.fillStyle = o.ink; if (o.dark(o.r, o.c + 1)) x.fillRect(a, b - U * .08, U, U * .16); if (o.dark(o.r + 1, o.c)) x.fillRect(a - U * .08, b, U * .16, U); var g = o.dark(o.r, o.c + 1) + o.dark(o.r + 1, o.c) + o.dark(o.r, o.c - 1) + o.dark(o.r - 1, o.c); x.fillStyle = g >= 3 && o.rnd() < .5 ? o.acc : o.ink; disc(x, a, b, U * .32); } },
    "大小圓點": { eye: "circle", t: rings, cell: function (o) { var t = Math.min(hyp(o.r - o.n / 2, o.c - o.n / 2) / (o.n * .62), 1); o.x.fillStyle = mix(o.acc, o.ink, Math.min(t * 1.5, 1)); disc(o.x, o.X + o.U / 2, o.Y + o.U / 2, (.98 - .4 * t) * o.U / 2); } }
  };
  function hex(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
  function mix(a, b, t) { a = hex(a); b = hex(b); return "rgb(" + a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }).join(",") + ")"; }
  function lum(h) { var v = hex(h).map(function (c) { c /= 255; return c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }
  function contrast(a, b) { a = lum(a); b = lum(b); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); }
  function rr(x, X, Y, S, r) { x.beginPath(); if (x.roundRect) x.roundRect(X, Y, S, S, r); else x.rect(X, Y, S, S); x.fill(); }
  function draw(canvas, url, name, col, size) {
    var st = STYLES[name], q = best(url, st.t, st.plain); if (!q) { canvas.width = canvas.height = 8; return null; }
    var n = q.n, U = Math.floor(size / (n + 8)), off = 4 * U, W = (n + 8) * U, x; canvas.width = canvas.height = W; x = canvas.getContext("2d");
    x.fillStyle = col.paper; x.fillRect(0, 0, W, W); if (st.band) { var bc = []; for (var bi = 0; bi < n; bi++) if (q.zone.filter(function (z) { return z[bi] === "free"; }).length > n / 2) bc.push(bi); x.fillStyle = mix(col.paper, col.acc, st.band); x.fillRect(off + bc[0] * U, off, (bc[bc.length - 1] - bc[0] + 1) * U, n * U); }
    var fin = [[0, 0], [0, n - 7], [n - 7, 0]], al = [], A = ALIGN[q.version];
    A.forEach(function (a) { A.forEach(function (b) { if (!((a === 6 && b === 6) || (a === 6 && b === n - 7) || (a === n - 7 && b === 6))) al.push([a - 2, b - 2]); }); });
    function inEye(r, c) { return fin.some(function (p) { return r >= p[0] && r < p[0] + 7 && c >= p[1] && c < p[1] + 7; }) || al.some(function (p) { return r >= p[0] && r < p[0] + 5 && c >= p[1] && c < p[1] + 5; }); }
    function dark(r, c) { return r >= 0 && c >= 0 && r < n && c < n && q.M[r][c] && !inEye(r, c) ? 1 : 0; }
    var rnd = rng(7);
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (dark(r, c)) st.cell({ x: x, X: off + c * U, Y: off + r * U, U: U, r: r, c: c, n: n, free: q.zone[r][c] === "free", dark: dark, ink: col.ink, acc: col.acc, third: col.third, rnd: rnd });
    function eye(p, s) { var X = off + p[1] * U, Y = off + p[0] * U, k = st.eye === "circle" ? .5 : 0; x.fillStyle = col.ink; rr(x, X, Y, s * U, s * U * k); x.fillStyle = col.paper; rr(x, X + U, Y + U, (s - 2) * U, (s - 2) * U * k); x.fillStyle = st.plain ? col.ink : col.acc; rr(x, X + 2 * U, Y + 2 * U, (s - 4) * U, (s - 4) * U * k); }
    fin.forEach(function (p) { eye(p, 7); }); al.forEach(function (p) { eye(p, 5); });
    return q;
  }
  root.QRArt = { draw: draw, styles: Object.keys(STYLES), contrast: contrast, dark: function (h) { return lum(h) < .5; }, fits: function (u, plain) { return pickVersion(bytes(u).length, plain) > 0; } };
})(typeof window !== "undefined" ? window : globalThis);
