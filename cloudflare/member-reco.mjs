/* 文章回饋與推薦｜2026-12-02（江江：「他可以覺得這邊太難了不要推薦…可以點按讚嗎、可以點收藏嗎」）
   規格與跨家審：知識庫 _agent/tmp/2026-12-02 官網會員專區規劃/2026-12-02-2219 施工規格…
   - 回饋只綁 Google sub，不存 email；推薦只給本人看；全站累計只有次數。
   - 每人一把短鎖，鎖內讀舊值、寫新值、全站累計增減一次送出（跨家審：避免並發重複加減）。
   - 推薦是純規則（recommend），不用 AI。 */

export const LEVELS = ['零基礎入門', '基礎', '進階', '專業'];
export const PICKED = '江江精選';
const DIFFS = ['hard', 'ok', 'easy'];
const FB_MAX = 2000, SEEN_MAX = 500;
const FB_TTL = 400 * 86400, SEEN_TTL = 180 * 86400;
const RL_WRITE_10M = 120, RL_WRITE_DAY = 1000, RL_READ_10M = 300;
const K = {
  fb: sub => 'member:reco:fb:' + sub,
  seen: sub => 'member:reco:seen:' + sub,
  lock: sub => 'member:reco:lock:' + sub,
  agg: kind => 'member:reco:agg:' + kind,
  rl: (sub, kind, win) => `member:reco:rl:${sub}:${kind}:${win}`,
};
const AGG = { l: 'like', s: 'save', hard: 'hard', easy: 'easy' };

export function recoEnabled(env) { return String(env.MEMBER_RECO_ENABLED || '') === '1'; }

// ── 文章索引（打包時產生 /reco-articles.json）──
let idxCache = { at: 0, origin: '', data: null };
export function _resetIndexCache() { idxCache = { at: 0, origin: '', data: null }; }
export async function loadIndex(env, origin, now) {
  if (idxCache.data && idxCache.origin === origin && now - idxCache.at < 600_000) return idxCache.data;
  if (!env.ASSETS || typeof env.ASSETS.fetch !== 'function') return null;
  try {
    const r = await env.ASSETS.fetch(new Request(origin + '/reco-articles.json'));
    if (r.status !== 200) return null;
    const list = await r.json();
    if (!Array.isArray(list)) return null;
    const byPage = new Map();
    for (const a of list) {
      if (!a || typeof a.page !== 'string' || typeof a.title !== 'string') continue;
      const lv = LEVELS.indexOf(a.level);
      byPage.set(a.page, { page: a.page, title: a.title, date: String(a.date || ''), level: lv < 0 ? 1 : lv,
        topics: Array.isArray(a.topics) ? a.topics.filter(t => typeof t === 'string') : [] });
    }
    idxCache = { at: now, origin, data: byPage };
    return byPage;
  } catch { return null; }
}

