/* ============================================================
   search.js · 全站搜尋頁邏輯
   ------------------------------------------------------------
   fetch /site-index.json，讀 URL 參數 q（關鍵字）與 type（類型篩選），
   用 site-find.js 比對（整句問題也找得到），即時輸入即過濾。
   價錢、時間、聯絡這類問題，最上面先放固定答案。付費文章照列，標「付費會員」。索引本身由 scripts/build-site-index.mjs 產生，
   本檔只負責讀取與渲染，不做任何資料生成。
   ============================================================ */
(function () {
  "use strict";

  var TYPE_LABELS = {
    article: "深度文章",
    skill: "Skills",
    course: "課程講座",
    resource: "簡報資源",
    case: "合作案例",
    page: "網站頁面",
    tool: "工具",
    offer: "服務",
  };

  var input = document.getElementById("site-search-input");
  var chipsWrap = document.getElementById("search-type-chips");
  var resultsEl = document.getElementById("search-results");
  var statusEl = document.getElementById("search-status");
  var emptyEl = document.getElementById("search-empty");

  var answerEl = document.getElementById("search-answer");

  var allItems = [];
  var docs = [];
  var activeType = "all";

  function getParam(name) {
    var params = new URLSearchParams(window.location.search);
    return params.get(name) || "";
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function flattenTags(tags) {
    if (!tags) return [];
    var out = [];
    ["topic", "level", "content_type"].forEach(function (dim) {
      (tags[dim] || []).forEach(function (v) {
        out.push(v);
      });
    });
    return out;
  }

  // 別名庫：search-aliases.js 定義 window.SEARCH_ALIASES（key＝文章 id，不含 article- 前綴）
  function aliasesFor(id) {
    var map = window.SEARCH_ALIASES || {};
    var plain = String(id || "").replace(/^article-/, "");
    return map[id] || map[plain] || [];
  }

  // 搜尋 log：訪客搜了什麼、命中幾筆、點了什麼（見 api/search-log.js）
  var lastLogged = "";
  function logSearch(payload) {
    try {
      var body = JSON.stringify(payload);
      if (navigator.sendBeacon) {
        navigator.sendBeacon("/api/search-log", new Blob([body], { type: "application/json" }));
      } else {
        fetch("/api/search-log", { method: "POST", headers: { "Content-Type": "application/json" }, body: body, keepalive: true });
      }
    } catch (e) {}
  }
  var logTimer = null;
  function queueQueryLog(q, n) {
    if (!q || q.length < 2 || q === lastLogged) return;
    clearTimeout(logTimer);
    logTimer = setTimeout(function () {
      lastLogged = q;
      logSearch({ q: q, n: n, surface: "search" });
    }, 1200);
  }

  // 比對方法在 site-find.js（文章頁、課程頁共用同一份）
  function docOf(item) {
    return {
      title: item.title,
      tags: flattenTags(item.tags).concat(aliasesFor(item.id)).join(" "),
      text: [item.summary, item.problem, item.audience, item.id].join(" "),
    };
  }

  function renderAnswer(query) {
    var c = window.jyFind.card(query);
    answerEl.hidden = !c;
    if (!c) { answerEl.innerHTML = ""; return; }
    function link(u, b) { return '<a href="' + escapeHtml(u) + '"' + (/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : "") + ">" + escapeHtml(b) + "</a>"; }
    answerEl.innerHTML = "<h2>" + escapeHtml(c.t) + "</h2><p>" + escapeHtml(c.d) + "</p>" + link(c.u, c.b) + (c.u2 ? link(c.u2, c.b2) : "");
  }

  function renderCard(item) {
    var badge = TYPE_LABELS[item.type] || item.type;
    var tags = flattenTags(item.tags).slice(0, 6);
    var tagHtml = tags
      .map(function (t) {
        return '<span class="search-tag">' + escapeHtml(t) + "</span>";
      })
      .join("");
    var url = item.url || "#";
    var isExternal = /^https?:\/\//.test(url);
    var target = isExternal ? ' target="_blank" rel="noopener"' : "";

    return (
      '<a class="search-card" href="' +
      escapeHtml(url) +
      '"' +
      target +
      ">" +
      '<span class="search-card-badge">' +
      escapeHtml(badge) +
      "</span>" +
      (item.paid ? '<span class="search-card-badge paid">付費會員</span>' : "") +
      "<h3>" +
      escapeHtml(item.title) +
      "</h3>" +
      "<p>" +
      escapeHtml(item.summary) +
      "</p>" +
      (tagHtml ? '<div class="search-tag-row">' + tagHtml + "</div>" : "") +
      "</a>"
    );
  }

  function render() {
    var query = (input.value || "").trim().toLowerCase();
    var found = window.jyFind.rank(docs, query);
    var list = found ? found.hits.map(function (n) { return allItems[n]; }) : allItems;
    var matched = list.filter(function (item) { return activeType === "all" || item.type === activeType; });

    renderAnswer(query);
    resultsEl.innerHTML = matched.map(renderCard).join("");
    statusEl.innerHTML = "找到 <b>" + matched.length + "</b> 筆" +
      (found && !found.exact && matched.length ? "，沒有字完全一樣的，先列最接近的" : "") +
      (activeType !== "all" && list.length > matched.length ? '，現在只看「' + TYPE_LABELS[activeType] + '」 <button type="button" id="search-all">看全部 ' + list.length + " 筆</button>" : "");
    emptyEl.classList.toggle("show", matched.length === 0);
    queueQueryLog(query, matched.length);
  }

  function setActiveType(type) {
    activeType = type;
    var chips = chipsWrap.querySelectorAll(".search-type-chip");
    chips.forEach(function (chip) {
      chip.classList.toggle("on", chip.dataset.type === type);
    });
  }

  function init() {
    var initialQuery = getParam("q");
    var initialType = getParam("type");

    if (initialQuery) input.value = initialQuery;
    if (initialType && TYPE_LABELS[initialType]) {
      setActiveType(initialType);
    }

    chipsWrap.addEventListener("click", function (e) {
      var chip = e.target.closest(".search-type-chip");
      if (!chip) return;
      setActiveType(chip.dataset.type || "all");
      render();
    });

    input.addEventListener("input", render);
    statusEl.addEventListener("click", function (e) {
      if (e.target.id !== "search-all") return;
      setActiveType("all");
      render();
      input.focus();
    });
    if (!initialQuery) input.focus();

    resultsEl.addEventListener("click", function (e) {
      var card = e.target.closest("a.search-card");
      if (!card) return;
      var q = (input.value || "").trim().toLowerCase();
      if (q.length < 2) return;
      logSearch({ q: q, surface: "search", click: card.getAttribute("href") || "" });
    });

    fetch("/site-index.json")
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        allItems = Array.isArray(data.items) ? data.items : [];
        docs = allItems.map(docOf);
        render();
      })
      .catch(function (err) {
        statusEl.textContent = "索引載入失敗";
        emptyEl.classList.add("show");
        emptyEl.querySelector("p").textContent =
          "site-index.json 讀取失敗（" + err.message + "），稍後再試。";
      });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
