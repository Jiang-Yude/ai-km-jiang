/* 社群行銷｜議題分析 渲染：資料 window.TOPIC_DATA（export_topic_site.py 產生）、門檻 window.TOPIC_CONFIG。
   每個容器都用 innerHTML 整段覆寫（打包時 prerender 也會跑這支，畫出靜態內容給不跑 JS 的 AI 讀）。 */
(function () {
  var D = window.TOPIC_DATA || { posts: [], growth: [] };
  var C = window.TOPIC_CONFIG || {};
  var DAY = 86400000;
  var now = Date.now();

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function num(n) { return n == null ? "–" : Number(n).toLocaleString("zh-TW"); }
  function tw(d) { return new Date(d + "T00:00:00+08:00").getTime(); }
  function ymd(t) { var d = new Date(t + 8 * 3600000); return d.toISOString().slice(0, 10); }
  function md(s) { return s ? Number(s.slice(5, 7)) + "/" + Number(s.slice(8, 10)) : ""; }

  /* 每篇：最好的那則留言數字、有效與否、狀態 */
  D.posts.forEach(function (p) {
    var best = null;
    p.replies.forEach(function (r) {
      var m = r.latest; if (!m) return;
      if (!best || (m.likes + m.shares * 3) > (best.likes + best.shares * 3)) best = m;
    });
    p.best = best;
    p.effective = !!best && (best.likes > C.likeMin || best.shares > C.shareMin);
    var sent = p.replies[0] && p.replies[0].latest ? new Date(p.replies[0].latest.sent + "+08:00").getTime() : tw(p.date);
    p.ageH = (now - sent) / 3600000;
    p.state = p.effective ? "listed" : (p.ageH < C.observeHours ? "observe" : (p.ageH >= C.collapseAfterDays * 24 ? "collapsed" : "listed"));
    p.score = best ? best.likes + best.shares * 3 : 0;
    p.images = (p.cards || []).concat(p.recheck || []).concat((p.cases || []).map(function (c) { return c.src; }));
  });

  /* 知識型判斷：照海巡選文門檻（主知識庫 _agent/tools/threads-comment-radar/tiers.py 的 PRO＋KNOW 關鍵字），原文命中就算知識型，其餘算泛流量。
     關鍵字只是線索，會漏也會誤抓；改門檻時兩邊一起改。 */
  var PRO = /(^|[^A-Za-z])AI(?![A-Za-z])|人工智慧|ChatGPT|Claude|Gemini|GPT|Codex|Agent|智能體|工作流|自動化|提示詞|prompt|知識庫|知識管理|第二大腦|Obsidian|Notion|一人公司|個人品牌|生成式|LLM|大模型|AI ?課/i;
  var KNOW = /小技巧|技巧|冷知識|冷門知識|小知識|知識|教學|懶人包|攻略|撇步|密技|捷徑|你知道|步驟|必學|一次整理|方法|怎麼做|教你/;
  D.posts.forEach(function (p) {
    p.know = PRO.test(p.text || "") || KNOW.test(p.text || "");
    p.featOk = !!p.best && p.best.likes >= (p.know ? C.featLikesKnow : C.featLikesGeneral);
  });

  /* 精選（海巡形象案例，12-05 晚由「每週精選」改名）：2026-12-05 江江「點讚破百都可以」→ 不再只看上一週、不限篇數；
     所有達門檻的都放（泛流量讚 featLikesGeneral 以上、知識型讚 featLikesKnow 以上），新到舊，同一天讚多的在前 */
  var featured = D.posts.filter(function (p) { return p.featOk; })
    .sort(function (a, b) { return (b.date > a.date) - (b.date < a.date) || b.best.likes - a.best.likes; });
  var fw = featured.length ? [tw(featured[featured.length - 1].date), tw(featured[0].date)] : null;
  featured.forEach(function (p) { p.featured = true; });

  /* 卡片左右兩欄（江江 11-30：太長，截圖小小的點了再放大，資訊放旁邊）
     左＝第一張圖卡縮圖（角標共 N 張）＋案例截圖小縮圖；右＝文字、成效、連結 */
  function card(p) {
    var badges = "";
    if (p.featured) badges += '<span class="ta-badge ta-b-feat">精選</span>';
    if (p.state === "observe") badges += '<span class="ta-badge ta-b-obs">觀察中</span>';
    /* 2026-12-05 江江：「有效」標籤拿掉（有效與否仍用來決定要不要收起） */
    var main = p.replies[0] || {};
    var links = '<a href="' + esc(p.url) + '" target="_blank" rel="noopener">原文 ↗</a>';
    p.replies.forEach(function (r, i) {
      links += '<a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + (i === 0 ? "我的留言分析" : "二刷" + (p.replies.length > 2 ? " " + i : "")) + " ↗</a>";
    });
    var left = "";
    var cover = (p.cards || [])[0] || p.images[0];
    if (cover) {
      left += '<button class="ta-cover" data-post="' + p.code + '" data-i="' + p.images.indexOf(cover) + '" aria-label="放大看圖卡"><img src="' + cover + '" loading="lazy" alt="@' + esc(p.author) + ' 留言分析圖卡">' +
        (p.images.length > 1 ? '<span class="ta-count">共 ' + p.images.length + " 張</span>" : "") + "</button>";
    } else {
      left += '<div class="ta-noimg">圖卡未存檔</div>';
    }
    (p.cases || []).forEach(function (c) {
      left += '<button class="ta-case" data-post="' + p.code + '" data-i="' + p.images.indexOf(c.src) + '" title="' + esc(c.label) + '"><img src="' + c.src + '" loading="lazy" alt="' + esc(c.label) + '"><span>案例截圖</span></button>';
    });
    var sub = [];
    if ((p.recheck || []).length) sub.push("二刷追抓 " + p.recheck.length + " 張");
    sub.push("原文 讚 " + num(p.postLikes) + "・回覆 " + num(p.postReplies) + (p.total ? "・整理 " + num(p.total) + " 則" : ""));
    var m = main.latest;
    var mline = m
      ? '<div class="ta-m"><span class="ta-ml">成效（' + md(m.at.slice(0, 10)) + ' 抓）</span><span>瀏覽 <b>' + num(m.views) + '</b></span><span>讚 <b>' + num(m.likes) + '</b></span><span>留言 <b>' + num(m.replies) + '</b></span><span>分享 <b>' + num(m.shares) + "</b></span></div>"
      : '<div class="ta-m ta-m-none">成效還沒抓到</div>';
    return '<article class="ta-card" id="p-' + p.code + '">' +
      '<div class="ta-left">' + left + "</div>" +
      '<div class="ta-right">' +
      '<div class="ta-head"><span class="ta-author">@' + esc(p.author) + '</span><span class="ta-date">' + md(p.date) + "</span>" + badges + "</div>" +
      (p.text ? '<p class="ta-text">' + esc(p.text) + "</p>" : "") +
      (p.headline ? '<p class="ta-headline">' + esc(p.headline) + "</p>" : "") +
      mline +
      '<div class="ta-orig">' + sub.join("｜") + "</div>" +
      '<div class="ta-links">' + links + "</div></div></article>";
  }

  function put(id, html) { var el = document.getElementById(id); if (el) el.innerHTML = html; }

  /* 成長圖 */
  function growth() {
    var g = (D.growth || []).filter(function (x) { return x.d >= C.growthStart; });
    if (!g.length) return;
    var max = Math.max.apply(null, g.map(function (x) { return x.v; }));
    var W = 720, H = 220, pad = 26, bw = (W - pad) / g.length;
    var bars = g.map(function (x, i) {
      var h = Math.max(1, (H - 40) * x.v / max), after = x.d >= C.growthSplit;
      return '<rect x="' + (pad + i * bw + 1).toFixed(1) + '" y="' + (H - 20 - h).toFixed(1) + '" width="' + Math.max(1, bw - 2).toFixed(1) + '" height="' + h.toFixed(1) + '" class="' + (after ? "gb-after" : "gb-before") + '"><title>' + x.d + "：" + num(x.v) + " 次檢視</title></rect>";
    }).join("");
    var si = g.findIndex(function (x) { return x.d >= C.growthSplit; });
    var line = si >= 0 ? '<line x1="' + (pad + si * bw).toFixed(1) + '" x2="' + (pad + si * bw).toFixed(1) + '" y1="8" y2="' + (H - 20) + '" class="gb-split"/><text x="' + (pad + si * bw + 6).toFixed(1) + '" y="20" class="gb-label">' + esc(C.growthSplitLabel) + "</text>" : "";
    var ticks = g.map(function (x, i) { return ["01", "08", "15", "22", "29"].indexOf(x.d.slice(8)) >= 0 ? '<text x="' + (pad + i * bw).toFixed(1) + '" y="' + (H - 4) + '" class="gb-tick">' + md(x.d) + "</text>" : ""; }).join("");
    function avg(a) { return a.length ? Math.round(a.reduce(function (s, x) { return s + x.v; }, 0) / a.length) : 0; }
    var monthStart = C.growthSplit.slice(0, 8) + "01";
    var before = g.filter(function (x) { return x.d >= monthStart && x.d < C.growthSplit; });
    var after = g.filter(function (x) { return x.d >= C.growthSplit; });
    var smin = C.steadyMin || 10000;
    function steady(a) { return a.filter(function (x) { return x.v >= smin; }).length; }
    var a = avg(before), b = avg(after);
    var eff = D.posts.filter(function (p) { return p.effective; }).length;
    var views = D.posts.reduce(function (s, p) { return s + (p.best ? p.best.views : 0); }, 0);
    put("ta-growth",
      '<div class="ta-stats">' +
      '<div class="ta-stat"><small>' + md(before.length ? before[0].d : "") + "～" + md(before.length ? before[before.length - 1].d : "") + ' 每日平均檢視</small><b>' + num(a) + "</b></div>" +
      '<div class="ta-stat"><small>' + md(after.length ? after[0].d : "") + "～" + md(after.length ? after[after.length - 1].d : "") + ' 每日平均檢視</small><b>' + num(b) + "</b>" + (a ? '<em>約 ' + (b / a).toFixed(1) + " 倍</em>" : "") + "</div>" +
      '<div class="ta-stat"><small>每日檢視破 ' + num(smin) + ' 的天數</small><b>' + steady(after) + " / " + after.length + ' 天</b><em>之前 ' + steady(before) + " / " + before.length + " 天</em></div>" +
      '<div class="ta-stat"><small>已做留言分析</small><b>' + D.posts.length + ' 篇</b><em>有效 ' + eff + " 篇・留言分析瀏覽 " + num(views) + "</em></div>" +
      "</div>" +
      '<svg class="ta-chart" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Threads 帳號每日檢視次數，從 ' + g[0].d + " 到 " + g[g.length - 1].d + '">' + bars + line + ticks + "</svg>" +
      '<p class="ta-note">資料：Threads 官方 API 的帳號每日檢視次數（@jiang_yude_coach），' + md(g[0].d) + " 到 " + md(g[g.length - 1].d) + "。資料更新：" + esc(D.generated) + "。</p>");
  }

  /* 分頁（2026-12-06 江江：「熱門有效就放十篇，超過十篇就用分頁」「底下的歷史……一頁五十個」，一頁最多約 60 組，載入不要那麼多）
     超過一個月的另收進「歷史」，點開才看。每塊各自分頁，點頁碼只重畫那一塊。 */
  var PAGES = {};
  function paged(key, arr, per, page) {
    PAGES[key] = { arr: arr, per: per };
    var n = Math.max(1, Math.ceil(arr.length / per));
    page = Math.min(Math.max(1, page || 1), n);
    var html = '<div class="ta-grid">' + arr.slice((page - 1) * per, page * per).map(card).join("") + "</div>";
    if (n > 1) {
      html += '<nav class="ta-pager" aria-label="分頁">';
      for (var i = 1; i <= n; i++) html += '<button type="button" data-pg="' + key + '" data-p="' + i + '"' + (i === page ? ' class="on" aria-current="page"' : "") + ">" + i + "</button>";
      html += '<span>第 ' + page + " / " + n + " 頁，共 " + arr.length + " 篇</span></nav>";
    }
    return '<div id="pg-' + key + '">' + html + "</div>";
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-pg]");
    if (!b) return;
    var k = b.getAttribute("data-pg"), s = PAGES[k], box = document.getElementById("pg-" + k);
    if (!s || !box) return;
    box.outerHTML = paged(k, s.arr, s.per, Number(b.getAttribute("data-p")));
    var top = document.getElementById("pg-" + k);
    if (top && top.scrollIntoView) top.scrollIntoView({ block: "start", behavior: "smooth" });
  });
  if (!document.getElementById("ta-pager-css")) {
    var st = document.createElement("style"); st.id = "ta-pager-css";
    st.textContent = ".ta-pager{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:16px 0}.ta-pager button{min-width:36px;height:36px;border:1px solid #ddd;border-radius:8px;background:#fff;cursor:pointer;font:inherit}.ta-pager button.on{background:#2f6f6a;color:#fff;border-color:#2f6f6a}.ta-pager span{color:#888;font-size:14px;margin-left:6px}";
    (document.head || document.documentElement).appendChild(st);
  }

  function lists() {
    var fwLabel = fw ? md(ymd(fw[0])) + "～" + md(ymd(fw[1])) : "";
    var fper = C.featuredPerPage || 10, per = C.listPerPage || 50, hd = C.historyAfterDays || 30;
    var feat = featured.length
      ? '<p class="ta-sec-note">' + fwLabel + " 讚破 " + C.featLikesGeneral + " 的 " + featured.length + " 篇，新到舊，一頁 " + fper + " 篇。</p>" + paged("feat", featured, fper)
      : '<p class="ta-sec-note">這幾週還沒有達到門檻的分析。</p>';
    var cut = now - hd * DAY;
    var listedAll = D.posts.filter(function (p) { return p.state !== "collapsed" && !p.featured; });
    var listed = listedAll.filter(function (p) { return tw(p.date) >= cut; });
    var hist = listedAll.filter(function (p) { return tw(p.date) < cut; });
    var col = D.posts.filter(function (p) { return p.state === "collapsed"; });
    put("ta-lists",
      '<section class="ta-sec ta-soft"><div class="container"><h2 class="ta-h2">精選｜海巡形象案例</h2>' + feat + "</div></section>" +
      '<section class="ta-sec"><div class="container"><h2 class="ta-h2">全部議題分析</h2>' +
      '<p class="ta-sec-note">每一篇都是：別人的熱門貼文，我把留言區整理成圖卡，回在原作者底下。卡片上有原文、我的那則留言、二刷追抓與案例截圖；點圖可以放大左右滑。最近 ' + hd + " 天共 " + listed.length + " 篇，新的在前，一頁 " + per + " 篇；發出未滿 " + C.observeHours + " 小時、還沒達門檻的標「觀察中」。</p>" +
      paged("list", listed, per) +
      '<details class="ta-fold"><summary>歷史 ' + hist.length + " 篇（超過 " + hd + " 天）</summary>" +
      (hist.length ? paged("hist", hist, per) : '<p class="ta-sec-note">目前沒有。</p>') + "</details>" +
      '<details class="ta-fold"><summary>已收起 ' + col.length + " 篇（發出滿 " + C.collapseAfterDays + " 天，讚沒超過 " + C.likeMin + "、分享沒超過 " + C.shareMin + "）</summary>" +
      (col.length ? paged("col", col, per) : '<p class="ta-sec-note">目前沒有。</p>') + "</details></div></section>");
  }

  growth();
  lists();

  /* 相簿：點圖放大，左右滑、底下縮圖、深色底 */
  var byCode = {}; D.posts.forEach(function (p) { byCode[p.code] = p; });
  var box, cur, idx;
  function show(i) {
    idx = (i + cur.images.length) % cur.images.length;
    box.querySelector(".lb-img").src = cur.images[idx];
    box.querySelector(".lb-count").textContent = (idx + 1) + " / " + cur.images.length + "　@" + cur.author;
    box.querySelectorAll(".lb-thumbs img").forEach(function (t, j) { t.classList.toggle("on", j === idx); if (j === idx && t.scrollIntoView) t.scrollIntoView({ block: "nearest", inline: "center" }); });
  }
  function open(code, i) {
    cur = byCode[code]; if (!cur || !cur.images.length) return;
    if (!box) {
      box = document.createElement("div"); box.className = "lb"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
      box.innerHTML = '<button class="lb-x" aria-label="關閉">×</button><button class="lb-prev" aria-label="上一張">‹</button><figure class="lb-fig"><img class="lb-img" alt=""></figure><button class="lb-next" aria-label="下一張">›</button><div class="lb-count"></div><div class="lb-thumbs"></div>';
      document.body.appendChild(box);
      box.querySelector(".lb-x").onclick = close;
      box.querySelector(".lb-prev").onclick = function () { show(idx - 1); };
      box.querySelector(".lb-next").onclick = function () { show(idx + 1); };
      box.addEventListener("click", function (e) { if (e.target === box || e.target.classList.contains("lb-fig")) close(); });
      var x0 = null;
      box.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
      box.addEventListener("touchend", function (e) { if (x0 == null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) show(idx + (dx < 0 ? 1 : -1)); x0 = null; });
      document.addEventListener("keydown", function (e) { if (!box.classList.contains("open")) return; if (e.key === "Escape") close(); if (e.key === "ArrowRight") show(idx + 1); if (e.key === "ArrowLeft") show(idx - 1); });
    }
    box.querySelector(".lb-thumbs").innerHTML = cur.images.map(function (s, j) { return '<img src="' + s + '" data-j="' + j + '" alt="">'; }).join("");
    box.querySelectorAll(".lb-thumbs img").forEach(function (t) { t.onclick = function () { show(Number(t.getAttribute("data-j"))); }; });
    box.classList.add("open"); document.body.style.overflow = "hidden";
    show(i);
  }
  function close() { box.classList.remove("open"); document.body.style.overflow = ""; }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-post]");
    if (b) { e.preventDefault(); open(b.getAttribute("data-post"), Number(b.getAttribute("data-i")) || 0); }
  });
})();