// ── 推薦（純函式）──
// fb: Map page → {l,s,d}；seen: Set page；index: Map page → article
export function recommend(index, fb, seen, { now = Date.now(), n = 8 } = {}) {
  const arts = [...index.values()];
  const byDateDesc = (a, b) => (b.date > a.date ? 1 : b.date < a.date ? -1 : (a.page < b.page ? -1 : 1));
  const touched = new Set([...seen].filter(p => index.has(p)));
  for (const [p, v] of fb) if (index.has(p) && (v.l || v.s || v.d)) touched.add(p);
  const cand = arts.filter(a => !touched.has(a.page));

  // 冷啟動：江江精選＋最新零基礎入門
  if (!touched.size) {
    const picked = cand.filter(a => a.topics.includes(PICKED)).sort(byDateDesc);
    const intro = cand.filter(a => a.level === 0 && !a.topics.includes(PICKED)).sort(byDateDesc);
    const rest = cand.filter(a => !picked.includes(a) && !intro.includes(a)).sort(byDateDesc);
    return [...picked, ...intro, ...rest].slice(0, n).map(a => ({ ...a, reason: '新來的可以先看這幾篇' }));
  }

  // 主題偏好（江江精選不算）
  const pref = new Map(), why = new Map();
  const add = (a, w, src) => {
    for (const t of a.topics) {
      if (t === PICKED) continue;
      pref.set(t, (pref.get(t) || 0) + w);
      const cur = why.get(t);
      if (!cur || cur.w < w) why.set(t, { w, src });
    }
  };
  const base = new Set();
  for (const p of seen) { const a = index.get(p); if (a) { add(a, 1, 'seen'); base.add(p); } }
  const votes = [];
  for (const [p, v] of fb) {
    const a = index.get(p); if (!a) continue;
    if (v.l) { add(a, 3, 'like'); base.add(p); }
    if (v.s) { add(a, 4, 'save'); base.add(p); }
    if (v.d === 'hard') votes.push(a.level - 1);
    else if (v.d === 'ok') votes.push(a.level);
    else if (v.d === 'easy') votes.push(a.level + 1);
  }
  const lvls = [...base].map(p => index.get(p).level).concat(votes);
  const p = Math.min(3, Math.max(0, lvls.length ? lvls.reduce((x, y) => x + y, 0) / lvls.length : 0.5));

  const nowDay = new Date(now).toISOString().slice(0, 10);
  const recent = d => d && (Date.parse(nowDay) - Date.parse(d)) / 86400000 <= 90;
  const scored = cand.map(a => {
    const ts = a.topics.filter(t => t !== PICKED);
    const topic = ts.length ? ts.reduce((s, t) => s + (pref.get(t) || 0), 0) / ts.length : 0;
    const score = topic - 2 * Math.abs(a.level - p) + (recent(a.date) ? 1 : 0) + (a.topics.includes(PICKED) ? 1 : 0);
    let best = null;
    for (const t of ts) if (pref.get(t) && (!best || pref.get(t) > pref.get(best))) best = t;
    let reason;
    if (best && why.get(best).src !== 'seen') reason = `因為你${why.get(best).src === 'save' ? '收藏過' : '讚過'}「${best}」的文章`;
    else if (best) reason = `你最近常看「${best}」`;
    else if (a.level < p - 0.5) reason = '這篇比較入門';
    else if (a.level > p + 0.5) reason = '想挑戰的話可以看這篇';
    else reason = '難度跟你差不多';
    return { a, score, reason };
  });
  scored.sort((x, y) => (y.score - x.score) || byDateDesc(x.a, y.a));
  return scored.slice(0, n).map(s => ({ ...s.a, reason: s.reason }));
}

// ── Redis 讀寫 ──
const parseFb = raw => {
  const fb = new Map();
  if (Array.isArray(raw)) for (let i = 0; i + 1 < raw.length; i += 2) {
    try { const v = JSON.parse(raw[i + 1]); fb.set(raw[i], { l: v.l ? 1 : 0, s: v.s ? 1 : 0, d: DIFFS.includes(v.d) ? v.d : '', t: Number(v.t) || 0 }); } catch {}
  } else if (raw && typeof raw === 'object') for (const [k, s] of Object.entries(raw)) {
    try { const v = JSON.parse(s); fb.set(k, { l: v.l ? 1 : 0, s: v.s ? 1 : 0, d: DIFFS.includes(v.d) ? v.d : '', t: Number(v.t) || 0 }); } catch {}
  }
  return fb;
};
const aggKinds = v => { const out = []; if (v.l) out.push('like'); if (v.s) out.push('save'); if (v.d === 'hard') out.push('hard'); if (v.d === 'easy') out.push('easy'); return out; };

export async function loadUserData(redis, sub) {
  const [rawFb, rawSeen] = await redis(['HGETALL', K.fb(sub)], ['ZRANGE', K.seen(sub), 0, -1]);
  return { fb: parseFb(rawFb), seen: new Set(Array.isArray(rawSeen) ? rawSeen : []) };
}

async function rateLimit(redis, sub, kind, now, lim10, limDay) {
  const w = Math.floor(now / 600_000), d = Math.floor(now / 86_400_000);
  const cmds = [['INCR', K.rl(sub, kind, 'm' + w)], ['EXPIRE', K.rl(sub, kind, 'm' + w), 700]];
  if (limDay) cmds.push(['INCR', K.rl(sub, kind, 'd' + d)], ['EXPIRE', K.rl(sub, kind, 'd' + d), 90_000]);
  const r = await redis(...cmds);
  return Number(r[0]) > lim10 || (limDay && Number(r[2]) > limDay);
}

