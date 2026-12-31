// 會員專屬影片（2026-12-28 江江：「到底如何确保就是只有登录我的官网才可以看」）
// 2026-12-29 江江：「前面應該是一個簡單的大綱，然後底下是付費會員區才是這些影片」「跟原本的簡報整理在一起」「限時開放一個禮拜」
// 2026-12-29 下午江江看到上線頁後改：「影片在最上面」，沒登入先看到簡介、封面、各章縮圖，能看的人在同一個位置直接播；簡報移到最後（取代上一行的順序）
// 2026-12-29 江江再定：第 1 章不用登入免費看，其餘給付費會員；簡報也是前幾頁免費。「這就是以後免費講座回放的版型」
//   → 新一場講座：VIDEOS 加一筆、PAID_VIDEOS 加一筆，簡報用 scripts/lecture-slides-split.py 切好，跟影片一起放 R2
//   → 簡報直接在頁面底下往下展開，不另開視窗（江江：「我其實很不喜歡打開簡報，它另外再跳出去」）
//   → PAID_VIDEOS 有寫開放期限的，期限內登入就能看，過了自動收回
// 網址 /members/videos/<slug>/（講座頁）與 /members/videos/<slug>/p1.mp4（分段影片，支援 Range）
//   - 影片只在私有 R2：members/videos/<slug>/，不進公開 repo、沒有公開網址
//   - 每個請求（含拖拉進度的每一段）都重新檢查身分；只認登入會員身上的標籤與管理員，不認專屬連結
//   - 畫面疊「會員名稱＋短代碼」：代碼由 Google sub 算出，不放 email；不另存觀看紀錄（隱私說明承諾可全部清除）
//   - 擋不住會員自己下載、螢幕錄影、共用帳號
import { LINE_LINK, PAID_VIDEOS, endZh, areaConfig, resolveIdentity, secureHeaders, sha256, page, gBtn, PRIVACY_NOTE, withNav } from './member-access.mjs';
import { redisClient } from './member.mjs';
import { serveR2 } from './gated-course.mjs';

