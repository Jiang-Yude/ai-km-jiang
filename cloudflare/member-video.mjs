// 會員專屬影片（2026-12-28 江江：「到底如何确保就是只有登录我的官网才可以看」）
// 2026-12-29 江江：「前面應該是一個簡單的大綱，然後底下是付費會員區才是這些影片」「跟原本的簡報整理在一起」「限時開放一個禮拜」
//   → 同一頁：上面公開（大綱、簡報），下面付費會員區（分章影片）；PAID_VIDEOS 有寫開放期限的，期限內登入就能看，過了自動收回
// 網址 /members/videos/<slug>/（講座頁）與 /members/videos/<slug>/p1.mp4（分段影片，支援 Range）
//   - 影片只在私有 R2：members/videos/<slug>/，不進公開 repo、沒有公開網址
//   - 每個請求（含拖拉進度的每一段）都重新檢查身分；只認登入會員身上的標籤與管理員，不認專屬連結
//   - 畫面疊「會員名稱＋短代碼」：代碼由 Google sub 算出，不放 email；不另存觀看紀錄（隱私說明承諾可全部清除）
//   - 擋不住會員自己下載、螢幕錄影、共用帳號
import { LINE_LINK, PAID_VIDEOS, endZh, areaConfig, resolveIdentity, secureHeaders, sha256, page, gBtn, withNav } from './member-access.mjs';
import { redisClient } from './member.mjs';
import { serveR2 } from './gated-course.mjs';

const PAID = ['role:member:p3000'];
export const VIDEOS = {
  'muse-1227': {
    title: 'Muse AI 可以用嗎？先想清楚，你拿什麼去換', meta: '2026/12/27（日）免費線上講座｜主講：江昱德｜江江教練', allow: PAID,
    parts: [
      ['分清楚', '內容、個資、隱私、互動模式，分開看', '7 分 36 秒'],
      ['操作權限與設定', '哪些服務可以連、哪些不要連，資料設定在哪裡關', '8 分 41 秒'],
      ['用起來', '做教學影片、做工作站與看板、讓兩邊的 AI 直接談', '15 分 13 秒'],
      ['示範與問答', '副聊天室、老鳥帶菜鳥、讓 AI 操作電腦、從別的 AI 搬過來', '10 分 34 秒'],
    ],
    outline: ['先分清楚：內容、個資、隱私、互動模式、操作權限，五件事分開看', '再看設定：哪些服務可以連、哪些先不要連，資料設定在哪裡關', '最後用起來：做看板與工作站、兩邊的 AI 直接談、共用工作空間'],
    note: '有幾段畫面有私人內容，已經遮住，聲音照常播放。', slides: 'https://muse-ai-1227-bptt3d.pages.dev/',
  },
};
const PREFIX = '/members/videos/';
const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
// 全螢幕要把外框一起放大，浮水印才會跟著；iPhone 不支援外框全螢幕，按鈕就不出現
const FS_JS = "(()=>{const b=document.getElementById('fs'),w=document.getElementById('vw');if(!w||!w.requestFullscreen)return;b.hidden=false;b.onclick=()=>document.fullscreenElement?document.exitFullscreen():w.requestFullscreen().catch(()=>{})})()";
const CSS = `.vw{position:relative;aspect-ratio:16/9;background:#1a1612;border-radius:16px;overflow:hidden}.vw:fullscreen{border-radius:0;aspect-ratio:auto}.vw video{width:100%;height:100%;display:block}.wm{position:absolute;pointer-events:none;color:rgba(255,255,255,.42);text-shadow:0 0 3px rgba(0,0,0,.7);font-size:clamp(12px,1.6vw,18px);white-space:nowrap;animation:wm 48s steps(1) infinite}@keyframes wm{0%{left:4%;top:8%}25%{left:58%;top:14%}50%{left:30%;top:46%}75%{left:8%;top:72%}}.ol{padding-left:1.3em;margin:8px 0 18px}.deck{width:100%;aspect-ratio:16/9;border:1px solid #e8dfc9;border-radius:16px;background:#fff;display:block;margin-bottom:14px}.vip{background:#fff;border:1px solid #e8dfc9;border-top:6px solid #a08144;border-radius:20px;padding:20px 22px 24px;margin-top:34px}.vip h2{margin:0 0 6px}.open{background:#fff4f1;border:1px solid #e85a4f;border-radius:14px;padding:12px 16px;margin:12px 0}.chs{list-style:none;padding:0;margin:14px 0 0}.chs>li{scroll-margin-top:84px;margin:0;border-top:1px solid #e8dfc9;padding:14px 0}.ch{display:grid;grid-template-columns:auto 1fr auto;gap:4px 16px;align-items:center;color:#1a1612;text-decoration:none}.ch .no{font-weight:700;color:#a08144;white-space:nowrap}.ch b{display:block;font-size:20px}.ch small{display:block}.ch .go{white-space:nowrap;border:1px solid #e85a4f;color:#c23c31;border-radius:99px;padding:6px 16px;font-size:16px}.ch[aria-current] .go{background:#e85a4f;color:#fff}.pl{margin-top:14px}@media(max-width:760px){.vip{padding:16px 14px 18px}.ch{grid-template-columns:1fr auto}.ch .no{grid-column:1/-1}.deck{display:none}}.vbtn{font:inherit;font-size:16px;margin-top:10px;padding:8px 18px;border-radius:99px;border:1px solid #a08144;background:#fff;color:#1a1612;cursor:pointer}`;