async function withLock(redis, sub, fn) {
  const token = crypto.randomUUID();
  const [ok] = await redis(['SET', K.lock(sub), token, 'NX', 'EX', 5]);
  if (ok !== 'OK') return null;
  try { return await fn(); }
  finally { const [cur] = await redis(['GET', K.lock(sub)]); if (cur === token) await redis(['DEL', K.lock(sub)]); }
}

// 回 Response 或 null（不是 reco 路徑）
export async function handleReco({ path, method, request, url, redis, env, now, currentUser, writeGuard, readJson, json }) {
  if (!path.startsWith('/member/reco/')) return null;
  if (!recoEnabled(env)) return json({ error: '推薦功能尚未啟用' }, 503);
  const index = await loadIndex(env, url.origin, now);
  if (!index) return json({ error: 'service temporarily unavailable' }, 503);
  const u = await currentUser(request, redis);

  if (path === '/member/reco/state' && method === 'GET') {
    if (!u) return json({ user: null });
    const page = url.searchParams.get('page') || '';
    if (!index.has(page)) return json({ error: 'invalid page' }, 400);
    if (await rateLimit(redis, u.sub, 'r', now, RL_READ_10M, 0)) return json({ error: '太頻繁，請稍後再試' }, 429);
    const [raw] = await redis(['HGET', K.fb(u.sub), page]);
    const v = raw ? parseFb([page, raw]).get(page) : { l: 0, s: 0, d: '' };
    return json({ user: true, like: !!v.l, save: !!v.s, diff: v.d });
  }

  if (method !== 'POST') return json({ error: 'not found' }, 404);
  if (writeGuard(request, url)) return json({ error: 'forbidden' }, 403);
  if (!u) return json({ error: '請先登入' }, 401);
  let input;
  try { input = await readJson(request, 2048); } catch { return json({ error: 'invalid request' }, 400); }
  if (await rateLimit(redis, u.sub, 'w', now, RL_WRITE_10M, RL_WRITE_DAY)) return json({ error: '太頻繁，請稍後再試' }, 429);

  if (path === '/member/reco/seen') {
    const page = String(input.page || '');
    if (!index.has(page)) return json({ error: 'invalid page' }, 400);
    const [prev] = await redis(['ZSCORE', K.seen(u.sub), page]);
    if (prev && now - Number(prev) < 86_400_000) return json({ ok: true, dup: true });
    await redis(['ZADD', K.seen(u.sub), now, page], ['ZREMRANGEBYRANK', K.seen(u.sub), 0, -(SEEN_MAX + 1)], ['EXPIRE', K.seen(u.sub), SEEN_TTL]);
    return json({ ok: true });
  }

  if (path === '/member/reco/feedback') {
    const page = String(input.page || '');
    if (!index.has(page)) return json({ error: 'invalid page' }, 400);
    if ('like' in input && typeof input.like !== 'boolean') return json({ error: 'invalid request' }, 400);
    if ('save' in input && typeof input.save !== 'boolean') return json({ error: 'invalid request' }, 400);
    if ('diff' in input && !['', ...DIFFS].includes(input.diff)) return json({ error: 'invalid request' }, 400);
    const res = await withLock(redis, u.sub, async () => {
      const [raw, size] = await redis(['HGET', K.fb(u.sub), page], ['HLEN', K.fb(u.sub)]);
      const old = raw ? parseFb([page, raw]).get(page) : { l: 0, s: 0, d: '' };
      if (!raw && Number(size) >= FB_MAX) return { err: 'full' };
      const nv = { l: 'like' in input ? (input.like ? 1 : 0) : old.l, s: 'save' in input ? (input.save ? 1 : 0) : old.s,
        d: 'diff' in input ? input.diff : old.d, t: now };
      const before = new Set(aggKinds(old)), after = new Set(aggKinds(nv));
      const cmds = [];
      for (const k of before) if (!after.has(k)) cmds.push(['ZINCRBY', K.agg(k), -1, page]);
      for (const k of after) if (!before.has(k)) cmds.push(['ZINCRBY', K.agg(k), 1, page]);
      if (nv.l || nv.s || nv.d) cmds.push(['HSET', K.fb(u.sub), page, JSON.stringify(nv)], ['EXPIRE', K.fb(u.sub), FB_TTL]);
      else cmds.push(['HDEL', K.fb(u.sub), page]);
      await redis(...cmds);
      return { nv };
    });
    if (!res) return json({ error: '太頻繁，請稍後再試' }, 429);
    if (res.err) return json({ error: '紀錄太多了，請先清除一些' }, 400);
    return json({ ok: true, like: !!res.nv.l, save: !!res.nv.s, diff: res.nv.d });
  }

  if (path === '/member/reco/clear') {
    const res = await withLock(redis, u.sub, async () => {
      const [raw] = await redis(['HGETALL', K.fb(u.sub)]);
      const fb = parseFb(raw);
      const cmds = [];
      for (const [page, v] of fb) for (const k of aggKinds(v)) cmds.push(['ZINCRBY', K.agg(k), -1, page]);
      cmds.push(['DEL', K.fb(u.sub)], ['DEL', K.seen(u.sub)]);
      await redis(...cmds);
      return { n: fb.size };
    });
    if (!res) return json({ error: '太頻繁，請稍後再試' }, 429);
    return json({ ok: true, cleared: res.n });
  }

  return json({ error: 'not found' }, 404);
}

