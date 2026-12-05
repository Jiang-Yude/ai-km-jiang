/* 文章回饋與推薦｜2026-12-02（江江：「他可以覺得這邊太難了不要推薦…可以點按讚嗎、可以點收藏嗎」）
   規格與跨家審：知識庫 _agent/tmp/2026-12-02 官網會員專區規劃/2026-12-02-2219 施工規格…
   - 回饋只綁 Google sub，不存 email；推薦只給本人看；全站累計只有次數。
   - 回饋與清除各用一支 Redis 腳本（EVAL）一次原子完成：讀舊值、寫新值、全站累計增減（Codex 審程式碼 FIX：
     原本的短鎖解鎖不是原子、pipeline 可能只成功一半）。腳本不用 cjson，值存成「讚|收藏|難度|時間」。
   - 回饋不設過期（過期會讓全站累計對不上）；看過紀錄 180 天過期（不進全站累計）。
   - 推薦是純規則（recommend），不用 AI。
   2026-12-05 閱讀紀錄（江江：「他读过的自动记录，然后他也可以手动选择…读到一半的，我觉得记个十篇就好了」）：
   - 每人一個 hash（member:reco:read:<sub>），值「過半|系統判讀完|本人勾讀完|分享次數|讀到哪(0-100)|時間」。
   - 讀完分兩個來源分開存：系統判定（捲到 90%＋前景有在讀的時間夠，前端算，伺服器再擋 pos<90）、本人勾選。
   - 全站累計多兩種：done（讀完人數，任一來源算一次）、share（分享次數）。
   - member:reco:active 記每位讀者最後活動時間，給江江後台列「最近的讀者」。
   - 閱讀紀錄跟讚、收藏一樣不設過期；「清除我的紀錄」一起清。規格：知識庫 _agent/tmp/2026-12-05 會員課程串接架構/2026-12-05-1313 設計… */

export const LEVELS = ['零基礎入門', '基礎', '進階', '專業'];
export const PICKED = '江江精選';
const DIFFS = ['hard', 'ok', 'easy'];
const FB_MAX = 2000, SEEN_MAX = 500;
const SEEN_TTL = 180 * 86400;
const RL_WRITE_10M = 120, RL_WRITE_DAY = 1000, RL_READ_10M = 300;
const K = {
  fb: sub => 'member:reco:fb:' + sub,
  seen: sub => 'member:reco:seen:' + sub,
  agg: kind => 'member:reco:agg:' + kind,
  rl: (sub, kind, win) => `member:reco:rl:${sub}:${kind}:${win}`,
  read: sub => 'member:reco:read:' + sub,
  active: 'member:reco:active',
};
const READ_MAX = 2000, ACTIVE_MAX = 5000;
const READ_AGG = ['done', 'share'];
const AGG_KINDS = ['like', 'save', 'hard', 'easy'];

// KEYS: fb, agg:like, agg:save, agg:hard, agg:easy｜ARGV: page, like(1/0/空=不變), save, diff(hard/ok/easy/none/空=不變), now, max
export const LUA_FEEDBACK = `
local raw = redis.call('HGET', KEYS[1], ARGV[1])
local ol, os, od = 0, 0, ''
if raw then
  local a, b, c = string.match(raw, '^([01])|([01])|(%a*)|')
  if a then ol = tonumber(a); os = tonumber(b); od = c end
elseif redis.call('HLEN', KEYS[1]) >= tonumber(ARGV[6]) then
  return 'FULL'
end
local nl, ns, nd = ol, os, od
if ARGV[2] ~= '' then nl = tonumber(ARGV[2]) end
if ARGV[3] ~= '' then ns = tonumber(ARGV[3]) end
if ARGV[4] == 'none' then nd = '' elseif ARGV[4] ~= '' then nd = ARGV[4] end
local function has(l, s, d, k)
  if k == 'like' then return l == 1 elseif k == 'save' then return s == 1 else return d == k end
end
local kinds = {'like', 'save', 'hard', 'easy'}
for i, k in ipairs(kinds) do
  local was, now = has(ol, os, od, k), has(nl, ns, nd, k)
  if was and not now then
    local c = tonumber(redis.call('ZINCRBY', KEYS[i + 1], -1, ARGV[1]))
    if c <= 0 then redis.call('ZREM', KEYS[i + 1], ARGV[1]) end
  elseif now and not was then
    redis.call('ZINCRBY', KEYS[i + 1], 1, ARGV[1])
  end
end
if nl == 1 or ns == 1 or nd ~= '' then
  redis.call('HSET', KEYS[1], ARGV[1], nl .. '|' .. ns .. '|' .. nd .. '|' .. ARGV[5])
else
  redis.call('HDEL', KEYS[1], ARGV[1])
end
return nl .. '|' .. ns .. '|' .. nd
`;

