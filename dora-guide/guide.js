/* 網頁導覽：朵拉三步教新手怎麼把官網文章拿給 AI 用。文章區與教學文共用，圖與聲音都在 /dora-guide/。
   改台詞要同時改三處：STEPS 的 text、/dora-guide/voice/ 的音檔、CAPT（每句字幕的結束比例）。 */
(() => {
  if (window.doraGuide) return;
  const A = '/dora-guide/';
  const ENTRY = document.querySelector('[data-dora-start]'); // 頁面自己有「朵拉帶你走一次」鈕（文章區）就不另外插卡片和入口
  // 每步：pos 進度字、sel 指哪個元素、aim 手指優先靠近哪裡、spot 要不要加外框、text 台詞（也是字幕）、copy 氣泡裡放「複製網址」鈕
  const STEPS = [
    { pos: '開場', sel: '.hero h1, .page-header h1', spot: 1, text: '嗨，我是朵拉，江江教練的 AI 小編。江江教練的文章，可以直接拿給 AI 用。超簡單，三步驟。' },
    { pos: '第 1／3 步', sel: '.dg-urlhint', spot: 1, url: 1, copy: 1, demo: 1, text: '第一步，複製網址。就是瀏覽器最上面那一串。' },
    { pos: '第 2／3 步', sel: '.dg-win', win: 2, text: '第二步，打開你常用的 AI，把網址貼上去。ChatGPT、Gemini、Muse 都可以。' },
    { pos: '第 3／3 步', sel: '.dg-win', win: 3, text: '第三步，直接問你遇到的問題，然後送出。' },
    { pos: '送出之後', sel: '.dg-win', win: 4, text: '送出之後，AI 就會去找。江江教練的官網有做 AXO，整個網站都優化過，AI 很好讀取，很快找到你問題的解方。很多文章還直接附上提示詞跟 Skills，AI 可以直接照著做。' },
    { pos: '想更精準', sel: '.dg-win', win: 5, text: '想要更精準，看到很符合你問題的文章，就點進去，單獨複製那一篇的網址，再貼給 AI。' },
    { pos: '最後', sel: '.dg-win', win: 4, text: '最後，AI 給的答案，還是要自己看過、確認。' },
  ];
  // 每句字幕在該段語音裡的結束比例
  const CAPT = [[.1372, .4195, .6073, .8124, 1], [.4137, 1], [.3807, .752, .845, 1], [.5931, 1], [.1482, .3211, .4517, .547, .7044, .9175, 1], [.207, .519, .627, .888, 1], [.5012, 1]];
  const MW = 100, MH = 170, GAP = 6, HY = 72; // HY＝手指尖離朵拉頂端的高度（原圖往左指，往右指用鏡像）
  const KEY = 'h1,h2,h3,button,.kicker'; // 重點字：被朵拉蓋到的代價加重
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  const css = document.createElement('style');
  css.textContent = `
.dg-launch{position:fixed;right:16px;bottom:18px;z-index:9000;display:inline-flex;align-items:center;gap:10px;border:0;background:#e85a4f;color:#fff;border-radius:999px;padding:7px 22px 7px 8px;font-family:inherit;font-size:18px;font-weight:800;line-height:1.2;cursor:pointer;min-height:60px;box-shadow:0 10px 26px rgba(201,64,47,.42);animation:dgPulse 2.2s ease-in-out infinite}
.dg-launch img{width:46px;height:46px;border-radius:50%;background:#fde7e2;display:block;border:2px solid #fff}
body:has(.mkw-launcher) .dg-launch{bottom:96px} /* 右下角已有咪卡客服鈕，往上讓開 */
@keyframes dgPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}
.dg-urlhint{position:absolute;top:6px;left:50%;transform:translateX(-50%);z-index:8990;display:flex;align-items:center;gap:10px;background:#1a1612;color:#fff;border-radius:999px;padding:10px 22px;font-size:17px;font-weight:800;line-height:1.3;white-space:nowrap;box-shadow:0 8px 22px rgba(0,0,0,.28)}
.dg-urlhint[hidden],.dg-card[hidden]{display:none}
.dg-urlhint i{font-style:normal;font-size:24px;line-height:1;color:#f2cc83;animation:dgUp 1s ease-in-out infinite}
@keyframes dgUp{0%,100%{transform:translateY(2px)}50%{transform:translateY(-5px)}}
@media (max-width:560px){.dg-urlhint{font-size:14px;padding:8px 14px;gap:6px}}
.dg-card{max-width:860px;margin:18px auto;padding:0 20px;box-sizing:border-box}
.dg-card>div{display:flex;align-items:center;gap:18px;background:#fff6ea;border:3px solid #e85a4f;border-radius:22px;padding:16px 22px;box-shadow:0 10px 26px rgba(201,64,47,.14)}
.dg-card img{width:96px;height:auto;flex:none}
.dg-card b{display:block;font-size:1.45rem;line-height:1.35;color:#1a1612}
.dg-card span{display:block;margin:4px 0 12px;font-size:1.05rem;color:#5a5148;line-height:1.5}
.dg-card button{border:0;background:#e85a4f;color:#fff;font-size:1.2rem;font-weight:800;line-height:1.2;font-family:inherit;border-radius:999px;padding:13px 28px;cursor:pointer;box-shadow:0 6px 16px rgba(201,64,47,.35)}
@media (max-width:560px){.dg-card>div{gap:12px;padding:14px}.dg-card img{width:72px}.dg-card b{font-size:1.2rem}.dg-card button{width:100%}.dg-launch{font-size:16px;min-height:54px}}
@media (prefers-reduced-motion:reduce){.dg-launch{animation:none}}
.dg-launch[hidden],.dg-dora[hidden]{display:none}
.dg-dora{position:absolute;z-index:9000;width:${MW}px;height:${MH}px;pointer-events:none}
.dg-dora>img{position:relative;z-index:1;width:${MW}px;height:${MH}px;display:block;filter:drop-shadow(.8px 0 0 #fff) drop-shadow(-.8px 0 0 #fff) drop-shadow(0 .8px 0 #fff) drop-shadow(0 -.8px 0 #fff) drop-shadow(3px 5px 4px #00000040)}
.dg-dora::before{content:"";position:absolute;left:14px;right:14px;bottom:-5px;height:14px;border-radius:50%;background:radial-gradient(closest-side,#0000004d,#0000)}
.dg-dora.dg-jump{animation:dgJump .38s cubic-bezier(.2,.9,.3,1.3) both}
@keyframes dgJump{0%{opacity:0;transform:translateY(-22px) scale(.92)}60%{opacity:1}100%{opacity:1;transform:none}}
.dg-say{position:absolute;z-index:2;box-sizing:border-box;pointer-events:auto;background:#fff;border:2px solid #18312b;border-radius:14px;padding:8px 12px 10px;font-size:16px;line-height:1.6;color:#1f2529;text-align:left;box-shadow:0 8px 20px rgba(24,49,43,.18)}
.dg-say b{display:block;font-size:12px;color:#c9402f;line-height:1.3}
.dg-say .dg-t span{color:#8b9195;transition:color .15s}
.dg-say .dg-t span.past,.dg-say .dg-t.done span{color:#1f2529}
.dg-say .dg-t span.on{color:#1f2529;background:linear-gradient(transparent 62%,#fde7a8 62%)}
.dg-copy{display:block;width:100%;margin-top:8px;background:#e85a4f;color:#fff;border:0;border-radius:999px;padding:10px 12px;font-family:inherit;font-size:15px;font-weight:700;cursor:pointer;min-height:44px}
.dg-copy.ok{background:#3d7a52}
.dg-demo{margin-top:8px;border:1.5px solid #d9cfbd;border-radius:10px;overflow:hidden;background:#f7f5f0;font-size:12px;line-height:1.4;color:#1f2529}
.dg-demo .bar{display:flex;align-items:center;gap:4px;padding:5px 7px;background:#e6e0d4}
.dg-demo .bar i{width:7px;height:7px;border-radius:50%;background:#bdb3a2}
.dg-demo .u{flex:1;min-width:0;background:#fff;border-radius:999px;padding:2px 9px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border:2px solid transparent;animation:dgU 4s infinite}
.dg-demo .u em{font-style:normal;animation:dgSel 4s infinite}
.dg-demo .pg{position:relative;height:46px;padding:7px 9px;color:#8b9195}
.dg-demo .tip{position:absolute;right:8px;top:4px;background:#1a1612;color:#fff;border-radius:6px;padding:2px 9px;font-weight:700;opacity:0;animation:dgTip 4s infinite}
.dg-demo .cur{position:absolute;left:46%;top:-9px;width:0;height:0;border:6px solid transparent;border-bottom:11px solid #e85a4f;animation:dgCur 4s infinite}
.dg-demo .chat{padding:8px 9px 4px;min-height:44px;display:flex;flex-direction:column;gap:4px}
.dg-demo .me{align-self:flex-end;max-width:92%;background:#e9e3d6;border-radius:10px 10px 2px 10px;padding:3px 8px;opacity:0;animation:dgMe 4.5s infinite}
.dg-demo .ai{align-self:flex-start;max-width:92%;background:#fff;border:1px solid #d9cfbd;border-radius:10px 10px 10px 2px;padding:3px 8px;opacity:0;animation:dgAi 4.5s infinite}
.dg-demo .in{margin:4px 8px 8px;background:#fff;border:2px solid #e85a4f;border-radius:999px;padding:3px 10px;white-space:nowrap;overflow:hidden}
.dg-demo .in span{display:inline-block;overflow:hidden;white-space:nowrap;vertical-align:bottom;width:0;animation:dgType 4.5s steps(18) infinite}
.dg-demo small{display:block;padding:0 9px 6px;color:#8b9195;font-size:11px}
@keyframes dgU{0%,15%{border-color:transparent}25%,100%{border-color:#e85a4f}}
@keyframes dgSel{0%,35%{background:transparent;color:inherit}45%,100%{background:#2f6fde;color:#fff}}
@keyframes dgTip{0%,60%{opacity:0}68%,95%{opacity:1}100%{opacity:0}}
@keyframes dgCur{0%{transform:translate(40px,40px)}25%,100%{transform:translate(0,0)}}
@keyframes dgType{0%,10%{width:0}55%,100%{width:100%}}
@keyframes dgMe{0%,62%{opacity:0}68%,100%{opacity:1}}
@keyframes dgAi{0%,80%{opacity:0}88%,100%{opacity:1}}
@media (prefers-reduced-motion:reduce){.dg-demo *{animation:none!important;opacity:1!important}.dg-demo .in span{width:auto}}
body.dg-stage > :not(.dg-ui):not(.dg-urlhint):not(.dg-win){transform:scale(.9);transform-origin:50% 0;opacity:.28;transition:transform .4s,opacity .4s;pointer-events:none}
.dg-win{position:absolute;z-index:9990;box-sizing:border-box;background:#fff;border:2px solid #18312b;border-radius:14px;overflow:hidden;box-shadow:0 18px 44px rgba(24,49,43,.32);font-family:"PingFang TC","Noto Sans TC",sans-serif;color:#1f2529;animation:dgWin .35s ease-out}
.dg-win .wb{position:relative;display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border-bottom:1px solid #e5e1da;background:#fff}
.dg-win .wb svg{display:block;flex:none}
.dg-win .wb .md{position:absolute;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:3px;font-size:16px;font-weight:800;line-height:1.2}
.dg-win .wb .rt{display:flex;align-items:center;gap:7px}
.dg-win .wb em{font-style:normal;font-size:11px;font-weight:700;line-height:1.3;background:#1a1612;color:#fff;border-radius:999px;padding:2px 8px;white-space:nowrap}
.dg-win .wc{min-height:132px;padding:14px 14px 8px;display:flex;flex-direction:column;gap:10px;font-size:14px;line-height:1.55}
.dg-win .hi{margin:auto;color:#1f2529;font-size:20px;font-weight:800;line-height:1.4}
.dg-win .me{align-self:flex-end;max-width:86%;background:#ececec;border-radius:18px;padding:8px 13px;word-break:break-all}
.dg-win .ai{align-self:flex-start;max-width:96%;padding:2px 2px 4px;opacity:0;animation:dgIn .5s 1s forwards}
.dg-win .ai b{color:#c9402f}
.dg-win .wi{position:relative;margin:4px 12px 12px;border:1.5px solid #cfcac2;border-radius:22px;padding:10px 14px 8px;box-shadow:0 3px 10px rgba(0,0,0,.1);font-size:15px;line-height:1.55}
.dg-win .wi.hot{border-color:#e85a4f;box-shadow:0 0 0 3px #fde7a8,0 3px 10px rgba(0,0,0,.1)}
.dg-win .wi .tx{min-height:24px;word-break:break-all}
.dg-win .wi .rw{display:flex;align-items:center;justify-content:space-between;margin-top:4px}
.dg-win .wi .pl{font-size:24px;line-height:1;color:#1f2529}
.dg-win .wi .sd{width:30px;height:30px;border-radius:50%;background:#1a1612;color:#fff;text-align:center;line-height:30px;font-weight:700;font-size:17px}
.dg-win .wi .sd.off{background:#c9c4bb}
.dg-win .wi .ph{color:#9a948b}
.dg-win .wi .u{display:block;opacity:0;animation:dgIn .4s .9s forwards}
.dg-win .wi .u.now{opacity:1;animation:none}
.dg-win .wi .q{display:block;opacity:0;animation:dgIn .5s .9s forwards}
.dg-win .wi .tip{position:absolute;left:14px;top:-30px;background:#1a1612;color:#fff;border-radius:6px;padding:2px 10px;font-size:13px;font-weight:700;animation:dgOut .4s 1.6s forwards}
@keyframes dgWin{from{transform:scale(.85)}to{transform:none}}
@keyframes dgIn{to{opacity:1}}@keyframes dgOut{to{opacity:0}}
html:has(body.dg-stage){overflow-x:clip}
.dg-win{cursor:move;touch-action:none;user-select:none;-webkit-user-select:none}
.dg-win .dg-grip{position:absolute;right:0;bottom:0;width:34px;height:34px;cursor:nwse-resize;touch-action:none;background:linear-gradient(135deg,#0000 0 52%,#8b8578 52% 58%,#0000 58% 68%,#8b8578 68% 74%,#0000 74% 84%,#8b8578 84% 90%,#0000 90%);border-bottom-right-radius:12px}
.dg-win .dg-hint{display:block;text-align:center;font-size:12px;line-height:1.4;color:#8b8578;padding:0 36px 8px}
@media (prefers-reduced-motion:reduce){.dg-win,.dg-win *{animation:none!important;opacity:1!important}.dg-win .tip{display:none}body.dg-stage > *{transition:none!important}}
.dg-top{display:flex;align-items:center;gap:6px;margin:-2px -4px 4px 0}
.dg-top b{flex:1;font-size:13px}
.dg-top button{border:0;background:#f1ece1;color:#18312b;border-radius:999px;font-family:inherit;font-size:13px;font-weight:700;cursor:pointer;min-height:34px;min-width:36px;padding:2px 9px;display:inline-flex;align-items:center;justify-content:center}
.dg-nav{display:flex;gap:6px;margin-top:10px}
.dg-nav button{flex:1;border:1.5px solid #18312b;background:#fffdf8;color:#18312b;border-radius:999px;padding:4px 4px;font-family:inherit;font-size:14px;font-weight:700;cursor:pointer;min-height:42px;white-space:nowrap}
.dg-nav button[data-k="next"]{flex:1.35;background:#18312b;color:#fff}
.dg-nav button:disabled{opacity:.35;cursor:default}
.dg-spot{outline:4px solid #f2cc83;outline-offset:4px;animation:dgSpot 1.4s ease-in-out infinite}
@keyframes dgSpot{50%{outline-color:#c9402f}}
@media (max-width:760px){.dg-say{font-size:15px}.dg-launch{right:10px;bottom:12px}}
@media (prefers-reduced-motion:reduce){.dg-dora.dg-jump,.dg-spot{animation:none}}
`;
  document.head.appendChild(css);

  /* ── 畫面上的三樣東西：右下角入口、朵拉本人（含氣泡）、氣泡裡的按鈕（跟著朵拉走）── */
  const launch = document.createElement('button');
  launch.type = 'button'; launch.className = 'dg-launch dg-ui';
  launch.innerHTML = '<img src="' + A + 'face.webp" alt="" width="34" height="34"><span>朵拉帶你用，三步</span>';
  const dora = document.createElement('div'); dora.className = 'dg-dora dg-ui'; dora.hidden = true;
  dora.innerHTML = '<img alt="" width="' + MW + '" height="' + MH + '"><div class="dg-say" role="group" aria-label="朵拉導覽"><div class="dg-top"><b>朵拉・<span class="dg-pos"></span></b><button type="button" data-k="mute"></button><button type="button" data-k="close" aria-label="關掉導覽">關掉</button></div><span class="dg-t" role="status" aria-live="polite"></span><div class="dg-nav"><button type="button" data-k="prev">上一步</button><button type="button" data-k="play">暫停</button><button type="button" data-k="next">下一步</button></div></div>';
  const ICON = on => '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/>' + (on ? '<path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>' : '<path d="M17 9l5 6M22 9l-5 6"/>') + '</svg>';
  document.body.append(launch, dora);
  const urlHint = document.createElement('div'); urlHint.className = 'dg-urlhint'; urlHint.hidden = true;
  urlHint.innerHTML = '<i>↑</i><span>找到瀏覽器的網址列，整串複製</span><i>↑</i>';
  document.body.appendChild(urlHint);
  const win = document.createElement('div'); win.className = 'dg-win'; win.hidden = true; win.setAttribute('aria-hidden', 'true');
  document.body.appendChild(win);
  const WU = 'https://jiangyude.com/', WA = 'https://jiangyude.com/articles/make-ai-stop-repeating-mistakes/', WQ = 'AI 幫我寫的公告每次都要重改，怎麼辦？';
  function showWin(k) {
    if (!k) { win.hidden = true; document.body.classList.remove('dg-stage'); return; }
    // 模擬 AI 對話視窗照短影音那一版：標題列（選單、ChatGPT 加小箭頭、新對話）、空白時一句問候、底部圓角輸入框（＋、灰字、圓形送出鍵）；
    // 送出後使用者訊息在右側灰底泡泡、AI 回覆在左側無框文字。只有文字與線條圖示，不放品牌標誌。
    const IC = 'fill="none" stroke="#1a1612" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
    const head = '<div class="wb"><svg width="22" height="22" viewBox="0 0 24 24" ' + IC + '><path d="M4 8h16M4 16h10"/></svg>'
      + '<span class="md">ChatGPT<svg width="14" height="14" viewBox="0 0 24 24" ' + IC + '><path d="M6 9l6 6 6-6"/></svg></span>'
      + '<span class="rt"><em>示意畫面</em><svg width="21" height="21" viewBox="0 0 24 24" ' + IC + '><path d="M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6"/><path d="M18.5 2.8a2 2 0 0 1 2.8 2.8L12 15l-4 1 1-4z"/></svg></span></div>';
    const inp = (tx, hot, off) => '<div class="wi' + (hot ? ' hot' : '') + '">' + tx + '<div class="rw"><span class="pl">＋</span><span class="sd' + (off ? ' off' : '') + '">↑</span></div></div>';
    const hi = '<div class="wc"><span class="hi">有什麼可以幫忙的？</span></div>';
    const body = k === 2 ? hi + inp('<span class="tip">貼上</span><div class="tx"><span class="u">' + WU + '</span></div>', 1)
      : k === 3 ? hi + inp('<div class="tx"><span class="u now">' + WU + '</span><span class="q">' + WQ + '</span></div>', 1)
      : k === 5 ? hi + inp('<div class="tx"><span class="u now">' + WA + '</span><span class="q">' + WQ + '</span></div>', 1)
      : '<div class="wc"><span class="me">' + WU + '<br>' + WQ + '</span><span class="ai">我在這個網站找到一篇文章：<b>〈AI 寫的東西每次都要重改，怎麼讓它下次別再犯？〉</b><br>照你的狀況，可以這樣做…</span></div>' + inp('<div class="tx"><span class="ph">詢問任何問題</span></div>', 0, 1);
    win.innerHTML = head + body + '<span class="dg-hint">可以拖著移動，拖右下角放大縮小</span><i class="dg-grip"></i>';
    if (win.hidden) {
      const w = Math.min(380, document.documentElement.clientWidth - 24);
      win.style.width = w + 'px'; win.style.left = Math.round((document.documentElement.clientWidth - w) / 2) + 'px';
      win.style.top = Math.round(window.scrollY + 64) + 'px'; win.hidden = false;
    }
    document.body.classList.add('dg-stage');
  }
  const card = document.createElement('div'); card.className = 'dg-card dg-ui';
  card.innerHTML = '<div><img src="' + A + 'hold.webp" alt="朵拉"><p style="margin:0"><b>第一次來？朵拉帶你用江江教練的文章</b><span>三步就好：複製網址、貼給你的 AI、講你遇到什麼問題</span><button type="button">開始，朵拉帶你走一次</button></p></div>';
  const mainEl = document.querySelector('section.hero') || document.querySelector('main'); if (mainEl && !ENTRY) mainEl.parentNode.insertBefore(card, mainEl);
  const dImg = dora.querySelector('img'), say = dora.querySelector('.dg-say'), sayT = say.querySelector('.dg-t');
  const B = k => dora.querySelector('[data-k="' + k + '"]'), posEl = dora.querySelector('.dg-pos'), navEl = dora.querySelector('.dg-nav');
  ['talk', 'hold'].forEach(n => { const im = new Image(); im.src = A + n + '.webp'; });
  function setTalk(on) { const s = A + (on ? 'talk' : 'hold') + '.webp'; if (!dImg.src.endsWith(s)) dImg.src = s; }

  /* ── 狀態 ── */
  let open = false, i = 0, gen = 0, back = 0;
  let auto = true, hold = false, muted = false, finished = false, copied = false;
  let au = null, useA = false, el = 0, est = 1, cap = null, spotEl = null, lastPlace = null;

  /* ── 字幕：切句規則（依中文標點切，合併到每句 15 字以內） ── */
  function capSplit(t) {
    const ps = t.match(/[^，。！？；：、]+[，。！？；：、]?/g) || [t], out = []; let cur = '';
    for (const p of ps) { if (!cur || (cur + p).length <= 15) cur += p; else { out.push(cur); cur = p; } }
    if (cur) out.push(cur); return out;
  }
  function setCap(p) {
    if (!cap) return;
    let k = cap.cum.findIndex(v => p < v); if (k < 0) k = cap.ch.length - 1;
    [...sayT.children].forEach((s, n) => { s.className = n < k ? 'past' : n === k ? 'on' : ''; });
  }

  /* ── 站位：不蓋正在講的目標，盡量不蓋字，手指盡量靠近目標 ── */
  const doc = r => ({ x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height });
  const ov = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const union = (a, b) => { const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y); return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }; };
  function targetRect(st) {
    const t = document.querySelector(st.sel);
    if (!t) return { el: null, r: { x: document.documentElement.clientWidth / 2, y: scrollY + innerHeight / 2, w: 0, h: 0 } };
    if (/^H\d$/.test(t.tagName)) { const rg = document.createRange(); rg.selectNodeContents(t); return { el: t, r: doc(rg.getBoundingClientRect()) }; } // 標題取字的範圍，不取整條空白
    return { el: t, r: doc(t.getBoundingClientRect()) };
  }
  function textRects(y0, y1, skip) {
    const out = [], rg = document.createRange(), w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) {
      const s = n.nodeValue.trim(); if (!s) continue;
      const p = n.parentElement; if (!p || p.closest('.dg-ui,script,style,noscript,.lightbox,nav.top')) continue;
      rg.selectNodeContents(n); const wt = p.closest(KEY) ? 30 : 1;
      for (const c of rg.getClientRects()) { if (c.width < 1 || c.height < 1) continue; const r = doc(c); if (r.y + r.h < y0 || r.y > y1) continue; r.wt = wt; r.s = s.slice(0, 14); out.push(r); }
    }
    document.querySelectorAll('.hero img, main img').forEach(im => { if (im === skip) return; const r = doc(im.getBoundingClientRect()); if (r.w < 1 || r.y + r.h < y0 || r.y > y1) return; r.wt = 2; r.s = '［圖］' + (im.getAttribute('src') || ''); out.push(r); });
    return out;
  }
  /* 對話視窗那幾步：視窗、朵拉、氣泡整組可以拖著移動、拖右下角放大縮小（2027-01-01 江江：「這整組能不能放大縮小，就是拖旁邊」）。
     用 translate／scale 兩個獨立屬性，不碰 transform（朵拉跳一下的動畫在用）；兩個元素共用同一個縮放中心，所以整組一起動。 */
  let uS = 0, uX = 0, uY = 0, gO = null;
  function grp(on) {
    for (const e of [win, dora]) { e.style.translate = ''; e.style.scale = ''; e.style.transformOrigin = ''; }
    if (!on || win.hidden || !lastPlace) { gO = null; return; }
    const U = union(union(lastPlace.dora, lastPlace.say), lastPlace.target);
    gO = { x: U.x + U.w / 2, y: U.y };
    if (!uS) { // 第一次：畫面夠寬就先放大一點，放大後超出左右邊就整組移回來
      const W = document.documentElement.clientWidth; uS = Math.max(1, Math.min(1.3, (W - 48) / U.w));
      const L = gO.x - U.w / 2 * uS, R = gO.x + U.w / 2 * uS; uX = R > W - 12 ? W - 12 - R : L < 12 ? 12 - L : 0;
    }
    for (const e of [win, dora]) {
      e.style.transformOrigin = (gO.x - parseFloat(e.style.left)) + 'px ' + (gO.y - parseFloat(e.style.top)) + 'px';
      e.style.scale = uS; e.style.translate = uX + 'px ' + uY + 'px';
    }
  }
  win.addEventListener('pointerdown', e => {
    if (!gO || e.button > 0) return;
    const rs = !!e.target.closest('.dg-grip'), px = e.pageX, py = e.pageY, x0 = uX, y0 = uY, s0 = uS;
    const d0 = Math.max(40, Math.hypot(px - gO.x - uX, py - gO.y - uY));
    e.preventDefault(); try { win.setPointerCapture(e.pointerId); } catch (_) {}
    const mv = v => {
      if (rs) uS = Math.max(.6, Math.min(2.2, s0 * Math.hypot(v.pageX - gO.x - uX, v.pageY - gO.y - uY) / d0));
      else { uX = x0 + v.pageX - px; uY = y0 + v.pageY - py; }
      for (const el of [win, dora]) { el.style.scale = uS; el.style.translate = uX + 'px ' + uY + 'px'; }
    };
    const up = () => { win.removeEventListener('pointermove', mv); win.removeEventListener('pointerup', up); win.removeEventListener('pointercancel', up); };
    win.addEventListener('pointermove', mv); win.addEventListener('pointerup', up); win.addEventListener('pointercancel', up);
  });
  function place(jump, scroll) {
    if (!open) return;
    grp(false);
    const st = STEPS[i], { el: tEl, r: T } = targetRect(st), W = document.documentElement.clientWidth;
    const aimEl = st.aim && document.querySelector(st.aim), aimR = aimEl ? doc(aimEl.getBoundingClientRect()) : T;
    const ax = aimR.x + aimR.w / 2, ay = aimR.y + aimR.h / 2, tcx = T.x + T.w / 2;
    const rects = st.win ? [] : textRects(T.y - MH - 260, T.y + T.h + MH + 260, tEl);
    const cover = r => rects.reduce((s, q) => s + q.wt * ov(r, q), 0);
    // 朵拉和氣泡一起挑：先算朵拉每個候選位置的代價，再從低的開始配氣泡（左、右、上、下），總代價最低的那組
    const nav = document.querySelector('nav.top'), minY = (nav ? nav.offsetHeight : 0) + 6;
    const sw = W < 560 ? Math.max(180, Math.min(270, W - MW - 26)) : 270;
    say.style.width = sw + 'px'; say.style.left = '0px'; say.style.top = '0px';
    const sh = say.offsetHeight || 80;
    const cands = [];
    const x0 = Math.max(4, T.x - MW - GAP), x1 = Math.min(W - MW - 4, T.x + T.w + GAP), y0 = Math.max(minY, T.y - MH - GAP), y1 = T.y + T.h + GAP;
    for (let y = y0; y <= y1; y += 8) for (let x = x0; x <= Math.max(x0, x1); x += 8) {
      const r = { x, y, w: MW, h: MH }; if (ov(r, T) > 0) continue;
      r.flip = x + MW / 2 < tcx ? 1 : 0; const fx = r.flip ? x + MW : x, fy = y + HY;
      const dx = Math.max(T.x - fx, 0, fx - (T.x + T.w)), dy = Math.max(T.y - fy, 0, fy - (T.y + T.h));
      r.c = cover(r) + Math.hypot(dx, dy) * 25 + Math.hypot(fx - ax, fy - ay) * 5; cands.push(r);
    }
    if (!cands.length) cands.push({ x: Math.max(4, Math.min(W - MW - 4, T.x + T.w - MW)), y: T.y + T.h + GAP, w: MW, h: MH, flip: 0, c: 0 });
    cands.sort((a, b) => a.c - b.c);
    let best = null, pick = null, pr = null, bj = Infinity;
    for (const r of cands) {
      if (r.c >= bj) break;
      const cx = Math.max(8 - r.x, Math.min(W - 8 - sw - r.x, MW / 2 - sw / 2)), sy = Math.min(6, MH - sh);
      const vp = W < 560 ? 900 : 250; // 手機優先左右並排，省高度
      const S = [[MW + 8, sy, 0], [-sw - 8, sy, 0], [MW + 8, 6, 0], [-sw - 8, 6, 0], [cx, -sh - 8, vp], [cx, MH + 10, vp]];
      for (const p of S) {
        const q = { x: r.x + p[0], y: r.y + p[1], w: sw, h: sh };
        if (q.x < 6 || q.x + sw > W - 6 || q.y < minY) continue;
        const c = r.c + ov(q, T) * 50 + cover(q) * .5 + p[2];
        if (c < bj) { bj = c; best = r; pick = p; pr = q; }
      }
    }
    if (!best) { best = cands[0]; pick = [Math.max(8 - best.x, Math.min(W - 8 - sw - best.x, MW / 2 - sw / 2)), MH + 10]; pr = { x: best.x + pick[0], y: best.y + pick[1], w: sw, h: sh }; }
    dora.style.left = best.x + 'px'; dora.style.top = best.y + 'px';
    dImg.style.transform = best.flip ? 'scaleX(-1)' : '';
    say.style.left = pick[0] + 'px'; say.style.top = pick[1] + 'px';
    if (jump) { dora.classList.remove('dg-jump'); void dora.offsetWidth; dora.classList.add('dg-jump'); }
    lastPlace = { dora: best, say: pr, target: T, covered: rects.filter(q => ov(best, q) > 0).map(q => q.s) };
    grp(!!st.win);
    if (scroll) {
      // 捲到朵拉、氣泡、目標都看得到；目標太高放不下時，朵拉和氣泡一定在畫面裡
      const top = nav ? Math.max(0, nav.getBoundingClientRect().bottom) + 10 : 10;
      const bot = innerHeight - 12, avail = bot - top;
      const U = union(best, pr), All = union(U, T); let y;
      if (All.h <= avail) y = All.y - top - (avail - All.h) / 2;
      else if (U.y >= T.y + T.h - 20) y = U.y + U.h - bot;
      else if (U.y + U.h <= T.y + 20) y = U.y - top;
      else y = U.y + U.h / 2 - (top + avail / 2);
      window.scrollTo({ top: Math.max(0, y), behavior: RM ? 'instant' : 'smooth' });
    }
  }

  /* ── 聲音：預錄檔；播不出來或靜音就照字數估時間，畫面照跑 ── */
  function hush() { if (au) { au.onended = au.onerror = null; au.pause(); au = null; } useA = false; }
  function voice(k, from) {
    hush(); if (muted) return;
    const a = new Audio(A + 'voice/' + String(k + 1).padStart(2, '0') + '.mp3'); au = a; useA = true;
    a.onended = () => { if (au === a) { useA = false; el = est; } };
    a.onerror = () => { if (au === a) useA = false; };
    if (from) a.addEventListener('loadedmetadata', () => { try { a.currentTime = from * a.duration; } catch (e) {} }, { once: true });
    a.play().catch(() => { if (au === a) useA = false; });
  }
  function ui() {
    const last = i === STEPS.length - 1;
    posEl.textContent = STEPS[i].pos;
    B('prev').disabled = i === 0;
    B('next').textContent = last ? '知道了' : '下一步'; B('next').classList.toggle('dg-end', last);
    B('play').textContent = !hold && (auto || !finished) ? '暫停' : '播放';
    B('mute').innerHTML = ICON(!muted); B('mute').setAttribute('aria-label', muted ? '開聲音' : '靜音'); B('mute').setAttribute('aria-pressed', muted ? 'true' : 'false');
  }
  async function go(k) {
    const g = ++gen; i = Math.max(0, Math.min(STEPS.length - 1, k));
    const st = STEPS[i]; finished = false; copied = false; el = 0; hush();
    if (spotEl) { spotEl.classList.remove('dg-spot'); spotEl = null; }
    const ch = capSplit(st.text), n = ch.reduce((s, x) => s + x.length, 0), ct = CAPT[i]; let acc = 0;
    cap = { ch, cum: ct && ct.length === ch.length ? ct : ch.map(x => (acc += x.length) / n) };
    sayT.className = 'dg-t'; sayT.innerHTML = ''; ch.forEach(x => { const s = document.createElement('span'); s.textContent = x; sayT.appendChild(s); });
    const old = say.querySelector('.dg-copy'); if (old) old.remove();
    const oldD = say.querySelector('.dg-demo'); if (oldD) oldD.remove();
    if (st.demo) {
      const d = document.createElement('div'); d.className = 'dg-demo'; d.setAttribute('aria-hidden', 'true');
      const U = 'https://jiangyude.com/';
      d.innerHTML = st.demo === 1
        ? '<div class="bar"><i></i><i></i><i></i><span class="u"><em>' + U + '</em></span></div><div class="pg"><span class="cur"></span>點一下網址列，整串選起來<span class="tip">複製</span></div><small>示意畫面</small>'
        : st.demo === 2
          ? '<div class="chat"><span class="me">' + U + '</span></div><div class="in"><span>貼上 ' + U + '</span></div><small>示意畫面：你的 AI 對話視窗</small>'
          : '<div class="chat"><span class="me">AI 寫的公告每次都要重改，怎麼辦？</span><span class="ai">我找到一篇文章，做法是…</span></div><div class="in"><span>AI 寫的公告每次都要重改，怎麼辦？</span></div><small>示意畫面：問題換成你自己的</small>';
      say.insertBefore(d, navEl);
    }
    if (st.copy) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'dg-copy'; b.textContent = '幫我複製官網網址';
      b.onclick = () => copyUrl(b, g); say.insertBefore(b, navEl);
    }
    est = Math.max(2200, Math.min(7500, st.text.length * 190));
    ui();
    urlHint.hidden = !st.url; showWin(st.win || 0);
    const t = document.querySelector(st.sel);
    if (t && st.spot) { t.classList.add('dg-spot'); spotEl = t; }
    dora.hidden = false; setCap(0); place(true, true);
    await sleep(RM ? 50 : 420); if (g !== gen) return; // 等朵拉跳到定點再開口
    voice(i); let wall = 0;
    while (g === gen) {
      if (!hold && useA && (wall += 100) > est + 12000) { useA = false; el = est; } // 音檔卡住不動就不等了
      const p = useA && au && au.duration ? au.currentTime / au.duration : el / est;
      setCap(Math.min(.999, p));
      const speaking = !hold && (useA ? !!au && !au.ended : el < est);
      setTalk(speaking);
      if (!useA && el >= est) break;
      await sleep(100);
      if (hold) { if (au && !au.paused) au.pause(); continue; }
      if (useA && au && au.paused && !au.ended) au.play().catch(() => { useA = false; });
      if (!useA) el += 100;
    }
    if (g !== gen) return;
    setTalk(false); sayT.classList.add('done'); finished = true; ui();
    if (st.copy) { while (g === gen && !copied) await sleep(120); if (g !== gen) return; await sleep(1100); } // 有按鈕的那步等他按，不自己跳走
    else await sleep(900);
    if (g === gen && auto && !hold && i < STEPS.length - 1) go(i + 1);
  }
  function copyUrl(b, g) {
    const t = WU;
    const done = () => { b.textContent = '已複製'; b.classList.add('ok'); if (g === gen) copied = true; };
    const fail = () => { const t2 = document.createElement('p'); t2.className = 'dg-copy'; t2.style.cssText = 'margin:8px 0 0;user-select:all;-webkit-user-select:all;cursor:text'; t2.textContent = WU; b.replaceWith(t2); sayT.textContent = '沒複製到。請長按或選取下面這串網址，自己複製，好了按下一步。'; cap = null; place(false, true); };
    const fb = () => { const a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;left:-99px;top:0;opacity:0'; document.body.appendChild(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); ok ? done() : fail(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, fb); else fb();
  }
  function start() {
    if (open) return; back = scrollY; open = true; auto = true; hold = false;
    launch.hidden = true; card.hidden = true; go(0);
  }
  function close() {
    if (!open) return; open = false; gen++; hush(); setTalk(false);
    if (spotEl) { spotEl.classList.remove('dg-spot'); spotEl = null; }
    uS = 0; uX = uY = 0; dora.hidden = true; launch.hidden = true; lastPlace = null; urlHint.hidden = true; showWin(0); card.hidden = false;
    window.scrollTo({ top: back, behavior: 'instant' }); // 關掉後回到原本看的位置
  }
  // 入口只在朵拉卡片捲出畫面後才出現，不跟卡片重複、也不壓到開頭
  let cardSeen = true; launch.hidden = true;
  if (!ENTRY && window.IntersectionObserver) new IntersectionObserver(es => { cardSeen = es[es.length - 1].isIntersecting; launch.hidden = open || cardSeen; }).observe(card);
  document.querySelectorAll('[data-dora-start]').forEach(b => { b.onclick = start; });
  launch.onclick = start;
  card.querySelector('button').onclick = start;
  B('close').onclick = close;
  B('prev').onclick = () => { auto = false; hold = false; go(i - 1); };
  B('next').onclick = () => { if (i === STEPS.length - 1) return close(); auto = false; hold = false; go(i + 1); };
  B('play').onclick = () => {
    if (!hold && (auto || !finished)) { hold = true; auto = false; ui(); return; }
    hold = false; auto = true; ui();
    if (finished) go(i < STEPS.length - 1 && !(STEPS[i].copy && !copied) ? i + 1 : i);
  };
  B('mute').onclick = () => {
    const p = useA && au && au.duration ? au.currentTime / au.duration : el / est;
    muted = !muted; ui();
    if (muted) { hush(); el = Math.min(est, p * est); } else if (!finished) voice(i, p);
  };
  // 用 capture：頁面的看圖相簿也聽 Esc，相簿開著時 Esc 只關相簿，不關導覽
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && open && !document.querySelector('.lightbox.open')) close(); }, true);
  // 版面變了（轉向、圖載完、視窗縮放）就重新站位
  let rt = 0; const re = () => { if (!open) return; clearTimeout(rt); rt = setTimeout(() => place(false, true), 150); };
  addEventListener('resize', re);
  if (window.ResizeObserver) new ResizeObserver(re).observe(document.body);
  ui();
  window.doraGuide = { start, close, go, state: () => ({ open, step: i, finished, auto, hold, muted, useAudio: useA, place: lastPlace }) };
})();
