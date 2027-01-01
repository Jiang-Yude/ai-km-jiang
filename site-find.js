/* 站內搜尋的比對方法：全站唯一一份（2026-12-29 江江：「使用者都是想要問問題，想要找資料」）
   全站搜尋頁 search.js、文章頁 articles-render.js、課程頁 courses-render.js 都用這一份，要改只改這裡。
   做法：先找字完全一樣的；不夠就把整句拆成兩個字一組，越少見的詞分數越高，標題比摘要重。不花錢、不連外部服務。
   測試：tests/site-find.test.mjs（整句問題與單詞各一組）。 */
(function (root) {
  "use strict";
  // 問句裡的虛詞：留著會把不相干的文章帶進來
  var STOP = /怎麼辦|怎麼用|怎麼|如何|可以|可不可以|什麼時候|什麼|有沒有|會不會|能不能|哪一個|哪個好|哪個|哪裡|多少|為什麼|想要|請問|幫我|一個|一直|完全|說過|時候|的|是|嗎|呢|要|想|我|你|請|跟|和|在|有|了|從|到/g;
  function terms(q) {
    var seen = {}, out = [];
    function add(w) { if (!seen[w]) { seen[w] = 1; out.push(w); } }
    (q.match(/[a-z0-9][a-z0-9.+-]+/g) || []).forEach(add);
    q.replace(/[a-z0-9.+-]+/g, " ").replace(STOP, " ").split(/[^\u4e00-\u9fff]+/).forEach(function (r) {
      for (var i = 0; i + 1 < r.length; i++) add(r.slice(i, i + 2));
    });
    return out;
  }
  /* docs：[{ title, tags, text }]，順序照原本清單。回傳 null＝沒打字；否則 { hits:[序號…照相關程度], exact:完全符合的筆數 } */
  function rank(docs, query) {
    var q = String(query || "").trim().toLowerCase();
    if (!q) return null;
    var D = docs.map(function (d) { return { t: String(d.title || "").toLowerCase(), a: String(d.tags || "").toLowerCase(), s: String(d.text || "").toLowerCase() }; });
    var words = q.split(/\s+/), T = terms(q).map(function (w) {
      var n = D.filter(function (d) { return d.t.indexOf(w) > -1 || d.a.indexOf(w) > -1 || d.s.indexOf(w) > -1; }).length;
      return n ? { w: w, i: Math.log(1 + D.length / n) } : null;
    }).filter(Boolean);
    var rows = D.map(function (d, n) {
      var all = d.t + "\n" + d.a + "\n" + d.s, s = 0;
      T.forEach(function (x) { s += x.i * ((d.t.indexOf(x.w) > -1 ? 3 : 0) + (d.a.indexOf(x.w) > -1 ? 2.5 : 0) + (d.s.indexOf(x.w) > -1 ? 1 : 0)); });
      return { n: n, s: s, exact: words.every(function (w) { return all.indexOf(w) > -1; }) };
    });
    var by = function (a, b) { return b.s - a.s || a.n - b.n; };
    var exact = rows.filter(function (r) { return r.exact; }).sort(by);
    if (exact.length >= 3) return { hits: exact.map(function (r) { return r.n; }), exact: exact.length };
    var near = rows.filter(function (r) { return !r.exact && r.s > 0; }).sort(by), top = near.length ? near[0].s : 0;
    // 分數夠接近的才列；太少時放寬到前六筆，免得只剩一兩篇
    near = near.filter(function (r, i) { return r.s >= top * (i < 6 ? 0.25 : 0.45); }).slice(0, 24);
    return { hits: exact.concat(near).map(function (r) { return r.n; }), exact: exact.length };
  }
  /* 固定答案：價錢、時間、怎麼聯絡這類問題，列文章會答錯，直接給對的那一頁。
     這裡不寫金額、日期，只帶去有寫的那一頁，才不會兩邊不一致。順序＝優先順序。 */
  var LINE = "https://line.me/R/ti/p/@713kczfc";
  var CARDS = [
    { re: /聯絡|聯繫|客服|真人|line ?(id|帳號|官方)|怎麼找(江江|你)/, t: "想直接問江江教練", d: "加官方 LINE 留言，江江教練本人會回。", u: LINE, b: "開啟 LINE" },
    { re: /付費會員|會員.*(錢|費|價)|(加入|成為).*會員|會員.*(加入|資格|差別|好處)|月費|年費/, t: "會員有哪幾種、差在哪", d: "免費會員現在就能加入。付費會員預計 2027 年 1 月開放，現在還不能加入。", u: "/members/about/", b: "看會員介紹" },
    { re: /(公司|企業|團隊|學校|單位).*(上課|課程|講師|演講|內訓|培訓|教育訓練)|邀課|內訓|企業培訓/, t: "想請江江教練到公司或單位上課", d: "可以講的主題和邀課方式都在這一頁。", u: "/teach/", b: "看邀課說明" },
    { re: /陪跑|顧問|(服務|報價|收費|費用|價錢|價格|多少錢)/, t: "服務內容和費用", d: "各項服務做什麼、費用怎麼算，都寫在服務頁。", u: "/offers.html", b: "看服務頁" },
    { re: /下一場|下次|最近.*(講座|課|活動)|(講座|課程|上課).*(時間|日期|什麼時候|何時|報名)|(什麼時候|何時|哪一天|幾點|時間).*(講座|課程|上課|有課|開課)|報名/, t: "最近的課和講座", d: "課程頁最上面就是接下來的場次，點進去可以報名。", u: "/courses.html", b: "看課程頁" },
    { re: /免費.*(課|講座|資源|下載|工具)|(課|講座).*免費/, t: "免費的課和資源", d: "免費講座在課程頁，選「免費課」。免費工具和 Skills 在免費資源頁。", u: "/courses.html", b: "看課程頁", u2: "/skills.html", b2: "看免費資源" },
    { re: /回放|重播|錄影/, t: "講座回放怎麼看", d: "以前的講座和文章怎麼看，這裡有說明。", u: "/skills.html#how-to-watch", b: "看說明" },
    { re: /新手|初學|零基礎|不會(用)?電腦|沒學過|從哪(裡)?開始學|完全不會/, t: "第一次學 AI，從這裡開始", d: "學習地圖照程度排好，先從零基礎那一段看起。", u: "/learn.html", b: "看學習地圖" }
  ];
  function card(query) {
    var q = String(query || "").trim().toLowerCase();
    if (q.length < 2) return null;
    for (var i = 0; i < CARDS.length; i++) if (CARDS[i].re.test(q)) return CARDS[i];
    return null;
  }
  root.jyFind = { rank: rank, card: card, terms: terms };
})(typeof window === "undefined" ? globalThis : window);