const PAID = ['role:member:p3000'];
export const VIDEOS = {
  'muse-1227': {
    title: 'Muse AI 可以用嗎？先想清楚，你拿什麼去換', meta: '2026/12/27（日）免費線上講座｜主講：江昱德｜江江教練', allow: PAID,
    intro: '內容、個資、隱私、互動模式、操作權限五件事分開看，江江再打開 Muse，帶你看設定。',
    cover: '/images/courses/muse-1227/cover.jpg', thumbs: '/images/courses/muse-1227/ch', // 縮圖是公開圖，不能有私人畫面
    parts: [
      ['分清楚', '內容、個資、隱私、互動模式，分開看', '7 分 36 秒'],
      ['操作權限與設定', '哪些服務可以連、哪些不要連，資料設定在哪裡關', '8 分 41 秒'],
      ['用起來', '做教學影片、做工作站與看板、讓兩邊的 AI 直接談', '15 分 13 秒'],
      ['示範與問答', '副聊天室、老鳥帶菜鳥、讓 AI 操作電腦、從別的 AI 搬過來', '10 分 34 秒'],
    ],
    outline: ['先分清楚：內容、個資、隱私、互動模式、操作權限，五件事分開看', '再看設定：哪些服務可以連、哪些先不要連，資料設定在哪裡關', '最後用起來：做看板與工作站、兩邊的 AI 直接談、共用工作空間'],
    note: '有幾段畫面有私人內容，已經遮住，聲音照常播放。', cc: true, free: 1, slides: { free: 5, total: 34 }, // 前幾章、前幾頁不用登入
  },
};
const PREFIX = '/members/videos/';
const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
// 全螢幕要把外框一起放大，浮水印才會跟著；iPhone 不支援外框全螢幕，按鈕就不出現
const FS_JS = "(()=>{const b=document.getElementById('fs'),w=document.getElementById('vw');if(!w||!w.requestFullscreen)return;b.hidden=false;b.onclick=()=>document.fullscreenElement?document.exitFullscreen():w.requestFullscreen().catch(()=>{})})()";
// 播放速度與字幕（江江 2026-12-29：「播放速度有嗎？有沒有 CC 字幕？」）：選的速度會記住，換章、下次來都照用；跟播放器自己的選單同步
const PLAY_JS = "(()=>{const v=document.querySelector('.vw video');if(!v)return;const S=[...document.querySelectorAll('[data-r]')],c=document.getElementById('cc'),K='jy-video-rate',show=()=>S.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.r===v.playbackRate)));const set=r=>{v.defaultPlaybackRate=v.playbackRate=r};let r=1;try{r=+localStorage.getItem(K)||1}catch{}if(S.some(b=>+b.dataset.r===r))set(r);show();v.addEventListener('ratechange',()=>{show();try{localStorage.setItem(K,v.playbackRate)}catch{}});S.forEach(b=>b.onclick=()=>set(+b.dataset.r));const t=v.textTracks[0];if(!c||!t)return;const cc=()=>{const on=t.mode==='showing';c.textContent='CC 字幕：'+(on?'開':'關');c.setAttribute('aria-pressed',String(on))};c.onclick=()=>{t.mode=t.mode==='showing'?'hidden':'showing';cc()};v.textTracks.addEventListener('change',cc);v.addEventListener('loadedmetadata',cc);cc()})()";
// 簡報滿版、沒有框（江江 2026-12-29：「我不喜歡它是這種框框的感覺，底下應該就要是全版的」）：每頁高＝螢幕高扣掉導覽列
// 簡報高度照內容；只收簡報自己回報的數字。只在寬度變了才重算，手機網址列伸縮不會跳
const DECK_JS = "(()=>{const d=document.getElementById('deck');addEventListener('message',e=>{const h=e.data&&e.data.deckHeight;if(e.source===d.contentWindow&&Number.isFinite(h)&&h>200&&h<80000){d.style.height=h+'px';if(w!==innerWidth)tell()}});let w=0;const tell=()=>{w=innerWidth;d.contentWindow.postMessage({pageHeight:innerHeight-document.querySelector('nav.top').offsetHeight,open:d.dataset.open==='1'},'*')};addEventListener('resize',()=>{if(w&&w!==innerWidth)tell()})})()";
const PAGE_JS = FS_JS + ';' + PLAY_JS + ';' + DECK_JS;
const CSS = `.vw{position:relative;aspect-ratio:16/9;background:#1a1612;border-radius:16px;overflow:hidden}.vw:fullscreen{border-radius:0;aspect-ratio:auto}.vw video{width:100%;height:100%;display:block}.wm{position:absolute;pointer-events:none;color:rgba(255,255,255,.42);text-shadow:0 0 3px rgba(0,0,0,.7);font-size:clamp(12px,1.6vw,18px);white-space:nowrap;animation:wm 48s steps(1) infinite}@keyframes wm{0%{left:4%;top:8%}25%{left:58%;top:14%}50%{left:30%;top:46%}75%{left:8%;top:72%}}.ol{padding-left:1.3em;margin:8px 0 18px}html{overflow-x:clip}.dh{width:100vw;box-sizing:border-box;margin:56px 0 0 calc(50% - 50vw);padding:clamp(44px,6vw,80px) 20px;background:#3a2420;color:#fff;text-align:center}.dh h2{margin:0;color:#fff;font-size:clamp(34px,5.6vw,68px);line-height:1.25;font-weight:900;text-wrap:balance}.dh p{margin:16px auto 20px;color:#f3e6da;font-size:clamp(17px,1.8vw,22px);text-wrap:balance}.dh b{color:#ffd9a8;font-size:clamp(17px,1.8vw,22px)}.deck{width:100vw;margin:0 0 0 calc(50% - 50vw);height:100vh;border:0;background:#f5ede7;display:block}.vip{scroll-margin-top:84px;background:#fff;border:1px solid #e8dfc9;border-top:6px solid #a08144;border-radius:20px;padding:20px 22px 24px;margin:18px 0 34px}.vip h2{margin:0 0 6px}.open{background:#fff4f1;border:1px solid #e85a4f;border-radius:14px;padding:12px 16px;margin:12px 0}.cv{position:relative;display:block;aspect-ratio:16/9;border-radius:16px;overflow:hidden;background:#1a1612;text-decoration:none}.cv img{width:100%;height:100%;object-fit:cover;display:block}.cv i{position:absolute;left:50%;top:50%;width:84px;height:84px;margin:-42px 0 0 -42px;border-radius:50%;background:rgba(232,90,79,.95);box-shadow:0 4px 18px rgba(0,0,0,.3)}.cv i:after{content:"";position:absolute;left:33px;top:24px;border-left:28px solid #fff;border-top:18px solid transparent;border-bottom:18px solid transparent}.cv span{position:absolute;right:12px;bottom:12px;background:rgba(26,22,18,.88);color:#fff;border-radius:99px;padding:6px 16px;font-size:16px;font-weight:700}.now{margin:10px 0 0;font-weight:700}.chs{list-style:none;padding:0;margin:14px 0 0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}.chs>li{margin:0;min-width:0}.ch{display:block;color:#1a1612;text-decoration:none}.ch .th{position:relative;display:block;aspect-ratio:16/9;border-radius:12px;overflow:hidden;border:1px solid #e8dfc9;margin-bottom:8px}.ch .th img{width:100%;height:100%;object-fit:cover;display:block}.ch .th em{position:absolute;left:6px;bottom:6px;background:rgba(26,22,18,.85);color:#fff;font-style:normal;font-size:14px;line-height:1.5;border-radius:6px;padding:1px 8px}.ch .no{font-weight:700;color:#a08144}.ch b{display:block;font-size:18px;line-height:1.4}.ch small{display:block}.ch .go{display:inline-block;margin-top:6px;border:1px solid #e85a4f;color:#c23c31;border-radius:99px;padding:4px 14px;font-size:16px}.ch[aria-current] .th{outline:3px solid #e85a4f}.ch[aria-current] .go{background:#c23c31;color:#fff}.ch:focus-visible,.cv:focus-visible{outline:3px solid #2f6a9e;outline-offset:3px}@media(max-width:760px){.vip{padding:14px 14px 18px}.chs{grid-template-columns:1fr;gap:14px}.ch{display:grid;grid-template-columns:42% 1fr;gap:0 12px;align-items:start}.ch .th{margin:0}.cv i{transform:scale(.75)}}.vbtn{font:inherit;font-size:16px;margin-top:10px;padding:8px 18px;border-radius:99px;border:1px solid #a08144;background:#fff;color:#1a1612;cursor:pointer}.ctl{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center}.ctl .vbtn{padding:8px 14px;min-height:44px}.ctl span .vbtn{margin-right:6px}.vbtn[aria-pressed=true]{background:#3a2420;border-color:#3a2420;color:#fff}`;