export const handleVideo = async (context, deps = {}) => withNav(context.request, await videoInner(context, deps));
async function videoInner(context, deps) {
  const { request, env } = context;
  const url = new URL(request.url);
  const plain = (body, status, extra = {}) => new Response(body, { status, headers: secureHeaders({ 'Content-Type': 'text/plain; charset=utf-8', ...extra }) });
  if (!['GET', 'HEAD'].includes(request.method)) return plain('method not allowed', 405, { Allow: 'GET, HEAD' });
  const m = /^([a-z0-9-]{1,60})(\/(?:p([1-9])\.mp4)?)?$/.exec(url.pathname.startsWith(PREFIX) ? url.pathname.slice(PREFIX.length) : '');
  const v = m && Object.prototype.hasOwnProperty.call(VIDEOS, m[1]) ? VIDEOS[m[1]] : null;
  if (!v || (m[3] && Number(m[3]) > v.parts.length)) return plain('not found', 404);
  const home = PREFIX + m[1] + '/';
  // 補斜線、登入回來都留住第幾段
  const q = Number(url.searchParams.get('p')), n = Number.isInteger(q) && q >= 1 && q <= v.parts.length ? q : 0;
  const self = home + (n ? '?p=' + n : '');
  if (!m[2]) return new Response(null, { status: 302, headers: secureHeaders({ Location: self }) });
  const file = m[3] ? `p${m[3]}.mp4` : '';
  const cfg = areaConfig(env, url.hostname);
  if (!cfg.enabled) return plain('會員專區暫停中', 503);
  const now = deps.now ? deps.now() : Date.now();
  let id;
  try { id = await resolveIdentity(request, redisClient(cfg, deps.fetch || fetch), cfg, now); }
  catch { return plain('暫時無法確認會員身分，請稍後再試', 503); }
  // 開放期限內：登入就能看；期限外：管理員或身上有指定標籤
  const until = (PAID_VIDEOS.find(([h]) => h === home) || [])[2] || 0, open = now < until;
  const paid = !!id.user && (id.admin || id.tags.some(tg => v.allow.includes(tg)));
  const ok = paid || (!!id.user && open);
  if (file && !ok) return plain('forbidden', id.user ? 403 : 401);
  if (file) {
    try { return (await serveR2(cfg.files, `members/videos/${m[1]}/${file}`, request)) || plain('not found', 404); }
    catch { return plain('影片暫時讀不到，請稍後再試', 503); }
  }
  let player = '', hash = '';
  if (ok && n) {
    const code = (await sha256('jy-video-wm:' + id.user.sub)).replace(/[^A-Za-z0-9]/g, '').slice(0, 6);
    const who = `${Array.from(String(id.user.nick || id.user.name || '會員')).slice(0, 20).join('')} ${code}`;
    hash = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(FS_JS)))));
    player = `<div class="pl"><div class="vw" id="vw"><video controls playsinline preload="metadata" controlsList="nodownload nofullscreen" disablePictureInPicture src="p${n}.mp4"></video><span class="wm" aria-hidden="true">${esc(who)}</span></div>
<button class="vbtn" id="fs" type="button" hidden>全螢幕</button></div>`;
  }
  const chapters = v.parts.map(([t, d, len], i) => {
    const k = i + 1, inner = `<span class="no">第 ${k} 章</span><span><b>${esc(t)}</b><small>${esc(d)}</small><small>${esc(len)}</small></span>`;
    return `<li id="c${k}">${ok ? `<a class="ch" href="?p=${k}#c${k}"${k === n ? ' aria-current="true"' : ''}>${inner}<span class="go">${k === n ? '正在看' : '▶ 播放'}</span></a>${k === n ? player : ''}` : `<div class="ch">${inner}<span class="go" style="border-color:#d9cfbb;color:#6a635a">🔒 ${open ? '登入後看' : '付費會員'}</span></div>`}</li>`;
  }).join('');
  const openBox = open && !paid ? `<div class="open"><b>限時開放：到 ${endZh(until - 60e3)} 為止（台灣時間），用 Google 登入就能看，不用付費。</b><br><small>時間到了，就只給付費會員看。</small></div>` : '';
  const gate = ok ? '' : id.user
    ? `<p>這是付費會員的專屬影片，你目前的帳號還看不到。</p><p>已經是付費會員，可能是用了另一個 Google 帳號登入。還是看不到，就${LINE_LINK}，附上你登入用的 Email。</p>`
    : `<p>${gBtn(self)}</p>`;
  const res = page(v.title, `<style>${CSS}</style><p><a href="/members/">← 回會員專區</a></p><h1>${esc(v.title)}</h1><p><small>${esc(v.meta)}</small></p>
<h2>這場講什麼</h2><ol class="ol">${v.outline.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
<h2>簡報與課後資料</h2><iframe class="deck" src="${esc(v.slides)}" title="講座簡報" loading="lazy" referrerpolicy="no-referrer"></iframe><p><a class="btn" href="${esc(v.slides)}" target="_blank" rel="noopener">打開完整簡報</a></p>
<section class="vip" id="videos"><h2>付費會員區：講座影片，共 ${v.parts.length} 章</h2>${openBox}${gate}
<ol class="chs">${chapters}</ol>
<p><small>${esc(v.note)}${ok ? '畫面上有你的會員代碼，請不要錄影或轉傳。' : ''}</small></p></section>${player ? `<script>${FS_JS}</script>` : ''}`);
  let csp = res.headers.get('Content-Security-Policy').replace('frame-src ', `frame-src ${new URL(v.slides).origin} `);
  if (hash) csp = csp.replace("script-src 'none'", `script-src 'sha256-${hash}'`);
  res.headers.set('Content-Security-Policy', csp);
  return res;
}
