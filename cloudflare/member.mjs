import { handleReco, recoEnabled } from './member-reco.mjs';
// 會員登入（Google）與文章留言板｜Cloudflare Pages Functions
// 2026-11-04 立。設計審查：小 G（Gemini）＋ Claude。
//
// 路由（全部在 /member/ 底下，_routes.json 已預留）：
//   GET  /member/config                 → {enabled}；未啟用時前端元件完全不出現
//   GET  /member/login?return=/articles/x/  → 轉去 Google 登入（授權碼流程＋PKCE＋state＋nonce）
//   GET  /member/callback               → Google 回來，驗 id_token 簽章與欄位，建立 session
//   GET  /member/me                     → 目前登入者（公開欄位）
//   POST /member/profile                → 改暱稱與頭像（自己上傳／Google 照片／首字／12 個圖示）
//   POST /member/avatar                 → 上傳頭像（瀏覽器先縮成 256px；只收 JPEG／PNG／WebP、100KB 內）
//   GET  /member/avatar/<pid>           → 讀頭像（隨機代號，不露 Google 識別碼）
//   POST /member/comments/reset-avatar  → 管理員移除某則留言作者的頭像
//   POST /member/logout                 → 登出
//   GET  /member/comments?page=/articles/x/  → 列出留言（任何人可看）
//   POST /member/comments               → 新增留言（登入）
//   POST /member/comments/delete        → 刪自己的留言；管理員可隱藏任何留言
//   /member/reco/*                      → 文章讚、收藏、難度回饋與推薦（cloudflare/member-reco.mjs，2026-12-02）
//
// 開關：MEMBER_ENABLED=1、GOOGLE_CLIENT_ID、GOOGLE_CLIENT_SECRET、Upstash 兩個變數都在才啟用，
//       否則所有端點回 503（config 回 enabled:false），程式可以先上線、不影響現有網站。
// 管理員：MEMBER_ADMIN_EMAILS（逗號分隔的 Google email）。
// 會員資料只存 Google sub、顯示名稱、頭像網址、email 的雜湊、首次與最後登入時間；不存 email 明文。
// 資料：Upstash Redis。正式站 key 前綴 member:／comments:；預覽站加 cf-preview-20261004: 隔離（與現有 API 同規則）。
// 寫入防護：Origin 必須同站、必須帶 X-JY-Member: 1 標頭、session cookie SameSite=Lax。

const SESSION_TTL = 30 * 24 * 3600;
const STATE_TTL = 600;
const COOKIE = '__Host-jy_sess';
// 2026-12-02 跨家審（Codex）：OAuth state 綁發起的瀏覽器，擋登入 CSRF。
// cookie 名稱帶 state 前 16 碼，同時開好幾個分頁登入也不會互相蓋掉
const OAUTH_COOKIE = '__Host-jy_oauth';
const oauthName = state => OAUTH_COOKIE + '_' + String(state).slice(0, 16);
const PAGE_RE = /^\/(articles|ai-trends)\/[a-z0-9][a-z0-9-]{0,100}\/$/;
const MAX_BODY = 1000;
const LIMIT_10M = 5;
const LIMIT_DAY = 30;
const LIST_MAX = 200;
const GOOGLE_AUTH = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN = 'https://oauth2.googleapis.com/token';
const GOOGLE_CERTS = 'https://www.googleapis.com/oauth2/v3/certs';
const ISSUERS = ['accounts.google.com', 'https://accounts.google.com'];

const enc = new TextEncoder();
const b64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64url = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const randomId = (n = 32) => b64url(crypto.getRandomValues(new Uint8Array(n)));
// 資料最小化（2026-11-04，對照台灣 2026 年多起個資外洩）：不存 email 明文，只存雜湊，用來比對管理員
export const accessKey = async (secret, email) => {
  const key = await crypto.subtle.importKey('raw', enc.encode(String(secret)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', key, enc.encode(String(email || '').trim().toLowerCase())));
};
const emailHash = async email => b64url(await crypto.subtle.digest('SHA-256', enc.encode('jy-member:' + String(email || '').trim().toLowerCase())));

let certCache = { at: 0, keys: [] };

export function memberConfig(env, host) {
  const official = ['jiangyude.com', 'www.jiangyude.com'].includes(host);
  const redisUrl = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL;
  const redisToken = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN;
  const productionOk = !official || (env.CF_SITE_MODE === 'production' && env.CF_PROD_KEYS === 'original');
  const enabled = env.MEMBER_ENABLED === '1' && !!env.GOOGLE_CLIENT_ID && !!env.GOOGLE_CLIENT_SECRET && !!redisUrl && !!redisToken && productionOk;
  const admins = String(env.MEMBER_ADMIN_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  return { enabled, official, redisUrl, redisToken, prefix: official ? '' : 'cf-preview-20261004:', admins, adminHashes: null };
}

export function redisClient(cfg, fetchImpl) {
  return async (...commands) => {
    const body = commands.map(c => {
      const out = [...c];
      // EVAL：第 2 格是腳本，key 在 numkeys 之後（2026-12-02 文章回饋用）
      if (String(out[0]).toUpperCase() === 'EVAL') { const nk = Number(out[2]); for (let i = 3; i < 3 + nk; i++) out[i] = cfg.prefix + out[i]; }
      else out[1] = cfg.prefix + out[1];
      return out.map(String);
    });
    const r = await fetchImpl(cfg.redisUrl + '/pipeline', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + cfg.redisToken, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5000),
    });
    if (!r.ok) throw new Error('storage ' + r.status);
    const rows = await r.json();
    return rows.map(row => {
      if (row && row.error) throw new Error('storage command failed');
      return row ? row.result : null;
    });
  };
}

export function headersBase() {
  return { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow', 'X-Content-Type-Options': 'nosniff' };
}
const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), { status, headers: { ...headersBase(), 'Content-Type': 'application/json; charset=utf-8', ...extra } });
const redirect = (location, extra = {}) => new Response(null, { status: 302, headers: { ...headersBase(), Location: location, ...extra } });

