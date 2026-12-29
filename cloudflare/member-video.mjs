// 會員專屬影片（2026-12-28 江江：「到底如何确保就是只有登录我的官网才可以看」）
// 網址 /members/videos/<slug>/（播放頁）與 /members/videos/<slug>/p1.mp4（分段影片，支援 Range）
//   - 影片只在私有 R2：members/videos/<slug>/，不進公開 repo、沒有公開網址
//   - 每個請求（含拖拉進度的每一段）都重新檢查身分；只認登入會員身上的標籤與管理員，不認專屬連結
//   - 畫面疊「會員名稱＋短代碼」：代碼由 Google sub 算出，不放 email；不另存觀看紀錄（隱私說明承諾可全部清除）
//   - 擋不住會員自己下載、螢幕錄影、共用帳號
import { LINE_LINK, areaConfig, resolveIdentity, secureHeaders, sha256, page, gBtn } from './member-access.mjs';
import { redisClient } from './member.mjs';
import { serveR2 } from './gated-course.mjs';

const PAID = ['role:member:p3000'];
export const VIDEOS = {
  'muse-1227': {
    title: 'Muse AI 可以用嗎？先想清楚，你拿什麼去換', meta: '2026/12/27（日）免費線上講座｜主講：江昱德｜江江教練', allow: PAID,
    parts: [
      ['分清楚', '內容、個資、隱私、互動軌跡，四件事分開看'],
      ['操作權限與設定', '哪些服務可以連、哪些不要連，資料設定在哪裡關'],
      ['用起來', '做教學影片、做工作站與看板、讓兩邊的 AI 直接談'],
      ['示範與問答', '副聊天室、老鳥帶菜鳥、讓 AI 操作電腦、從別的 AI 搬過來'],
    ],
    note: '有幾段畫面有私人內容，已經遮住，聲音照常播放。', slides: 'https://muse-ai-1227-bptt3d.pages.dev/',
  },
};
const PREFIX = '/members/videos/';
const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
// 全螢幕要把外框一起放大，浮水印才會跟著；iPhone 不支援外框全螢幕，按鈕就不出現
const FS_JS = "(()=>{const b=document.getElementById('fs'),w=document.getElementById('vw');if(!w||!w.requestFullscreen)return;b.hidden=false;b.onclick=()=>document.fullscreenElement?document.exitFullscreen():w.requestFullscreen().catch(()=>{})})()";
const CSS = `.vw{position:relative;aspect-ratio:16/9;background:#1a1612;border-radius:16px;overflow:hidden}.vw:fullscreen{border-radius:0;aspect-ratio:auto}.vw video{width:100%;height:100%;display:block}.wm{position:absolute;pointer-events:none;color:rgba(255,255,255,.42);text-shadow:0 0 3px rgba(0,0,0,.7);font-size:clamp(12px,1.6vw,18px);white-space:nowrap;animation:wm 48s steps(1) infinite}@keyframes wm{0%{left:4%;top:8%}25%{left:58%;top:14%}50%{left:30%;top:46%}75%{left:8%;top:72%}}.parts{list-style:none;padding:0;margin:18px 0 0;display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr))}.parts a{display:block;height:100%;box-sizing:border-box;background:#fff;border:1px solid #e8dfc9;border-radius:14px;padding:12px 16px;color:#1a1612;text-decoration:none}.parts a[aria-current]{border:2px solid #e85a4f}.parts small{display:block}.vbtn{font:inherit;font-size:16px;margin-top:10px;padding:8px 18px;border-radius:99px;border:1px solid #a08144;background:#fff;color:#1a1612;cursor:pointer}`;

