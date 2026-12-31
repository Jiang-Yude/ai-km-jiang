// 可追蹤短網址（2026-12-31 江江：簡報放 QR code，想知道多少人掃）
//   /go/<代號>[/<管道>]  記一次再 302 轉走；/admin/go/ 只有網站管理員（Google 登入）能建立與看數字
// 不存 IP、不存完整來源網址、不存 User-Agent 原文；人數用瀏覽器裡的隨機編號進 HyperLogLog 估算，原始編號存不下來。
// 刻意不照 IP 限流：會場大家共用一個 Wi-Fi，照 IP 擋會少算（api/view.js 的每分鐘 30 次就是這樣）。
// Redis：go:links（代號→設定）、go:t:<代號>（累計）、go:d:<代號>:<日>（當日明細）、go:uv／go:uvq（人數／QR 人數），明細留 730 天
import { memberConfig, redisClient, currentUser, isAdmin, readCookie, headersBase } from './member.mjs';
import { GO_ADMIN_HTML } from './go-admin-page.mjs';

export const CODE_RE = /^[a-z0-9][a-z0-9-]{1,30}$/;
export const CHANNELS = ['direct', 'qr', 'threads', 'line', 'fb', 'ig', 'yt', 'mail'];
const UTM = { qr: ['slides', 'qr'], threads: ['threads', 'social'], line: ['line', 'social'], fb: ['facebook', 'social'], ig: ['instagram', 'social'], yt: ['youtube', 'video'], mail: ['newsletter', 'email'], direct: ['shortlink', 'referral'] };
const KEEP = 730 * 86400, DAY = 86400000, DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const validDay = s => DATE_RE.test(s) && !Number.isNaN(Date.parse(s + 'T00:00:00Z')) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
const shift = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10);
const taipei = now => new Date(now + 8 * 3600e3).toISOString();
const flat = a => { const o = {}; for (let i = 0; i < (a || []).length; i += 2) o[a[i]] = a[i + 1]; return o; };
const tryJson = s => { try { return JSON.parse(s); } catch { return null; } };

/* Cubot 是手機品牌，不能當機器人；LINE、臉書的「內建瀏覽器」是真人，只有抓預覽的才算 */
export const isBot = ua => !ua || /(?<!cu)bot\b|crawl|spider|slurp|headless|facebookexternalhit|facebookcatalog|meta-external|line-poker|whatsapp|preview|monitor|lighthouse|curl\/|wget|python-|okhttp|go-http|node-fetch|axios/i.test(ua);
export const device = ua => /iphone|ipad|ipod/i.test(ua) ? 'ios' : /android/i.test(ua) ? 'android' : /windows|macintosh|cros|linux/i.test(ua) ? 'desktop' : 'other';
export const inApp = ua => /barcelona/i.test(ua) ? 'threads' : /instagram/i.test(ua) ? 'ig' : /\bFBA[NV]\b|FB_IAB/i.test(ua) ? 'fb' : /\bline\/\d/i.test(ua) ? 'line' : /mozilla/i.test(ua) ? 'browser' : 'other';
export function refOf(raw, host) {
  if (!raw) return 'none';
  let h; try { h = new URL(raw).hostname.toLowerCase(); } catch { return 'other'; }
  const is = (...l) => l.some(x => h === x || h.endsWith('.' + x));
  return h === host || is('jiangyude.com') ? 'site' : is('threads.net', 'threads.com') ? 'threads' : is('facebook.com', 'fb.com', 'fb.me') ? 'fb'
    : is('instagram.com') ? 'ig' : is('line.me') ? 'line' : is('youtube.com', 'youtu.be') ? 'yt' : /(^|\.)google\.[a-z.]{2,6}$/.test(h) ? 'google' : 'other';
}
export function withUtm(to, code, ch) {
  const u = new URL(to), [s, m] = UTM[ch], add = [['utm_source', s], ['utm_medium', m], ['utm_campaign', code]].filter(([k]) => !u.searchParams.has(k)).map(p => p.join('=')).join('&');
  if (add) u.search = (u.search ? u.search + '&' : '?') + add;
  return u.href;
}

