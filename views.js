// 網頁瀏覽計數（前端）。每頁載入這支即可。
// 顯示：在頁面放 <span data-views="page"></span> / data-views="section" / data-views="global"，數字會自動填進去。
// 防重刷：同一瀏覽器、同一頁、同一小時只送一次 +1（其餘只讀數字顯示）。不碰 IP、不管隱私。
(function () {
  /* 瀏覽器識別碼：只為了算「幾個人」，不是帳號、不對應到任何真人。
     存這台瀏覽器的 localStorage，清掉就換一個新的。 */
  function vid() {
    try {
      var v = localStorage.getItem('viewsVid');
      if (!v) { v = Math.random().toString(36).slice(2, 12); localStorage.setItem('viewsVid', v); }
      return v;
    } catch (e) { return ''; }
  }
  function path() {
    var p = location.pathname.split('?')[0].split('#')[0];
    if (p.length > 1 && p.slice(-11) === '/index.html') p = p.slice(0, -10);
    if (p.length > 1 && p.slice(-1) !== '/' && p.indexOf('.') === -1) p = p + '/';
    return p;
  }
  function hourStamp() {
    // 台灣時區的 YYYY-MM-DD-HH，作為「一小時一次」的鍵
    var s = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', hour12: false,
    }).format(new Date());
    return s.replace(/[^0-9]/g, '').slice(0, 10); // YYYYMMDDHH
  }
  function fill(name, val) {
    if (val == null) return;
    var els = document.querySelectorAll('[data-views="' + name + '"]');
    for (var i = 0; i < els.length; i++) els[i].textContent = Number(val).toLocaleString();
  }
  try {
    var p = path();
    var key = 'viewed:' + p + ':' + hourStamp();
    var firstThisHour = true;
    try { firstThisHour = !localStorage.getItem(key); } catch (e) {}
    fetch('/api/view', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: p, increment: firstThisHour, vid: vid(), ref: document.referrer || '' }),
    })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (firstThisHour) { try { localStorage.setItem(key, '1'); } catch (e) {} }
        fill('page', d.page);
        fill('section', d.section);
        fill('global', d.global);
      })
      .catch(function () {});
    // 分區小計：列表頁放 <span data-views-section="articles"></span>，另外抓 /api/stats 填
    if (document.querySelector('[data-views-section]')) {
      fetch('/api/stats').then(function (r) { return r.json(); }).then(function (s) {
        var secs = s.sections || {};
        var els = document.querySelectorAll('[data-views-section]');
        for (var i = 0; i < els.length; i++) {
          var name = els[i].getAttribute('data-views-section');
          if (secs[name] != null) els[i].textContent = Number(secs[name]).toLocaleString();
        }
      }).catch(function () {});
    }
  } catch (e) {}

  /* 付費框三步（2026-12-30）：看到付費框、按登入、登入成功。
     只記次數，不送瀏覽器識別碼，也不連到會員帳號。
     這裡只送「看到」：付費框真的捲進畫面才算，同一瀏覽器、同一篇、一天一次。
     「按登入」「登入成功」由後端 cloudflare/member.mjs 記，靠連結上的 from=paywall 認出是從付費框按的（留言區的登入不算）。
     已經看得到全文的人，頁面上沒有付費框的登入鈕，不會記。 */
  try {
    var here = path();
    var links = document.querySelectorAll('.lockbox a[href^="/member/login?"], .paywall-box a[href^="/member/login?"]');
    if (/^\/articles\/[a-z0-9-]+\/$/.test(here) && links.length) {
      for (var n = 0; n < links.length; n++) {
        var href = links[n].getAttribute('href');
        if (href.indexOf('from=paywall') === -1) links[n].setAttribute('href', href + '&from=paywall');
      }
      var done = false;
      if ('IntersectionObserver' in window) {
        var src = 'direct';
        try {
          if (document.referrer) {
            var u = new URL(document.referrer);
            src = u.host !== location.host ? 'outside' : /^\/articles\/[a-z0-9-]+\/$/.test(u.pathname) ? u.pathname : 'site';
          }
        } catch (e) {}
        var io = new IntersectionObserver(function (entries) {
          if (done || !entries.some(function (x) { return x.isIntersecting; })) return;
          done = true; io.disconnect();
          /* 日期在捲到的這一刻才算，跨午夜才不會用到前一天 */
          var seenKey = 'paywallSeen:' + here + ':' + hourStamp().slice(0, 8);
          /* 先記再送：同時開兩個分頁也只算一次；送失敗再拿掉，下次重試 */
          try { if (localStorage.getItem(seenKey)) return; localStorage.setItem(seenKey, '1'); } catch (e) {}
          fetch('/api/view', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
            body: JSON.stringify({ step: 'seen', path: here, src: src }),
          }).then(function (r) { if (!r.ok) throw 0; }).catch(function () { try { localStorage.removeItem(seenKey); } catch (e) {} });
        }, { rootMargin: '0px 0px -25% 0px' });
        io.observe(links[0].closest('.lockbox, .paywall-box'));
      }
    }
  } catch (e) {}
})();