export async function handleVideo(context, deps = {}) {
  const { request, env } = context;
  const url = new URL(request.url);
  const plain = (body, status, extra = {}) => new Response(body, { status, headers: secureHeaders({ 'Content-Type': 'text/plain; charset=utf-8', ...extra }) });
  if (!['GET', 'HEAD'].includes(request.method)) return plain('method not allowed', 405, { Allow: 'GET, HEAD' });
  const m = /^([a-z0-9-]{1,60})(\/(?:p([1-9])\.mp4)?)?$/.exec(url.pathname.startsWith(PREFIX) ? url.pathname.slice(PREFIX.length) : '');
  const v = m && Object.prototype.hasOwnProperty.call(VIDEOS, m[1]) ? VIDEOS[m[1]] : null;
  if (!v || (m[3] && Number(m[3]) > v.parts.length)) return plain('not found', 404);
  const home = PREFIX + m[1] + '/';
  // 補斜線、LINE 外開、登入回來都留住第幾段
  const q = Number(url.searchParams.get('p')), n = Number.isInteger(q) && q >= 1 && q <= v.parts.length ? q : 1;
  const self = home + (n > 1 ? '?p=' + n : '');
  if (!m[2]) return new Response(null, { status: 302, headers: secureHeaders({ Location: self }) });
  const file = m[3] ? `p${m[3]}.mp4` : '';
  const cfg = areaConfig(env, url.hostname);
  if (!cfg.enabled) return plain('會員專區暫停中', 503);
  let id;
  try { id = await resolveIdentity(request, redisClient(cfg, deps.fetch || fetch), cfg, deps.now ? deps.now() : Date.now()); }
  catch { return plain('暫時無法確認會員身分，請稍後再試', 503); }
  // Google 不准在 LINE 內建瀏覽器登入：沒登入就轉成外部瀏覽器開（LINE 認 openExternalBrowser=1），轉過還在 LINE 就顯示說明
  const inLine = /\bLine\//i.test(request.headers.get('User-Agent') || '');
  if (!id.user && !file && inLine && !url.searchParams.has('openExternalBrowser')) return new Response(null, { status: 302, headers: secureHeaders({ Location: self + (n > 1 ? '&' : '?') + 'openExternalBrowser=1' }) });
  const ok = !!id.user && (id.admin || id.tags.some(tg => v.allow.includes(tg)));
  if (!ok) {
    if (file) return plain('forbidden', id.user ? 403 : 401);
    return id.user
      ? page(v.title, `<h1>${esc(v.title)}</h1><p>這是付費會員的專屬影片，你目前的帳號還看不到。</p><p>已經是付費會員，可能是用了另一個 Google 帳號登入。還是看不到，就${LINE_LINK}，附上你登入用的 Email。</p><p><a href="/members/">看看會員制度</a></p>`, 403)
      : page(v.title, `<h1>${esc(v.title)}</h1><p>這是付費會員的專屬影片，請先登入。</p>${inLine ? '<p><b>你現在是用 LINE 開的，這裡不能登入 Google。</b>點右上角或右下角的選單，選「用預設瀏覽器開啟」，再登入。</p>' : `<p>${gBtn(self)}</p>`}<p><a href="/members/">看看會員制度</a></p>`, 401);
  }
  if (file) {
    try { return (await serveR2(cfg.files, `members/videos/${m[1]}/${file}`, request)) || plain('not found', 404); }
    catch { return plain('影片暫時讀不到，請稍後再試', 503); }
  }
  const code = (await sha256('jy-video-wm:' + id.user.sub)).replace(/[^A-Za-z0-9]/g, '').slice(0, 6);
  const who = `${Array.from(String(id.user.nick || id.user.name || '會員')).slice(0, 20).join('')} ${code}`;
  const parts = v.parts.map(([t, d], i) => `<li><a href="?p=${i + 1}"${i + 1 === n ? ' aria-current="true"' : ''}><b>${i + 1}. ${esc(t)}</b><small>${esc(d)}</small></a></li>`).join('');
  const hash = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(FS_JS)))));
  const res = page(v.title, `<style>${CSS}</style><p><a href="/members/">← 回會員專區</a></p><h1>${esc(v.title)}</h1><p><small>${esc(v.meta)}</small></p>
<div class="vw" id="vw"><video controls playsinline preload="metadata" controlsList="nodownload nofullscreen" disablePictureInPicture src="p${n}.mp4"></video><span class="wm" aria-hidden="true">${esc(who)}</span></div>
<button class="vbtn" id="fs" type="button" hidden>全螢幕</button>
<ul class="parts">${parts}</ul>
<p>${esc(v.note)}</p><p><a class="btn" href="${esc(v.slides)}" target="_blank" rel="noopener">打開簡報與課後資料</a></p>
<p><small>影片只給付費會員看，畫面上有你的會員代碼，請不要錄影或轉傳。</small></p><script>${FS_JS}</script>`);
  res.headers.set('Content-Security-Policy', res.headers.get('Content-Security-Policy').replace("script-src 'none'", `script-src 'sha256-${hash}'`));
  return res;
}