// KEYS: read, agg:done, agg:share｜ARGV: page, op(progress/manual/share), pos(0-100), auto(1/0), manual(1/0), now, max
export const LUA_READ = `
local raw = redis.call('HGET', KEYS[1], ARGV[1])
local h, a, m, sh, pos = 0, 0, 0, 0, 0
if raw then
  local x1, x2, x3, x4, x5 = string.match(raw, '^([01])|([01])|([01])|(%d+)|(%d+)|')
  if x1 then h = tonumber(x1); a = tonumber(x2); m = tonumber(x3); sh = tonumber(x4); pos = tonumber(x5) end
elseif redis.call('HLEN', KEYS[1]) >= tonumber(ARGV[7]) then
  return 'FULL'
end
local was = (a == 1 or m == 1)
local op = ARGV[2]
if op == 'progress' then
  local p = tonumber(ARGV[3])
  if p > pos then pos = p end
  if pos >= 50 then h = 1 end
  if ARGV[4] == '1' and p >= 90 then a = 1 end
elseif op == 'manual' then
  m = tonumber(ARGV[5])
elseif op == 'share' then
  sh = sh + 1
  redis.call('ZINCRBY', KEYS[3], 1, ARGV[1])
end
local now = (a == 1 or m == 1)
if now and not was then
  redis.call('ZINCRBY', KEYS[2], 1, ARGV[1])
elseif was and not now then
  local c = tonumber(redis.call('ZINCRBY', KEYS[2], -1, ARGV[1]))
  if c <= 0 then redis.call('ZREM', KEYS[2], ARGV[1]) end
end
local v = h .. '|' .. a .. '|' .. m .. '|' .. sh .. '|' .. pos .. '|' .. ARGV[6]
redis.call('HSET', KEYS[1], ARGV[1], v)
return v
`;

// KEYS: fb, seen, agg:like, agg:save, agg:hard, agg:easy, read, agg:done, agg:share, active｜ARGV: sub（從最近讀者名單移除）
// 所有 key 都要從 KEYS 傳進來：預覽站前綴只加在 KEYS 上，腳本裡寫死的 key 會跑到正式站的資料
export const LUA_CLEAR = `
local all = redis.call('HGETALL', KEYS[1])
local kinds = {'like', 'save', 'hard', 'easy'}
local n = 0
for i = 1, #all, 2 do
  n = n + 1
  local a, b, c = string.match(all[i + 1], '^([01])|([01])|(%a*)|')
  if a then
    local on = {a == '1', b == '1', c == 'hard', c == 'easy'}
    for j, k in ipairs(kinds) do
      if on[j] then
        local v = tonumber(redis.call('ZINCRBY', KEYS[j + 2], -1, all[i]))
        if v <= 0 then redis.call('ZREM', KEYS[j + 2], all[i]) end
      end
    end
  end
end
local rd = redis.call('HGETALL', KEYS[7])
for i = 1, #rd, 2 do
  n = n + 1
  local x1, x2, x3, x4 = string.match(rd[i + 1], '^([01])|([01])|([01])|(%d+)|')
  if x1 then
    if x2 == '1' or x3 == '1' then
      local v = tonumber(redis.call('ZINCRBY', KEYS[8], -1, rd[i]))
      if v <= 0 then redis.call('ZREM', KEYS[8], rd[i]) end
    end
    local s = tonumber(x4)
    if s > 0 then
      local v = tonumber(redis.call('ZINCRBY', KEYS[9], -s, rd[i]))
      if v <= 0 then redis.call('ZREM', KEYS[9], rd[i]) end
    end
  end
end
redis.call('DEL', KEYS[1], KEYS[2], KEYS[7])
redis.call('ZREM', KEYS[10], ARGV[1])
return n
`;
const aggKeys = () => AGG_KINDS.map(k => K.agg(k));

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
// 值的格式「讚|收藏|難度|時間」，例如 1|0|hard|1764660000000
export const parseVal = s => {
  const m = String(s || '').match(/^([01])\|([01])\|([a-z]*)\|?(\d*)$/);
  if (!m) return null;
  return { l: Number(m[1]), s: Number(m[2]), d: DIFFS.includes(m[3]) ? m[3] : '', t: Number(m[4]) || 0 };
};
const parseFb = raw => {
  const fb = new Map();
  const pairs = Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? Object.entries(raw).flat() : [];
  for (let i = 0; i + 1 < pairs.length; i += 2) { const v = parseVal(pairs[i + 1]); if (v) fb.set(pairs[i], v); }
  return fb;
};