// ── 給 /members/ 首頁 ──
export async function landingData(redis, env, origin, sub, now) {
  if (!recoEnabled(env)) return null;
  const index = await loadIndex(env, origin, now);
  if (!index) return null;
  const { fb, seen } = await loadUserData(redis, sub);
  const recs = recommend(index, fb, seen, { now });
  const saved = [...fb].filter(([p, v]) => v.s && index.has(p)).sort((a, b) => b[1].t - a[1].t).slice(0, 50).map(([p]) => index.get(p));
  return { recs, saved };
}

export async function aggTop(redis, env, origin, now, n = 10) {
  if (!recoEnabled(env)) return null;
  const index = await loadIndex(env, origin, now);
  if (!index) return null;
  const kinds = ['like', 'save', 'hard', 'easy'];
  const rows = await redis(...kinds.map(k => ['ZRANGE', K.agg(k), 0, -1, 'WITHSCORES']));
  const out = {};
  kinds.forEach((k, i) => {
    const r = rows[i] || [], list = [];
    for (let j = 0; j + 1 < r.length; j += 2) { const c = Number(r[j + 1]); if (c > 0 && index.has(r[j])) list.push({ ...index.get(r[j]), count: c }); }
    out[k] = list.sort((a, b) => b.count - a.count).slice(0, n);
  });
  return out;
}

// ── 打包：從 git 追蹤的 article.json 產生索引（build.mjs 用）──
export function buildIndex(files, readFile, today) {
  const set = new Set(files), out = [], seenId = new Set(), seenPage = new Set();
  for (const f of files) {
    const m = f.match(/^(articles|ai-trends)\/([a-z0-9][a-z0-9-]*)\/article\.json$/);
    if (!m || !set.has(`${m[1]}/${m[2]}/index.html`)) continue;
    const a = JSON.parse(readFile(f));
    const page = `/${m[1]}/${m[2]}/`;
    if (a.url && '/' + String(a.url).replace(/^\/+/, '') !== page) throw new Error('reco index: url 與資料夾不一致 ' + f);
    const id = String(a.id || m[2]);
    if (seenId.has(m[1] + ':' + id) || seenPage.has(page)) throw new Error('reco index: 重複 ' + f);
    seenId.add(m[1] + ':' + id); seenPage.add(page);
    if (typeof a.title !== 'string' || !a.title.trim()) throw new Error('reco index: 缺標題 ' + f);
    const date = String(a.date || '');
    if (date && date > today) continue;
    const tags = a.tags || {};
    const level = [].concat(tags.level || [])[0];
    out.push({ page, title: a.title.trim(), date: String(a.updated || date || ''), level: LEVELS.includes(level) ? level : '基礎',
      topics: [].concat(tags.topic || []).filter(t => typeof t === 'string') });
  }
  return out.sort((x, y) => (x.page < y.page ? -1 : 1));
}
