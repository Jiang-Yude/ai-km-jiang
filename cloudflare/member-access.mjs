// 會員區權限層（2026-12-02 立，第一階段只開預覽站）｜Cloudflare Pages Functions
// 江江：學生或合作夥伴用 Google 登入官網，「該我注意的、該我看的、推薦我的、我要做的」全部顯示出來。
// 規格與三家審稿（Gemini 4 Neon、Codex gpt-5.6-sol、Claude）：主庫 `_agent/tmp/2026-12-02 官網會員專區規劃/`。
//
// 路由：
//   GET /members/...   私密檔（HTML、圖片、PDF）一律經這裡；檔案在 R2（綁定 MEMBER_FILES），不進公開 repo
//   GET /member/my     依身分列出看得到的項目（notice／doc／recommend／todo），給之後的畫面用
//
// 身分兩種：①官網既有 Google 登入（session 上的 ak＝HMAC(ACCESS_SECRET, email)）②專屬連結 ?k=（只開連結登記的項目）
// 權限規則（全部預設拒絕）：
//   - admin（MEMBER_ADMIN_EMAILS）看全部。
//   - 項目 allow 是標籤清單，登入身分的標籤有一個對上就能看；role:<org>:manager 視為擁有該組織全部標籤。
//   - 專屬連結只看連結本身列出的項目 id；loginOnly（合約）項目連結一律進不來。
//   - 沒登記在 manifest 的路徑一律擋；不存在與沒權限都回 403，不透露存在與否。
// 預設全擋：MEMBERS_AREA_ENABLED 不是 "1"、缺 ACCESS_SECRET、缺 MEMBER_FILES、會員登入沒啟用，整區都不開，沒有「關掉就全開」的開關。

import { memberConfig, redisClient, currentUser, isAdmin, readCookie, memberDisplay } from './member.mjs';
import { landingData, aggTop, recentReaders, readerDetail } from './member-reco.mjs';

const LINK_COOKIE = '__Host-jy_link';
const LINK_MAX_TTL = 60 * 24 * 3600;
const MANIFEST_KEY = '_system/manifest.json';
const GRANTS_KEY = '_system/grants.json';   // {grants:{<ak>:{label,tags,masked,revoked}}}，本機腳本 scripts/member-access.mjs 管
const LINKS_KEY = '_system/links.json';     // {links:{<sha256(k)>:{label,items,exp,revoked}}}
const KINDS = ['notice', 'doc', 'recommend', 'todo'];
const PURPOSES = ['示範頁', 'demo', '提案', '核銷', '計畫報告', '內部成員', '公開發售', '上課', '合約'];
const TAG_RE = /^(org:[a-z0-9-]{2,40}|role:[a-z0-9-]{2,40}:[a-z0-9-]{2,40}|course:[a-z0-9-]{2,60})$/;
const PREFIX_RE = /^[a-z0-9][a-z0-9-]*(\/[a-z0-9][a-z0-9-]*)*\/$/;
const ID_RE = /^[a-z0-9][a-z0-9-]{1,60}$/;
const TYPES = {
  html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json; charset=utf-8', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg',
  webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', pdf: 'application/pdf', mp4: 'video/mp4', mp3: 'audio/mpeg',
  woff2: 'font/woff2', txt: 'text/plain; charset=utf-8',
};
// 私密 HTML 不准跑腳本、不准連線、不准送表單：就算頁面被放進惡意內容，也讀不到 /member/my 或其他人的檔案
const HTML_CSP = "default-src 'none'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: https://lh3.googleusercontent.com; media-src 'self'; script-src 'none'; connect-src 'none'; frame-src https://www.youtube.com https://www.youtube-nocookie.com; form-action 'none'; base-uri 'none'; frame-ancestors 'none'";
// 江江自己做的陪跑網站多半靠腳本切分頁（2026-12-02 搬家）：manifest 標 scripts:true 的項目才准跑同站腳本，
// 仍不准連到別的網站（connect-src 只限本站）、不准送表單、不准被嵌框；只給管理員自己登記的頁用，不給學員上傳的內容用
// 氖哥第三輪審（2026-12-02）：腳本與連線都鎖在該項目自己的資料夾，讀不到 /member/my 或別的資料夾
const scriptCsp = scope => `default-src 'none'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data:; media-src 'self'; script-src ${scope} 'unsafe-inline'; connect-src ${scope}; frame-src https://www.youtube.com https://www.youtube-nocookie.com; form-action 'none'; base-uri 'none'; frame-ancestors 'none'`;
// 會員專區「暱稱與頭像」頁（2026-12-05 江江選 A）：會員區唯一能跑 JS 的頁，只載入站內 /member-comments.js，只連站內 API
const PROFILE_CSP = "default-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://lh3.googleusercontent.com; script-src 'self'; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'";
const FILE_CSP = "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox";