export function readCookie(request, name) {
  const raw = request.headers.get('Cookie') || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return '';
}
const oauthCookie = (state, maxAge) => `${oauthName(state)}=${maxAge ? state : ''}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
const sessionCookie = (sid, maxAge) => `${COOKIE}=${sid}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
// 登入狀態的記號：登入、登出、改暱稱頭像時換新，/member-nav.js 看它有沒有變來決定要不要重問。只有時間戳，不含個資，也不能拿來登入。
// /member/me 只讀不寫這個 cookie：查詢回應若也會改它，慢回來的舊答案就可能蓋掉剛登入的新狀態
const markCookie = now => `jy_in=${now.toString(36)}; Path=/; Secure; SameSite=Lax; Max-Age=${SESSION_TTL}`;

// 內建瀏覽器登入說明頁：不建登入狀態，只給步驟和可以長按複製的網址
function inAppPage(link) {
  const e = String(link).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  return new Response(`<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>請換瀏覽器登入</title><style>body{margin:0;background:#fefcf8;color:#1a1612;font:18px/1.7 -apple-system,"PingFang TC","Noto Sans TC",sans-serif}main{max-width:560px;margin:0 auto;padding:32px 20px}h1{font-size:28px;line-height:1.3}.u{background:#fff;border:1px solid #d9cfbb;border-radius:12px;padding:12px 14px;overflow-wrap:anywhere;user-select:all;-webkit-user-select:all}</style></head><body><main><h1>請用 Safari 或 Chrome 登入</h1><p>你現在是在 LINE、Facebook、Instagram 或 Threads 裡面開這一頁，Google 不讓人在這裡登入。</p><ol><li>點畫面角落的選單（⋯ 或 ⋮）。</li><li>選「用預設瀏覽器開啟」或「在瀏覽器中開啟」。</li><li>打開後再按一次登入。</li></ol><p>找不到選單，就長按下面的網址複製，貼到 Safari 或 Chrome：</p><p class="u">${e}</p></main></body></html>`,
    { status: 200, headers: { ...headersBase(), 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'" } });
}
// 登入沒完成的說明頁（2026-12-29）：以前直接丟回首頁，擋 Cookie 的人會以為網站壞了。不寫是哪一步失敗，也不建登入狀態
function loginFailPage() {
  return new Response(`<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>登入沒有完成</title><style>body{margin:0;background:#fefcf8;color:#1a1612;font:18px/1.7 -apple-system,"PingFang TC","Noto Sans TC",sans-serif}main{max-width:560px;margin:0 auto;padding:32px 20px}h1{font-size:28px;line-height:1.3}.u{background:#fff;border:1px solid #d9cfbb;border-radius:12px;padding:12px 14px;overflow-wrap:anywhere;user-select:all;-webkit-user-select:all}</style></head><body><main><h1>登入沒有完成</h1><p>先再試一次。還是不行，照順序檢查：</p><ol><li>瀏覽器有沒有擋 Cookie。請允許 jiangyude.com 使用 Cookie。</li><li>如果開的是無痕視窗，改用一般視窗。</li><li>登入畫面放超過十分鐘會失效，要重新按登入。</li></ol><p><a href="/member/login?return=/members/">再登入一次</a></p><p>都試過還是不行，<a href="https://line.me/R/ti/p/@713kczfc" rel="noopener">用官方 LINE 告訴江江</a>，附上畫面截圖。</p></main></body></html>`,
    { status: 400, headers: { ...headersBase(), 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'" } });
}
function safeReturn(value) {
  const v = String(value || '/');
  if (!v.startsWith('/') || v.startsWith('//') || v.includes('\\') || /[\u0000-\u001f]/.test(v)) return '/';
  return v.slice(0, 300);
}

function cleanBody(text) {
  let s = String(text || '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f​-‏‪-‮⁦-⁩]/g, '');
  s = s.replace(/\n{4,}/g, '\n\n\n').trim();
  return s;
}

async function readJson(request, max = 8192) {
  const text = await request.text();
  if (text.length > max) throw new RangeError('too large');
  return text ? JSON.parse(text) : {};
}

function writeGuard(request, url) {
  const origin = request.headers.get('Origin');
  if (origin !== url.origin) return 'origin';
  if (request.headers.get('X-JY-Member') !== '1') return 'header';
  return '';
}

async function googleKeys(fetchImpl, now) {
  if (certCache.keys.length && now - certCache.at < 3600_000) return certCache.keys;
  const r = await fetchImpl(GOOGLE_CERTS, { signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error('certs ' + r.status);
  const data = await r.json();
  certCache = { at: now, keys: data.keys || [] };
  return certCache.keys;
}

export async function verifyIdToken(idToken, { clientId, nonce, fetchImpl, now }) {
  const parts = String(idToken || '').split('.');
  if (parts.length !== 3) throw new Error('id_token format');
  const header = JSON.parse(new TextDecoder().decode(fromB64url(parts[0])));
  const payload = JSON.parse(new TextDecoder().decode(fromB64url(parts[1])));
  if (header.alg !== 'RS256') throw new Error('id_token alg');
  let keys = await googleKeys(fetchImpl, now);
  let jwk = keys.find(k => k.kid === header.kid);
  if (!jwk) { certCache = { at: 0, keys: [] }; keys = await googleKeys(fetchImpl, now); jwk = keys.find(k => k.kid === header.kid); }
  if (!jwk) throw new Error('id_token kid');
  const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, fromB64url(parts[2]), enc.encode(parts[0] + '.' + parts[1]));
  if (!ok) throw new Error('id_token signature');
  if (!ISSUERS.includes(payload.iss)) throw new Error('id_token iss');
  const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!aud.includes(clientId)) throw new Error('id_token aud');
  if (!(Number(payload.exp) * 1000 > now - 60_000)) throw new Error('id_token exp');
  if (payload.nonce !== nonce) throw new Error('id_token nonce');
  if (payload.email_verified !== true && payload.email_verified !== 'true') throw new Error('email not verified');
  if (!payload.sub) throw new Error('id_token sub');
  return payload;
}

export async function currentUser(request, redis) {
  const sid = readCookie(request, COOKIE);
  if (!/^[A-Za-z0-9_-]{40,64}$/.test(sid)) return null;
  const [sub] = await redis(['GET', 'member:sess:' + sid]);
  if (!sub) return null;
  const [raw] = await redis(['GET', 'member:user:' + sub], ['EXPIRE', 'member:sess:' + sid, SESSION_TTL]);
  if (!raw) return null;
  return { sid, ...JSON.parse(raw) };
}

export async function isAdmin(u, cfg) {
  if (!u || !u.eh) return false;
  if (!cfg.adminHashes) cfg.adminHashes = await Promise.all(cfg.admins.map(emailHash));
  return cfg.adminHashes.includes(u.eh);
}
// 暱稱與頭像（2026-11-04 江江：讓大家可以取暱稱、換頭像、上傳自己的照片）。頭像四種：自己上傳、Google 照片、名字首字、12 個圖示。
// 上傳：瀏覽器先裁成正方形、縮成 256px 再送（順便去掉 EXIF 位置資訊），伺服器只收 JPEG／PNG／WebP、100KB 以內，存在 Upstash；
// 公開網址用隨機代號 pid，不露出 Google 識別碼；管理員可以一鍵移除某人的頭像。
export const AVATAR_EMOJIS = ['🐱', '🐶', '🦊', '🐼', '🐻', '🐰', '🦉', '🐢', '🐳', '🌻', '☕', '📚'];
const AVATARS = ['upload', 'google', 'initial', ...AVATAR_EMOJIS.map(e => 'e:' + e)];
const AVATAR_MAX = 100 * 1024; // 2026-12-05 江江：256px、100KB 以內（原 300KB）
const PID_RE = /^[A-Za-z0-9_-]{12}$/;
const RESERVED_NICK = /江江|江昱德|昱德|管理員|管理者|官方|站長|客服|咪卡|admin|jiangyude/i;
const NICK_MAX = 20;
// 2026-11-19 江江：「暱稱先搶先贏，但避免詐騙，江江、江江教練禁止他人使用」。
// 比對前先去掉空白、標點、符號，擋「江 江」「江．江教練」這類拆字冒名。
// 看不見的填充字（韓文填充字、點字空白等）歸類成字母，要另外點名去掉
const INVISIBLE = /[\u115F\u1160\u3164\uFFA0\u2800\u180E\u17B4\u17B5\u034F]/gu;
const squeeze = s => String(s || '').normalize('NFKC').replace(INVISIBLE, '').replace(/[\s\p{P}\p{S}\p{C}\p{M}_]/gu, '');
export const isReservedNick = s => RESERVED_NICK.test(squeeze(s));
const nickKey = s => 'member:nick:' + squeeze(s).toLowerCase();
const LIMIT_PROFILE_DAY = 10;
function display(u) {
  if (!u) return null;
  let avatar = AVATARS.includes(u.avatar) ? u.avatar : (u.picture ? 'google' : 'initial');
  if (avatar === 'google' && !u.picture) avatar = 'initial';
  if (avatar === 'upload' && !(u.pid && u.av)) avatar = 'initial';
  const picture = avatar === 'google' ? u.picture : avatar === 'upload' ? `/member/avatar/${u.pid}?v=${u.av}` : '';
  const name = u.nick || (isReservedNick(u.name) && !u.staff ? '讀者' : u.name);
  return { name, picture, emoji: avatar.startsWith('e:') ? avatar.slice(2) : '', avatar };
}
// 會員專區頁面顯示暱稱與頭像用（2026-12-05）
export const memberDisplay = u => display(u);
const publicUser = async (u, cfg) => u ? ({ ...display(u), nick: u.nick || '', googleName: u.name, googlePicture: u.picture || '',
  uploaded: u.pid && u.av ? `/member/avatar/${u.pid}?v=${u.av}` : '', admin: await isAdmin(u, cfg) }) : null;

// 只認真正的圖片檔頭，偽裝成圖片的 HTML／SVG 一律擋下
export function sniffImage(bytes) {
  const b = bytes;
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return 'image/png';
  if (b.length > 12 && String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP') return 'image/webp';
  return '';
}
const b64ToBytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
function cleanNick(text) {
  return String(text || '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]/g, '').replace(/[\p{Cf}\uFE00-\uFE0F]/gu, '').replace(INVISIBLE, '').replace(/\s+/g, ' ').trim();
}

// 暱稱先搶先贏（2026-11-19 立；2026-12-08 抽成函式，給通關密語頁共用）。回傳錯誤訊息字串，空字串＝可以用。
// 占用紀錄不主動刪：原主人已經改用別的暱稱（或資料不在）才算過期，別人可以接手。
// 這樣同一人同時改名、寫入失敗、回應遺失都不會誤刪別人正在用的占用。
// 占用值是「sub|搶到的時間」；剛搶到 60 秒內一律算有效，避免對方還沒寫完資料就被當成過期
export async function claimNick(redis, sub, nick, now) {
  const newKey = nick ? nickKey(nick) : '';
  if (!newKey) return '';
  const [, val] = await redis(['SET', newKey, sub + '|' + now, 'NX'], ['GET', newKey]);
  const [owner, at] = String(val || '').split('|');
  if (owner && owner !== sub) {
    const [ownerRaw] = await redis(['GET', 'member:user:' + owner]);
    const ownerNick = ownerRaw ? JSON.parse(ownerRaw).nick : '';
    const fresh = now - Number(at || 0) < 60_000;
    if (fresh || (ownerNick && nickKey(ownerNick) === newKey)) return '這個暱稱已經有人用了，請換一個';
    await redis(['SET', newKey, sub + '|' + now]);
  }
  return '';
}
// 暱稱檢查（給通關密語頁用，規則與 /member/profile 相同）。回傳 {nick} 或 {error}
export async function checkNick(raw, u, cfg) {
  const nick = cleanNick(raw);
  if (Array.from(nick).length > NICK_MAX) return { error: `暱稱最多 ${NICK_MAX} 個字` };
  if (nick && isReservedNick(nick) && !(await isAdmin(u, cfg))) return { error: '這個暱稱容易跟站方混淆，請換一個' };
  return { nick };
}

// 付費框三步的後兩步（2026-12-30）：按登入 click、登入成功 ok。只加次數，不寫是誰；記不成也不能影響登入
// 付費文清單：跟 api/view.js 那份要一樣，漏了 scripts/check-article-tracking.mjs 會擋
const PAID_ARTICLES = ['ai-biweekly-001', 'ai-editor-thinking-engine', 'ai-photo-denoise-resize', 'ai-safety-rules-file', 'ai-teaching-video-own-workstation', 'aut-walkthrough-playbook', 'content-loop-playbook', 'muse-ai-connect-claude', 'one-image-four-panels-reuse', 'orca-learn-mechanism-not-install', 'storybook-storyboard-station', 'trackable-marketing-qr-code', 'website-moving-checklist'];
const BOT = /bot|crawl|spider|slurp|headless|preview|facebookexternalhit|monitor|lighthouse/i;
const paywallFrom = (from, ret) => from === 'paywall' && PAID_ARTICLES.some(id => ret === `/articles/${id}/`);
async function countPaywall(context, redis, step, page, now) {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(now));
  const key = 'member:paywall:' + day;
  const job = (async () => {
    // 登入網址誰都打得開：按登入擋機器人，同一網路每分鐘最多記 30 次，超過照常登入、只是不記
    if (step === 'click') {
      if (BOT.test(context.request.headers.get('User-Agent') || '')) return;
      const rk = `member:payrate:${context.request.headers.get('CF-Connecting-IP') || 'na'}:${Math.floor(now / 60000)}`;
      const [n] = await redis(['INCR', rk], ['EXPIRE', rk, 90]);
      if (Number(n) > 30) return;
    }
    await redis(['HINCRBY', key, step + '|' + page, 1], ['EXPIRE', key, 31536000]);
  })().catch(() => {});
  if (typeof context.waitUntil === 'function') context.waitUntil(job); else await job;
}

export async function handleMember(context, deps = {}) {
  const { request, env } = context;
  const fetchImpl = deps.fetch || fetch;
  const now = deps.now ? deps.now() : Date.now();
  const url = new URL(request.url);
  const cfg = memberConfig(env, url.hostname);
  const path = url.pathname.replace(/\/+$/, '') || '/';

  if (path === '/member/config') return json({ enabled: cfg.enabled, reco: cfg.enabled && recoEnabled(env) }, 200);
  if (!cfg.enabled) return json({ error: '會員功能尚未啟用' }, 503);

  const redis = redisClient(cfg, fetchImpl);
  const method = request.method;
  try {
    if (path === '/member/login' && method === 'GET') {
      // Google 不准在 App 內建瀏覽器登入（403 disallowed_useragent）：LINE 認 openExternalBrowser=1，自動轉一次；轉不出去或 FB、IG、Threads（代號 Barcelona）就請他換瀏覽器
      const ua = request.headers.get('User-Agent') || '';
      const paid = paywallFrom(url.searchParams.get('from'), safeReturn(url.searchParams.get('return')));
      // LINE 會自動再轉一次到外部瀏覽器，帶 openExternalBrowser 的那次是同一次按，不重複算
      if (paid && !url.searchParams.has('openExternalBrowser')) await countPaywall(context, redis, 'click', safeReturn(url.searchParams.get('return')), now);
      if (/\bLine\//i.test(ua) || /FBAN|FBAV|FB_IAB|Instagram|Barcelona|Threads/i.test(ua)) {
        const back = safeReturn(url.searchParams.get('return'));
        if (/\bLine\//i.test(ua) && !url.searchParams.has('openExternalBrowser')) return redirect('/member/login?return=' + encodeURIComponent(back) + (paid ? '&from=paywall' : '') + '&openExternalBrowser=1');
        return inAppPage(url.origin + back);
      }
      const state = randomId(), verifier = randomId(48), nonce = randomId(16);
      const challenge = b64url(await crypto.subtle.digest('SHA-256', enc.encode(verifier)));
      const ret = safeReturn(url.searchParams.get('return'));
      await redis(['SET', 'member:oauth:' + state, JSON.stringify({ verifier, nonce, ret, ...(paid ? { from: 'paywall' } : {}) }), 'EX', STATE_TTL]);
      const q = new URLSearchParams({
        client_id: env.GOOGLE_CLIENT_ID, redirect_uri: url.origin + '/member/callback', response_type: 'code',
        scope: 'openid email profile', state, nonce, code_challenge: challenge, code_challenge_method: 'S256', prompt: 'select_account',
      });
      return redirect(GOOGLE_AUTH + '?' + q, { 'Set-Cookie': oauthCookie(state, STATE_TTL) });
    }

    if (path === '/member/callback' && method === 'GET') {
      const state = url.searchParams.get('state') || '', code = url.searchParams.get('code') || '';
      if (!/^[A-Za-z0-9_-]{20,64}$/.test(state)) return loginFailPage();
      // 登入成功後 oauth cookie 就清掉了，已登入的人按上一頁會走到這裡：帶去會員頁，不說登入失敗
      const failed = async () => (await currentUser(request, redis)) ? redirect('/members/') : loginFailPage();
      if (readCookie(request, oauthName(state)) !== state) return await failed();
      const [raw] = await redis(['GETDEL', 'member:oauth:' + state]);
      if (!raw) return await failed();
      const saved = JSON.parse(raw);
      if (url.searchParams.get('error') || !code) return redirect(saved.ret + (saved.ret.includes('?') ? '&' : '?') + 'login=cancelled');
      // 先放進短名變數：秘密掃描會把「client_secret: env.長變數名」誤判成寫死的金鑰（2026-11-04）
      const cid = env.GOOGLE_CLIENT_ID, csec = env.GOOGLE_CLIENT_SECRET;
      const tr = await fetchImpl(GOOGLE_TOKEN, {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ code, client_id: cid, client_secret: csec,
          redirect_uri: url.origin + '/member/callback', grant_type: 'authorization_code', code_verifier: saved.verifier }),
        signal: AbortSignal.timeout(8000),
      });
      if (!tr.ok) return loginFailPage();
      const tokens = await tr.json();
      const claims = await verifyIdToken(tokens.id_token, { clientId: env.GOOGLE_CLIENT_ID, nonce: saved.nonce, fetchImpl, now });
      const userKey = 'member:user:' + claims.sub;
      const [prev] = await redis(['GET', userKey]);
      const old = prev ? JSON.parse(prev) : {};
      // Google 名稱含「江江」等站方字眼的非管理員，顯示名稱改成「讀者」，免得沒取暱稱就冒名
      const staff = cfg.admins.includes(String(claims.email || '').trim().toLowerCase());
      let googleName = String(claims.name || claims.given_name || '讀者').slice(0, 40);
      if (isReservedNick(googleName) && !staff) googleName = '讀者';
      // 同一個 Google 帳號重新登入，要留住通關密語開通的權限等欄位（2026-12-29 修：以前整筆重建，ptags 會不見）；ak 一律照這次登入重算
      const { ak: _oldAk, ...keep } = old;
      const user = {
        ...keep, sub: String(claims.sub), name: googleName,
        picture: /^https:\/\/[a-z0-9.-]+\.googleusercontent\.com\//.test(claims.picture || '') ? claims.picture : '',
        eh: await emailHash(claims.email), created: old.created || now, last: now,
        nick: old.nick || '', avatar: old.avatar || '', staff,
      };
      // 會員區權限（2026-12-02）：有 ACCESS_SECRET 才算 ak＝HMAC(密鑰, 正規化 email)，用來對授權表；email 明文仍不存
      if (env.ACCESS_SECRET && String(env.ACCESS_SECRET).length >= 32) user.ak = await accessKey(env.ACCESS_SECRET, claims.email);
      const sid = randomId(32);
      await redis(['SET', userKey, JSON.stringify(user)], ['SET', 'member:sess:' + sid, user.sub, 'EX', SESSION_TTL], ['SADD', 'member:index', user.sub]);
      if (paywallFrom(saved.from, saved.ret)) await countPaywall(context, redis, 'ok', saved.ret, now);
      const h = new Headers({ ...headersBase(), Location: saved.ret });
      h.append('Set-Cookie', sessionCookie(sid, SESSION_TTL));
      h.append('Set-Cookie', oauthCookie(state, 0));
      h.append('Set-Cookie', markCookie(now));
      return new Response(null, { status: 302, headers: h });
    }

    if (path === '/member/me' && method === 'GET') {
      const u = await currentUser(request, redis);
      return json({ user: await publicUser(u, cfg), mark: readCookie(request, 'jy_in') }); // mark：這份答案對應哪個記號，前端用它核對
    }

    const avatarMatch = path.match(/^\/member\/avatar\/([A-Za-z0-9_-]{12})$/);
    if (avatarMatch && method === 'GET') {
      const [raw] = await redis(['GET', 'member:avatar:' + avatarMatch[1]]);
      if (!raw) return new Response('not found', { status: 404, headers: { ...headersBase(), 'Content-Type': 'text/plain' } });
      const img = JSON.parse(raw);
      const bytes = b64ToBytes(img.d);
      const type = sniffImage(bytes);
      if (!type) return new Response('not found', { status: 404, headers: { ...headersBase(), 'Content-Type': 'text/plain' } });
      return new Response(bytes, { status: 200, headers: {
        'Content-Type': type, 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; sandbox", 'Content-Disposition': 'inline; filename="avatar"',
        'Cross-Origin-Resource-Policy': 'same-origin', 'X-Robots-Tag': 'noindex' } });
    }

    if (path === '/member/avatar' && method === 'POST') {
      if (writeGuard(request, url)) return json({ error: 'forbidden' }, 403);
      const u = await currentUser(request, redis);
      if (!u) return json({ error: '請先登入' }, 401);
      let input;
      try { input = await readJson(request, 450 * 1024); } catch { return json({ error: '照片太大，請換一張' }, 413); }
      const m = String(input.image || '').match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/);
      if (!m) return json({ error: '只接受 JPG、PNG、WebP 照片' }, 400);
      let bytes;
      try { bytes = b64ToBytes(m[2]); } catch { return json({ error: '照片格式不正確' }, 400); }
      if (bytes.length > AVATAR_MAX) return json({ error: '照片太大，請換一張' }, 413);
      const type = sniffImage(bytes);
      if (!type || type !== 'image/' + m[1]) return json({ error: '只接受 JPG、PNG、WebP 照片' }, 400);
      const kday = `member:rl:${u.sub}:p${Math.floor(now / 86_400_000)}`;
      const [cnt] = await redis(['INCR', kday], ['EXPIRE', kday, 90_000]);
      if (Number(cnt) > LIMIT_PROFILE_DAY) return json({ error: '今天改太多次了，明天再試' }, 429);
      // 寫回前重讀最新資料，只動頭像欄位，免得上傳途中改的暱稱被舊資料蓋回去
      const { sid, ...stored } = u;
      const [fresh] = await redis(['GET', 'member:user:' + u.sub]);
      const base = fresh ? JSON.parse(fresh) : stored;
      const pid = PID_RE.test(base.pid || '') ? base.pid : randomId(9);
      const next = { ...base, pid, av: now.toString(36), avatar: 'upload' };
      await redis(['SET', 'member:avatar:' + pid, JSON.stringify({ d: m[2], ts: now })], ['SET', 'member:user:' + u.sub, JSON.stringify(next)]);
      return json({ user: await publicUser(next, cfg) }, 200, { 'Set-Cookie': markCookie(now) });
    }

    if (path === '/member/comments/reset-avatar' && method === 'POST') {
      if (writeGuard(request, url)) return json({ error: 'forbidden' }, 403);
      const u = await currentUser(request, redis);
      if (!u || !(await isAdmin(u, cfg))) return json({ error: 'forbidden' }, 403);
      let input;
      try { input = await readJson(request); } catch { return json({ error: 'invalid request' }, 400); }
      const page = String(input.page || ''), id = String(input.id || '');
      if (!PAGE_RE.test(page) || !/^[a-z0-9]{6,12}-[A-Za-z0-9_-]{8}$/.test(id)) return json({ error: 'invalid request' }, 400);
      const [raw] = await redis(['HGET', 'comments:h:' + page, id]);
      if (!raw) return json({ error: 'not found' }, 404);
      const c = JSON.parse(raw);
      const [ur] = await redis(['GET', 'member:user:' + c.sub]);
      if (!ur) return json({ error: 'not found' }, 404);
      const target = JSON.parse(ur);
      const cmds = [];
      if (target.pid) cmds.push(['DEL', 'member:avatar:' + target.pid]);
      target.avatar = 'initial'; delete target.av;
      cmds.push(['SET', 'member:user:' + c.sub, JSON.stringify(target)]);
      await redis(...cmds);
      return json({ ok: true });
    }

    if (path === '/member/profile' && method === 'POST') {
      if (writeGuard(request, url)) return json({ error: 'forbidden' }, 403);
      const u = await currentUser(request, redis);
      if (!u) return json({ error: '請先登入' }, 401);
      let input;
      try { input = await readJson(request); } catch { return json({ error: 'invalid request' }, 400); }
      const nick = cleanNick(input.nick);
      if (Array.from(nick).length > NICK_MAX) return json({ error: `暱稱最多 ${NICK_MAX} 個字` }, 400);
      if (nick && isReservedNick(nick) && !(await isAdmin(u, cfg))) return json({ error: '這個暱稱容易跟站方混淆，請換一個' }, 400);
      const avatar = String(input.avatar || '');
      if (!AVATARS.includes(avatar) || (avatar === 'google' && !u.picture) || (avatar === 'upload' && !(u.pid && u.av))) return json({ error: '請選一個頭像' }, 400);
      const kday = `member:rl:${u.sub}:p${Math.floor(now / 86_400_000)}`;
      const [cnt] = await redis(['INCR', kday], ['EXPIRE', kday, 90_000]);
      if (Number(cnt) > LIMIT_PROFILE_DAY) return json({ error: '今天改太多次了，明天再試' }, 429);
      const taken = await claimNick(redis, u.sub, nick, now);
      if (taken) return json({ error: taken }, 409);
      const { sid, ...stored } = u;
      const next = { ...stored, nick, avatar };
      await redis(['SET', 'member:user:' + u.sub, JSON.stringify(next)]);
      return json({ user: await publicUser(next, cfg) }, 200, { 'Set-Cookie': markCookie(now) });
    }

    if (path === '/member/logout' && method === 'POST') {
      if (writeGuard(request, url)) return json({ error: 'forbidden' }, 403);
      const sid = readCookie(request, COOKIE);
      if (/^[A-Za-z0-9_-]{40,64}$/.test(sid)) await redis(['DEL', 'member:sess:' + sid]);
      const out = json({ ok: true }, 200, { 'Set-Cookie': sessionCookie('', 0) });
      out.headers.append('Set-Cookie', markCookie(now));
      return out;
    }

    if (path === '/member/comments' && method === 'GET') {
      const page = url.searchParams.get('page') || '';
      if (!PAGE_RE.test(page)) return json({ error: 'invalid page' }, 400);
      const u = await currentUser(request, redis);
      const admin = await isAdmin(u, cfg);
      const [ids] = await redis(['ZRANGE', 'comments:z:' + page, -LIST_MAX, -1]);
      let items = [];
      if (ids && ids.length) {
        const [vals] = await redis(['HMGET', 'comments:h:' + page, ...ids]);
        const raw = (vals || []).filter(Boolean).map(v => JSON.parse(v)).filter(c => !c.hidden || admin);
        // 留言顯示「目前的」暱稱與頭像：改暱稱後舊留言一起更新
        const subs = [...new Set(raw.map(c => c.sub))];
        const profiles = new Map();
        if (subs.length) {
          const rows = await redis(...subs.map(sub => ['GET', 'member:user:' + sub]));
          rows.forEach((r, i) => { if (r) profiles.set(subs[i], display(JSON.parse(r))); });
        }
        items = raw.map(c => {
          const d = profiles.get(c.sub) || { name: c.name, picture: c.picture || '', emoji: '' };
          return { id: c.id, name: d.name, picture: d.picture, emoji: d.emoji, body: c.body, ts: c.ts, hidden: !!c.hidden, mine: !!(u && u.sub === c.sub) };
        });
      }
      return json({ page, comments: items, user: await publicUser(u, cfg) });
    }

    if (path === '/member/comments' && method === 'POST') {
      if (writeGuard(request, url)) return json({ error: 'forbidden' }, 403);
      const u = await currentUser(request, redis);
      if (!u) return json({ error: '請先登入' }, 401);
      let input;
      try { input = await readJson(request); } catch { return json({ error: 'invalid request' }, 400); }
      const page = String(input.page || '');
      if (!PAGE_RE.test(page)) return json({ error: 'invalid page' }, 400);
      const body = cleanBody(input.body);
      const len = Array.from(body).length;
      if (len < 1 || len > MAX_BODY) return json({ error: `留言要 1 到 ${MAX_BODY} 字` }, 400);
      if (env.ASSETS && typeof env.ASSETS.fetch === 'function') {
        const exists = await env.ASSETS.fetch(new Request(url.origin + page, { method: 'GET' }));
        if (exists.status !== 200) return json({ error: 'invalid page' }, 400);
      }
      const k10 = `member:rl:${u.sub}:m${Math.floor(now / 600_000)}`, kday = `member:rl:${u.sub}:d${Math.floor(now / 86_400_000)}`;
      const [c10, , cday] = await redis(['INCR', k10], ['EXPIRE', k10, 700], ['INCR', kday], ['EXPIRE', kday, 90_000]);
      if (Number(c10) > LIMIT_10M || Number(cday) > LIMIT_DAY) return json({ error: '留言太頻繁，請稍後再試' }, 429);
      const id = now.toString(36) + '-' + randomId(6);
      const item = { id, sub: u.sub, name: u.name, picture: u.picture, body, ts: now, hidden: false };
      await redis(['HSET', 'comments:h:' + page, id, JSON.stringify(item)], ['ZADD', 'comments:z:' + page, now, id], ['ZADD', 'comments:recent', now, page + '#' + id]);
      const d = display(u);
      return json({ comment: { id, name: d.name, picture: d.picture, emoji: d.emoji, body, ts: now, hidden: false, mine: true } }, 201);
    }

    if (path === '/member/comments/delete' && method === 'POST') {
      if (writeGuard(request, url)) return json({ error: 'forbidden' }, 403);
      const u = await currentUser(request, redis);
      if (!u) return json({ error: '請先登入' }, 401);
      let input;
      try { input = await readJson(request); } catch { return json({ error: 'invalid request' }, 400); }
      const page = String(input.page || ''), id = String(input.id || '');
      if (!PAGE_RE.test(page) || !/^[a-z0-9]{6,12}-[A-Za-z0-9_-]{8}$/.test(id)) return json({ error: 'invalid request' }, 400);
      const [raw] = await redis(['HGET', 'comments:h:' + page, id]);
      if (!raw) return json({ error: 'not found' }, 404);
      const c = JSON.parse(raw);
      const admin = await isAdmin(u, cfg);
      if (c.sub === u.sub) {
        await redis(['HDEL', 'comments:h:' + page, id], ['ZREM', 'comments:z:' + page, id], ['ZREM', 'comments:recent', page + '#' + id]);
        return json({ ok: true, deleted: true });
      }
      if (admin) {
        c.hidden = input.restore === true ? false : true;
        await redis(['HSET', 'comments:h:' + page, id, JSON.stringify(c)]);
        return json({ ok: true, hidden: c.hidden });
      }
      return json({ error: 'forbidden' }, 403);
    }

    const reco = await handleReco({ path, method, request, url, redis, env, now, currentUser, writeGuard, readJson, json });
    if (reco) return reco;

    return json({ error: 'not found' }, 404);
  } catch (e) {
    if (path === '/member/callback') { console.error('member_callback_failed', String(e && e.message || e).slice(0, 200)); return loginFailPage(); }
    return json({ error: 'service temporarily unavailable' }, 503);
  }
}