const PAGE_CSP = "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'";
const note = (title, text, status) => new Response(`<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title><style>body{margin:0;background:#fefcf8;color:#1a1612;font:19px/1.8 -apple-system,"PingFang TC","Noto Sans TC",sans-serif}main{max-width:560px;margin:auto;padding:48px 20px}h1{font-size:30px;line-height:1.35}a{color:#c9402f}</style></head><body><main><h1>${title}</h1><p>${text}</p><p><a href="/">到江江教練官網</a></p></main></body></html>`,
  { status, headers: { ...headersBase(), 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': PAGE_CSP } });

// 備用目的地：自己開一格快取，不用 caches.default（那格跟公開 CDN 共用）。快取分機房，改目的地後別的機房要等下一次掃描才更新，只在資料庫斷線時用得到
const cacheKey = (origin, code) => `${origin}/__go-cache/${code}`;
const remember = async (cache, origin, code, l) => (await cache())?.put(cacheKey(origin, code), Response.json(l.off ? { off: true } : { to: l.to, utm: l.utm }, { headers: { 'Cache-Control': 'public, max-age=604800' } }));

const storage = (context, deps) => {
  const url = new URL(context.request.url), cfg = memberConfig(context.env, url.hostname);
  const ready = !!cfg.redisUrl && !!cfg.redisToken && (!cfg.official || (context.env.CF_SITE_MODE === 'production' && context.env.CF_PROD_KEYS === 'original'));
  return { url, cfg, ready, redis: redisClient(cfg, deps.fetch || fetch), now: deps.now ? deps.now() : Date.now(), cache: deps.cache ? async () => deps.cache : async () => globalThis.caches?.open('jy-go') };
};

export async function handleGo(context, deps = {}) {
  const { request } = context, { url, cfg, ready, redis, now, cache } = storage(context, deps);
  if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 405, headers: { ...headersBase(), Allow: 'GET, HEAD' } });
  const missing = () => note('找不到這個短網址', '可能是打錯字，或這個短網址沒有建立過。', 404);
  const [, , rawCode = '', rawCh = '', extra] = url.pathname.replace(/\/+$/, '').split('/');
  const code = rawCode.toLowerCase(), ch = rawCh.toLowerCase() || 'direct';
  if (!CODE_RE.test(code) || !CHANNELS.includes(ch) || extra !== undefined) return missing();

  // 資料庫一時連不上，也要讓現場的人過得去：用最近一次成功的目的地頂著（這次不計數）
  const quick = redisClient(cfg, (u, o) => (deps.fetch || fetch)(u, { ...o, signal: AbortSignal.timeout(2000) })); // 掃的人在等，兩秒沒回就用備用
  let link = null, live = false;
  if (ready) try { link = tryJson((await quick(['HGET', 'go:links', code]))[0]); live = true; } catch { /* 走下面的備用 */ }
  const later = p => { p = p.catch(() => {}); return context.waitUntil ? (context.waitUntil(p), null) : p; };
  if (live && !link) return missing();
  if (!live) {
    try { link = await (await (await cache())?.match(cacheKey(url.origin, code)))?.json() || null; } catch { link = null; }
    if (!link) return note('請再掃一次', '短網址現在連不上資料庫，等幾秒再試一次。', 503);
  } else await later(remember(cache, url.origin, code, link));
  if (link.off) return note('這個短網址已經停用', '活動可能已經結束了。', 410);

  const headers = new Headers({ ...headersBase(), Location: link.utm ? withUtm(link.to, code, ch) : link.to });
  const speculative = /prefetch|prerender/i.test((request.headers.get('Sec-Purpose') || '') + (request.headers.get('Purpose') || ''));
  if (live && request.method === 'GET' && !speculative) {
    const ua = request.headers.get('User-Agent') || '', iso = taipei(now), day = iso.slice(0, 10), T = `go:t:${code}`, D = `go:d:${code}:${day}`;
    let cmds;
    if (isBot(ua)) cmds = [['HINCRBY', T, 'b', 1], ['HINCRBY', D, 'b', 1], ['EXPIRE', D, KEEP]];
    else {
      let id = readCookie(request, 'jy_go');
      if (!/^[a-f0-9]{24}$/.test(id)) {
        id = [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join('');
        headers.append('Set-Cookie', `jy_go=${id}; Path=/go; HttpOnly; Secure; SameSite=Lax; Max-Age=${90 * 86400}`);
      }
      const slot = iso.slice(11, 15) + '0', cc = String(request.cf?.country || request.headers.get('CF-IPCountry') || '');
      const fields = ['n', `m|${slot}`, `c|${ch}`, `d|${device(ua)}`, `a|${inApp(ua)}`, `r|${refOf(request.headers.get('Referer'), url.hostname)}`, `g|${/^[A-Z][A-Z0-9]$/.test(cc) ? cc : 'XX'}`];
      if (ch === 'qr') fields.push(`q|${slot}`);
      cmds = [['HINCRBY', T, 'n', 1], ['HINCRBY', T, `d|${day}`, 1], ['HSET', T, 'last', new Date(now).toISOString()], ...fields.map(f => ['HINCRBY', D, f, 1]), ['EXPIRE', D, KEEP]];
      for (const k of ch === 'qr' ? ['go:uv', 'go:uvq'] : ['go:uv']) cmds.push(['PFADD', `${k}:${code}`, id], ['PFADD', `${k}:${code}:${day}`, id], ['EXPIRE', `${k}:${code}:${day}`, KEEP]);
    }
    await later(redis(...cmds)); // 轉址不等計數，計數失敗也不擋人
  }
  return new Response(null, { status: 302, headers });
}

class Bad extends Error { constructor(msg, status = 400) { super(msg); this.status = status; } }
const text = (v, max, label) => { const s = String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim(); if (s.length > max) throw new Bad(`${label}太長，最多 ${max} 個字`); return s; };
export function cleanLink(b, origin) {
  const to = text(b.to, 2000, '目的地網址'), name = text(b.name, 60, '名稱'), date = text(b.date, 10, '日期'), crowd = Number(b.crowd || 0);
  let u; try { u = new URL(to); } catch { throw new Bad('目的地網址看不懂，請貼完整網址，開頭是 https://'); }
  if (u.protocol !== 'https:' || u.username || u.password) throw new Bad('目的地要用 https:// 開頭的網址');
  if ((u.origin === origin || /(^|\.)jiangyude\.com$/.test(u.hostname)) && /^\/go(\/|$)/i.test(u.pathname)) throw new Bad('目的地不能是另一條短網址，會一直轉圈');
  if (!name) throw new Bad('請填名稱，之後才認得是哪一場');
  if (date && !validDay(date)) throw new Bad('日期格式不對');
  if (!Number.isInteger(crowd) || crowd < 0 || crowd > 100000) throw new Bad('現場人數請填 0 到 100000 的整數');
  return { to: u.href, name, date, crowd, note: text(b.note, 300, '備註'), utm: b.utm === true };
}

const view = (code, l, t, people, today) => ({ code, to: l.to, name: l.name, date: l.date || '', crowd: l.crowd || 0, note: l.note || '', utm: !!l.utm, off: !!l.off, created: l.created, updated: l.updated, hist: l.hist || [],
  n: Number(t.n || 0), people: Number(people || 0), bots: Number(t.b || 0), last: t.last || '', days: Array.from({ length: 14 }, (_, i) => { const d = shift(today, i - 13); return { d, n: Number(t['d|' + d] || 0) }; }) });

export async function handleGoAdmin(context, deps = {}) {
  const { request } = context, { url, cfg, redis, now, cache } = storage(context, deps);
  const path = url.pathname.replace(/\/+$/, ''), api = path.startsWith('/admin/go/api/');
  const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...headersBase(), 'Content-Type': 'application/json; charset=utf-8' } });
  try {
    if (!cfg.enabled) return api ? json({ error: '會員登入還沒啟用' }, 503) : note('後台還沒啟用', '要先開啟會員登入。', 503);
    const user = await currentUser(request, redis);
    if (!user) return api ? json({ error: '登入過期了，請重新登入' }, 401) : new Response(null, { status: 302, headers: { ...headersBase(), Location: '/member/login?return=/admin/go/' } });
    if (!(await isAdmin(user, cfg))) return api ? json({ error: '只有網站管理員能用' }, 403) : note('只有網站管理員能用', '這一頁不對外開放。', 403);
    if (!api) {
      if (path !== '/admin/go') return note('找不到頁面', '網址可能打錯了。', 404);
      return new Response(GO_ADMIN_HTML, { headers: { ...headersBase(), 'Content-Type': 'text/html; charset=utf-8', 'Referrer-Policy': 'no-referrer',
        'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" } });
    }
    const action = path.slice('/admin/go/api/'.length), today = taipei(now).slice(0, 10), iso = new Date(now).toISOString();
    const get = async code => { const l = CODE_RE.test(code) ? tryJson((await redis(['HGET', 'go:links', code]))[0]) : null; if (!l) throw new Bad('找不到這條短網址', 404); return l; };
    const full = async (code, l) => { const [t, p] = await redis(['HGETALL', `go:t:${code}`], ['PFCOUNT', `go:uv:${code}`]); return view(code, l, flat(t), p, today); };

    if (request.method === 'GET' && action === 'links') {
      const all = Object.entries(flat((await redis(['HGETALL', 'go:links']))[0])).map(([c, s]) => [c, tryJson(s)]).filter(([, l]) => l).sort((a, b) => String(b[1].created).localeCompare(String(a[1].created)));
      const rows = all.length ? await redis(...all.flatMap(([c]) => [['HGETALL', `go:t:${c}`], ['PFCOUNT', `go:uv:${c}`]])) : [];
      return json({ ok: true, today, links: all.map(([c, l], i) => view(c, l, flat(rows[i * 2]), rows[i * 2 + 1], today)) });
    }
    if (request.method === 'GET' && action === 'stats') {
      const code = url.searchParams.get('code') || '', to = url.searchParams.get('to') || today, from = url.searchParams.get('from') || (validDay(to) ? shift(to, -29) : '');
      const span = (Date.parse(to) - Date.parse(from)) / DAY;
      if (!validDay(from) || !validDay(to) || span < 0 || span > 365) throw new Bad('日期區間不對，最長一年');
      const link = await full(code, await get(code));
      const list = Array.from({ length: span + 1 }, (_, i) => shift(from, i));
      const keys = k => list.map(d => `${k}:${code}:${d}`), union = k => { const [a, ...r] = keys(k); return ['PFCOUNT', a, ...r.map(x => cfg.prefix + x)]; };
      const rows = await redis(...keys('go:d').map(k => ['HGETALL', k]), ...keys('go:uv').map(k => ['PFCOUNT', k]), union('go:uv'), union('go:uvq'));
      const zero = ks => Object.fromEntries(ks.map(k => [k, 0]));
      const out = { n: 0, bots: 0, days: [], hours: Array(24).fill(0), week: Array.from({ length: 7 }, () => Array(24).fill(0)), slots: [], slotDay: '', channels: zero(CHANNELS),
        devices: zero(['ios', 'android', 'desktop', 'other']), apps: zero(['browser', 'line', 'fb', 'ig', 'threads', 'other']), refs: zero(['none', 'threads', 'fb', 'ig', 'line', 'yt', 'google', 'site', 'other']), countries: {} };
      const group = { c: out.channels, d: out.devices, a: out.apps, r: out.refs, g: out.countries };
      let best = 0;
      list.forEach((d, i) => {
        const h = flat(rows[i]), n = Number(h.n || 0), wd = (new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7, slots = [];
        out.n += n; out.bots += Number(h.b || 0); out.days.push({ d, n, people: Number(rows[list.length + i] || 0) });
        for (const [f, v] of Object.entries(h)) {
          const [k, x] = f.split('|'); if (x === undefined) continue;
          if (k === 'm') { const hr = Number(x.slice(0, 2)); out.hours[hr] += Number(v); out.week[wd][hr] += Number(v); slots.push({ d, t: x, n: Number(v), qr: Number(h['q|' + x] || 0) }); }
          else if (group[k]) group[k][x] = (group[k][x] || 0) + Number(v);
        }
        if (n > best) { best = n; out.slotDay = d; out.slots = slots.sort((a, b) => a.t.localeCompare(b.t)); }
      });
      return json({ ok: true, link, from, to, people: Number(rows[list.length * 2] || 0), qrPeople: Number(rows[list.length * 2 + 1] || 0), ...out });
    }
    if (request.method === 'POST' && ['save', 'off'].includes(action)) {
      if (request.headers.get('Origin') !== url.origin || request.headers.get('X-JY-Member') !== '1') throw new Bad('這個動作要從後台頁面操作', 403);
      const raw = await request.text(), b = raw.length <= 8192 ? tryJson(raw) : null;
      if (!b || typeof b !== 'object') throw new Bad('送出的資料看不懂');
      const code = String(b.code || '').trim().toLowerCase();
      if (action === 'off') {
        const l = { ...await get(code), off: b.off === true, updated: iso };
        await redis(['HSET', 'go:links', code, JSON.stringify(l)]); await remember(cache, url.origin, code, l).catch(() => {});
        return json({ ok: true, link: await full(code, l) });
      }
      const next = cleanLink(b, url.origin);
      if (b.isNew === true) {
        if (!CODE_RE.test(code)) throw new Bad('代號用小寫英文、數字和連字號，2 到 31 個字');
        const l = { ...next, off: false, created: iso, updated: iso, hist: [] };
        if (Number((await redis(['HSETNX', 'go:links', code, JSON.stringify(l)]))[0]) !== 1) throw new Bad('這個代號用過了，請換一個', 409);
        return json({ ok: true, link: await full(code, l) });
      }
      const old = await get(code), l = { ...old, ...next, updated: iso };
      if (old.to !== next.to) l.hist = [{ at: iso, to: old.to }, ...(old.hist || [])].slice(0, 20); // 記下被換掉的目的地
      await redis(['HSET', 'go:links', code, JSON.stringify(l)]); await remember(cache, url.origin, code, l).catch(() => {});
      return json({ ok: true, link: await full(code, l) });
    }
    return json({ error: '沒有這個功能' }, 404);
  } catch (e) {
    if (e instanceof Bad) return json({ error: e.message }, e.status);
    return api ? json({ error: '資料庫暫時連不上，等一下再試' }, 503) : note('暫時連不上', '等一下再試。', 503);
  }
}