const enc = new TextEncoder();
const b64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const sha256 = async s => b64url(await crypto.subtle.digest('SHA-256', enc.encode(String(s))));
const randomId = (n = 32) => b64url(crypto.getRandomValues(new Uint8Array(n)));

export function secureHeaders(extra = {}) {
  return { 'Cache-Control': 'private, no-store', Vary: 'Cookie', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff', 'Cross-Origin-Resource-Policy': 'same-origin', ...extra };
}
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: secureHeaders({ 'Content-Type': 'application/json; charset=utf-8' }) });
const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
// 2026-12-04 江江：會員專區登入後也要有官網導覽列，不然回不去官網。
// 會員頁不准跑 JS（CSP script-src 'none'），沒有漢堡選單；手機版改成可左右滑的一排。
const SITE_NAV = `<nav class="top"><div class="wrap"><a class="brand" href="/"><img src="/images/footer-signature.webp" alt="江江教練 | 江昱德" width="400" height="79"></a><ul>
<li><a href="/">首頁</a></li><li><a href="/offers.html">付費服務</a></li><li><a href="/social-marketing.html">社群行銷</a></li><li><a href="/courses.html">各式講座</a></li><li><a href="/articles.html">教學文章</a></li><li><a href="/knowledge-architecture.html">知識架構</a></li><li><a href="/skills.html">小工具</a></li><li><a href="/members/" class="active">會員專區</a></li></ul></div></nav>`;
const NAV_CSS = `nav.top{position:sticky;top:0;z-index:100;background:rgba(254,252,248,.94);border-bottom:1px solid #e8e1d6}nav.top .wrap{max-width:1200px;margin:0 auto;padding:12px 20px;display:flex;align-items:center;gap:24px}nav.top .brand img{height:34px;width:auto;display:block}nav.top ul{list-style:none;margin:0 0 0 auto;padding:0;display:flex;gap:22px;overflow-x:auto;white-space:nowrap}nav.top li{margin:0}nav.top ul a{color:#6a635a;text-decoration:none;font-size:16px}nav.top ul a:hover{color:#1a1612}nav.top ul a.active{color:#e85a4f;font-weight:700}@media(max-width:760px){nav.top .wrap{flex-direction:column;align-items:flex-start;gap:8px;padding:10px 16px}nav.top ul{margin:0;width:100%;gap:18px;padding-bottom:4px}}`;
function page(title, body, status = 200, extra = {}) {
  const html = `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><meta name="color-scheme" content="light"><title>${esc(title)}</title><style>body{margin:0;background:#fefcf8;color:#1a1612;font:18px/1.7 -apple-system,"PingFang TC","Noto Sans TC",sans-serif}main{max-width:760px;margin:0 auto;padding:40px 20px}h1{font-size:30px;line-height:1.2}h2{font-size:21px;margin-top:28px}a{color:#5689b8}.btn{display:inline-block;background:#e85a4f;color:#fff;padding:10px 18px;border-radius:12px;text-decoration:none}li{margin:6px 0}.gbtn{display:inline-flex;align-items:center;gap:12px;background:#fff;color:#1f1f1f;border:1px solid #747775;border-radius:999px;padding:10px 22px;font-weight:600;text-decoration:none;box-shadow:0 1px 2px rgba(0,0,0,.08)}.gbtn:hover{background:#f8f9fa}small{color:#6a635a}${NAV_CSS}</style></head><body>${SITE_NAV}<main>${body}</main></body></html>`;
  return new Response(html, { status, headers: secureHeaders({ 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': HTML_CSP, ...extra }) });
}
const denied = () => page('沒有權限', '<h1>這頁你目前沒有權限看</h1><p>如果你覺得應該看得到，請直接聯絡江江。</p><p><a href="/members/">回會員專區</a></p>', 403);
// 2026-12-02 江江：登入頁要講為什麼要登入、登入有什麼好處（之後還會有電子報）
const GOOGLE_G = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
const LOGIN_WHY = `<h2>登入之後可以做什麼</h2><ul>
<li><b>幫你挑文章</b>：在文章底下按讚、收藏，或選「太難／剛好／太簡單」，這裡就會照你的喜好和程度推薦下一篇。</li>
<li><b>我的收藏</b>：收藏過的文章集中在這裡，不用再翻找。</li>
<li><b>留言和提問</b>：每篇文章底下都能留言，可以自己取暱稱、換頭像。</li>
<li><b>學員和合作夥伴</b>：上過江江的課或一起做專案的人，登入後會依開通的權限看到自己的課程資料和專案項目。</li>
<li><b>電子報</b>：之後會開電子報。</li>
</ul>
<h2>登入前你可能想知道</h2><ul>
<li>用 Google 帳號就能登入，不用另外註冊或設密碼。</li>
<li>不會公開你的 email。你按的讚、收藏、難度只有你自己看得到，江江只看得到每篇文章被按了幾次。</li>
<li>想刪掉讚、收藏、難度和看過的紀錄，在文章底下按「清除我的紀錄」就全部清掉（留言不會被刪）。詳細寫在<a href="/privacy/">隱私說明</a>。</li>
</ul>`;
const loginPage = ret => page('會員登入', `<h1>會員專區</h1><p>登入後，你在文章底下按的讚、收藏和難度，會變成幫你挑下一篇的依據；學員和合作夥伴也能依開通的權限，在這裡看到自己的資料。</p><p><a class="gbtn" href="/member/login?return=${encodeURIComponent(ret)}">${GOOGLE_G}用 Google 登入</a></p>${LOGIN_WHY}<p><small>拿到專屬連結的人，直接點連結就能進來，不用登入。</small></p>`, 401);

export function areaConfig(env, host) {
  const base = memberConfig(env, host);
  const secret = String(env.ACCESS_SECRET || '');
  const files = env.MEMBER_FILES;
  const enabled = base.enabled && env.MEMBERS_AREA_ENABLED === '1' && secret.length >= 32 && !!files && typeof files.get === 'function';
  return { ...base, enabled, files };
}

// manifest 載入時就驗證：任何一筆格式不對就丟掉那一筆（預設拒絕），不猜
export function validateManifest(raw) {
  const out = [], errors = [], seen = new Set();
  const items = raw && Array.isArray(raw.items) ? raw.items : [];
  for (const it of items) {
    const bad = m => errors.push(`${it && it.id || '?'}：${m}`);
    if (!it || !ID_RE.test(it.id || '')) { bad('id 格式錯'); continue; }
    if (seen.has(it.id)) { bad('id 重複'); continue; }
    if (!KINDS.includes(it.kind)) { bad('kind 不在 notice/doc/recommend/todo'); continue; }
    if (!Array.isArray(it.allow) || !it.allow.length || !it.allow.every(t => TAG_RE.test(t))) { bad('allow 要至少一個合法標籤'); continue; }
    const hasPrefix = typeof it.prefix === 'string', hasHref = typeof it.href === 'string';
    if (hasPrefix === hasHref) { bad('prefix 與 href 只能二選一'); continue; }
    if (hasPrefix && !PREFIX_RE.test(it.prefix)) { bad('prefix 要小寫英數、以 / 結尾'); continue; }
    if (hasHref && !/^\/[A-Za-z0-9/_.-]*$/.test(it.href)) { bad('href 只能是站內路徑'); continue; }
    if (hasHref && it.href.startsWith('/members/')) { bad('站內私密檔要用 prefix'); continue; }
    const purpose = Array.isArray(it.purpose) ? it.purpose.filter(p => PURPOSES.includes(p)) : [];
    seen.add(it.id);
    out.push({ id: it.id, kind: it.kind, title: String(it.title || it.id).slice(0, 120), allow: [...it.allow],
      prefix: hasPrefix ? it.prefix : null, href: hasHref ? it.href : null, purpose, status: String(it.status || '').slice(0, 40),
      loginOnly: it.loginOnly === true, scripts: it.scripts === true });
  }
  return { items: out, errors };
}

async function loadJson(files, key) {
  const obj = await files.get(key);
  return obj ? JSON.parse(await obj.text()) : null;
}
async function loadManifest(files) {
  const raw = await loadJson(files, MANIFEST_KEY);
  return raw ? validateManifest(raw).items : [];
}
const own = (o, k) => o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null;
async function findGrant(files, ak) { return own((await loadJson(files, GRANTS_KEY) || {}).grants, ak); }
async function findLink(files, hash) { return own((await loadJson(files, LINKS_KEY) || {}).links, hash); }

// 標籤展開：role:<org>:manager 等於擁有該組織所有標籤
export function tagMatches(userTags, allow) {
  const managers = userTags.filter(t => /^role:[a-z0-9-]+:manager$/.test(t)).map(t => t.split(':')[1]);
  return allow.some(a => userTags.includes(a) || managers.some(o => a === 'org:' + o || a.startsWith('role:' + o + ':')));
}

export function canSee(item, id) {
  if (id.admin) return true;
  if (id.tags.length && tagMatches(id.tags, item.allow)) return true;
  if (!item.loginOnly && id.link && id.link.items.includes(item.id)) return true;
  return false;
}

export async function resolveIdentity(request, redis, cfg, now) {
  const files = cfg.files;
  const id = { user: null, admin: false, tags: [], label: '', masked: '', link: null };
  const u = await currentUser(request, redis);
  if (u) {
    id.user = u;
    id.admin = await isAdmin(u, cfg);
    if (u.ak) {
      const g = await findGrant(files, u.ak);
      if (g) {
        if (!g.revoked && Array.isArray(g.tags)) { id.tags = g.tags.filter(t => TAG_RE.test(t)); id.label = String(g.label || ''); id.masked = String(g.masked || ''); }
      }
    }
  }
  const lsid = readCookie(request, LINK_COOKIE);
  if (/^[A-Za-z0-9_-]{43}$/.test(lsid)) {
    const [lh] = await redis(['GET', 'access:lsess:' + lsid]);
    if (lh) {
      const l = await findLink(files, lh);
      if (l) {
        if (!l.revoked && Number(l.exp) > now && Array.isArray(l.items)) id.link = { items: l.items.filter(x => ID_RE.test(x)), label: String(l.label || '') };
      }
    }
  }
  return id;
}
const hasIdentity = id => id.admin || id.tags.length > 0 || !!id.link;

// 路徑只收安全字元；任何編碼過的點、斜線、反斜線、雙斜線、底線或點開頭的段落都擋
export function parseMemberPath(pathname) {
  if (!pathname.startsWith('/members/') && pathname !== '/members') return null;
  if (/%(2e|2f|5c|00)/i.test(pathname) || pathname.includes('//') || pathname.includes('\\') || /[\u0000-\u001f\u007f]/.test(pathname)) return { bad: true };
  if (pathname === '/members' || pathname === '/members/') return { rel: '' };
  // 舊陪跑站有中文檔名（2026-12-02）：逐段解碼後檢查，不准斜線、反斜線、控制字元、點或底線開頭
  let segs;
  try { segs = pathname.slice('/members/'.length).split('/').map(s => decodeURIComponent(s)); } catch { return { bad: true }; }
  const okSeg = s => s.length > 0 && s.length <= 200 && !/[\/\\\u0000-\u001f\u007f]/.test(s) && !/^[._]/.test(s) && !/^\s|\s$/.test(s);
  const last = segs[segs.length - 1];
  for (const s of segs.slice(0, -1)) if (!okSeg(s)) return { bad: true };
  if (last !== '' && !okSeg(last)) return { bad: true };
  return { rel: segs.join('/') };
}

export function findItem(items, rel) {
  let best = null;
  for (const it of items) if (it.prefix && rel.startsWith(it.prefix) && (!best || it.prefix.length > best.prefix.length)) best = it;
  return best;
}

function listFor(items, id) {
  const out = { notice: [], doc: [], recommend: [], todo: [] };
  for (const it of items) {
    if (!canSee(it, id)) continue;
    out[it.kind].push({ id: it.id, title: it.title, href: it.prefix ? '/members/' + it.prefix : it.href, purpose: it.purpose, status: it.status });
  }
  return out;
}
const who = id => ({ label: id.label || (id.user ? id.user.name : '') || (id.link ? id.link.label : ''), masked: id.masked, admin: id.admin, viaLink: !id.tags.length && !id.admin && !!id.link });

// 會員專區「我的資料」：暱稱與頭像（2026-11-04 留言區做的那套，這裡只顯示；頁面不跑 JS，編輯在文章底下留言區）
const AV_CSS = 'display:inline-flex;align-items:center;justify-content:center;width:56px;height:56px;border-radius:50%;background:#f3ece2;font-size:28px;overflow:hidden;vertical-align:middle;margin-right:12px';
function profileHtml(u) {
  const d = memberDisplay(u) || { name: '讀者', picture: '', emoji: '' };
  const face = d.picture ? `<img src="${esc(d.picture)}" alt="" width="56" height="56" style="${AV_CSS};object-fit:cover" referrerpolicy="no-referrer">`
    : `<span style="${AV_CSS}" aria-hidden="true">${esc(d.emoji || [...String(d.name || '讀')][0])}</span>`;
  return `<h2>我的資料</h2><p>${face}<b>${esc(d.name)}</b>${u.nick ? '' : ' <small>（還沒取暱稱，先用 Google 名稱）</small>'}</p>`
    + '<p><a class="btn" href="/members/profile/">改暱稱與頭像</a> <small>你留言時大家看到的樣子，不會顯示 email。</small></p>';
}
// 會員專區「我的課程」：買過的、還沒買的都列；課程功能沒開就整段不出現
function coursesHtml(o) {
  if (!o) return '';
  const owned = o.owned.length
    ? `<ul>${o.owned.map(c => `<li>✅ ${esc(c.title)}${c.minutes ? ` <small>${c.minutes} 分鐘</small>` : ''}${c.playable ? '' : ' <small>影片準備中</small>'}</li>`).join('')}</ul>`
    : '<p><small>還沒有買過的課。</small></p>';
  const not = o.notOwned.length
    ? `<h3>還沒買的</h3><ul>${o.notOwned.map(c => `<li>${esc(c.title)}${c.offers.length ? ` <small>${c.offers.map(f => `${esc(f.title)} NT$${f.price}`).join('、')}</small>` : ' <small>尚未開賣</small>'}</li>`).join('')}</ul>`
    : '';
  return `<h2>我的課程</h2><h3>買過的</h3>${owned}${not}`;
}

export async function handleMy(context, deps = {}) {
  const { request, env } = context;
  const fetchImpl = deps.fetch || fetch;
  const now = deps.now ? deps.now() : Date.now();
  const url = new URL(request.url);
  const cfg = areaConfig(env, url.hostname);
  if (!cfg.enabled) return json({ error: '會員專區尚未開放' }, 503);
  if (request.method !== 'GET') return json({ error: 'method not allowed' }, 405);
  try {
    const redis = redisClient(cfg, fetchImpl);
    const id = await resolveIdentity(request, redis, cfg, now);
    // 線上課（2026-12-05）：買過課的一般會員也能拿到自己的課程清單；不改私密項目的權限判斷
    const courses = id.user && deps.myCourses ? await deps.myCourses(env, id.user).catch(() => null) : null;
    if (!hasIdentity(id) && !(courses && courses.length)) return json({ error: '請先登入', login: '/member/login?return=/members/' }, 401);
    const items = hasIdentity(id) ? listFor(await loadManifest(cfg.files), id) : { notice: [], doc: [], recommend: [], todo: [] };
    return json({ who: who(id), items, ...(courses ? { courses } : {}) });
  } catch {
    return json({ error: 'service temporarily unavailable' }, 503);
  }
}

// 閱讀紀錄區塊（2026-12-05）：會員自己的首頁與江江看某位讀者共用
const fmtDay = t => { try { return new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(t)); } catch { return ''; } };
const listBlock = (title, list, total) => `<h4>${title}${total != null ? ` <small>${total} 篇</small>` : ''}</h4>`
  + (list && list.length ? `<ul>${list.map(a => `<li><a href="${esc(a.page)}">${esc(a.title)}</a>${a.t ? ` <small>${esc(fmtDay(a.t))}</small>` : ''}</li>`).join('')}</ul>` : '<p><small>還沒有。</small></p>');
function readingHtml(r, admin = false) {
  const half = r.half.length ? `<ul>${r.half.map(a => `<li><a href="${esc(a.page)}">${esc(a.title)}</a> <small>讀到 ${a.pos}%</small></li>`).join('')}</ul>` : '<p><small>沒有讀到一半的文章。</small></p>';
  const done = r.done.length ? `<ul>${r.done.map(a => `<li><a href="${esc(a.page)}">${esc(a.title)}</a> <small>${a.m ? '自己勾讀完' : '系統判定讀完'}${admin && a.m && a.a ? '＋系統判定' : ''}</small></li>`).join('')}</ul>` : '<p><small>還沒有讀完的文章。讀到文末會自動記，也可以自己勾「我讀完了」。</small></p>';
  return `<h2>${admin ? '讀到一半' : '繼續閱讀'}</h2>${half}`
    + listBlock('上次看過', r.lastSeen)
    + `<h2>讀完 <small>${r.doneCount} 篇</small></h2>${done}`
    + listBlock('按讚過', r.liked, r.likedCount);
}

export async function handleMembers(context, deps = {}) {
  const { request, env } = context;
  const fetchImpl = deps.fetch || fetch;
  const now = deps.now ? deps.now() : Date.now();
  const url = new URL(request.url);
  const cfg = areaConfig(env, url.hostname);
  if (!cfg.enabled) return page('會員專區尚未開放', '<h1>會員專區尚未開放</h1><p><a href="/">回首頁</a></p>', 503);
  if (!['GET', 'HEAD'].includes(request.method)) return new Response('method not allowed', { status: 405, headers: secureHeaders({ Allow: 'GET, HEAD' }) });
  const parsed = parseMemberPath(url.pathname);
  if (!parsed || parsed.bad) return denied();
  try {
    const redis = redisClient(cfg, fetchImpl);
    // 專屬連結：驗過就換成 cookie，轉址到同一路徑洗掉 k；驗不過也洗掉 k，不給提示
    const k = url.searchParams.get('k');
    if (k !== null) {
      const clean = url.pathname;
      const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
      const rlKey = 'access:rl:' + (await sha256(ip)).slice(0, 16) + ':' + Math.floor(now / 600000);
      const [cnt] = await redis(['INCR', rlKey], ['EXPIRE', rlKey, 700]);
      if (Number(cnt) > 30) return page('稍後再試', '<h1>嘗試太多次，請稍後再試</h1>', 429);
      if (/^[A-Za-z0-9_-]{43}$/.test(k)) {
        const lh = await sha256(k);
        const l = await findLink(cfg.files, lh);
        if (l && !l.revoked && Number(l.exp) > now) {
          const ttl = Math.max(60, Math.min(LINK_MAX_TTL, Math.floor((Number(l.exp) - now) / 1000)));
          const lsid = randomId(32);
          await redis(['SET', 'access:lsess:' + lsid, lh, 'EX', ttl]);
          return new Response(null, { status: 302, headers: secureHeaders({ Location: clean, 'Set-Cookie': `${LINK_COOKIE}=${lsid}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${ttl}` }) });
        }
      }
      return new Response(null, { status: 302, headers: secureHeaders({ Location: clean }) });
    }
    const id = await resolveIdentity(request, redis, cfg, now);
    if (parsed.rel === 'profile' || parsed.rel === 'profile/') {
      if (parsed.rel === 'profile') return new Response(null, { status: 301, headers: secureHeaders({ Location: '/members/profile/' }) });
      if (!id.user) return loginPage('/members/profile/');
      return page('暱稱與頭像', '<h1>我的資料</h1><div id="jy-profile"><p><small>載入中…</small></p></div><p><a href="/members/">回會員專區</a></p><script src="/member-comments.js" defer></script>',
        200, { 'Content-Security-Policy': PROFILE_CSP });
    }
    const items = await loadManifest(cfg.files);
    if (parsed.rel === '') {
      // 文章推薦（2026-12-02）：只影響首頁顯示；hasIdentity／canSee 不動，一般登入讀者看不到任何私密項目
      const reco = id.user ? await landingData(redis, env, url.origin, id.user.sub, now).catch(() => null) : null;
      const recoHtml = !id.user
        ? (id.link ? '<h2>推薦你看的文章</h2><p><small>用 Google 登入，就會依你按的讚、收藏、難度推薦文章。</small></p><p><a class="gbtn" href="/member/login?return=%2Fmembers%2F">${GOOGLE_G}用 Google 登入</a></p>' : '')
        : !reco ? ''
        : `<h2>推薦你看的文章</h2><ul>${reco.recs.map(a => `<li><a href="${esc(a.page)}">${esc(a.title)}</a> <small>${esc(a.reason)}</small></li>`).join('')}</ul>`
          + `<h2>我的收藏</h2>${reco.saved.length ? `<ul>${reco.saved.map(a => `<li><a href="${esc(a.page)}">${esc(a.title)}</a></li>`).join('')}</ul>` : '<p><small>還沒有收藏。在文章底下按「⭐ 收藏」就會出現在這裡。</small></p>'}`
          + readingHtml(reco)
          + '<p><small>登入後會記錄你看過、讀到哪、讀完的文章，和你按的讚、收藏、難度；只有你和江江看得到，用來幫你挑文章。想清掉紀錄，到任何一篇文章底下按「清除我的紀錄」。</small></p>';
      // 我的資料＋我的課程（2026-12-05）：暱稱、頭像沿用留言區那套；課程列出買過的與還沒買的
      const overview = id.user && deps.courseOverview ? await deps.courseOverview(env, id.user).catch(() => null) : null;
      const mineHtml = id.user ? profileHtml(id.user) + coursesHtml(overview) : '';
      if (!hasIdentity(id)) {
        if (id.user) return page('會員專區', `<h1>會員專區</h1>${mineHtml}${recoHtml}`);
        return loginPage('/members/');
      }
      const names = { notice: '該你注意的', doc: '該你看的', recommend: '推薦你看的', todo: '你要做的' };
      const render = list => Object.entries(list).filter(([, v]) => v.length).map(([k2, v]) => `<h3>${names[k2]}</h3><ul>${v.map(x =>
        `<li><a href="${esc(x.href)}">${esc(x.title)}</a>${x.status ? ` <small>${esc(x.status)}</small>` : ''}${x.purpose.length ? ` <small>可拿去：${esc(x.purpose.join('、'))}</small>` : ''}</li>`).join('')}</ul>`).join('') || '<p>目前沒有項目。</p>';
      const w = who(id);
      if (!id.admin) return page('會員專區', `<h1>會員專區</h1><p>${esc(w.label || '你好')}${w.masked ? ` <small>${esc(w.masked)}</small>` : ''}</p>${mineHtml}${render(listFor(items, id))}${recoHtml}`);
      // 管理員（江江 2026-12-02）：三大區＝①學員看到的樣子 ②工作夥伴看到的樣子 ③江江後台；?as=標籤 只給管理員用，模擬那個標籤的人看到的清單
      const tagsIn = prefix => [...new Set(items.flatMap(i => i.allow).filter(t => t.startsWith(prefix)))].sort();
      const as = url.searchParams.get('as') || '';
      const sim = TAG_RE.test(as) ? as : '';
      const simList = sim ? render(listFor(items, { admin: false, tags: [sim], link: null })) : '';
      const pick = (prefix, label) => {
        const tags = tagsIn(prefix);
        if (!tags.length) return `<p><small>還沒有登記${label}。</small></p>`;
        return `<p>${tags.map(tg => `<a class="btn" style="margin:0 6px 6px 0" href="/members/?as=${encodeURIComponent(tg)}">${esc(tg.split(':').slice(1).join(':'))}</a>`).join('')}</p>`
          + (sim && sim.startsWith(prefix) ? `<div style="border:2px dashed #a08144;border-radius:14px;padding:4px 16px;margin-top:8px"><p><small>模擬畫面：「${esc(sim)}」的人登入後看到的</small></p>${simList}</div>` : '');
      };
      const agg = await aggTop(redis, env, url.origin, now).catch(() => null);
      // 讀者閱讀紀錄（2026-12-05 江江：「我能不能记录某个人他读过哪些文章」）：最近的讀者，點進去看那個人讀過、讚過、收藏過什麼
      const rq = url.searchParams.get('reader') || '';
      const readers = await recentReaders(redis).catch(() => null);
      const detail = /^[A-Za-z0-9_-]{1,64}$/.test(rq) ? await readerDetail(redis, env, url.origin, rq, now).catch(() => null) : null;
      const readersHtml = !readers ? '' : '<h3 id="readers">讀者閱讀紀錄</h3><p><small>最近有動作的讀者，點名字看他讀過、讚過、收藏過哪些文章。只有你看得到。</small></p>'
        + (readers.length ? `<ol>${readers.map(r => `<li><a href="/members/?reader=${encodeURIComponent(r.sub)}#readers">${esc(r.name)}</a> <small>${esc(fmtDay(r.t))}・閱讀紀錄 ${r.reads} 篇</small></li>`).join('')}</ol>` : '<p><small>還沒有。</small></p>')
        + (detail ? `<div style="border:2px dashed #a08144;border-radius:14px;padding:4px 16px;margin-top:8px"><p><b>${esc(detail.name)}</b> 的紀錄</p>${readingHtml(detail, true)}${listBlock('收藏過', detail.savedAll, detail.savedCount)}${listBlock('分享過', detail.shared)}</div>` : '');
      const aggNames = { done: '最多人讀完', like: '最多讚', save: '最多收藏', share: '最多分享', hard: '最多人說太難', easy: '最多人說太簡單' };
      const aggHtml = !agg ? '' : '<h3>讀者回饋</h3><p><small>只有次數，不顯示是誰。</small></p>' + Object.entries(aggNames).map(([k2, label]) =>
        `<h4>${label}</h4>${agg[k2].length ? `<ol>${agg[k2].map(a => `<li><a href="${esc(a.page)}">${esc(a.title)}</a> <small>${a.count}</small></li>`).join('')}</ol>` : '<p><small>還沒有。</small></p>'}`).join('');
      return page('會員專區（管理員）', `<h1>會員專區</h1><p>${esc(w.label || '江江')} <small>最高權限</small></p>
<h2>1. 學員看到的樣子</h2><p><small>選一堂課，看那堂課的學員登入後看到什麼，可以直接示範。</small></p>${pick('course:', '課程')}
<h2>2. 工作夥伴看到的樣子</h2><p><small>選一個夥伴，看他登入後看到什麼。</small></p>${pick('org:', '夥伴')}
<h2>3. 江江後台</h2><p><a class="btn" href="/stats.html">流量數據：大家最近看哪些頁、大家問咪卡什麼</a> <small>（照舊要輸入儀表板密碼）</small></p>${aggHtml}${readersHtml}
<h3>會員區全部項目</h3>${render(listFor(items, id))}
${mineHtml}
<h2>你自己的推薦（試用）</h2>${recoHtml}`);
    }
    if (!hasIdentity(id)) {
      const isHtml = parsed.rel.endsWith('/') || parsed.rel.endsWith('.html');
      return isHtml ? loginPage(url.pathname) : new Response('login required', { status: 401, headers: secureHeaders({ 'Content-Type': 'text/plain; charset=utf-8' }) });
    }
    let rel = parsed.rel;
    const last = rel.split('/').pop();
    // 舊站（Vercel cleanUrls）常寫 /day1 不帶 .html：有 day1.html 就直接給，否則補斜線當資料夾
    if (last && !last.includes('.')) {
      const htmlItem = findItem(items, rel + '.html');
      if (htmlItem && canSee(htmlItem, id) && await cfg.files.head?.('members/' + rel + '.html')) rel += '.html';
      else return new Response(null, { status: 302, headers: secureHeaders({ Location: url.pathname + '/' }) });
    }
    if (rel.endsWith('/')) rel += 'index.html';
    const item = findItem(items, rel);
    if (!item || !canSee(item, id)) return denied();
    const ext = (rel.split('.').pop() || '').toLowerCase();
    const type = TYPES[ext];
    if (!type || (ext === 'js' && !item.scripts)) return denied();
    const obj = await cfg.files.get('members/' + rel);
    if (!obj) return denied();
    // HTML 用嚴格 CSP；SVG 可能夾腳本，加 sandbox；PDF 交給瀏覽器內建閱讀器（加 CSP 會讓閱讀器打不開）
    const headers = secureHeaders({ 'Content-Type': type });
    if (ext === 'html') headers['Content-Security-Policy'] = item.scripts ? scriptCsp(url.origin + '/members/' + item.prefix.split('/').map(encodeURIComponent).join('/')) : HTML_CSP;
    else if (ext === 'svg') headers['Content-Security-Policy'] = FILE_CSP;
    if (ext === 'pdf') headers['Content-Disposition'] = 'inline';
    return new Response(request.method === 'HEAD' ? null : obj.body, { status: 200, headers });
  } catch {
    return page('暫時無法使用', '<h1>會員專區暫時無法使用</h1><p>請稍後再試。</p>', 503);
  }
}
