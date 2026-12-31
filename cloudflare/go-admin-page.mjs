// 短網址與導流數據後台的頁面外殼。畫面全部由 /go-admin.js 畫，這裡不放任何 inline script。
export const GO_ADMIN_HTML = `<!doctype html>
<html lang="zh-Hant-TW">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex, nofollow, noarchive" />
<meta name="color-scheme" content="light only" />
<meta name="referrer" content="same-origin" />
<title>短網址與導流數據｜江江教練</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;700&display=swap" />
<link rel="stylesheet" href="/go-admin.css" />
</head>
<body>
<a class="skip" href="#app">跳到主要內容</a>
<header class="top">
  <a class="brand" href="#/">短網址與導流數據</a>
  <a class="top-link" href="/">回官網</a>
</header>
<main id="app" tabindex="-1">
  <div class="state"><p class="state-t">載入中</p></div>
</main>
<div id="toast" class="toast" role="status" aria-live="polite"></div>
<div id="tip" class="tip" hidden></div>
<noscript><p class="noscript">這一頁需要開啟瀏覽器的 JavaScript 才能使用。</p></noscript>
<script src="/go-admin-qr.js" defer></script>
<script src="/go-admin.js" defer></script>
</body>
</html>
`;