export const handleVideo = async (context, deps = {}) => withNav(context.request, await videoInner(context, deps));
async function videoInner(context, deps) {
  const { request, env } = context;
  const url = new URL(request.url);
  const plain = (body, status, extra = {}) => new Response(body, { status, headers: secureHeaders({ 'Content-Type': 'text/plain; charset=utf-8', ...extra }) });
  if (!['GET', 'HEAD'].includes(request.method)) return plain('method not allowed', 405, { Allow: 'GET, HEAD' });
  const m = /^([a-z0-9-]{1,60})(\/(?:p([1-9])\.(mp4|vtt)|slides)?)?$/.exec(url.pathname.startsWith(PREFIX) ? url.pathname.slice(PREFIX.length) : '');
  const v = m && Object.prototype.hasOwnProperty.call(VIDEOS, m[1]) ? VIDEOS[m[1]] : null;
  if (!v || (m[3] && Number(m[3]) > v.parts.length)) return plain('not found', 404);
  const home = PREFIX + m[1] + '/';
  // 補斜線、登入回來都留住第幾段
  const q = Number(url.searchParams.get('p')), n = Number.isInteger(q) && q >= 1 && q <= v.parts.length ? q : 0;
  const self = home + (n ? '?p=' + n : '');
  if (!m[2]) return new Response(null, { status: 302, headers: secureHeaders({ Location: self }) });
  const file = m[3] ? `p${m[3]}.${m[4]}` : '', deck = m[2] === '/slides', isFree = k => k <= v.free;
  const cfg = areaConfig(env, url.hostname);
  if (!cfg.enabled) return plain('會員專區暫停中', 503);
  const now = deps.now ? deps.now() : Date.now();
  const send = async (name, extra) => {
    try {
      const r = await serveR2(cfg.files, `members/videos/${m[1]}/${name}`, request);
      if (r && extra) for (const [k, x] of Object.entries(extra)) r.headers.set(k, x);
      return r || plain('not found', 404);
    } catch { return plain('檔案暫時讀不到，請稍後再試', 503); }
  };
  if (file && isFree(Number(m[3]))) return send(file); // 免費章不查身分
  let id;
  try { id = await resolveIdentity(request, redisClient(cfg, deps.fetch || fetch), cfg, now); }
  catch { return plain('暫時無法確認會員身分，請稍後再試', 503); }
  // 開放期限內：登入就能看；期限外：管理員或身上有指定標籤
  const until = (PAID_VIDEOS.find(([h]) => h === home) || [])[2] || 0, open = now < until;
  const paid = !!id.user && (id.admin || id.tags.some(tg => v.allow.includes(tg)));
  const ok = paid || (!!id.user && open);
  if (file && !ok) return plain('forbidden', id.user ? 403 : 401);
  if (file) return send(file);
  // 簡報是另外兩個檔：沒權限的人只拿得到免費版，後面的頁不會送出去。sandbox 讓簡報的程式碰不到會員登入
  if (deck) return send(ok ? 'slides.html' : 'slides-free.html', { 'Content-Security-Policy': "sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation; default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'" });
  let player = '';
  const hash = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(PAGE_JS)))));
  const cur = n || 1, login = '/member/login?return=' + encodeURIComponent(self);
  const can = k => ok || isFree(k);
  if (can(cur)) {
    const code = id.user && (await sha256('jy-video-wm:' + id.user.sub)).replace(/[^A-Za-z0-9]/g, '').slice(0, 6);
    const who = id.user ? `${Array.from(String(id.user.nick || id.user.name || '會員')).slice(0, 20).join('')} ${code}` : '';
    player = `<div class="pl"><div class="vw" id="vw"><video controls playsinline preload="metadata" poster="${esc(n ? v.thumbs + n + '.jpg' : v.cover)}" controlsList="nodownload nofullscreen" disablePictureInPicture src="p${cur}.mp4">${v.cc ? `<track kind="captions" srclang="zh-Hant" label="繁體中文" src="p${cur}.vtt" default>` : ''}</video>${who ? `<span class="wm" aria-hidden="true">${esc(who)}</span>` : ''}</div>
<p class="now">正在看：第 ${cur} 章｜${esc(v.parts[cur - 1][0])}</p><div class="ctl"><span role="group" aria-label="播放速度">播放速度 ${[1, 1.25, 1.5, 2].map(r => `<button class="vbtn" type="button" data-r="${r}" aria-pressed="${r === 1}">${r}x</button>`).join('')}</span>${v.cc ? '<button class="vbtn" id="cc" type="button" aria-pressed="true">CC 字幕：開</button>' : ''}<button class="vbtn" id="fs" type="button" hidden>全螢幕</button></div></div>`;
  } else {
    const img = `<img src="${esc(v.thumbs)}${cur}.jpg" alt="第 ${cur} 章：${esc(v.parts[cur - 1][0])}">`;
    player = open ? `<a class="cv" href="${esc(login)}">${img}<i aria-hidden="true"></i><span>登入後播放</span></a>` : `<div class="cv">${img}<span>🔒 付費會員專屬</span></div>`;
  }
  const chapters = v.parts.map(([t, d, len], i) => {
    const k = i + 1, now = k === cur && can(k), tag = isFree(k) && !ok ? '▶ 免費看' : '▶ 播放';
    const inner = `<span class="th"><img src="${esc(v.thumbs)}${k}.jpg" alt="" loading="lazy"><em>${esc(len)}</em></span><span><span class="no">第 ${k} 章</span><b>${esc(t)}</b><small>${esc(d)}</small>`;
    if (can(k)) return `<li id="c${k}"><a class="ch" href="?p=${k}#videos"${now ? ' aria-current="true"' : ''}>${inner}<span class="go">${now ? '正在看' : tag}</span></span></a></li>`;
    if (open) return `<li id="c${k}"><a class="ch" href="${esc('/member/login?return=' + encodeURIComponent(home + '?p=' + k))}">${inner}<span class="go">🔒 登入後看</span></span></a></li>`;
    return `<li id="c${k}"><div class="ch">${inner}<span class="go" style="border-color:#d9cfbb;color:#6a635a">🔒 付費會員</span></span></div></li>`;
  }).join('');
  const openBox = open && !paid ? `<div class="open"><b>限時開放：到 ${endZh(until - 60e3)} 為止（台灣時間），${v.parts.length} 章和完整簡報，用 Google 登入就能看，不用付費。</b><br><small>時間到了，第 ${v.free + 1} 章以後和簡報後面的頁，就只給付費會員看。</small></div>` : '';
  const gate = ok ? '' : id.user
    ? `<p>第 ${v.free + 1} 章以後是付費會員專屬，你目前的帳號還看不到。</p><p>已經是付費會員，可能是用了另一個 Google 帳號登入。還是看不到，就${LINE_LINK}，附上你登入用的 Email。</p>`
    : `${open ? '' : `<p>第 ${v.free + 1} 章以後是付費會員專屬。已經是付費會員，請登入。還不是，請看<a href="/members/">會員專區</a>。</p>`}<p>${gBtn(self)}</p>${PRIVACY_NOTE}`;
  const res = page(v.title, `<style>${CSS}</style><p><a href="/members/">← 回會員專區</a></p><h1>${esc(v.title)}</h1><p><small>${esc(v.meta)}</small></p><p>${esc(v.intro)}</p>
<section class="vip" id="videos"><h2>講座影片，共 ${v.parts.length} 章</h2>${player}${openBox}${gate}
<ol class="chs">${chapters}</ol>
<p><small>${esc(v.note)}${id.user && can(cur) ? '畫面上有你的會員代碼，請不要錄影或轉傳。' : ''}</small></p></section>
<h2>這場講什麼</h2><ol class="ol">${v.outline.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
<header class="dh"><h2>完整簡報與課後資料</h2><p>${ok ? `完整 ${v.slides.total} 頁，最後面是課後資料。` : `前 ${v.slides.free} 頁免費看。完整 ${v.slides.total} 頁和課後資料，${open ? '登入後看' : '給付費會員看'}。`}</p><b>往下滑開始看 ↓</b></header><iframe class="deck" src="slides" title="講座簡報" id="deck" data-open="${open ? 1 : 0}" scrolling="no"></iframe><script>${PAGE_JS}</script>`);
  let csp = res.headers.get('Content-Security-Policy').replace('frame-src ', `frame-src 'self' `);
  csp = csp.replace("script-src 'none'", `script-src 'sha256-${hash}'`);
  res.headers.set('Content-Security-Policy', csp);
  return res;
}