// 閱讀紀錄值「過半|系統判讀完|本人勾讀完|分享次數|讀到最遠哪裡(只增不減)|時間」，例如 1|0|1|2|63|1764660000000
export const parseRead = s => {
  const m = String(s || '').match(/^([01])\|([01])\|([01])\|(\d+)\|(\d+)\|(\d*)$/);
  if (!m) return null;
  return { h: Number(m[1]), a: Number(m[2]), m: Number(m[3]), sh: Number(m[4]), pos: Math.min(100, Number(m[5])), t: Number(m[6]) || 0 };
};
const readOut = v => ({ half: !!(v && v.h), auto: !!(v && v.a), manual: !!(v && v.m), pos: v ? v.pos : 0 });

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
    const [raw, rawRead] = await redis(['HGET', K.fb(u.sub), page], ['HGET', K.read(u.sub), page]);
    const v = (raw && parseVal(raw)) || { l: 0, s: 0, d: '' };
    return json({ user: true, like: !!v.l, save: !!v.s, diff: v.d, read: readOut(rawRead && parseRead(rawRead)) });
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
    // 2026-12-05 改：30 分鐘內重送不重記（原 24 小時），超過就更新時間，會員區才排得出「上次看過」
    const [prev] = await redis(['ZSCORE', K.seen(u.sub), page]);
    if (prev && now - Number(prev) < 1_800_000) return json({ ok: true, dup: true });
    await redis(['ZADD', K.seen(u.sub), now, page], ['ZREMRANGEBYRANK', K.seen(u.sub), 0, -(SEEN_MAX + 1)], ['EXPIRE', K.seen(u.sub), SEEN_TTL],
      ['ZADD', K.active, now, u.sub], ['ZREMRANGEBYRANK', K.active, 0, -(ACTIVE_MAX + 1)]);
    return json({ ok: true });
  }

  // 閱讀紀錄（2026-12-05）：progress＝前端回報讀到哪、系統是否判讀完；done＝本人勾選；share＝按了分享
  if (path === '/member/reco/progress' || path === '/member/reco/done' || path === '/member/reco/share') {
    const page = String(input.page || '');
    if (!index.has(page)) return json({ error: 'invalid page' }, 400);
    let op, pos = 0, auto = 0, manual = 0;
    if (path === '/member/reco/progress') {
      if (!Number.isInteger(input.pos) || input.pos < 0 || input.pos > 100) return json({ error: 'invalid request' }, 400);
      if ('auto' in input && typeof input.auto !== 'boolean') return json({ error: 'invalid request' }, 400);
      op = 'progress'; pos = input.pos; auto = input.auto ? 1 : 0;
    } else if (path === '/member/reco/done') {
      if (typeof input.done !== 'boolean') return json({ error: 'invalid request' }, 400);
      op = 'manual'; manual = input.done ? 1 : 0;
    } else op = 'share';
    const [res] = await redis(['EVAL', LUA_READ, 3, K.read(u.sub), K.agg('done'), K.agg('share'), page, op, pos, auto, manual, now, READ_MAX],
      ['ZADD', K.active, now, u.sub], ['ZREMRANGEBYRANK', K.active, 0, -(ACTIVE_MAX + 1)]);
    if (res === 'FULL') return json({ error: '紀錄太多了，請先清除一些' }, 400);
    const v = parseRead(String(res));
    if (!v) return json({ error: 'service temporarily unavailable' }, 503);
    return json({ ok: true, read: readOut(v) });
  }

  if (path === '/member/reco/feedback') {
    const page = String(input.page || '');
    if (!index.has(page)) return json({ error: 'invalid page' }, 400);
    if ('like' in input && typeof input.like !== 'boolean') return json({ error: 'invalid request' }, 400);
    if ('save' in input && typeof input.save !== 'boolean') return json({ error: 'invalid request' }, 400);
    if ('diff' in input && !['', ...DIFFS].includes(input.diff)) return json({ error: 'invalid request' }, 400);
    const arg = v => v === undefined ? '' : v;
    const [res] = await redis(['EVAL', LUA_FEEDBACK, 5, K.fb(u.sub), ...aggKeys(), page,
      arg('like' in input ? (input.like ? 1 : 0) : undefined), arg('save' in input ? (input.save ? 1 : 0) : undefined),
      arg('diff' in input ? (input.diff || 'none') : undefined), now, FB_MAX]);
    if (res === 'FULL') return json({ error: '紀錄太多了，請先清除一些' }, 400);
    const nv = parseVal(String(res) + '|');
    if (!nv) return json({ error: 'service temporarily unavailable' }, 503);
    return json({ ok: true, like: !!nv.l, save: !!nv.s, diff: nv.d });
  }

  if (path === '/member/reco/clear') {
    const [n] = await redis(['EVAL', LUA_CLEAR, 10, K.fb(u.sub), K.seen(u.sub), ...aggKeys(), K.read(u.sub), K.agg('done'), K.agg('share'), K.active, u.sub]);
    return json({ ok: true, cleared: Number(n) || 0 });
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
  return { recs, saved, ...await readingOf(redis, index, sub, fb) };
}

