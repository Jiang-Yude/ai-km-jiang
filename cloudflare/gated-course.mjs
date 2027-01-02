// 會員限定課程資料夾（2026-12-08 江江：「三個詳細頁不公開，只有課綱頁公開；不是會員，用 agent 讀我的網站也讀不到」）
// 網址不變：/courses/<課程>/ 底下
//   - 首頁：有權限的人看完整三堂（R2），其他人看 repo 裡的公開課綱（static）
//   - 其餘路徑（簡報、素材）：檔案只在 R2，沒權限一律轉去 /members/join/?c=<密語代號>（網頁）或回 403（素材）
// 完整檔案不進公開 repo：放 R2（MEMBER_FILES）`members/<r2Prefix>`，用 scripts/member-access.mjs put 上傳
// 權限：管理員、或身上有 allow 任一標籤（通關密語給的標籤、授權表給的標籤都算）
import { areaConfig, resolveIdentity, tagMatches, secureHeaders } from './member-access.mjs';
import { redisClient } from './member.mjs';
import { articleUnlocked, unlockScript, slugOf } from './article-unlock.mjs';

const TYPES = {
  html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json; charset=utf-8',
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', pdf: 'application/pdf',
  mp4: 'video/mp4', vtt: 'text/vtt; charset=utf-8', mp3: 'audio/mpeg', woff2: 'font/woff2', txt: 'text/plain; charset=utf-8', zip: 'application/zip',
};
const PRIVATE = { 'Cache-Control': 'private, no-store', Vary: 'Cookie', 'X-Robots-Tag': 'noindex, nofollow, noarchive' };

// 路徑只收安全字元；編碼過的點、斜線、反斜線、雙斜線、點或底線開頭的段落都擋
export function relPath(pathname, prefix) {
  if (!pathname.startsWith(prefix)) return null;
  const rest = pathname.slice(prefix.length);
  if (/%(2e|2f|5c|00)/i.test(rest) || rest.includes('//') || rest.includes('\\')) return null;
  let segs;
  try { segs = rest.split('/').map(s => decodeURIComponent(s)); } catch { return null; }
  const last = segs[segs.length - 1];
  const ok = s => s.length > 0 && s.length <= 200 && !/[\/\\\u0000-\u001f\u007f]/.test(s) && !/^[._]/.test(s);
  for (const s of segs.slice(0, -1)) if (!ok(s)) return null;
  if (last !== '' && !ok(last)) return null;
  return segs.join('/');
}

function parseRange(header, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(String(header || '').trim());
  if (!m || (m[1] === '' && m[2] === '')) return null;
  let start, end;
  if (m[1] === '') { const n = Number(m[2]); if (!n) return 'bad'; start = Math.max(0, size - n); end = size - 1; }
  else { start = Number(m[1]); end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1); }
  if (!(start <= end) || start >= size) return 'bad';
  return { start, end };
}

// 氖哥 2026-12-08 審：HEAD 不讀內容、不吃 Range；一般 GET 直接 get 用物件本身的大小；Range 用 etag 鎖同一版本
export async function serveR2(files, key, request) {
  const ext = (key.split('.').pop() || '').toLowerCase();
  const type = TYPES[ext];
  if (!type) return null;
  const base = { ...secureHeaders(PRIVATE), 'Content-Type': type, 'Accept-Ranges': 'bytes' };
  if (request.method === 'HEAD') {
    const head = await files.head(key);
    return head ? new Response(null, { status: 200, headers: { ...base, 'Content-Length': String(Number(head.size || 0)) } }) : null;
  }
  if (!request.headers.get('Range')) {
    const obj = await files.get(key);
    if (!obj || !obj.body) return null;
    return new Response(obj.body, { status: 200, headers: { ...base, 'Content-Length': String(Number(obj.size || 0)) } });
  }
  const head = await files.head(key);
  if (!head) return null;
  const size = Number(head.size || 0);
  const range = parseRange(request.headers.get('Range'), size);
  if (range === 'bad') return new Response(null, { status: 416, headers: { ...base, 'Content-Range': `bytes */${size}` } });
  if (!range) {
    const obj = await files.get(key);
    if (!obj || !obj.body) return null;
    return new Response(obj.body, { status: 200, headers: { ...base, 'Content-Length': String(Number(obj.size || 0)) } });
  }
  const obj = await files.get(key, { range: { offset: range.start, length: range.end - range.start + 1 }, ...(head.etag ? { onlyIf: { etagMatches: head.etag } } : {}) });
  if (!obj) return null;
  if (!obj.body) return new Response('檔案剛更新，請重新整理', { status: 503, headers: { ...secureHeaders(PRIVATE), 'Retry-After': '1', 'Content-Type': 'text/plain; charset=utf-8' } });
  return new Response(obj.body, { status: 206, headers: { ...base,
    'Content-Range': `bytes ${range.start}-${range.end}/${size}`, 'Content-Length': String(range.end - range.start + 1) } });
}

const isPage = rel => rel === '' || rel.endsWith('/') || rel.endsWith('.html') || !/\.[a-z0-9]{1,5}$/i.test(rel.split('/').pop());

