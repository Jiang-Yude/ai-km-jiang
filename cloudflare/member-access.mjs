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

import { DEMOS, DEMO_SITES, DEMO_CSS } from './member-demo.mjs';
import { memberConfig, redisClient, currentUser, isAdmin, readCookie, memberDisplay, claimNick, checkNick } from './member.mjs';
import { paidMember, hasSubscription, subConfig, PLAN } from './subscription.mjs';
import { landingData, aggTop, recentReaders, readerDetail } from './member-reco.mjs';

const LINK_COOKIE = '__Host-jy_link';
const LINK_MAX_TTL = 60 * 24 * 3600;
const MANIFEST_KEY = '_system/manifest.json';
const GRANTS_KEY = '_system/grants.json';   // {grants:{<ak>:{label,tags,masked,revoked}}}，本機腳本 scripts/member-access.mjs 管
const LINKS_KEY = '_system/links.json';     // {links:{<sha256(k)>:{label,items,exp,revoked}}}
// 通關密語（2026-12-08 江江：實體課學員掃 QR 或輸入密語，登入後自動加入那一批的標籤）
// {codes:{<slug>:{code,label,tags,until,days,revoked}}}，本機腳本 `member-access.mjs passcode` 管
// 輸入的密語比對前去掉空白、標點、全半形與大小寫差異；密語本身不是秘密，只用來分批，真正的權限仍是標籤
const PASSCODES_KEY = '_system/passcodes.json';
// 舊學員購課紀錄（2026-12-19 江江：「只要他們用那個 email 進來，是不是就可以直接自動登錄好？」「這些他們買過的 email 的名單可以直接列進去」）
// {buyers:{<買課 ak>:{courses:[{t,d}]}}, binds:{<登入 ak>:{froms:[<買課 ak>...]}}}；ak＝HMAC(ACCESS_SECRET, 小寫 email)，跟授權表同一把鑰匙，R2 不存 email 明文
// buyers 只放匯入的原始購課紀錄（`member-access.mjs legacy-import` 整份換掉）；binds 只放「換了 Email 的人」的對應關係（`legacy-bind`，江江確認後補綁），兩邊分開存，
// 重匯不動綁定、解綁不動本人的購課紀錄；顯示時才把本人＋綁定來源的課合起來（2026-12-19 氖哥、Codex 審）
const LEGACY_KEY = '_system/legacy.json';
const LINE_OA = 'https://line.me/R/ti/p/@713kczfc';
const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,40}$/;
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
// 通關密語頁：一樣不跑 JS，只多開放送表單回本站
const JOIN_CSP = HTML_CSP.replace("form-action 'none'", "form-action 'self'");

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
// 2026-12-02 江江：登入頁要講為什麼要登入、登入有什麼好處（之後還會有電子報）
const gSvg = n => '<svg width="' + n + '" height="' + n + '" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
const GOOGLE_G = gSvg(20);
// 2026-12-04 江江：會員專區登入後也要有官網導覽列，不然回不去官網。
// 2026-12-05 改成全站 A 版（課程｜服務｜行銷｜文章｜免費資源＋會員鈕；社群行銷獨立成「行銷」），江江：「會員要有 G 的標籤」→ 會員鈕左邊放 Google G；江江同日再改：「不要黑底…淡細細的邊框」。
// 會員頁不准跑 JS（CSP script-src 'none'），沒有漢堡選單；手機版改成可左右滑的一排。
const SITE_NAV = `<nav class="top"><div class="wrap"><a class="brand" href="/"><img src="/images/footer-signature.webp" alt="江江教練 | 江昱德" width="400" height="79"></a><ul>
<li><a href="/offers.html">服務</a></li><li><a href="/courses.html">課程</a></li><li><a href="/articles.html">文章</a></li><li><a href="/knowledge-architecture.html">知識架構</a></li><li><a href="/skills.html">免費資源</a></li><li><a href="/search.html">搜尋</a></li><li><a href="/members/" class="nav-member" aria-current="page"><!--jy-nav--><span class="g">${gSvg(16)}</span>會員登入<!--/jy-nav--></a></li></ul></div></nav>`;
// 右上角會員鈕：已登入就換成頭像、暱稱、「已登入」。這裡的頁不跑 JS，由伺服器寫好；其他頁用 /member-nav.js，文字要一致
const navUser = new WeakMap(); // 這次請求是誰（resolveIdentity 記下，withNav 取用，不另外查資料庫）
export const navMember = u => { const d = memberDisplay(u) || {}; return `<span class="jy-av">${d.picture ? `<img src="${esc(d.picture)}" alt="" referrerpolicy="no-referrer">` : esc(d.emoji || Array.from(d.name || '會')[0])}</span><span class="jy-nm">${esc(d.name)}</span><span class="jy-on">已登入</span>`; };
export async function withNav(request, res) {
  const u = navUser.get(request);
  if (!u || !/^text\/html/.test(res.headers.get('Content-Type') || '')) return res;
  const h = await res.text();
  return new Response(h.replace(/class="nav-member" aria-current="page"><!--jy-nav-->.*?<!--\/jy-nav-->/s, () => `class="nav-member jy-in" aria-current="page">${navMember(u)}`), { status: res.status, headers: res.headers });
}
const NAV_CSS = `nav.top{position:sticky;top:0;z-index:100;background:rgba(254,252,248,.94);border-bottom:1px solid #e8e1d6}nav.top .wrap{max-width:1200px;margin:0 auto;padding:12px 20px;display:flex;align-items:center;gap:24px}nav.top .brand img{height:34px;width:auto;display:block}nav.top ul{list-style:none;margin:0 0 0 auto;padding:0;display:flex;align-items:center;gap:22px;overflow-x:auto;white-space:nowrap}nav.top li{margin:0}nav.top ul a{color:#6a635a;text-decoration:none;font-size:16px}nav.top ul a:hover{color:#1a1612}nav.top ul a.nav-member{display:inline-flex;align-items:center;gap:6px;background:transparent;color:#3a342d;border:1px solid #e0d6c3;padding:5px 14px 5px 10px;border-radius:999px;font-weight:600}nav.top ul a.nav-member:hover{color:#1a1612;border-color:#a08144}nav.top .g{display:inline-flex;flex:none}nav.top ul a.nav-member.jy-in{background:#eef7f1;border-color:#4f9a72;color:#1a1612;padding:4px 12px 4px 5px;gap:7px}.jy-av{width:26px;height:26px;border-radius:50%;background:#fff;display:inline-flex;align-items:center;justify-content:center;overflow:hidden;flex:none;font-size:16px;line-height:1}.jy-av img{width:100%;height:100%;object-fit:cover}.jy-nm{max-width:7em;overflow:hidden;text-overflow:ellipsis;font-weight:700}.jy-on{font-size:13px;font-weight:600;color:#2c6e4b}@media(max-width:760px){nav.top li:last-child{position:absolute;top:9px;right:14px}.jy-nm{max-width:5em}nav.top .wrap{flex-direction:column;align-items:flex-start;gap:8px;padding:10px 16px}nav.top ul{margin:0;width:100%;gap:18px;padding-bottom:4px}}`;
// 會員區版面（2026-12-05 江江：「會員區做得很差…讓大家覺得喔登入會員感覺很厲害又實用」；Fable、Codex 各出一版設計後合併）
// 只用 CSS（頁面不跑 JS）；配色照官網色票，固定亮色
const DASH_CSS = `.pick5{display:grid;grid-template-columns:repeat(5,1fr);gap:12px;margin-top:16px}.pick5 a{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;min-height:150px;padding:16px 8px;background:#fff;border:2px solid #e85a4f;border-radius:20px;color:#1a1612;text-decoration:none;text-align:center;min-width:0}.pick5 a:hover{background:#fdeceb}.pick5 a:focus-visible{outline:3px solid #2f6a9e;outline-offset:3px}.pick5 img{width:72px;height:72px;border-radius:50%;object-fit:cover}.pick5 b{font-size:18px;line-height:1.3}@media(max-width:800px){.pick5{grid-template-columns:repeat(6,1fr);gap:8px}.pick5 a{grid-column:span 2;min-height:124px;padding:12px 4px}.pick5 a:nth-child(n+4){grid-column:span 3}.pick5 img{width:56px;height:56px}.pick5 b{font-size:16px}}.tiers{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:18px;max-width:520px}.tiers>*{display:block;background:#fff;border:1px solid #e8dfc9;border-radius:14px;padding:12px 16px;color:#1a1612;text-decoration:none;min-width:0}.tiers>a{border:2px solid #e85a4f}.tiers>a:hover{background:#fffaf3}.tiers>a:focus-visible{outline:3px solid #2f6a9e;outline-offset:3px}.tiers b{display:block;font-size:18px}.tiers>a b{text-decoration:underline;text-decoration-color:#e85a4f;text-underline-offset:5px}.tiers span{font-size:16px;color:#5d564d}.wl{margin:8px 0 0;font-size:19px;line-height:1.8}.sec>h2.wh2{margin-top:28px}.why2{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:24px;align-items:start}.why2:has(.oldc[open]){grid-template-columns:minmax(0,1fr)}.oldc{background:#faf5ec;border:1px solid #e8dfc9;border-radius:18px;padding:0 20px}.oldc>summary{cursor:pointer;padding:18px 0;list-style:none}.oldc>summary::-webkit-details-marker{display:none}.oldc>summary b{display:block;font-size:19px;line-height:1.5}.oldc .om{display:inline-block;margin-top:8px;font-size:16px;color:#24547d;text-decoration:underline;text-underline-offset:4px}.oldc[open]{padding-bottom:18px}.oldc[open] .om{display:none}.news{margin-top:24px;background:#fff;border:1px solid #e8dfc9;border-left:6px solid #e85a4f;border-radius:16px;padding:16px 20px}.news h2{margin:0;font-size:20px}.news ul{list-style:none;margin:0;padding:0}.news li{margin-top:12px}.news small{display:block;font-size:16px;color:#5d564d}.news .fold{margin-top:16px;background:#faf5ec}.ups{list-style:none;margin:0;padding:0!important}.ups li{display:grid;grid-template-columns:52px minmax(0,1fr);gap:8px;margin:0;padding:9px 0;border-bottom:1px solid #f0e8d8}.news .ups li{margin:0}.ups time{color:#5d564d}.ups .nk{margin:0 0 0 4px;font-size:14px}.nk{display:inline-block;margin-right:8px;padding:1px 10px;border-radius:999px;background:#fdeae7;color:#a83224;font-size:15px;font-weight:700}@media(max-width:700px){.why2{grid-template-columns:minmax(0,1fr)}}.sq{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-top:18px}.sq>div{aspect-ratio:1/1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:16px;border-radius:20px;min-width:0}.sq b{font-size:20px;margin:12px 0 4px;line-height:1.35}.sq span{font-size:16px;line-height:1.5;color:#3a342d}.sq .s-mint{background:#e6f2ec}.sq .s-sky{background:#e6eff7}.sq .s-peach{background:#fcebe0}.sq .s-lav{background:#eeeaf6}.sq .s-mint svg{color:#2f7359}.sq .s-sky svg{color:#2f6a9e}.sq .s-peach svg{color:#b4551f}.sq .s-lav svg{color:#6a5799}@media(max-width:800px){.sq{grid-template-columns:1fr 1fr;gap:10px}.sq>div{padding:10px}.sq b{font-size:18px;margin-top:8px}}.more{margin:14px 0 0}@media(max-width:480px){.tiers b{font-size:17px}.tiers>*{padding:12px}}.tip{cursor:help;text-decoration:underline dotted #a08144;text-decoration-thickness:2px;text-underline-offset:5px}.tip:focus-visible{outline:3px solid #2f6a9e;outline-offset:3px;border-radius:4px}.tb{display:none;position:fixed;z-index:150;width:340px;max-width:calc(100vw - 24px);max-height:calc(100vh - 24px);overflow:auto;padding:14px 18px;background:#fff;color:#1a1612;border:2px solid #a08144;border-radius:14px;box-shadow:0 10px 30px rgba(26,22,18,.22);font-size:16px;line-height:1.65;font-weight:400;text-align:left;white-space:normal;word-break:normal;cursor:auto}.tb.big{width:460px}.tb b{font-weight:700}.tb i{display:block;font-style:normal;margin-top:8px}.tb i:first-child{margin-top:0}.tx{display:none}.gt th:has(.tip[aria-expanded=true]),.gt td:has(.tip[aria-expanded=true]){z-index:160!important}@media(max-width:700px){.tb,.tb.big{left:12px;right:12px;bottom:12px;top:auto;width:auto;max-width:none;max-height:70vh}.tx{display:block;width:100%;min-height:44px;margin-top:12px;border:1px solid #d9cfbb;border-radius:999px;background:#faf5ec;color:#1a1612;font:inherit;font-weight:700;cursor:pointer}}.how{margin:0 0 10px;font-size:17px}.pick{margin:0 0 10px;font-weight:700;word-break:keep-all;overflow-wrap:anywhere}.card p+p{margin-top:8px}.lk{font-weight:700;text-decoration:underline;text-underline-offset:3px}.gbtn.linebtn{background:#067a3a;border-color:#067a3a;color:#fff}.copy{margin-top:14px;background:#fff;border:1px solid #e8dfc9;border-radius:14px;padding:12px 16px}.copy pre{margin:8px 0 12px;font:inherit;font-size:16px;white-space:pre-wrap;user-select:all;-webkit-user-select:all}.copy button{cursor:pointer;font:inherit;font-weight:700}.copy button[hidden]{display:none}.ans{display:inline-block;margin-right:8px;color:#8a6d2f}details.fold ol{margin:4px 0 8px;padding-left:24px}.olds{margin-top:10px}.olds p{margin:6px 0 0;font-size:17px}.olds ol{margin:6px 0 0;padding-left:24px;font-size:17px}.gt{overflow-x:auto;border:1px solid #e8dfc9;border-radius:16px;background:#fff}.gt table{border-collapse:collapse;width:100%;font-size:16px}.gt .wide td,.gt .wide thead th{word-break:keep-all}.gt th,.gt td{padding:10px 14px;text-align:left;border-top:1px solid #efe7d8;vertical-align:top}.gt thead th{border-top:0;background:#faf5ec}.gt tbody th{font-weight:500}.gt .yes{white-space:nowrap}.gt .wide th:first-child{position:sticky;left:0;z-index:1;background:#fff}.gt .wide thead th:first-child{background:#faf5ec}.sub3.swipe{display:none}@media(max-width:600px){.gt .wide{font-size:15px}.gt .wide th,.gt .wide td{padding:10px 4px}.gt .wide th:first-child{min-width:88px;padding-left:8px}}@media(max-width:389px){.sub3.swipe{display:block}}.gt td{position:relative}.gt .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}*{box-sizing:border-box}h1,h2,h3{letter-spacing:.01em}.hero{background:#faf5ec;border:1px solid #e8dfc9;border-radius:24px;padding:28px 20px;display:grid;gap:24px}.hero h1{font-size:clamp(28px,6vw,42px);margin:6px 0 12px}.eyebrow{display:inline-block;font-size:14px;font-weight:700;color:#a08144;letter-spacing:.06em}.lead{color:#3a342d;margin:0 0 18px}.cta{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px}
.demo{position:relative;background:#fefcf8;border:2px dashed #a08144;border-radius:20px;padding:34px 16px 16px;min-width:0}.demo-tag{position:absolute;top:10px;left:14px;font-size:13px;font-weight:700;color:#a08144}
.tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:12px 0}.tile{background:#fff;border:1px solid #e8dfc9;border-radius:14px;padding:12px 10px;text-align:center;min-width:0}.tile b{display:block;font-size:clamp(22px,5vw,30px);line-height:1.2}.tile span{font-size:14px;color:#6a635a}.t-mint b{color:#4d9c7d}.t-coral b{color:#e85a4f}.t-peach b{color:#e8884b}
.sec{margin-top:36px}.sec>h2{margin:0 0 6px;word-break:keep-all;overflow-wrap:anywhere}.sec>p.sub{margin:0 0 14px;color:#6a635a;font-size:16px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:14px}.card{background:#fff;border:1px solid #e8dfc9;border-radius:16px;padding:18px 20px;min-width:0}.card h3{margin:0 0 6px;font-size:18px}.card p{margin:0;color:#3a342d;font-size:16px}.card.l-coral{border-left:5px solid #e85a4f}.card.l-mint{border-left:5px solid #4d9c7d}.card.l-sky{border-left:5px solid #5689b8}.card.l-peach{border-left:5px solid #e8884b}.card.l-lav{border-left:5px solid #8674b2}.card.l-sage{border-left:5px solid #5f7553}
.plist{list-style:none;margin:0;padding:0;display:grid;gap:10px}.plist li{background:#fff;border:1px solid #e8dfc9;border-radius:14px;padding:12px 16px;margin:0;min-width:0}.plist a{color:#1a1612;font-weight:700;text-decoration:none;overflow-wrap:anywhere}.plist a:hover{color:#e85a4f}.plist small{display:block;margin-top:2px}.bar{height:6px;background:#e8dfc9;border-radius:99px;margin-top:8px;overflow:hidden}.bar i{display:block;height:100%;background:#e85a4f;border-radius:99px}
.resume{display:inline-flex;align-items:center;gap:10px;background:#1a1612;color:#fefcf8;border-radius:999px;padding:6px 8px 6px 16px;font-size:15px;white-space:nowrap}.resume b{background:#fefcf8;color:#1a1612;border-radius:999px;padding:2px 12px;font-weight:600}
.trust{background:#faf5ec;border:1px solid #e8dfc9;border-radius:18px;padding:18px 20px}.trust ul{margin:8px 0 0;padding-left:20px}
.sec[id]{scroll-margin-top:120px}.grid.guide{gap:8px}.guide .card{padding:12px 16px}.guide .card h3{margin:0 0 2px}.g5{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 14px;margin:16px 0 0;padding:14px 18px;min-height:44px;background:#fff;border:2px solid #e85a4f;border-radius:16px;color:#1a1612;text-decoration:none}.g5:hover{background:#fffaf3}.g5:focus-visible{outline:3px solid #2f6a9e;outline-offset:3px}.g5 b{font-size:20px;line-height:1.4;word-break:keep-all;text-decoration:underline;text-decoration-color:#e85a4f;text-underline-offset:5px}.g5 span{color:#5d564d;font-size:16px}
.pv{background:#2b2621;color:#fff;border-radius:18px;padding:18px 20px;margin:0 0 24px;scroll-margin-top:120px}.pv h1{margin:0 0 6px;font-size:24px}.pv p{margin:0 0 12px}.pv p:last-child{margin:12px 0 0}.pv .bk{color:#fff}.pv a:focus-visible{outline:3px solid #f2b705;outline-offset:2px}
.me{display:flex;align-items:center;gap:14px;flex-wrap:wrap}.me .who{min-width:0}.me .who b{font-size:20px}.me .who small{display:block}
details.fold{background:#fff;border:1px solid #e8dfc9;border-radius:16px;padding:0 18px;margin-top:12px}details.fold>summary{cursor:pointer;padding:14px 0;font-weight:700;font-size:18px;list-style-position:inside}details.fold[open]>summary{border-bottom:1px solid #e8dfc9;margin-bottom:12px}details.fold>*:last-child{margin-bottom:14px}details.fold ul:not(.plist){padding-left:20px}
.empty{color:#6a635a;font-size:16px;margin:0}.tag{display:inline-block;font-size:13px;font-weight:700;color:#a08144;border:1px solid #e8dfc9;border-radius:99px;padding:0 10px;margin-left:6px;vertical-align:2px}
.h3s{margin:18px 0 4px}.blk{background:#fff;border:1px solid #e8dfc9;border-top:6px solid var(--c,#a08144);border-radius:20px;padding:20px 22px 24px}.b-top{--c:#1a1612}.b-manager{--c:#a08144}.b-coach{--c:#e85a4f}.b-partner{--c:#5689b8}.b-course{--c:#6fa287}.b-paid{--c:#f2b705}.b-free{--c:#d9cfbb}.ids{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:14px 0 0;font-size:16px}.ids b{background:#fdf3d3;border:1px solid #f2b705;border-radius:99px;padding:1px 14px}.sim{border:2px dashed #a08144;border-radius:14px;padding:4px 16px;margin-top:8px}.sub3{margin:0 0 10px;color:#6a635a;font-size:16px}.now{margin:0 0 22px}.now>h2{margin:0 0 4px;font-size:clamp(22px,5vw,28px)}.now>p.sub{margin:0 0 12px;color:#6a635a;font-size:16px}.nowgrid{display:grid;gap:14px}.nowcard{display:block;background:#fff;border:2px solid #e85a4f;border-radius:20px;padding:20px 22px;text-decoration:none;color:#1a1612;box-shadow:0 4px 14px rgba(26,22,18,.08);min-width:0}.nowcard:hover{background:#fffaf3}.nowcard b{display:block;font-size:clamp(22px,4.6vw,28px);line-height:1.3;margin:4px 0 6px;overflow-wrap:anywhere}.nowcard .st{display:inline-block;background:#fdeceb;color:#c2453b;border-radius:99px;padding:2px 12px;font-size:15px;font-weight:700}.nowcard .pg{display:block;margin-top:10px;font-weight:700}.nowcard .bar{height:10px}.nowcard small{display:block;margin-top:6px;font-size:16px}.nowcard .go{display:table;margin-top:14px;background:#e85a4f;color:#fff;padding:10px 22px;border-radius:12px;font-weight:700}
@media(min-width:900px){.hero{grid-template-columns:1.05fr 1fr;align-items:center;padding:40px 36px}.nowgrid{grid-template-columns:repeat(auto-fit,minmax(320px,1fr))}}`;
// 頁面最底下的「隱私說明」浮動視窗（2026-12-31）：會員頁不跑 JS，純 CSS。內容要跟 /privacy-note.js 一致，tests/privacy-note.test.mjs 會比對
export const PRIVACY_FOOT = `<footer style="max-width:1040px;margin:0 auto;padding:0 16px 40px;font-size:16px"><style>.jy-priv{position:relative;display:inline-block}.jy-priv details{display:inline-block}.jy-priv summary{list-style:none;padding:12px 0;margin:-12px 0;cursor:pointer;text-decoration:underline;text-underline-offset:3px}.jy-priv summary::-webkit-details-marker{display:none}.jy-priv summary:focus-visible{outline:3px solid #a08144;outline-offset:2px}.jy-pop{position:absolute;bottom:100%;left:0;z-index:9999;box-sizing:border-box;width:320px;max-width:calc(100vw - 32px);padding:16px 18px;background:#fff;color:#1a1612;border:1px solid #e8dfc9;border-radius:14px;box-shadow:0 8px 28px rgba(26,22,18,.22);font-size:16px;line-height:1.7;font-weight:400;text-align:left;white-space:normal;visibility:hidden;opacity:0;transition:opacity .15s}.jy-priv details[open]+.jy-pop,.jy-pop:focus-within{visibility:visible;opacity:1}@media(hover:hover){.jy-priv:hover .jy-pop{visibility:visible;opacity:1}}.jy-pop a{display:block;font-size:16px!important;padding:0!important;border:0!important;background:none!important;margin-top:8px;color:#1a1612!important;font-weight:700;text-decoration:underline}</style><span class="jy-priv"><details><summary>隱私說明</summary></details><span class="jy-pop">登入後，我會收到你的 Google 名字、頭像和 Email，也會記下你讀過哪些文章，用來認出你、開通權限、推薦文章。不賣，也不拿去打廣告。<a href="/privacy/">看完整說明</a></span></span></footer>`;
export function page(title, body, status = 200, extra = {}) {
  const html = `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><meta name="color-scheme" content="light"><title>${esc(title)}</title><style>body{margin:0;background:#fefcf8;color:#1a1612;font:18px/1.7 -apple-system,"PingFang TC","Noto Sans TC",sans-serif}main{max-width:1040px;margin:0 auto;padding:32px 16px 56px}h1{font-size:30px;line-height:1.2}h2{font-size:21px;margin-top:28px}a{color:#5689b8}.btn{display:inline-block;background:#e85a4f;color:#fff;padding:10px 18px;border-radius:12px;text-decoration:none}li{margin:6px 0}.gbtn{display:inline-flex;align-items:center;justify-content:center;gap:12px;min-height:48px;box-sizing:border-box;background:#fff;color:#1a1612;border:1px solid #d9cfbb;border-radius:999px;padding:10px 26px;font-weight:700;text-decoration:none;box-shadow:0 2px 6px rgba(26,22,18,.08)}.gbtn:hover{background:#faf5ec}small{color:#6a635a}${DASH_CSS}${NAV_CSS}</style></head><body>${SITE_NAV}<main>${body}</main>${PRIVACY_FOOT}</body></html>`;
  return new Response(html, { status, headers: secureHeaders({ 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': HTML_CSP, ...extra }) });
}
// 沒權限頁：先講可能原因再給下一步（2026-12-29）；帶 id 才顯示目前登入的是誰。不說「這頁存在但你不能看」，免得被拿來猜網址
const denied = (id, ret = '/members/') => { const u = id && id.user, d = u && memberDisplay(u);
  return page('沒有權限', `<h1>這頁你目前沒有權限看</h1>${u ? `<p>你現在登入的是：<b>${esc(d ? d.name : u.name)}</b>${u.nick && u.name !== u.nick ? `（Google 名稱：${esc(u.name)}）` : ''}${id.masked ? ` ${esc(id.masked)}` : ''}</p>` : ''}<p>可能是這幾個原因：</p><ul>${u && !u.ak ? '<li>你的登入紀錄太舊，要重新登入一次。</li>' : ''}<li>你有好幾個 Google 帳號，這次登入的是另一個。</li><li>這個帳號還沒有開通，或是期限到了。</li><li>網址打錯，或這一頁已經移走。</li></ul>${u ? `<p>${gBtn(ret, '換一個 Google 帳號登入')}</p>` : ''}<p>還是看不到，${LINE_LINK}，附上這頁的網址和你登入用的 Email。</p><p><a href="/members/">回會員專區</a></p>`, 403); };
const loginHref = ret => '/member/login?return=' + encodeURIComponent(ret);
export const gBtn = (ret, text = '使用 Google 登入') => `<a class="gbtn" href="${loginHref(ret)}">${GOOGLE_G}${text}</a>`;
const PRIVACY_LI = `<li>用 Google 帳號登入，不用另外註冊或設密碼。</li>
<li>不公開你的 email，留言只顯示暱稱與頭像。</li>
<li>想清掉紀錄，在任何一篇文章底下按「清除我的紀錄」就全部清掉（留言不會被刪）。詳細寫在<a href="/privacy/">隱私說明</a>。</li>`;
// 會員區裡的「讀到 N%」清單（示意畫面與真的會員首頁共用）
const progItem = (href, title, pos, note = '') => `<li><a href="${esc(href)}">${esc(title)}</a><small>讀到 ${Number(pos) || 0}%${note}</small><div class="bar"><i style="width:${Math.max(0, Math.min(100, Number(pos) || 0))}%"></i></div></li>`;
// 沒登入的 /members/：公開預覽（2026-12-05 江江：「會員區做得很差，直接給大家預覽就好，不用再藏了」）
// 示意畫面的數字與文章都是假的，框上固定標「示意」；只寫真的有的功能，規劃中的只在小字提一次
// 為什麼要加入會員（2026-12-20 江江：「你要寫清楚為什麼要加入會員，比如有免費更新，還有向下兼容」）；免費更新與向下兼容 2026-12-21 搬到「單買課程」卡
const WHY_LI = [
  ['付費會員專屬文章與 Skills', '有些文章和 Skills，有付費會員身分才看得到全文。部分文章也開給相關課程的學員，例如剪輯課。'],
  ['登入就看到自己的進度', '正在進行的陪跑和課程排在會員首頁第一區，點進去就接著做；以前在傳送門 Portaly 買過的課，用買課的 Email 登入會自動列出來。'],
].map(([h, x]) => `<li><b>${h}</b><br>${x}</li>`).join('');
const WHY_JOIN = `<section class="sec" id="why"><h2>為什麼要加入會員</h2><ul class="plist">${WHY_LI}</ul></section>`;
// 收合區塊
const fold = (title, inner, open = false) => `<details class="fold"${open ? ' open' : ''}><summary>${title}</summary>${inner}</details>`;
// 會員機制介紹（2026-12-21 江江：「免费会员进去会先看这一个。那当然付费会员他点进去会是先看到跟自己有关的，但是其他的会员机制介绍，他可以在下面查询」）
// 內容取自 12/20 會員制度說明會簡報與對外說法正本；江江 2026-12-21 定：付費會員還在規劃，頁面先不寫任何價格與扣款規則，只留 /members/plus/ 佔位。還沒定的寫「還沒定」，不先承諾
// 付費會員拿到什麼（江江 2026-12-21 14:11 定數量）：只寫在總表「付費會員」的浮層；開始日期沒定，不要自己補
// 2026-12-21 傍晚江江：不寫講座回放、也不寫講座整理文章（「太難懂了」），定案叫「會員專屬影片」（「會員有專屬影片，這樣就好了」）；不做電子報，改用付費會員群
const PAID_WHAT = 'Skills 和會員專屬影片，有更新就放。進階文章每月 4 篇、線上讀書會每月 1 場（分享這個月 AI 的機制與概念，也可以帶問題來問）。另外有付費會員群，可以在裡面聊天，內容隨時更新，每月 1 號和 16 號出一份 AI 雙週看，群裡會貼一句重點和連結，通知你回來看（準備中）。先從這些開始，之後慢慢追加。';
// 說明浮層：滑鼠移上去或點一下才出現（2026-12-21 江江：「我直接滑鼠一过去就有详细的说明」）。浮層內只用行內標籤，段落用 <i>
const tip = (x, note, big = false) => `<span class="tip" role="button" tabindex="0" aria-expanded="false">${x}<span class="tb${big ? ' big' : ''}">${note}</span></span>`;
const ps = (...a) => a.map(x => `<i>${x}</i>`).join('');
// 五種會員的完整說明，掛在總表欄名上；規則細節只寫在這裡，不要在別處再寫一次
const guideWho = () => [
  ['免費<wbr>會員', ps('<b>登入就是，不用付錢。</b>', '可以看官網公開文章、用公開 Skills、參加免費講座直播、加入免費 LINE 群。留言、收藏、閱讀紀錄都能用。', '登入的人都是免費會員，其他身分是往上加的。')],
  ['付費<wbr>會員', ps('<b>還在規劃中，現在還不能加入。</b>', `免費會員有的都有，再加上${PAID_WHAT}`, '不含系列課程，課程要另外買。', `開放前不收錢。費用和加入方式定了，會寫在${PLUS_LINK}。`)],
  ['單買<wbr>課程', ps('<b>買哪個系列，就拿哪個系列。</b>', '免費會員有的都有，再加上你買的那個系列、這個系列的 Skills 更新，還有這堂課的專案討論群（準備中）。部分課程會附相關的進階文章，例如剪輯課。', '買了課程，不等於加入付費會員。課程是一個主題的完整教學，付費會員是每個月的新內容。', '<b>買進階版，簡易版也能用</b>：例如「打造你的 AI 剪輯台」NT$3,000 版預設用 Claude Code；之後會有簡易版，用 Muse AI，NT$1,200。買了 3,000 版的人，Muse 版可以直接套用，線上資源直接看。', `課程開賣時，會在${SHOP_FAQ}上架，價格也寫在那裡。`)],
  ['合作<wbr>夥伴', ps('<b>看得到跟自己有關的專案。</b>', '免費會員有的都有，再加上跟自己有關的專案簡報、會議報告。', '江江幫你開通，不用申請。登入會員專區就看得到：進行中的在最上面「你正在進行的」，已經結束的在「給你的資料與服務」。', `登入後找不到，就${LINE_LINK}。`)],
  ['陪跑<wbr>客戶', ps('<b>陪跑期間，付費會員的內容和系列課程都看得到。</b>', '不用另外付月費，另外還有自己的陪跑頁、客製化工作流，和你們自己的陪跑群組。總表打勾的，是陪跑期間的權限。', '含一年付費會員，從正式開課第一天起算，陪跑期間也算在內。到期前會提醒你，不會自動扣款。', '<b>舉例</b>：2027 年 1 月 1 日開課、陪跑一個月。1 月看得到付費會員的內容和系列課程；2 月到 12 月 31 日，保留付費會員的內容，不含系列課程。', `<b>2026 年的陪跑客戶</b>：送你 2027 年一整年的付費會員，不含系列課程。到${MEMBERS_LINK}，用平常的 Email 登入；沒看到你的陪跑紀錄，就${LINE_LINK}。`)],
];
const BUY = '系列課程要另外買，價格看課程。';
// [項目, 項目說明, 五欄（1 有、0 沒有、字串、或 [字串或 1, 這一格的說明]）]
const LIMITED = ['限時免費時<wbr>可看', '平常只給付費會員看。標「限時免費」的那幾天，免費開放。'];
const GUIDE_ROWS = [
  // 順序（江江 2026-12-21：「同樣的概念，幫我把它補在一起」、技能包更新放第四個）：大家都有的 → 付費會員的 → 課程的 → 陪跑的
  ['官網文章、公開 Skills', '江江公開的文章，都能看全文。公開 Skills（AI 的操作手冊）是整理好的做法，交給你的 AI 照著做。', 1, 1, 1, 1, 1],
  ['留言、收藏、閱讀紀錄', '在文章底下留言提問，收藏想再看的文章。官網會記住你讀到哪裡，下次接著讀。', 1, 1, 1, 1, 1],
  ['免費講座直播、免費 LINE 群', '江江辦免費講座時，可以線上看直播。也可以加入免費的 LINE 群。', 1, 1, 1, 1, 1],
  ['Skills 更新', ps('Skills 是寫給 AI 看的操作手冊。你把它交給自己的 AI，AI 就照著做。', '<b>舉例</b>：「問題拆解」這個 Skill，會讓 AI 一步一步問你，把模糊的問題問清楚。', '<b>更新</b>，就是江江把步驟改得更好，或是做了新的 Skills，你可以拿到新的那一份。'), 0, ['✅ 工作<wbr>通用', ps('你拿到的是<b>平常工作用得到的 Skills</b>，不用買課就有。', '課程專用的 Skills 不在裡面。例如剪輯課附的剪影片 Skills，要買剪輯課才有。', '第一批開放哪幾個，定了會列在這裡。')], ['✅ 該系列', ps('只有<b>你買的那個系列</b>用的 Skills。', '<b>舉例</b>：買了剪輯課，一年內剪輯課的 Skills 出了新版，會自動給你、通知你。')], 0, [1, '陪跑期間，付費會員的和系列課程的 Skills 更新都有。']],
  ['進階文章（每月 4 篇）', '付費會員才看得到全文的官網文章，也叫付費文章。其他人看得到前面的摘要。部分文章會限時免費開放幾天。', LIMITED, 1, ['部分<wbr>課程', '看課程而定。有附的課，會給你跟那堂課相關的幾篇。標「限時免費」的文章，那幾天也看得到。'], LIMITED, 1],
  // 2026-12-29 江江：講座規則可以寫在官網；取代 12-21「不寫講座回放」。限時免費時登入就能看，所以三種非付費身分寫一樣
  ['會員專屬影片（含講座回放）', '免費講座結束後的回放，還有只給付費會員看的影片，有更新就放上來。部分回放會限時免費開放幾天，登入就能看。', LIMITED, 1, LIMITED, LIMITED, 1],
  ['線上讀書會（每月 1 場）', '江江在線上分享這個月 AI 的機制與概念，你可以帶問題來問。', 0, 1, 0, 0, 1],
  ['付費會員群（準備中）', '付費會員可以在群裡聊天。官網內容隨時更新。每月 1 號和 16 號出一份 AI 雙週看，群裡會貼一句重點和連結，通知你回來看。', 0, 1, 0, 0, 1],
  ['系列課程', '一個主題從頭到尾的完整教學，例如 AI 剪輯課。', ['另購', BUY], ['另購', BUY], [1, '你買的那個系列。'], ['另購', BUY], [1, '陪跑期間包含系列課程，陪跑結束後不含。']],
  // 江江 2026-12-21：陪跑客戶不進課程的群，但有自己的群（「陪跑客戶也有專案討論群啊」）
  ['專案討論群（準備中）', '買同一堂課的人在同一個群，只討論那堂課。陪跑客戶有自己的陪跑群。跟線上讀書會是分開的。', 0, 0, ['✅ 該課程', '你買哪堂課，就進哪堂課的群。'], 0, ['✅ 陪跑群', '你們自己的群，陪跑開始就有，不會進到課程的群。']],
  ['客製化工作流', '陪跑時，照你的工作做好、交給你用的 AI 工作流程。', 0, 0, 0, 0, 1],
  ['自己的專案頁', '只放跟你有關的資料，別人看不到。', 0, 0, 0, ['✅ 專案頁', '你和江江合作的專案簡報、會議報告。'], ['✅ 陪跑頁', '你的陪跑歷程和提案。']],
];
// 合作夥伴這欄不放介紹頁（2026-12-21 江江：「合作夥伴加進去會讓大家感到困惑」），只在「不同身分預覽 → 合作夥伴」裡列
const P = 3; // 合作夥伴在 guideWho 與 GUIDE_ROWS 的第幾欄
const partnerTable = () => `<section class="sec" id="partner-table"><h2>合作夥伴看得到什麼</h2>${guideWho()[P][1].replaceAll('<i>', '<p>').replaceAll('</i>', '</p>')}<div class="tw"><table><thead><tr><th scope="col">內容</th><th scope="col">合作夥伴</th></tr></thead><tbody>${GUIDE_ROWS
  .filter(r => r[2 + P]).map(r => { const x = r[2 + P]; return `<tr><th scope="row">${r[0]}</th><td>${x === 1 ? '✅ 有' : `${x[0]}<br><small>${x[1]}</small>`}</td></tr>`; }).join('')}</tbody></table></div></section>`;
// 只留一張總表（2026-12-21 江江：「你全都要整合到那一张五个会员的表上面」）；欄名在窄螢幕可從 <wbr> 換行
const guideTable = () => {
  const one = x => x === 1 ? '<span class="yes">✅ 有</span>' : x === 0 ? '<span class="sr">沒有</span>' : x;
  const v = x => Array.isArray(x) ? tip(one(x[0]), x[1]) : one(x);
  const small = h => h.replace(/（(.+?)）/, '<small style="display:block;white-space:nowrap;font-weight:400">$1</small>');
  return `<p class="how">滑鼠移到有虛線的字上面，就有詳細說明。用手機的話，點一下。</p><p class="sub3 swipe">左右滑可以看其他身分。</p><div class="gt" tabindex="0" role="region" aria-label="四種會員對照表"><table class="wide"><thead><tr><th scope="col">內容</th>${guideWho().filter((_, i) => i !== P).map(([n, d]) => `<th scope="col">${tip(n, d, true)}</th>`).join('')}</tr></thead><tbody>${GUIDE_ROWS
    .map(([h, d, ...c]) => `<tr><th scope="row">${tip(small(h.replace('專案頁', '陪跑頁')), d)}</th>${c.filter((_, i) => i !== P).map(x => `<td>${v(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
};
export const LINE_LINK = `<a class="lk" href="${LINE_OA}" rel="noopener">私訊江江官方 LINE（@713kczfc）</a>`;
const SHOP = 'https://link.jiangyude.com';
// 傳送門一律寫「傳送門 Portaly」（2026-12-21 江江要加英文名與網址）；網址包 nowrap，手機換行不拆開。常見問題的標題只寫名稱，連結放展開後的內文，免得想展開卻點到連結
const shopLink = name => `<a class="lk" href="${SHOP}" rel="noopener">${name}<span style="white-space:nowrap">（link.jiangyude.com）</span></a>`;
const SHOP_LINK = shopLink('江江的傳送門 Portaly'), SHOP_FAQ = shopLink('傳送門 Portaly');
const MEMBERS_LINK = '<a class="lk" href="/members/">會員專區</a>';
// 會員頁唯一一段 JS：複製私訊範本，加上總表說明（滑鼠移上去浮出、點一下固定、手機從底部跳出）。CSP 只放行這段的雜湊，改內容要一起改 COPY_HASH（tests/member-access 會比對）
export const COPY_JS = `document.querySelectorAll('[data-copy]').forEach(b=>{b.hidden=false;b.onclick=async()=>{const p=b.parentElement.querySelector('pre');let ok=false;try{await navigator.clipboard.writeText(p.textContent);ok=true}catch(e){const s=getSelection(),g=document.createRange();g.selectNodeContents(p);s.removeAllRanges();s.addRange(g);try{ok=document.execCommand('copy')}catch(e2){}}b.textContent=ok?'已複製，貼到 LINE 給我':'請長按上面的文字複製'}});(()=>{let cur=null,pin=false,tm;const box=t=>t.querySelector('.tb');const hide=()=>{clearTimeout(tm);if(cur){box(cur).style.display='none';cur.setAttribute('aria-expanded','false')}cur=null;pin=false};const show=t=>{clearTimeout(tm);if(cur===t)return;hide();cur=t;const b=box(t);b.style.display='block';t.setAttribute('aria-expanded','true');if(innerWidth>700){const r=t.getBoundingClientRect(),w=b.offsetWidth,h=b.offsetHeight;b.style.left=Math.max(12,Math.min(r.left,innerWidth-w-12))+'px';b.style.top=(r.bottom+h+16<innerHeight||r.top<h+16?Math.max(12,Math.min(r.bottom+4,innerHeight-h-12)):r.top-h-4)+'px'}else{b.style.left=b.style.top=''}};document.querySelectorAll('.tip').forEach(t=>{const x=document.createElement('button');x.type='button';x.className='tx';x.textContent='關閉';box(t).append(x);t.onpointerenter=e=>{if(e.pointerType==='mouse'&&!pin)show(t)};t.onpointerleave=e=>{if(e.pointerType==='mouse'&&!pin)tm=setTimeout(hide,200)};t.onclick=e=>{if(e.target===x){hide();return}if(e.target.closest('.tb'))return;if(cur===t&&pin)hide();else{show(t);pin=true}};t.onkeydown=e=>{if(e.target===t&&(e.key==='Enter'||e.key===' ')){e.preventDefault();t.click()}}});document.addEventListener('pointerdown',e=>{if(cur&&!cur.contains(e.target))hide()});document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});addEventListener('scroll',e=>{if(cur&&innerWidth>700&&!cur.contains(e.target))hide()},{passive:true,capture:true})})();`;
export const COPY_HASH = 'sha256-JE10flCf75ojM1S8UOyuhRHwvrtS115ATzNZ+UdVhvQ=';
// 為什麼做會員制度＋客製化會員是什麼意思，放最前面（2026-12-21 江江：「这边可以讲说为什么要这样子的会员制度，可以写在前面」）。
// 文字取自江江原話（以學員的節奏為主、像 FB 和 Threads、只看到需要的東西）。五分鐘說明改做影片，網頁版下架，舊網址轉到這一段
const MAP_ARTICLE = '/articles/your-own-ai-learning-map/';
// 排版（2026-12-21 江江：「一坨字很難閱讀」「弄幾個簡單的正方形的區塊…四個區塊」）：開頭兩句話，中間一句放大，下面四個方塊
const ic = d => `<svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const SQUARES = [
  ['s-mint', ic('<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-4.5"/>'), '上過課的人', '看到自己上過的課'],
  ['s-sky', ic('<path d="M12 6c-2-1.6-5-2-9-2v14c4 0 7 .4 9 2 2-1.6 5-2 9-2V4c-4 0-7 .4-9 2z"/><path d="M12 6v14"/>'), '常看文章的人', '依你的喜好，推薦下一篇'],
  ['s-peach', ic('<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2.5 19c0-3.3 2.4-5.5 5.5-5.5s5.5 2.2 5.5 5.5"/><path d="M15.5 14c3.4-.5 6 1.500 6 4.500"/>'), '陪跑客戶', '看到自己的陪跑頁'],
  ['s-lav', ic('<path d="M12 3l2.700 5.600 6.100.8-4.500 4.300 1.100 6.100-5.400-3-5.400 3 1.100-6.100L3.200 9.400l6.100-.8z"/>'), '付費會員', '看到進階文章（規劃中）'],
];
const whySystem = () => `<section class="sec" id="why-system"><div class="why2"><div><h2>為什麼要做這樣的會員制度</h2>
<p class="wl">照自己的節奏學，最順。<br>官網文章很多，登入以後，<b>只看到你需要的東西</b>。</p>
<h2 class="wh2">客製化的會員是什麼意思？</h2>
<p class="wl">同一個網址，<wbr><b>每個人登入看到的不一樣</b>。</p></div>
${oldCard()}</div>
<div class="sq">${SQUARES.map(([c, i, h, x]) => `<div class="${c}">${i}<b>${h}</b><span>${x}</span></div>`).join('')}</div>
<p class="more">延伸閱讀：<a class="lk" href="${MAP_ARTICLE}">學 AI，每個人的地圖都不一樣</a></p></section>`;
// 付費會員區先佔位（2026-12-21 江江：「付费区就是连接连出去，然后先占这个」「先不要打数字，因为现在还在讨论中」）；定案後付款入口放這頁
const PLUS_LINK = '<a class="lk" href="/members/plus/">付費會員區</a>';
// 登入鈕下面的兩種會員（2026-12-21 江江：「付費會員區要直接弄在 Google 登入底下…只要弄一個…目前就是免費會員，然後付費會員區規劃中」）；整頁只有這一個入口框
const TIERS = '<div class="tiers"><div><b>免費會員</b><span>現在開放，登入就是</span></div><a href="/members/plus/"><b>付費會員區</b><span>規劃中</span></a></div>';
const plusPage = () => membersPage(`<section class="hero" style="display:block"><h1 style="margin:0">付費會員區</h1><p class="lead"><b>還在規劃中，現在還不能加入，也還沒有付款的地方。</b></p>
<p>費用和加入方式定了，會直接放在這一頁。</p>
<p>現在可以先登入，成為免費會員，不用付錢。預計會有哪些內容，看<a class="lk" href="/members/about/#guide">四種會員差在哪</a>。</p>
<p><a class="gbtn" href="/members/">回會員專區</a></p></section>`);
// 月費開賣後的付費會員頁（2027-01-02）：內容由伺服器寫好，按鈕與我的訂閱由 /member-plus.js 顯示；沒開賣時照舊是上面的佔位頁
const plusOpenPage = ({ user, other, sell }) => page('付費會員', `<h1>付費會員</h1>
<section class="card" style="max-width:640px;padding:22px 24px"><p style="margin:0"><b style="font-size:36px">NT$${PLAN.price}</b>／每月</p>
<ul><li>進階文章，每月 4 篇</li><li>會員專屬影片，含講座回放</li><li>Skills 更新</li><li>線上讀書會，每月 1 場</li><li>付費會員群（準備中）</li></ul>
<p>不含系列課程，課程要另外買。</p>
${other ? '<p><b>你已經有付費會員身分，不用再付款。</b></p>' : !user ? `<p>${sell ? '先登入，再加入付費會員。' : ''}</p><p>${gBtn('/members/plus/')}</p>` : '<div id="jy-plus" aria-live="polite"><p>載入中…</p></div><noscript><p>這一頁要開啟 JavaScript 才能付款。</p></noscript>'}
</section>
<h2>付款、取消和退費</h2><ul><li>每月自動扣 ${PLAN.price} 元，從付款那天起算一個月。</li><li>隨時可以在這一頁取消。取消後，這一期照樣看到期滿，下個月不再扣款。</li><li>第一次付款後 7 天內，不用說明原因，都可以全額退費。退費後，付費會員的內容會收回。</li><li>過了 7 天再取消，就看到這一期期滿，不退當月的費用。</li><li>要退費，${LINE_LINK}，附上付款用的 Email。</li></ul>
<p>想先看差在哪，看<a class="lk" href="/members/about/#guide">四種會員比較</a>。</p><p><a href="/members/">回會員專區</a></p>${user && !other ? '<script src="/member-plus.js?v=20270102" defer></script>' : ''}`, 200, { 'Content-Security-Policy': PROFILE_CSP });
// 開賣後，各會員頁上「還不能加入」的字一起換掉；每一句都有測試盯著，改原文時要一起改
export const OPEN_TEXT = [
  ['<b>付費會員區</b><span>規劃中</span>', `<b>付費會員</b><span>每月 ${PLAN.price} 元，看內容與加入</span>`],
  ['<b>還在規劃中，現在還不能加入。</b>', `<b>每月 ${PLAN.price} 元，自動扣款，隨時可以取消。</b>`],
  ['開放前不收錢。費用和加入方式定了，會寫在', '加入、取消和退費，都在'],
  ['付費會員還在規劃中，現在還不能加入，也還沒有付款的地方。', `每月 ${PLAN.price} 元，登入後在付費會員區付款。`],
  ['費用和加入方式定了，會放在', '付款和取消都在'],
  ['。現在先用免費會員，登入就是，不用付錢。', '。還在看看的話，先用免費會員，不用付錢。'],
  ['<small>付費會員還在規劃中，現在還不能加入。</small>', `<small>每月 ${PLAN.price} 元，到<a class="lk" href="/members/plus/">付費會員區</a>加入。</small>`],
  ['想持續跟上 AI 的變化，等付費會員開放。', '想持續跟上 AI 的變化，加入付費會員。'],
];
async function openText(env, res) {
  if (!subConfig(env).sell || !/^text\/html/.test(res.headers.get('Content-Type') || '')) return res;
  let h = await res.text();
  for (const [a, b] of OPEN_TEXT) h = h.replaceAll(a, b);
  return new Response(h, { status: res.status, headers: res.headers });
}
const membersPage = (body, title = '會員專區') => page(title, `${body}<script>${COPY_JS}</script>`, 200, { 'Content-Security-Policy': HTML_CSP.replace("script-src 'none'", `script-src '${COPY_HASH}'`) });
const COPY_BOX = `<div class="copy"><p><b>私訊時照這樣填，貼給我就可以：</b></p><pre>我以前上過：＿＿＿（課名或截圖）
當初買課的 Email（忘了可以留空）：＿＿＿
現在登入官網的 Email：＿＿＿</pre><button type="button" class="gbtn" data-copy hidden>複製這段文字</button></div>`;
const LINE_BTN = `<p><a class="gbtn linebtn" href="${LINE_OA}" rel="noopener">私訊江江官方 LINE（@713kczfc）</a></p>`;
// 常見問題 v4（2026-12-21 精簡）：每題 [問題, 答案, 怎麼做（字串或步驟陣列，可省略）]；全部收合
const GUIDE_FAQ = [
  ['我該選哪一種？', '看你現在需要什麼。', '還在看看，先用免費會員。想持續跟上 AI 的變化，等付費會員開放。有一件事想完整學會，買那一堂課程。'],
  ['付費會員怎麼加入？在哪裡付款？', '付費會員還在規劃中，現在還不能加入，也還沒有付款的地方。', `費用和加入方式定了，會放在${PLUS_LINK}。現在先用免費會員，登入就是，不用付錢。`],
  ['2027 年起買的課，隔年還看得到嗎？更新要付錢嗎？', `可以，隔年一樣看得到。</p><p><b>2025、2026 年買的課</b>：官網目前只看得到課名和購買時間。出新版怎麼算，定了會寫在這裡。</p><p><b>一直看得到</b>：你買的課，加上一年內這一版的更新，沒有觀看期限。</p><p><b>一年內免費更新</b>：這一版和這個系列的 Skills 有更新，會自動給你、通知你，不用再付錢。</p><p><b>滿一年後的小更新</b>：不會自動給，也不會通知。想要的話，再付一點這門課的續訂費，跟付費會員的費用是分開的；不續訂，原本拿到的照樣可以看。</p><p><b class="ans">舉例</b>2027 年 3 月 1 日買課，到 2028 年 2 月底前，這一版的更新都會給你，之後照樣可以看；2028 年 3 月以後新出的更新，才需要續訂。</p><p><b>出了二代版</b>：算新的課程，不用整堂重買，買過舊版的人有升級價。不管你是上個月買還是前年買，內容重疊多少，就少付多少；每次的比例由江江判斷，改版時會公布。不想升級，原本買的照樣可以一直看。</p><p><b class="ans">舉例</b>二代版有一半跟你買過的一樣，你只付二代版一半的價格；如果有七成是全新的，就付七成。`],
  ['我以前在傳送門 Portaly 買過課，要怎麼看到？', '用當初買課的 Email 登入，就會自動出現。', [`想一下當初在${SHOP_FAQ}填的是哪個 Email`, `到${MEMBERS_LINK}，用那個 Email 做 Google 登入`, '上過的課會列在「已經完成的課程與服務」']],
  ['傳送門 Portaly 的 Email，跟我現在登入的不一樣，怎麼辦？', '官網只認 Email，不一樣就對不起來，要請我幫你接上。', `${LINE_LINK}，給我在${SHOP_FAQ}買課的 Email、現在登入的 Email、上過的課名。`],
  ['我買課用的不是 Google 信箱，怎麼登入？', '先用你平常的 Google 帳號登入，再請我把以前的課接過來。', `登入後${LINE_LINK}，給我買課的 Email、現在登入的 Email、上過的課名。`],
  ['我忘記當初用哪個 Email，或不是在傳送門 Portaly 報名的，怎麼辦？', `沒關係，不是在${SHOP_FAQ}報名的也可以，我用其他資料幫你查。`, `${LINE_LINK}，告訴我你在哪個課程群組、上過哪些課、現在登入的 Email，有付款或上課的截圖也可以一起傳。`],
  ['現在免費的內容，以後會變成要付費嗎？', '不會，只有標「限時免費」的例外。</p><p><b>一般公開的文章和 Skills</b>：維持公開，付費會員多拿到的是另外推出的進階內容。</p><p><b>標「限時免費」的講座回放和付費文章</b>：只免費開放幾天，到期後會變成付費會員專屬。'],
  // 登入範圍是 openid email profile，會存 Google 頭像網址（member.mjs），所以頭像要寫出來
  ['用 Google 登入，會拿走我什麼資料？', '只拿 Email、名字和 Google 頭像，用來認出你是誰。我不會拿到你的 Google 密碼。'],
].map(([q, a, how]) => fold(q, `<p><b class="ans">答案</b>${a}</p>${!how ? '' : Array.isArray(how) ? `<p><b class="ans">怎麼做</b></p><ol>${how.map(x => `<li>${x}</li>`).join('')}</ol>` : `<p><b class="ans">怎麼做</b>${how}</p>`}`)).join('');
// 買課期限（江江 2026-12-21 定）：買的內容加一年內的更新一直可以看；滿一年後新出的更新看不到、也不通知。
// 滿一年後的新版（同日定）：小更新續訂；二代版或進階版依新內容比例付升級價，由江江判斷。不寫金額折數。二代版不論買多久都不算免費更新，看內容重疊、不看時間
// ⚠️ 程式目前沒有「依購買日鎖定更新版本」的功能，開賣前要做
// 會員頁四區（江江 2026-12-21 定）：①Hero ②找回以前上過的課 ③2027 會員制度總表（說明都在總表的浮層裡）④常見問題；其他區塊放後面
// old：''＝沒對上課；'has'＝課已經列在上面；'own'＝有自己的內容但沒有課程紀錄；'none'＝讀不到購課紀錄（舊 session、讀檔失敗），第二區照樣出現（江江最在意這區），改中性寫法，不說沒上過課
const SEE_OLD = '目前先看得到你上過哪些課和購買時間，還不能在官網重看舊課教材。';
const oldBody = old => `${old === 'none' ? `<p>現在讀不到你的上課紀錄，請<a class="lk" href="${loginHref('/members/')}">重新登入一次</a>；還是沒看到就私訊我。</p>`
  : old === 'has'
  ? '<p>上面少了哪一堂，私訊我，我幫你接起來。</p>'
  : '<p><b>Email 跟買課時一樣</b>：登入後，上過的課會自動出現。</p><p><b>Email 不一樣，或忘記了</b>：私訊我，我幫你接起來。</p>'}${LINE_BTN}${fold('官網怎麼認 Email、私訊要寫什麼', `${old === 'none' ? '' : old === 'has' ? `<p>官網是<b>認 Email</b> 的，用別的 Email 買的課不會自動列出來。${SEE_OLD}</p>` : `<p>官網是<b>認 Email</b> 的。以前在${SHOP_LINK}買過的課，紀錄已經放進官網，不會因為改成會員制就不見。${SEE_OLD}</p>`}${COPY_BOX}`)}`;
const oldStudent = (old, own) => `<section class="sec" id="old-courses"><h2>${own ? '你以前上過的課，都接上了嗎？' : '以前上過江江的課？先把紀錄接回來'}</h2><div class="trust olds">${oldBody(old)}</div></section>`;
// 介紹頁用的小卡（2026-12-29 江江：放在「為什麼要做這樣的會員制度」旁邊，點進去那張卡會放大）
const oldCard = () => `<details class="oldc" id="old-courses"><summary><b>以前上過江江的課？先把紀錄接回來</b><span class="om">點開看怎麼做</span></summary>${oldBody('')}</details>`;
const guideHtml = () => `<section class="sec" id="guide"><h2>2027 年新的會員制度：四種會員差在哪</h2><p>講座回放和付費文章，什麼時候免費？看<a class="lk" href="/skills#how-to-watch">講座和文章怎麼看</a>。</p>${guideTable()}</section>
<section class="sec" id="guide-faq"><h2>常見問題</h2>${GUIDE_FAQ}</section>`;
// 付費會員標籤（標籤名沿用舊的 p3000，已有人在用，不改）
const PAID_TAG = 'role:member:p3000';
// 會員機制負責人（星星）：可以進會員訊息收件頁；跟 member-messages.mjs 的 MANAGER_TAG 同一個字串
const MANAGER_TAG = 'role:member:manager';
// 留訊息頁開場那句；跟 member-messages.mjs 的 NOTICE 同一句（那邊 import 本檔，這裡不能反過來 import，tests/member-messages 會比對兩邊一致）
export const MSG_NOTICE = '這裡的訊息會通知江江教練，由江江教練或官網管理員星星處理，請稍等一下。';
// 付費會員看得到的進階文章，新的放最上面；tests/member-access 會比對 functions/articles 的閘門，漏列就測試不過
export const PAID_ARTICLES = [
  ['/articles/trackable-marketing-qr-code/', "可以追蹤行銷的 QR code 怎麼做？｜多少人掃、從哪裡來都看得到，印出去還能改目的地"],
  ['/articles/one-image-four-panels-reuse/', "免費版 AI 生圖，額度很少怎麼省？｜一張圖畫四格，剪開重複用，再整理成 AI 找得到的圖庫"],
  ['/articles/muse-ai-connect-claude/', "Muse AI 跟 Claude 怎麼連？｜三種方式，不用另外買 API 金鑰"],
  ['/articles/ai-teaching-video-own-workstation/', "叫 AI 做教學影片，角色一直變、外語混在一起，怎麼辦？｜不用到處學工具，叫 AI 做一個你自己的分鏡腳本工作站"],
  ['/articles/ai-photo-denoise-resize/', "相機照片太大又有雜訊，怎麼請 AI 去雜訊、縮檔案，臉又不會像塑膠？｜四張 JPG 照片實測，該存多大、減多少雜訊"],
  ['/articles/aut-walkthrough-playbook/', "AI 使用者測試的完整流程：兩家 AI 各走一次，再互相挑錯｜AUT 提示詞、報告書範例和技能 Skills"],
  ['/articles/ai-safety-rules-file/', "怎麼讓 AI 改檔前先備份，改壞了退得回去？｜一份 AI 安全規則檔，附判級表、還原單、派工單、複驗提示詞與退回演練"],
  ['/articles/content-loop-playbook/', "怎麼給一個連結和想法，讓 AI 做完圖文並自己檢查？｜五個小迴圈的完整指令，加一張共用進度表"],
  ['/articles/website-moving-checklist/', "舊網站要搬家，怎麼確定沒有漏東西？｜六張派工單，從盤點、搬圖、轉址到退回，照著交給 AI 做"],
  ['/articles/ai-editor-thinking-engine/', "AI 又硬套規則？在規則檔補上這三句｜把「看情況」寫成條文：怎麼挑、怎麼問、怎麼寫、怎麼驗收、怎麼維護"],
  ['/articles/orca-learn-mechanism-not-install/', "好幾家 AI 一起做事，交件怎麼不打架？｜一張看板、三條規則、五步交件流程，附貼給 AI 就能用的設定"],
  ['/articles/storybook-storyboard-station/', "同一個主角，畫成一整本連續故事繪本｜分鏡台做法：總設定、一頁一幕、四選一，附動態繪本流程（打造中）與貼給 AI 就能用的技能 Skills"],
];
// 會員專屬影片（2026-12-28 江江：免費講座的回放給付費會員看）：檔案只在 R2，播放頁與登入檢查在 cloudflare/member-video.mjs
// 第三欄是限時開放的截止時間：以前登入就能看，之後自動只給付費會員；不開放就不寫
export const PAID_VIDEOS = [
  ['/members/videos/muse-1227/', 'Muse AI 可以用嗎？先想清楚，你拿什麼去換｜2026/12/27 講座，影片分四章', Date.parse('2027-01-06T00:00:00+08:00')],
];
// AI 雙週看：每一期一行，新的放最上面（江江 2026-12-29：會員專區列出以前每一期；試驗期免費公開，所以大家都看得到）。快訊會自動放最新一期
export const BIWEEKLY = [
  ['/articles/ai-biweekly-001/', '創刊號｜2026.12.15 到 12.31', 'Muse AI 的權限要一項一項開、被說 AI 取代的 19 家公司、2027 年只需要三個 Skill 嗎'],
];
const biweeklyHtml = () => `<section class="sec" id="biweekly"><h2>AI 雙週看</h2><p>每月 1 號和 16 號出一期，整理這兩週的重點。</p>${cap(BIWEEKLY.map(([h, x, n]) => `<li><a href="${esc(h)}">${esc(x)}</a><small>${esc(n)}</small></li>`), 5)}</section>`;
// 快訊（2026-12-29 江江：「小小的公告區…兩三個…你要去學會認會員」）：看身分挑，最多三則
//   for：course:xxx＝有那堂課標籤的人；paid＝付費會員；free＝沒登入與免費會員；all＝大家。排在前面的優先；from、until 是台灣時間的毫秒，過期自動不出現
//   新課預告要江江確認過才加進來；雙週看自動帶 BIWEEKLY 最新一期
const DAY = 86400000, tpDay = ms => new Date(ms + 8 * 3600000).toISOString().slice(0, 10), md = d => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
// 讀書會場次照 /courses/2026-12-10-claude-academy-reading/ 的課表，每週四晚上 8 點到 9 點；改課表兩邊要一起改
const READING = [['2026-12-31', '為什麼需要 AI 流暢度、4D 框架'], ['2027-01-07', '委派與描述，把任務交代清楚'], ['2027-01-14', '辨識與盡責，加測驗'], ['2027-01-21', 'Claude Code 101：安裝、日常流程、上下文管理'], ['2027-01-28', 'Claude Code 101：CLAUDE.md、技能包、Hook，加測驗']];
const paidSet = () => new Set(PAID_ARTICLES.map(([h]) => h));
const NEWS = (now, ups) => {
  const next = READING.find(([d]) => now < Date.parse(d + 'T21:00:00+08:00')), fresh = (ups || []).find(u => !u.skill && !BIWEEKLY.some(([h]) => h === u.url) && !paidSet().has(u.url));
  return [
    { for: ['course:ai-editing-desk', 'course:ai-editing-desk-muse'], kind: '剪輯課', title: PAID_ARTICLES.find(([h]) => h.includes('storybook-storyboard-station'))[1].split('｜')[0], href: '/articles/storybook-storyboard-station/', note: '剪輯課學員看得到全文，附貼給 AI 就能用的技能 Skills' },
    ...PAID_VIDEOS.filter(v => v[2]).map(([h, x, u]) => ({ for: ['free'], kind: '限時免費', title: x.split('｜')[0], href: h, note: `講座回放看到 ${endZh(u - 60e3)}（台灣時間），用 Google 登入就能看`, until: u })),
    { for: ['paid'], kind: '進階文章', title: PAID_ARTICLES[0][1].split('｜')[0], href: PAID_ARTICLES[0][0], note: '付費會員看得到全文' },
    { for: ['all'], kind: 'AI 雙週看', title: BIWEEKLY[0][1], href: BIWEEKLY[0][0], note: BIWEEKLY[0][2] },
    ...(next ? [{ for: ['all'], kind: '接下來上課', title: 'Claude 官方免費課直播讀書會', href: '/courses/2026-12-10-claude-academy-reading/', note: `${md(next[0])}（四）晚上 8 點，YouTube 直播，免費。這次讀：${next[1]}` }] : []),
    ...(fresh ? [{ for: ['all'], kind: '最新文章', title: fresh.title.split('｜')[0], href: fresh.url, note: `${md(fresh.date)} 發布` }] : []),
  ];
};
// 更新紀錄（江江 2026-12-29 定只列最近三十天）：從 site-index.json 自動產生（發布日有寫的文章與技能包），不用人工寫；讀不到就不顯示這一段
let upsCache = { t: 0, v: null };
async function loadUpdates(env, origin, now) {
  if (!env.ASSETS || typeof env.ASSETS.fetch !== 'function') return null;
  if (!upsCache.v || Math.abs(now - upsCache.t) > 600000) {
    try {
      const res = await env.ASSETS.fetch(new Request(origin + '/site-index.json'));
      if (!res.ok) return null;
      const v = ((await res.json()).items || []).filter(x => ['article', 'skill'].includes(x.type) && /^\d{4}-\d\d-\d\d$/.test(x.date || '') && /^\/(?!\/)/.test(x.url || '') && x.title)
        .map(x => ({ url: x.url, title: String(x.title), date: x.date, skill: x.type === 'skill' })).sort((a, b) => b.date.localeCompare(a.date));
      upsCache = { t: now, v };
    } catch { return null; }
  }
  const today = tpDay(now);
  return upsCache.v.filter(x => x.date <= today);
}
const upLis = list => { const paid = paidSet(); return `<ul class="ups">${list.map(u => `<li><time datetime="${u.date}">${md(u.date)}</time><span><a href="${esc(u.url)}">${esc(u.title.split('｜')[0])}</a>${paid.has(u.url) ? ' <b class="nk">付費會員</b>' : u.skill ? ' <b class="nk">Skills</b>' : ''}</span></li>`).join('')}</ul>`; };
const newsHtml = (id, now, ups) => {
  const paid = !!id && id.tags.includes(PAID_TAG), admin = !!id && id.admin;
  const mine = n => admin || n.for.some(f => f === 'all' || (f === 'paid' ? paid : f === 'free' ? !paid : !!id && id.tags.includes(f)));
  const WHO = { free: '只有免費會員和沒登入的人看得到', paid: '只有付費會員看得到', all: '大家都看得到' };
  const list = NEWS(now, ups).filter(n => (!n.until || now < n.until) && mine(n)).slice(0, admin ? 9 : 3);
  const month = (ups || []).filter(u => u.date > tpDay(now - 30 * DAY));
  const log = month.length ? fold(`最近三十天更新了 ${month.length} 篇`, upLis(month) + '<p><a class="lk" href="/articles">看全部文章</a></p>') : '';
  return !list.length && !log ? '' : `<section class="news" id="news"><h2>快訊</h2><ul>${list.map(n => `<li><span class="nk">${esc(n.kind)}</span><a class="lk" href="${esc(n.href)}">${esc(n.title)}</a><small>${esc(n.note)}${admin ? `｜${esc(WHO[n.for[0]] || '只有' + n.kind + '學員看得到')}` : ''}</small></li>`).join('')}</ul>${log}</section>`;
};
const paidHtml = () => `<h3 class="h3s">會員專屬影片</h3>${cap(PAID_VIDEOS.map(([h, x]) => `<li><a href="${esc(h)}">${esc(x)}</a></li>`), 5)}<h3 class="h3s">進階文章</h3>${cap(PAID_ARTICLES.map(([h, x]) => `<li><a href="${esc(h)}">${esc(x)}</a></li>`), 5)}`;
function showcasePage(show, news) {
  const demo = `<div class="demo" aria-label="會員首頁示意畫面"><span class="demo-tag">示意畫面｜數字與文章都是示意</span>
<div class="me"><span style="${AV_CSS};margin-right:0;width:44px;height:44px;font-size:22px" aria-hidden="true">🦊</span><div class="who"><b>你的暱稱</b><small>暱稱、頭像可以自己換</small></div></div>
<div class="tiles"><div class="tile t-mint"><b>4</b><span>讀完</span></div><div class="tile t-coral"><b>2</b><span>讀到一半</span></div><div class="tile t-peach"><b>6</b><span>收藏</span></div></div>
<ul class="plist">${progItem('#why-system', '示意文章：用 AI 整理會議紀錄', 62)}<li><a href="#why-system">示意文章：一人公司的 AI 工作流</a><small>推薦給你：因為你收藏過「AIAgent」的文章</small></li></ul>
<p style="margin:12px 0 0;font-size:15px;color:#6a635a">回到文章時：<span class="resume">上次讀到 62% <b>接著讀</b></span></p></div>`;
  return show(`<section class="hero"><div><span class="eyebrow">會員專區｜江江教練官網會員・免費</span>
<h1>免費登入，看專屬於你的內容</h1>
<p class="lead">用 Google 帳號免費登入。官網會記住你看過哪些文章、讀到哪裡、讀完幾篇，再依你的按讚、收藏和難度回饋，推薦下一篇。</p>
<div class="cta">${gBtn('/members/')}<small>免費・不用填信用卡・不用另設密碼・不公開 email</small></div>${TIERS}</div>${demo}</section>
${news}
${whySystem()}
${guideHtml()}
${WHY_JOIN}
<section class="sec"><p style="margin:0"><small>線上課「LINE 接 AI」可以買了，到<a class="lk" href="/online-course/">線上課</a>看內容和價格。拿到專屬連結的人，直接點連結就能進來，不用登入。</small></p></section>
<section class="sec" style="text-align:center"><h2>把下一次閱讀，接回這一次</h2><p>${gBtn('/members/')}</p></section>`);
}
// 會員區裡要登入才看得到的頁（私密項目、暱稱頁）：維持 401，給登入鈕，另附會員能做什麼的連結
const loginPage = ret => page('會員登入', `<section class="hero" style="display:block"><span class="eyebrow">江江教練官網會員</span><h1>這頁要先登入</h1>
<p class="lead">這頁要開通權限才看得到。學員和合作夥伴用 Google 登入後，會看到自己被開通的資料。</p><div class="cta">${gBtn(ret)}<a href="/members/">看看會員能做什麼</a></div></section>
<p><small>拿到專屬連結的人，直接點連結就能進來，不用登入。</small></p>`, 401);

export function areaConfig(env, host) {
  const base = memberConfig(env, host);
  const secret = String(env.ACCESS_SECRET || '');
  const files = env.MEMBER_FILES;
  const enabled = base.enabled && env.MEMBERS_AREA_ENABLED === '1' && secret.length >= 32 && !!files && typeof files.get === 'function';
  return { ...base, enabled, files, env };
}

// 「你正在進行的」進度（2026-12-20 江江：登入後第一區塊就是我現在正在進行的）：manifest 選填 progress {done,total,next}
// 格式不對就當沒填（不丟掉整筆），不猜數字
function parseProgress(p) {
  if (!p || typeof p !== 'object') return null;
  const ok = n => Number.isInteger(n) && n >= 0 && n <= 999;
  const out = {};
  if (ok(p.done) && ok(p.total) && p.total > 0 && p.done <= p.total) { out.done = p.done; out.total = p.total; }
  if (typeof p.next === 'string' && p.next.trim()) out.next = p.next.trim().slice(0, 60);
  return Object.keys(out).length ? out : null;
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
      loginOnly: it.loginOnly === true, scripts: it.scripts === true, current: it.current === true, progress: parseProgress(it.progress) });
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
// 只收課名與日期兩個欄位，長度設上限；格式不對的整筆略過，不擋整頁
export function validateLegacy(entry) {
  const list = entry && Array.isArray(entry.courses) ? entry.courses : [];
  const out = [];
  for (const c of list.slice(0, 100)) {
    const t = c && typeof c.t === 'string' ? c.t.trim().slice(0, 80) : '';
    const d = c && typeof c.d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(c.d) ? c.d : '';
    if (t) out.push({ t, d });
  }
  return out.sort((a, b) => a.d.localeCompare(b.d));
}
const AK_RE = /^[A-Za-z0-9_-]{43}$/;
// 讀不到檔、沒有 ak（ACCESS_SECRET 沒設）就當沒有紀錄；讀檔或 JSON 壞掉會丟錯，由呼叫端決定整段不顯示
export async function legacyCourses(files, ak) {
  if (!ak || !AK_RE.test(ak) || !files || typeof files.get !== 'function') return [];
  const raw = await loadJson(files, LEGACY_KEY) || {};
  const bind = own(raw.binds, ak);
  const froms = bind && Array.isArray(bind.froms) ? bind.froms.filter(f => typeof f === 'string' && AK_RE.test(f)).slice(0, 10) : [];
  const seen = new Map();
  for (const k of [ak, ...froms]) for (const c of validateLegacy(own(raw.buyers, k))) if (!seen.has(c.t)) seen.set(c.t, c);
  return [...seen.values()].sort((a, b) => a.d.localeCompare(b.d));
}
async function legacyCount(files) {
  const raw = await loadJson(files, LEGACY_KEY) || {};
  const n = o => o && typeof o === 'object' ? Object.keys(o).length : 0;
  return { buyers: n(raw.buyers), binds: n(raw.binds) };
}

// 標籤展開：role:<org>:manager 等於擁有該組織所有標籤；member 不是組織，收件管理者不會因此變成付費會員
export function tagMatches(userTags, allow) {
  const managers = userTags.filter(t => /^role:[a-z0-9-]+:manager$/.test(t)).map(t => t.split(':')[1]).filter(o => o !== 'member');
  return allow.some(a => userTags.includes(a) || managers.some(o => a === 'org:' + o || a.startsWith('role:' + o + ':')));
}

export function canSee(item, id) {
  if (id.admin) return true;
  if (id.tags.length && tagMatches(id.tags, item.allow)) return true;
  if (!item.loginOnly && id.link && id.link.items.includes(item.id)) return true;
  return false;
}

export const normCode = s => String(s || '').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}\p{C}_]/gu, '');
export function validatePasscodes(raw) {
  const out = [];
  const codes = raw && typeof raw.codes === 'object' && raw.codes ? raw.codes : {};
  for (const [slug, c] of Object.entries(codes)) {
    if (!SLUG_RE.test(slug) || !c || typeof c !== 'object' || c.revoked) continue;
    const norm = normCode(c.code);
    const tags = Array.isArray(c.tags) ? c.tags.filter(t => TAG_RE.test(t)) : [];
    const until = Date.parse(String(c.until || ''));
    const days = Number(c.days);
    if (norm.length < 2 || !tags.length || !Number.isFinite(until) || !(days >= 1 && days <= 3650)) continue;
    out.push({ slug, code: String(c.code).slice(0, 60), norm, label: String(c.label || slug).slice(0, 60), tags, until, days });
  }
  return out;
}
async function loadPasscodes(files) { return validatePasscodes(await loadJson(files, PASSCODES_KEY)); }
// 會員自己用密語拿到的標籤（存在 member:user 的 ptags，各自有到期日）
const livePtags = (u, now) => (Array.isArray(u && u.ptags) ? u.ptags : []).filter(p => p && TAG_RE.test(p.t) && Number(p.exp) > now);

// 線上課用（2026-12-09）：只查這位會員自己的標籤＝後台授權（沒撤銷）＋通關密語（沒到期），不碰連結 cookie、不算管理員。
// 讀不到授權檔就當沒有標籤（不解鎖，不會多給）。
export async function memberTags(files, u, now) {
  if (!u) return [];
  let tags = [];
  if (u.ak && files && typeof files.get === 'function') {
    const g = await findGrant(files, u.ak);
    if (g && !g.revoked && Array.isArray(g.tags)) tags = g.tags.filter(t => TAG_RE.test(t));
  }
  return [...new Set([...tags, ...livePtags(u, now).map(p => p.t)])];
}

export async function resolveIdentity(request, redis, cfg, now) {
  const files = cfg.files;
  const id = { user: null, admin: false, tags: [], label: '', masked: '', link: null, until: [] };
  const u = await currentUser(request, redis);
  if (u) {
    id.user = u; navUser.set(request, u);
    id.admin = await isAdmin(u, cfg);
    if (u.ak) {
      const g = await findGrant(files, u.ak);
      if (g) {
        if (!g.revoked && Array.isArray(g.tags)) { id.tags = g.tags.filter(t => TAG_RE.test(t)); id.label = String(g.label || ''); id.masked = String(g.masked || ''); }
      }
    }
    const pt = livePtags(u, now);
    if (pt.length) {
      // 有期限的權限：後台直接開通（沒有期限）已經涵蓋的就不列
      id.until = pt.filter(p => !tagMatches(id.tags, [p.t])).map(p => ({ t: p.t, exp: Number(p.exp), l: String(p.l || '') }));
      id.tags = [...new Set([...id.tags, ...pt.map(p => p.t)])];
      if (!id.label) id.label = [...new Set(pt.map(p => String(p.l || '')).filter(Boolean))].join('、');
    }
  }
  // 傳送門付費會員（2026-12-21）：月費還沒到期就等於有付費會員標籤；查不到就當沒有，不影響其他權限
  if (u && !id.tags.includes(PAID_TAG) && cfg.env) {
    try { if (await paidMember(cfg.env, u.sub, { fetchImpl: cfg.fetchImpl, now })) id.tags = [...id.tags, PAID_TAG]; } catch { /* 表還沒建或資料庫暫時讀不到 */ }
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
export const endZh = ms => { const o = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Taipei', year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(ms).map(x => [x.type, x.value])); return `${o.year} 年 ${Number(o.month)} 月 ${Number(o.day)} 日 ${o.hour}:${o.minute}`; };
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
  const face = d.picture ? `<img src="${esc(d.picture)}" alt="" width="56" height="56" style="${AV_CSS};margin-right:0;object-fit:cover" referrerpolicy="no-referrer">`
    : `<span style="${AV_CSS};margin-right:0" aria-hidden="true">${esc(d.emoji || [...String(d.name || '讀')][0])}</span>`;
  return `<div class="me">${face}<div class="who"><span class="eyebrow">我的資料</span><br><b>${esc(d.name)}</b>${u.nick ? '' : '<small>還沒取暱稱，先用 Google 名稱</small>'}</div>`
    + '<a class="gbtn" style="min-height:40px;padding:6px 18px;margin-left:auto" href="/members/profile/">改暱稱與頭像</a><a class="gbtn" style="min-height:40px;padding:6px 18px" href="/members/profile/#jy-logout">登出</a></div><p style="margin:8px 0 0"><small>你留言時大家看到的樣子，不會顯示 email。上課拿到通關密語？<a href="/members/join/">在這裡輸入</a>。有事要找江江？<a href="/members/contact/">留訊息給江江</a></small></p>';
}
// 會員專區第一區塊「你正在進行的」（2026-12-20）：status 寫「陪跑中／進行中」或 current:true 的項目做成大卡，
// 再加買過的線上課；都沒有就整段不出現。進度只顯示 manifest 有填的，沒填不編數字
const isNow = it => it.current || /陪跑中|進行中/.test(it.status || '');
export function nowHtml(seen, overview) {
  const kindOf = it => it.prefix && it.prefix.startsWith('companion/') ? ['陪跑網站', '進入我的陪跑網站 →']
    : it.href === '/online-course/' ? ['線上課程', '繼續上課 →']
    : it.allow.some(a => a.startsWith('course:')) ? ['課程教材', '打開課程教材 →'] : ['合作專案', '打開 →'];
  const cards = seen.filter(isNow).map(it => {
    const [label, go] = kindOf(it), pg = it.progress;
    const pct = pg && pg.total ? Math.round(pg.done / pg.total * 100) : null;
    return `<a class="nowcard" href="${esc(it.prefix ? '/members/' + it.prefix : it.href)}"><span class="eyebrow">${label}</span><b>${esc(it.title)}</b>`
      + (it.status ? `<span class="st">${esc(it.status)}</span>` : '')
      + (pct !== null ? `<span class="pg">進度：第 ${pg.done} 次，共 ${pg.total} 次</span><div class="bar"><i style="width:${pct}%"></i></div>` : '')
      + (pg && pg.next ? `<small>下一步：${esc(pg.next)}</small>` : '')
      + `<span class="go">${go}</span></a>`;
  });
  const owned = overview && overview.owned ? overview.owned : [];
  if (owned.length && !seen.some(it => isNow(it) && it.href === '/online-course/')) {
    const min = Math.round(owned.reduce((s, c) => s + (Number(c && c.minutes) || 0), 0));
    cards.push(`<a class="nowcard" href="/online-course/"><span class="eyebrow">線上課程</span><b>你的線上課</b><span class="st">可以看 ${owned.length} 堂${min ? `，共 ${min} 分鐘` : ''}</span><span class="go">繼續上課 →</span></a>`);
  }
  if (!cards.length) return '';
  return `<section class="now"><h2>你正在進行的</h2><p class="sub">你現在的陪跑、課程和進度，點進去就接著做。</p><div class="nowgrid">${cards.join('')}</div></section>`;
}
// 身分區塊（江江 2026-12-29：「你的身份很複雜，就會有好幾個區塊…這樣也好管理」）：一種身分一塊，有那個身分才出現。
// 要加新身分：在 BLOCKS 加一行、首頁組版的 parts 給內容就好。順序＝BLOCKS 的順序。這裡只管排版，能不能看照舊由 canSee 決定
const BLOCKS = [
  ['top', '最高管理者專區', '最高權限', '只有江江看得到。'],
  ['manager', '管理者專區', '管理者', '管理者看得到。'],
  ['coach', '陪跑專區', '陪跑客戶', '陪跑客戶看得到自己的陪跑網站。'],
  ['partner', '合作夥伴專區', '合作夥伴', '合作夥伴看得到跟自己有關的專案。'],
  ['course', '付費課程專區', '課程學員', '上過課、買過課的人，看得到自己的課。'],
  ['paid', '付費會員專區', '付費會員', '付費會員看得到。'],
  ['free', '免費會員專區', '', '登入就有，每個會員都看得到。'],
];
const block = ([key, title, , who], inner) => inner ? `<section class="sec blk b-${key}"><h2>${title}</h2><p class="sub">${who}</p>${inner}</section>` : '';
const itemBlock = it => it.prefix && it.prefix.startsWith('companion/') ? 'coach' : it.allow.some(a => a.startsWith('course:')) ? 'course'
  : it.allow.every(a => a.startsWith('role:member:')) ? 'paid' : 'partner';
// 會員專區「我的課程」：買過的、還沒買的都列；課程功能沒開就整段不出現
function coursesHtml(o) {
  if (!o) return { done: '', more: '' };
  const owned = o.owned.length
    ? cap(o.owned.map(c => `<li><a href="/online-course/">✅ ${esc(c.title)}</a>${c.source === 'member' ? '<span class="tag">會員權限</span>' : ''}<small>${c.minutes ? `${c.minutes} 分鐘` : ''}${c.playable ? '' : `${c.minutes ? '・' : ''}影片準備中`}</small></li>`), 5)
    : '<p class="empty">還沒有買過的課。</p>';
  const not = o.notOwned.length
    ? fold(`還沒買的線上課 <span class="tag">${o.notOwned.length} 堂</span>`, `<ul class="plist">${o.notOwned.map(c => `<li><a href="/online-course/">${esc(c.title)}</a><small>${c.offers.length ? c.offers.map(f => `${esc(f.title)} NT$${f.price}`).join('、') : '尚未開賣'}</small></li>`).join('')}</ul>`)
    : '';
  // 2026-12-09：有會員權限解鎖的課，標題改「可以看的」（不是每一堂都是買的）
  const head = o.owned.some(c => c.source === 'member') ? '可以看的' : '買過的';
  return { done: `<h3 class="h3s">我的課程：${head}</h3>${owned}`, more: not };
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
// 會員自己的首頁（2026-12-05 改版）：數字磚＋繼續閱讀＋推薦，其餘清單用 details 收起來；頁面不跑 JS
const linkList = (list, note, empty) => list && list.length
  ? `<ul class="plist">${list.map(a => `<li><a href="${esc(a.page)}">${esc(a.title)}</a>${note(a) ? `<small>${esc(note(a))}</small>` : ''}</li>`).join('')}</ul>`
  : `<p class="empty">${empty}</p>`;
// 清單太長就收起來（2026-12-20 江江：「如果太多都是在展開，不要拖太長」）：先顯示前 n 筆，其餘放「展開」
const cap = (lis, n = 5) => `<ul class="plist">${lis.slice(0, n).join('')}</ul>`
  + (lis.length > n ? fold(`展開其餘 ${lis.length - n} 筆`, `<ul class="plist">${lis.slice(n).join('')}</ul>`) : '');
function dashHtml(reco) {
  if (!reco) return '';
  const tiles = `<div class="tiles"><div class="tile t-mint"><b>${reco.doneCount}</b><span>讀完</span></div><div class="tile t-coral"><b>${reco.half.length}</b><span>讀到一半</span></div><div class="tile t-peach"><b>${reco.savedCount}</b><span>收藏</span></div></div>`;
  const half = reco.half.length ? cap(reco.half.map(a => progItem(a.page, a.title, a.pos)), 3)
    : '<p class="empty">還沒有讀到一半的文章。從<a href="/articles.html">文章</a>開始讀，讀過一半就會出現在這裡。</p>';
  const recs = reco.recs && reco.recs.length ? cap(reco.recs.map(a => `<li><a href="${esc(a.page)}">${esc(a.title)}</a>${a.reason ? `<small>${esc(a.reason)}</small>` : ''}</li>`), 5)
    : '<p class="empty">按過讚、收藏或選過難度之後，這裡會照你的喜好推薦。</p>';
  return { tiles, body: `<h3 class="h3s">推薦你看的文章</h3><p class="sub3">照你按的讚、收藏、難度挑的，每篇都寫了原因。</p>${recs}`
    + `<h3 class="h3s">繼續閱讀</h3><p class="sub3">讀過一半、還沒讀完的文章。</p>${half}`,
    folds: '<h3 class="h3s">我的紀錄</h3>'
      + fold(`我的收藏 <span class="tag">${reco.savedCount} 篇</span>`, linkList(reco.saved, () => '', '還沒有收藏。在文章底下按「⭐ 收藏」就會出現在這裡。'), true)
      + fold('上次看過', linkList(reco.lastSeen, a => a.t ? fmtDay(a.t) : '', '還沒有看過的紀錄。'))
      + fold(`讀完 <span class="tag">${reco.doneCount} 篇</span>`, linkList(reco.done, a => a.m ? '自己勾讀完' : '系統判定讀完', '還沒有讀完的文章。讀到文末會自動記，也可以自己勾「我讀完了」。'))
      + fold(`按讚過 <span class="tag">${reco.likedCount} 篇</span>`, linkList(reco.liked, () => '', '還沒有按讚過的文章。')) };
}
// 會員專區「你上過的課」（2026-12-19）：以前在傳送門買的課，用登入 Email 自動對上；對不上就請他私訊官方 LINE 補綁定
function legacyHtml(list) {
  if (list === null) return '';
  // 沒有對上的人：說明在第二區（oldStudent），這裡不重複
  if (!list.length) return '';
  const fmt = d => d ? d.slice(0, 7).replace('-', ' 年 ').replace(/ 0?(\d+)$/, ' $1 月') : '';
  return `<h3 class="h3s">你上過的課 <span class="tag">${list.length} 堂</span></h3><p class="sub3">這裡列的是課名和購買時間，目前還不能在官網重看教材。</p>${cap(list.map(c => `<li><b>✅ ${esc(c.t)}</b>${c.d ? `<small>${esc(fmt(c.d))}購買</small>` : ''}</li>`), 5)}`;
}
// 原本這裡有一段「你的紀錄只有你和江江看得到」，2026-12-21 江江說容易誤會，拿掉；完整說明在隱私說明頁

// 通關密語頁（2026-12-08）
// 邊讀邊數，超過上限就停（沒帶 Content-Length 的分段傳送也擋得住；氖哥 2026-12-08 第二輪審）
async function readSmall(request, max) {
  if (!request.body) return '';
  const reader = request.body.getReader();
  const parts = []; let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) { await reader.cancel().catch(() => {}); throw new RangeError('too large'); }
    parts.push(value);
  }
  const all = new Uint8Array(size); let o = 0;
  for (const p of parts) { all.set(p, o); o += p.byteLength; }
  return new TextDecoder().decode(all);
}
const INPUT_CSS = 'display:block;width:100%;box-sizing:border-box;margin-top:6px;font:inherit;padding:10px 14px;border:1px solid #d9cfbb;border-radius:12px;background:#fff';
function joinLanding(pc) {
  const ret = '/members/join/' + (pc ? '?c=' + pc.slug : '');
  const lead = pc ? '登入後，通關密語已經幫你填好，按「確認」就能看到課程資料。' : '登入後輸入課堂上拿到的通關密語，就能看到課程資料。';
  return page('加入會員', `<section class="hero" style="display:block"><span class="eyebrow">江江教練官網會員・免費</span>
<h1>${pc ? esc(pc.label) : '輸入通關密語'}</h1><p class="lead">先用 Google 帳號登入。${lead}</p>
<div class="cta">${gBtn(ret)}<small>免費・不用填信用卡・不用另設密碼・不公開 email</small></div></section>
<section class="sec trust"><h2 style="margin:0;font-size:19px">你的資料怎麼用</h2><ul>${PRIVACY_LI}</ul></section>`);
}
function joinForm(u, { code = '', nick = '', msg = '', joined = [] }, status = 200) {
  const d = memberDisplay(u) || { name: '讀者' };
  const err = msg ? `<p role="alert" style="background:#fdecea;border:1px solid #e85a4f;border-radius:12px;padding:10px 14px;margin:0 0 12px">${esc(msg)}</p>` : '';
  const have = joined.length ? `<p style="margin:0 0 12px"><small>你已經加入：${joined.map(esc).join('、')}</small></p>` : '';
  return page('加入會員', `<section class="hero" style="display:block"><span class="eyebrow">加入會員</span><h1 style="margin:6px 0 12px">歡迎，${esc(d.name)}</h1>${err}${have}
<form method="post" action="/members/join/" style="display:grid;gap:16px;max-width:520px">
<label>暱稱<small>（留言時大家看到的名字，之後可以再改；留空就先用 Google 名稱）</small><input name="nick" maxlength="20" value="${esc(nick)}" placeholder="${esc(u.name || '')}" style="${INPUT_CSS}"></label>
<label>通關密語<small>（沒有可以留空）</small><input name="code" maxlength="60" value="${esc(code)}" autocomplete="off" style="${INPUT_CSS}"></label>
<div class="cta"><button type="submit" class="btn" style="border:0;font:inherit;cursor:pointer">確認</button><a href="/members/">先跳過</a></div></form></section>`, status, { 'Content-Security-Policy': JOIN_CSP });
}
async function joinAdminList(redis, slug, pcs) {
  const pc = pcs.find(p => p.slug === slug);
  const [raw] = await redis(['ZRANGE', 'member:pc:' + slug, 0, 999, 'WITHSCORES']);
  const pairs = [];
  for (let i = 0; Array.isArray(raw) && i < raw.length; i += 2) pairs.push([raw[i], Number(raw[i + 1])]);
  const users = pairs.length ? await redis(...pairs.map(([s]) => ['GET', 'member:user:' + s])) : [];
  const rows = pairs.map(([s, t], i) => { let u = null; try { u = users[i] ? JSON.parse(users[i]) : null; } catch {} const d = u ? memberDisplay(u) : null;
    return `<tr><td>${esc(d ? d.name : '（資料不在）')}</td><td>${esc(u && u.nick ? u.name : '')}</td><td>${esc(fmtDay(t))}</td></tr>`; }).join('');
  return page('通關密語名單', `<h1>${esc(pc ? pc.label : slug)}</h1><p>共 ${pairs.length} 人用通關密語加入${pc ? `（密語「${esc(pc.code)}」）` : ''}。</p>
<table style="border-collapse:collapse;width:100%"><thead><tr><th align="left">暱稱</th><th align="left">Google 名稱</th><th align="left">加入時間</th></tr></thead><tbody>${rows}</tbody></table>
<p><a href="/members/">回會員專區</a></p>`);
}
async function handleJoin({ request, url, redis, cfg, id, now, items }) {
  if (request.method === 'POST') {
    if (request.headers.get('Origin') !== url.origin) return denied();
    const cl = request.headers.get('Content-Length');
    if (cl !== null && !(/^\d{1,4}$/.test(cl) && Number(cl) <= 2000)) return denied();
    if (!id.user) return joinLanding(null);
    const sub = id.user.sub;
    const rl = `member:rl:${sub}:j${Math.floor(now / 600_000)}`;
    const [cnt] = await redis(['INCR', rl], ['EXPIRE', rl, 700]);
    if (Number(cnt) > 10) return page('稍後再試', '<h1>試太多次了，請十分鐘後再試</h1><p><a href="/members/">回會員專區</a></p>', 429);
    let fd;
    try { fd = new URLSearchParams(await readSmall(request, 2000)); } catch { return denied(); }
    const codeIn = String(fd.get('code') || '').slice(0, 60), nickIn = String(fd.get('nick') || '').slice(0, 60);
    const [fresh] = await redis(['GET', 'member:user:' + sub]);
    if (!fresh) return joinLanding(null);
    const stored = JSON.parse(fresh);
    const joinedNow = livePtags(stored, now).map(p => p.l).filter(Boolean);
    const again = (msg, status) => joinForm(stored, { code: codeIn, nick: nickIn, msg, joined: [...new Set(joinedNow)] }, status);
    const nc = await checkNick(nickIn, stored, cfg);
    if (nc.error) return again(nc.error, 400);
    let pc = null;
    if (normCode(codeIn)) {
      pc = (await loadPasscodes(cfg.files)).find(p => p.norm === normCode(codeIn) && p.until >= now) || null;
      if (!pc) return again('這組通關密語不對，或已經過期，請再確認一次。', 400);
    }
    const next = { ...stored };
    if (nc.nick && nc.nick !== stored.nick) {
      // 改暱稱跟 /member/profile 共用每日次數（氖哥 2026-12-08 審：免得從這裡繞過）
      const kday = `member:rl:${sub}:p${Math.floor(now / 86_400_000)}`;
      const [pc2] = await redis(['INCR', kday], ['EXPIRE', kday, 90_000]);
      if (Number(pc2) > 10) return again('今天改暱稱太多次了，明天再試；通關密語可以先把暱稱欄留空再送一次。', 429);
      const taken = await claimNick(redis, sub, nc.nick, now);
      if (taken) return again(taken, 409);
      next.nick = nc.nick;
    }
    const cmds = [];
    if (pc) {
      const exp = now + pc.days * 86_400_000;
      // 同一個標籤效期只延長不縮短；過期的先清掉，超過 50 筆留最晚到期的（氖哥 2026-12-08 審）
      const live = livePtags(stored, now);
      const prev = new Map(live.filter(p => pc.tags.includes(p.t)).map(p => [p.t, Number(p.exp)]));
      const keep = live.filter(p => !pc.tags.includes(p.t));
      const fresh = pc.tags.map(t => ({ t, exp: Math.max(exp, prev.get(t) || 0), s: pc.slug, l: pc.label, at: now }));
      next.ptags = [...fresh, ...keep.sort((x, y) => Number(y.exp) - Number(x.exp)).slice(0, Math.max(0, 50 - fresh.length))];
      cmds.push(['ZADD', 'member:pc:' + pc.slug, now, sub]);
    }
    if (pc || next.nick !== stored.nick) await redis(['SET', 'member:user:' + sub, JSON.stringify(next)], ...cmds);
    if (!pc) return new Response(null, { status: 303, headers: secureHeaders({ Location: '/members/' }) });
    const opened = listFor(items, { admin: false, tags: pc.tags, link: null });
    const links = KINDS.flatMap(k => opened[k]).map(it => `<li><a href="${esc(it.href)}">${esc(it.title)}</a></li>`).join('');
    return page('加入成功', `<section class="hero" style="display:block"><span class="eyebrow">加入成功</span><h1 style="margin:6px 0 12px">你已經加入「${esc(pc.label)}」</h1>
${links ? `<p class="lead">現在看得到這些資料：</p><ul class="plist">${links}</ul>` : '<p class="lead">課程資料整理好之後，會出現在會員專區。</p>'}
<p style="margin-top:16px"><a class="btn" href="/members/">到會員專區</a></p></section>`);
  }
  const pcs = await loadPasscodes(cfg.files);
  const list = url.searchParams.get('list');
  if (list !== null) {
    if (!id.admin || !SLUG_RE.test(list)) return denied();
    return joinAdminList(redis, list, pcs);
  }
  const c = url.searchParams.get('c') || '';
  const pc = SLUG_RE.test(c) ? pcs.find(p => p.slug === c && p.until >= now) || null : null;
  if (!id.user) return joinLanding(pc);
  const joined = [...new Set(livePtags(id.user, now).map(p => p.l).filter(Boolean))];
  return joinForm(id.user, { code: pc ? pc.code : '', nick: id.user.nick || '', joined });
}

// 預覽區（2026-12-21 江江：「不要再做分頁了，太複雜…我點上面不同的頭像，就可以展開來他登入後的樣子…下面那一區全都是預覽區」）：
// 只在會員頁最底下，五個頭像點了原地展開，陪跑站、合作專案也在裡面展開。展開靠網址的 #pv-身分（CSS :target），不用 JS。
// 內容用會員首頁同一段程式畫（deps.demoKey），首頁改了這裡就跟著改；資料全在 member-demo.mjs，不讀任何真的會員或專案資料
const demoCard = key => { const d = DEMOS[key]; return `<div class="pv"><div class="pvp"><img src="${d.user.picture}" alt="" loading="lazy"><div><p class="wh">${d.user.name}<span class="pvb">${d.real ? '真實合作夥伴' : '模擬角色'}</span></p><p>${d.who}</p></div></div><p><small style="color:#e8dfc9">${d.real ? '' : '模擬角色，人名、公司、日期和內容都不是真的。'}${d.note || ''}</small></p></div>`; };
const demoSite = key => { const e = Object.entries(DEMO_SITES).find(([, s]) => s.back === key); return e ? `<div class="pvs" id="${e[0]}">${e[1].body}<p><a class="btn" href="#top">收起來</a></p></div>` : ''; };
const demoPanel = (key, body) => {
  const links = { 'companion/demo/': '#coach-site', 'partners/demo/': '#partner-site', 'courses/demo/': '#demo-course', 'profile/': '#top', 'join/': '#top' };
  let h = body; for (const [a, z] of Object.entries(links)) h = h.replaceAll(`href="/members/${a}"`, `href="${z}"`);
  // 五個人放在同一頁，id 加上身分才不會重複；大標題降一級
  h = h.replace(/\bid="([^"]+)"/g, (m, x) => `id="pv-${/-site$/.test(x) ? '' : key + '-'}${x}"`).replace(/href="#([^"]+)"/g, (m, x) => `href="#pv-${x === 'top' ? key : (/-site$/.test(x) ? '' : key + '-') + x}"`).replace(/<h1/g, '<h2 class="dh"').replace(/<\/h1>/g, '</h2>');
  return `<div class="pvx" id="pv-${key}">${demoCard(key)}${h}<p style="text-align:center;margin:24px 0 0"><a class="btn" href="#preview">收起來</a></p></div>`;
};
const PICKER = `<nav class="pick5" aria-label="選一種身分">${Object.entries(DEMOS).map(([k, x]) => `<a href="#pv-${k}"><img src="${x.user.picture}" alt="" width="72" height="72"><b>${x.name}</b></a>`).join('')}</nav>`;
const PICK_CSS = Object.keys(DEMOS).map(k => `#preview:has(#pv-${k}:target) .pick5 a[href="#pv-${k}"],#preview:has(#pv-${k} :target) .pick5 a[href="#pv-${k}"]`).join(',') + '{background:#f2b705;border-color:#f2b705}';
let previewCache = '';
async function previewHtml(context, deps) {
  if (!previewCache) {
    const url = new URL('/members/', context.request.url), panels = [];
    for (const key of Object.keys(DEMOS)) panels.push(demoPanel(key, await handleMembers({ request: new Request(url), env: context.env }, { ...deps, demoKey: key })));
    previewCache = `<section class="sec" id="preview"><style>${DEMO_CSS}${PICK_CSS}</style><h2>登入之後，你會看到什麼？</h2><p class="wl">點一個頭像，下面就會展開他登入後的樣子。</p>${PICKER}${panels.join('')}</section>`;
  }
  return previewCache;
}
// 登入後不放整段介紹（2026-12-21 江江：「登入之後…他就不會有底下那個介紹頁了」），只留一個連結；介紹單獨一頁，不用登入也能看
const ABOUT_ENTRY = '<section class="sec"><a class="g5" href="/members/about/"><b>會員制度說明</b><span>四種會員差在哪、常見問題</span></a></section>';
const aboutPage = () => membersPage(`<h1>會員制度說明</h1>${TIERS}${whySystem()}${guideHtml()}${WHY_JOIN}<p style="margin-top:28px"><a class="gbtn" href="/members/">回會員專區</a></p>`, '會員制度說明');
export async function handleMembers(context, deps = {}) {
  const { request, env } = context, res = await membersInner(context, deps);
  // 介紹頁這類不必查身分的頁，也要看得出有沒有登入；查不到就照未登入顯示，不影響頁面
  if (request.method === 'GET' && !navUser.has(request) && res.status === 200 && readCookie(request, '__Host-jy_sess')) {
    try { const cfg = areaConfig(env, new URL(request.url).hostname), u = cfg.enabled && await currentUser(request, redisClient(cfg, deps.fetch || fetch)); if (u) navUser.set(request, u); } catch {}
  }
  return withNav(request, await withReturn(request, await openText(env, res)));
}
// 從別頁點「會員登入」過來（/members/?return=原本那頁）：登入後回到原本在看的那一頁（2026-12-29 江江）
export function returnPath(value) {
  const v = String(value || '');
  if (!v.startsWith('/') || v.startsWith('//') || v.includes('\\') || /[\u0000-\u001f]/.test(v) || v.length > 300) return '';
  let p; try { p = new URL(v, 'https://x.invalid'); } catch { return ''; }
  return p.origin !== 'https://x.invalid' || /^\/members?(\/|$)/.test(p.pathname) ? '' : p.pathname + p.search;
}
async function withReturn(request, res) {
  const url = new URL(request.url);
  if (request.method !== 'GET' || res.status !== 200 || !url.searchParams.has('return') || !/^\/members\/(about\/)?$/.test(url.pathname) || navUser.has(request)) return res;
  const ret = returnPath(url.searchParams.get('return'));
  if (!ret) return res;
  const html = (await res.text()).split(`"${loginHref('/members/')}"`).join(`"${loginHref(ret)}"`);
  return new Response(html, { status: res.status, headers: res.headers });
}
async function membersInner(context, deps) {
  const { request, env } = context;
  const fetchImpl = deps.fetch || fetch;
  const now = deps.now ? deps.now() : Date.now();
  const url = new URL(request.url);
  const cfg = areaConfig(env, url.hostname);
  if (!cfg.enabled) return page('會員專區尚未開放', '<h1>會員專區尚未開放</h1><p><a href="/">回首頁</a></p>', 503);
  const parsed = parseMemberPath(url.pathname);
  const isJoinPost = request.method === 'POST' && parsed && parsed.rel === 'join/';
  if (!['GET', 'HEAD'].includes(request.method) && !isJoinPost) return new Response('method not allowed', { status: 405, headers: secureHeaders({ Allow: 'GET, HEAD' }) });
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
    // 五分鐘說明的網頁版已下架（改做影片），發出去過的舊網址轉到會員頁的說明段
    if (parsed.rel === 'guide' || parsed.rel === 'guide/') return new Response(null, { status: 302, headers: secureHeaders({ Location: '/members/about/#why-system' }) });
    if (parsed.rel === 'plus') return new Response(null, { status: 301, headers: secureHeaders({ Location: '/members/plus/' }) });
    if (parsed.rel === 'plus/') {
      const sc = subConfig(env);
      if (!sc.ready) return plusPage();
      const id = await resolveIdentity(request, redis, cfg, now), mine = !!id.user && await hasSubscription(env, id.user.sub);
      if (!sc.sell && !mine) return plusPage();
      return plusOpenPage({ user: id.user, sell: sc.sell, other: !mine && id.tags.includes(PAID_TAG) });
    }
    // 預覽分頁已收回會員頁最底下，舊網址轉到同一個人展開的位置
    if (/^preview(\/|$)/.test(parsed.rel)) {
      const want = parsed.rel.slice(8).replace(/\/$/, '') || url.searchParams.get('as') || '';
      return new Response(null, { status: 302, headers: secureHeaders({ Location: '/members/#' + (Object.hasOwn(DEMOS, want) || Object.hasOwn(DEMO_SITES, want) ? 'pv-' + want : 'preview') }) });
    }
    if (parsed.rel === 'about') return new Response(null, { status: 301, headers: secureHeaders({ Location: '/members/about/' }) });
    if (parsed.rel === 'about/') return aboutPage();
    const demoKey = deps.demoKey || ''; // 只有 previewHtml 會傳，網址帶不進來
    const demo = demoKey ? DEMOS[demoKey] : null;
    const preview = demo || parsed.rel !== '' ? '' : await previewHtml(context, deps).catch(() => '');
    const show = demo ? body => body : body => membersPage(body + preview);
    const id = demo ? { user: { sub: 'demo', ...demo.user }, tags: (demo.tags || []).map(x => x === 'PAID' ? PAID_TAG : x), link: null, admin: false, label: demo.label || '', masked: '' } : await resolveIdentity(request, redis, cfg, now);
    const ups = !demo && parsed.rel === '' ? await loadUpdates(env, url.origin, now) : null;
    // 靜態頁（免費資源）問：這個人是不是付費會員，付費的就不顯示限時免費。管理者要看得到全部，回 false
    if (parsed.rel === 'me.json') return new Response(JSON.stringify({ paid: !!id.user && !id.admin && id.tags.includes(PAID_TAG) }), { status: 200, headers: secureHeaders({ 'Content-Type': 'application/json; charset=utf-8' }) });
    if (parsed.rel === 'profile' || parsed.rel === 'profile/') {
      if (parsed.rel === 'profile') return new Response(null, { status: 301, headers: secureHeaders({ Location: '/members/profile/' }) });
      if (!id.user) return loginPage('/members/profile/');
      return page('暱稱與頭像', '<h1>我的資料</h1><p><small>要換帳號，按暱稱旁邊的「登出」。</small></p><div id="jy-profile"><p><small>載入中…</small></p></div><p><a href="/members/">回會員專區</a></p><script src="/member-comments.js?v=20261229" defer></script><script src="/member-nav.js?v=20261229c" defer></script>',
        200, { 'Content-Security-Policy': PROFILE_CSP });
    }
    // 留訊息給江江（2026-12-29）：會員登入後留訊息，回覆也在這頁看；收件頁只給處理的人（管理員、會員機制負責人）
    // 兩頁跟暱稱頁一樣只載入站內腳本、只連站內 API；資料全部由 /member/messages* 給，頁面本身不放任何人的訊息
    if (parsed.rel === 'contact' || parsed.rel === 'inbox') return new Response(null, { status: 301, headers: secureHeaders({ Location: '/members/' + parsed.rel + '/' }) });
    if (parsed.rel === 'contact/') {
      if (!id.user) return page('留訊息給江江', `<section class="hero" style="display:block"><span class="eyebrow">江江教練官網會員</span><h1>留訊息給江江</h1><p class="lead">登入會員後就可以直接留訊息。${MSG_NOTICE}</p><div class="cta">${gBtn('/members/contact/')}<a href="/members/">看看會員能做什麼</a></div></section><p><small>免費會員也可以留，用 Google 帳號登入就好。</small></p>`, 401);
      return page('留訊息給江江', `<h1>留訊息給江江</h1><p><b>${MSG_NOTICE}</b></p><div id="jy-contact"><p><small>載入中…</small></p></div><noscript><p>這一頁要開啟 JavaScript 才能留訊息。也可以<a href="${LINE_OA}" rel="noopener">私訊官方 LINE</a>。</p></noscript><p><a href="/members/">回會員專區</a></p><script src="/member-messages.js?v=20261229f" defer></script>`,
        200, { 'Content-Security-Policy': PROFILE_CSP });
    }
    if (parsed.rel === 'inbox/') {
      if (!id.user) return loginPage('/members/inbox/');
      if (!(id.admin || id.tags.includes(MANAGER_TAG))) return denied(id, url.pathname);
      return page('會員訊息收件頁', '<h1>會員訊息收件頁</h1><p><small>只有江江和會員機制負責人看得到。在這裡回覆，會員回到「留訊息給江江」那一頁就看得到。</small></p><div id="jy-inbox"><p><small>載入中…</small></p></div><p><a href="/members/">回會員專區</a></p><script src="/member-messages.js?v=20261229f" defer></script>',
        200, { 'Content-Security-Policy': PROFILE_CSP });
    }
    if (parsed.rel === 'join') return new Response(null, { status: 301, headers: secureHeaders({ Location: '/members/join/' + url.search }) });
    const items = demo ? demo.items || [] : await loadManifest(cfg.files);
    if (parsed.rel === 'join/') return handleJoin({ request, url, redis, cfg, id, now, items });
    if (parsed.rel === '' || demo) {
      // 文章推薦（2026-12-02）：只影響首頁顯示；hasIdentity／canSee 不動，一般登入讀者看不到任何私密項目
      const reco = demo ? demo.reco : id.user ? await landingData(redis, env, url.origin, id.user.sub, now).catch(() => null) : null;
      const dash = id.user ? dashHtml(reco) : null;
      // 我的資料＋我的課程（2026-12-05）：暱稱、頭像沿用留言區那套；課程列出買過的與還沒買的
      const overview = !demo && id.user && deps.courseOverview ? await deps.courseOverview(env, id.user).catch(() => null) : null;
      // 沒有 ak（ACCESS_SECRET 沒設）就整段不出現；讀檔失敗也不出現，不誤導成「沒上過課」
      const legacy = demo ? demo.legacy || [] : id.user && id.user.ak ? await legacyCourses(cfg.files, id.user.ak).catch(() => null) : null;
      const w = who(id);
      const tagLine = w.label && (id.tags.length || id.link) ? `<p style="margin:10px 0 0"><small>${esc(w.label)}${w.masked ? ` ${esc(w.masked)}` : ''}</small></p>` : '';
      const nowSec = id.admin ? '' : nowHtml(items.filter(it => canSee(it, id)), overview);
      const seen = hasIdentity(id) ? items.filter(it => canSee(it, id)) : [];
      const crs = coursesHtml(overview);
      const lisOf = key => seen.filter(it => itemBlock(it) === key).map(it => `<li><a href="${esc(it.prefix ? '/members/' + it.prefix : it.href)}">${esc(it.title)}</a>${it.status ? `<small>${esc(it.status)}</small>` : ''}</li>`);
      const hasTag = re => id.tags.some(tg => re.test(tg));
      const none = `<p class="empty">目前沒有項目。${id.admin || demo ? '' : `找不到你的資料，就${LINE_LINK}。`}</p>`;
      const listOr = (key, own) => { const lis = lisOf(key); return lis.length ? cap(lis, 5) : own || id.admin ? none : ''; };
      const ownsCourse = !!(overview && overview.owned.length);
      const isPaid = !!id.user && (id.admin || id.tags.includes(PAID_TAG));
      const isManager = !!id.user && (id.admin || id.tags.includes(MANAGER_TAG));
      const courseLis = lisOf('course'), courseInner = (id.user ? legacyHtml(legacy) + (ownsCourse ? crs.done : '') : '') + (courseLis.length ? `<h3 class="h3s">課程教材</h3>${cap(courseLis, 5)}` : '');
      const parts = {
        manager: isManager ? '<ul class="plist"><li><a href="/members/inbox/">會員訊息收件頁</a><small>會員留給江江的訊息，在這裡看、在這裡回</small></li></ul>' : '',
        coach: listOr('coach', false),
        partner: listOr('partner', hasTag(/^(org:|role:(?!member:))/) && !lisOf('coach').length || (!id.user && !!id.link && !seen.length)),
        course: courseInner || (hasTag(/^course:/) || id.admin ? none : ''),
        paid: (isPaid ? paidHtml() : '') + (lisOf('paid').length ? cap(lisOf('paid'), 5) : ''),
        free: id.user ? (dash ? dash.body : demo ? '' : '<p class="empty">從<a href="/articles.html">文章</a>開始讀，讀過、收藏過的會出現在這裡。</p>') + (ownsCourse ? '' : crs.done) + crs.more + (dash && (!demo || demoKey === 'free') ? dash.folds : '') : '',
      };
      const idNames = BLOCKS.filter(([k, , name]) => name && (k === 'top' ? id.admin : !id.admin && parts[k])).map(([, , name]) => name);
      const kindLine = !id.user ? '' : idNames.length ? `<p class="ids">你的身分：${idNames.map(x => `<b>${x}</b>`).join('')}${demo ? '' : '<a href="/members/about/#guide">看會員對照表</a>'}</p>`
        : `<p class="ids">你現在是免費會員。${demo ? '' : '<a href="/members/about/#guide">看會員對照表</a>'}</p>`;
      const ends = new Map();
      for (const p of id.until || []) { const name = p.t === PAID_TAG ? '付費會員' : p.l; if (name) ends.set(name, Math.max(p.exp, ends.get(name) || 0)); }
      const untilLine = ends.size ? `<p style="margin:6px 0 0"><small>${[...ends].map(([name, exp]) => `${esc(name)}：${endZh(exp)} 到期（台灣時間）`).join('；')}</small></p>` : '';
      // 沒有付費權限的人：知道付費內容有哪些（星星 2026-12-29 實測回報「不知道付費文章有幾篇」）
      if (id.user && !demo && !isPaid) parts.free += fold(`付費會員看得到的內容 <span class="tag">文章 ${PAID_ARTICLES.length} 篇、影片 ${PAID_VIDEOS.length} 支</span>`, `<p><small>付費會員還在規劃中，現在還不能加入。</small></p><h3 class="h3s">會員專屬影片</h3><ul class="plist">${PAID_VIDEOS.map(([h, x, u]) => `<li><a href="${esc(h)}">${esc(x)}</a>${now < u ? `<small>限時開放：到 ${endZh(u - 60e3)} 為止，登入就能看</small>` : ''}</li>`).join('')}</ul><h3 class="h3s">進階文章</h3><p class="sub3">點進去可以先看公開的部分。</p><ul class="plist">${PAID_ARTICLES.map(([h, x]) => `<li><a href="${esc(h)}">${esc(x)}</a></li>`).join('')}</ul>`);
      const hello = id.user ? (memberDisplay(id.user) || {}).name : '';
      const head = id.user ? `<section class="hero" style="display:block"><h1 style="margin:0">會員專區</h1><p style="margin:4px 0 14px">歡迎你回來${hello ? `，${esc(hello)}` : ''}！</p>${nowSec}${profileHtml(id.user)}${tagLine}${kindLine}${untilLine}${dash ? dash.tiles : ''}</section>` : '';
      const blocksHtml = keys => BLOCKS.filter(([k]) => keys.includes(k)).map(b => block(b, parts[b[0]])).join('');
      const userBody = demo ? demoSite(demoKey) + (demoKey === 'partner' ? partnerTable() : '') + (demo.blocks || '') + blocksHtml(['paid']) + (demo.after || '') + blocksHtml(['coach', 'partner', 'course', 'free'])
        : blocksHtml(['manager', 'coach', 'partner', 'course', 'paid', 'free']);
      // 有自己的東西（標籤、專屬連結、買過或上過課）就先看自己的，會員制度介紹接在下面；什麼都沒有的免費會員 Hero 後直接看介紹
      const hasOwn = hasIdentity(id) || !!(legacy && legacy.length) || !!(overview && overview.owned && overview.owned.length);
      const hasCourse = !!((legacy && legacy.length) || (overview && overview.owned && overview.owned.some(c => c && c.source !== 'member')));
      const oldKind = id.user && legacy === null ? 'none' : hasCourse ? 'has' : hasOwn ? 'own' : '';
      const userTail = id.user && !demo ? ABOUT_ENTRY : '';
      // 只用專屬連結進來的人：提示用 Google 登入就有推薦與閱讀紀錄
      const linkLogin = !id.user && id.link ? `<section class="sec trust"><h2 style="margin:0;font-size:19px">想要推薦文章與閱讀紀錄？</h2><p style="margin:6px 0 12px;font-size:16px">用 Google 登入，就會記住你讀到哪，並依你按的讚、收藏、難度推薦文章。</p>${gBtn('/members/')}</section>` : '';
      if (demo) return show(head + userBody + userTail);
      if (!hasIdentity(id)) {
        if (id.user) return show(head + newsHtml(id, now, ups) + userBody + biweeklyHtml() + oldStudent(oldKind, hasOwn) + userTail);
        return showcasePage(show, newsHtml(null, now, ups));
      }
      const names = { notice: '該你注意的', doc: '該你看的', recommend: '推薦你看的', todo: '你要做的' };
      const render = list => Object.entries(list).filter(([, v]) => v.length).map(([k2, v]) => `<h3>${names[k2]}</h3><ul>${v.map(x =>
        `<li><a href="${esc(x.href)}">${esc(x.title)}</a>${x.status ? ` <small>${esc(x.status)}</small>` : ''}${x.purpose.length ? ` <small>可拿去：${esc(x.purpose.join('、'))}</small>` : ''}</li>`).join('')}</ul>`).join('') || '<p>目前沒有項目。</p>';
      if (!id.admin) return show((head || `<section class="hero" style="display:block"><h1 style="margin:0">會員專區</h1><p style="margin:8px 0 0">${esc(w.label || '你好')}${w.masked ? ` <small>${esc(w.masked)}</small>` : ''}</p>${nowSec}</section>`) + newsHtml(id, now, ups) + userBody + biweeklyHtml() + oldStudent(oldKind, hasOwn) + (userTail || ABOUT_ENTRY) + linkLogin);
      // 最高管理者（江江 2026-12-29：「讓我的界面跟大家看起來一樣，只是多一塊最高管理者專區」）：?as=標籤 只給管理員用，模擬那個標籤的人看到的清單
      const tagsIn = prefix => [...new Set(items.flatMap(i => i.allow).filter(t => t.startsWith(prefix)))].sort();
      const as = url.searchParams.get('as') || '';
      const sim = TAG_RE.test(as) ? as : '';
      const simId = { admin: false, tags: [sim], link: null };
      const simList = sim ? nowHtml(items.filter(it => canSee(it, simId)), null) + render(listFor(items.filter(it => !isNow(it)), simId)) : '';
      const pick = (prefix, label) => {
        const tags = tagsIn(prefix);
        if (!tags.length) return `<p><small>還沒有登記${label}。</small></p>`;
        return `<p>${tags.map(tg => `<a class="btn" style="margin:0 6px 6px 0" href="/members/?as=${encodeURIComponent(tg)}">${esc(tg.split(':').slice(1).join(':'))}</a>`).join('')}</p>`
          + (sim && sim.startsWith(prefix) ? `<div class="sim"><p><small>模擬畫面：「${esc(sim)}」的人登入後看到的</small></p>${simList}</div>` : '');
      };
      const agg = await aggTop(redis, env, url.origin, now).catch(() => null);
      // 讀者閱讀紀錄（2026-12-05 江江：「我能不能记录某个人他读过哪些文章」）：最近的讀者，點進去看那個人讀過、讚過、收藏過什麼
      const rq = url.searchParams.get('reader') || '';
      const readers = await recentReaders(redis).catch(() => null);
      const detail = /^[A-Za-z0-9_-]{1,64}$/.test(rq) ? await readerDetail(redis, env, url.origin, rq, now).catch(() => null) : null;
      const readersHtml = !readers ? '' : '<p id="readers"><small>最近有動作的讀者，點名字看他讀過、讚過、收藏過哪些文章。只有你看得到。</small></p>'
        + (readers.length ? `<ol>${readers.map(r => `<li><a href="/members/?reader=${encodeURIComponent(r.sub)}#readers">${esc(r.name)}</a> <small>${esc(fmtDay(r.t))}・閱讀紀錄 ${r.reads} 篇</small></li>`).join('')}</ol>` : '<p><small>還沒有。</small></p>')
        + (detail ? `<div class="sim"><p><b>${esc(detail.name)}</b> 的紀錄</p>${readingHtml(detail, true)}${listBlock('收藏過', detail.savedAll, detail.savedCount)}${listBlock('分享過', detail.shared)}</div>` : '');
      const aggNames = { done: '最多人讀完', like: '最多讚', save: '最多收藏', share: '最多分享', hard: '最多人說太難', easy: '最多人說太簡單' };
      const aggHtml = !agg ? '' : '<p><small>只有次數，不顯示是誰。</small></p>' + Object.entries(aggNames).map(([k2, label]) =>
        `<h4>${label}</h4>${agg[k2].length ? `<ol>${agg[k2].map(a => `<li><a href="${esc(a.page)}">${esc(a.title)}</a> <small>${a.count}</small></li>`).join('')}</ol>` : '<p><small>還沒有。</small></p>'}`).join('');
      const counts = await legacyCount(cfg.files).then(c => `${c.buyers} 個買課 Email、${c.binds} 筆手動綁定（登入時自動對上「你上過的課」）`, () => '讀取失敗，請檢查 _system/legacy.json');
      const topInner = `<ul class="plist"><li><a href="/stats.html">流量數據</a><small>大家最近看哪些頁、問咪卡什麼（照舊要輸入儀表板密碼）</small></li><li><a href="/admin/go/">短網址與 QR code</a><small>建立簡報用的 QR code，看多少人掃、從哪裡來</small></li></ul>`
        + fold('看學員登入後的樣子', `<p><small>選一堂課，看那堂課的學員看到什麼。</small></p>${pick('course:', '課程')}`, sim.startsWith('course:'))
        + fold('看合作夥伴、陪跑客戶登入後的樣子', `<p><small>選一個夥伴，看對方看到什麼。</small></p>${pick('org:', '夥伴')}`, sim.startsWith('org:'))
        + (readersHtml ? fold('讀者閱讀紀錄', readersHtml, !!rq) : '') + (aggHtml ? fold('讀者回饋', aggHtml) : '')
        + fold('舊學員購課紀錄', `<p>${counts}</p>`) + fold('會員區全部項目', render(listFor(items, id)));
      return show(head + newsHtml(id, now, ups) + block(BLOCKS[0], topInner) + userBody + biweeklyHtml() + oldStudent(oldKind, true) + userTail);
    }
    if (!hasIdentity(id)) {
      const isHtml = parsed.rel.endsWith('/') || parsed.rel.endsWith('.html');
      if (isHtml && id.user) return denied(id, url.pathname); // 已經登入的人不要再叫他登入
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
    if (!item || !canSee(item, id)) return denied(id, url.pathname);
    const ext = (rel.split('.').pop() || '').toLowerCase();
    const type = TYPES[ext];
    if (!type || (ext === 'js' && !item.scripts)) return denied();
    const obj = await cfg.files.get('members/' + rel);
    if (!obj) return denied(id, url.pathname);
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