// 閱讀紀錄清單（會員自己看、江江後台看同一份）：上次看過 10 篇、讀到一半最近 10 篇、讀完、讚過
export async function readingOf(redis, index, sub, fb) {
  const cmds = [['ZRANGE', K.seen(sub), 0, 9, 'REV', 'WITHSCORES'], ['HGETALL', K.read(sub)]];
  if (!fb) cmds.push(['HGETALL', K.fb(sub)]);
  const [rawSeen, rawRead, rawFb] = await redis(...cmds);
  if (!fb) fb = parseFb(rawFb);
  const lastSeen = [];
  for (let i = 0; Array.isArray(rawSeen) && i + 1 < rawSeen.length; i += 2) if (index.has(rawSeen[i])) lastSeen.push({ ...index.get(rawSeen[i]), t: Number(rawSeen[i + 1]) });
  const pairs = Array.isArray(rawRead) ? rawRead : rawRead && typeof rawRead === 'object' ? Object.entries(rawRead).flat() : [];
  const rows = [];
  for (let i = 0; i + 1 < pairs.length; i += 2) { const v = parseRead(pairs[i + 1]); if (v && index.has(pairs[i])) rows.push({ ...index.get(pairs[i]), ...v }); }
  rows.sort((a, b) => b.t - a.t);
  const done = rows.filter(r => r.a || r.m);
  // 讀到一半＝過半但還沒讀完（含捲到 95% 但系統還沒判讀完的），照最近讀的時間排，只留 10 篇（Codex 審 FIX）
  const half = rows.filter(r => !r.a && !r.m && r.h).slice(0, 10);
  const liked = [...fb].filter(([p, v]) => v.l && index.has(p)).sort((a, b) => b[1].t - a[1].t).map(([p, v]) => ({ ...index.get(p), t: v.t }));
  const savedAll = [...fb].filter(([p, v]) => v.s && index.has(p)).sort((a, b) => b[1].t - a[1].t).map(([p, v]) => ({ ...index.get(p), t: v.t }));
  return { lastSeen, half, done: done.slice(0, 50), doneCount: done.length, liked: liked.slice(0, 50), likedCount: liked.length,
    savedCount: savedAll.length, savedAll: savedAll.slice(0, 50), shared: rows.filter(r => r.sh > 0).slice(0, 50) };
}

// 江江後台：最近有動作的讀者（只有管理員頁會呼叫）
export async function recentReaders(redis, n = 30) {
  const raw = await redis(['ZRANGE', K.active, 0, n - 1, 'REV', 'WITHSCORES']);
  const list = raw[0] || [], out = [];
  for (let i = 0; i + 1 < list.length; i += 2) out.push({ sub: list[i], t: Number(list[i + 1]) });
  if (!out.length) return out;
  const users = await redis(...out.map(r => ['GET', 'member:user:' + r.sub]), ...out.map(r => ['HLEN', K.read(r.sub)]));
  out.forEach((r, i) => {
    let u = null; try { u = users[i] ? JSON.parse(users[i]) : null; } catch { u = null; }
    r.name = u ? String(u.nick || u.name || '讀者') : '（已刪除的帳號）';
    r.reads = Number(users[out.length + i]) || 0;
  });
  return out;
}
export async function readerDetail(redis, env, origin, sub, now) {
  if (!recoEnabled(env)) return null;
  const index = await loadIndex(env, origin, now);
  if (!index) return null;
  const [rawUser] = await redis(['GET', 'member:user:' + sub]);
  let u = null; try { u = rawUser ? JSON.parse(rawUser) : null; } catch { u = null; }
  return { name: u ? String(u.nick || u.name || '讀者') : '（已刪除的帳號）', ...await readingOf(redis, index, sub, null) };
}

export async function aggTop(redis, env, origin, now, n = 10) {
  if (!recoEnabled(env)) return null;
  const index = await loadIndex(env, origin, now);
  if (!index) return null;
  const kinds = [...AGG_KINDS, ...READ_AGG];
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