// 2026-12-20 付費會員文章沿用：publicRobots＝公開段讓搜尋引擎收錄（不加 noindex，仍 no-store＋Vary: Cookie）；joinUrl＝沒權限進子路徑時轉去哪（不給就用 /members/join/?c=<joinSlug>）
// 2026-12-29 江江「要登录才可以看哦，但登录之后限时免费」：openUntil＝限時開放截止（毫秒），之前用 Google 登入就能看，之後自動只給 allow；
// openSwap＝開放期間公開頁要換的字 [[原字, 換成]]，到期自動換回 repo 裡的原字
export function gatedCourse({ prefix, r2Prefix, allow, joinSlug, joinUrl, publicRobots = false, openUntil = 0, openSwap = [] }) {
  return async function onRequest(context, deps = {}) {
    const { request, env } = context;
    const fetchImpl = deps.fetch || fetch;
    const now = deps.now ? deps.now() : Date.now();
    const url = new URL(request.url);
    if (!['GET', 'HEAD'].includes(request.method)) return new Response('method not allowed', { status: 405, headers: secureHeaders({ Allow: 'GET, HEAD' }) });
    if (url.pathname === prefix.replace(/\/$/, '')) return new Response(null, { status: 301, headers: secureHeaders({ Location: prefix + url.search }) });
    const rel = relPath(url.pathname, prefix);
    if (rel === null) return new Response('not found', { status: 404, headers: secureHeaders(PRIVATE) });
    const index = rel === '' || rel === 'index.html', slug = slugOf(prefix);
    const pub = async () => {
      // 公開課綱：repo 裡的 index.html；同一個網址會因人而異，所以不准任何快取
      // 開放期間要換字：拿掉條件標頭，靜態層才不會回 304／206 讓人看到舊字
      const open = now < openUntil && openSwap.length > 0;
      // 有開單篇解鎖的付費文章，公開頁最後多放一支程式（限時免費期間不放）
      const extra = now < openUntil || !slug ? '' : unlockScript(env, slug, url);
      const swap = open || !!extra;
      let r;
      if (swap) { const q = new Headers(request.headers); for (const k of ['If-None-Match', 'If-Modified-Since', 'Range']) q.delete(k); r = await context.next(new Request(request.url, { method: request.method, headers: q })); }
      else r = await context.next();
      const h = new Headers(r.headers);
      for (const [k, v] of Object.entries(PRIVATE)) if (!(publicRobots && k === 'X-Robots-Tag')) h.set(k, v);
      if (publicRobots) h.delete('X-Robots-Tag');
      if (!swap) return new Response(r.body, { status: r.status, headers: h });
      for (const k of ['Content-Length', 'ETag', 'Last-Modified', 'Content-Encoding']) h.delete(k);
      if (r.status !== 200 || request.method !== 'GET') return new Response(r.body, { status: r.status, headers: h });
      let body = await r.text();
      if (open) for (const [a, b] of openSwap) body = body.split(a).join(b);
      if (extra) { const i = body.lastIndexOf('</body>'); if (i >= 0) body = body.slice(0, i) + extra + body.slice(i); }
      return new Response(body, { status: r.status, headers: h });
    };
    const join = () => new Response(null, { status: 302, headers: secureHeaders({ ...PRIVATE, Location: joinUrl || '/members/join/?c=' + joinSlug }) });
    const cfg = areaConfig(env, url.hostname);
    if (!cfg.enabled) return index ? pub() : new Response('會員專區暫停中', { status: 503, headers: secureHeaders({ ...PRIVATE, 'Content-Type': 'text/plain; charset=utf-8' }) });
    let ok = false;
    try {
      const id = await resolveIdentity(request, redisClient(cfg, fetchImpl), cfg, now);
      ok = id.admin || (id.tags.length > 0 && tagMatches(id.tags, allow)) || (!!id.user && now < openUntil);
      // 單篇買過的人：只開這一篇
      if (!ok && id.user && slug) ok = await articleUnlocked(env, id.user.sub, slug);
    } catch {
      return index ? pub() : new Response('暫時無法確認會員身分，請稍後再試', { status: 503, headers: secureHeaders({ ...PRIVATE, 'Content-Type': 'text/plain; charset=utf-8' }) });
    }
    if (!ok) return index ? pub() : isPage(rel) ? join() : new Response('forbidden', { status: 403, headers: secureHeaders(PRIVATE) });
    // 資料夾沒斜線：補斜線（相對路徑才不會錯）
    if (rel && !rel.endsWith('/') && isPage(rel) && !rel.endsWith('.html')) {
      if (await cfg.files.head('members/' + r2Prefix + rel + '/index.html')) return new Response(null, { status: 301, headers: secureHeaders({ ...PRIVATE, Location: prefix + rel.split('/').map(encodeURIComponent).join('/') + '/' + url.search }) });
    }
    const key = 'members/' + r2Prefix + (rel === '' || rel.endsWith('/') ? rel + 'index.html' : rel);
    const res = await serveR2(cfg.files, key, request);
    return res || new Response('not found', { status: 404, headers: secureHeaders(PRIVATE) });
  };
}
