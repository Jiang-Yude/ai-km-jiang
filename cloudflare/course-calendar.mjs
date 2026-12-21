// 會員版加入行事曆（2026-12-21 江江：已加入的人，Google Meet 連結、時間地點全部都要有；沒加入的人也能加，但只有簡介）
//   GET /member/calendar?id=<課程 id>
//     有權限 → {unlocked:true, meet, location, details}；沒權限 → {unlocked:false, login:<有沒有登入>}
// 上課連結放私有 R2 `_course/calendar/<id>.json`：{allow:[標籤], meet, location, details}，用 scripts/member-access.mjs calendar 設定。
// 公開 repo 不放連結；沒設定檔、設定檔壞掉、會員區關閉，一律回沒權限，不透露有沒有這份資料。
import { areaConfig, resolveIdentity, tagMatches, secureHeaders } from './member-access.mjs';
import { redisClient } from './member.mjs';

export const CAL_ID_RE = /^\d{4}-\d{2}-\d{2}-[a-z0-9-]{2,60}$/;
export const CAL_TAG_RE = /^(org:[a-z0-9-]{2,40}|role:[a-z0-9-]{2,40}:[a-z0-9-]{2,40}|course:[a-z0-9-]{2,60})$/;
export const calendarKey = id => '_course/calendar/' + id + '.json';
const reply = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: secureHeaders({ 'Content-Type': 'application/json; charset=utf-8' }) });

// 回傳乾淨的設定，不合格回 null
export function validateCalendar(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.allow) || !raw.allow.length || !raw.allow.every(t => CAL_TAG_RE.test(t))) return null;
  const text = (v, max) => v === undefined || v === '' ? '' : typeof v === 'string' && v.length <= max ? v : null;
  const meet = text(raw.meet, 500), location = text(raw.location, 300), details = text(raw.details, 1500);
  if (meet === null || location === null || details === null || (meet && !/^https:\/\/[^\s"'<>]+$/.test(meet))) return null;
  if (!meet && !location && !details) return null;
  return { allow: raw.allow, meet, location, details };
}

export async function handleCalendar(context, deps = {}) {
  const { request, env } = context;
  if (request.method !== 'GET') return reply({ error: 'method not allowed' }, 405);
  const url = new URL(request.url);
  const id = url.searchParams.get('id') || '';
  if (!CAL_ID_RE.test(id)) return reply({ error: 'bad id' }, 400);
  const cfg = areaConfig(env, url.hostname);
  if (!cfg.enabled) return reply({ unlocked: false, login: false });
  try {
    const who = await resolveIdentity(request, redisClient(cfg, deps.fetch || fetch), cfg, deps.now ? deps.now() : Date.now());
    const locked = { unlocked: false, login: !!who.user };
    if (!who.admin && !who.tags.length) return reply(locked);
    const obj = await cfg.files.get(calendarKey(id));
    let cal = null;
    if (obj) { try { cal = validateCalendar(JSON.parse(await obj.text())); } catch { cal = null; } }
    if (!cal || !(who.admin || tagMatches(who.tags, cal.allow))) return reply(locked);
    return reply({ unlocked: true, meet: cal.meet, location: cal.location, details: cal.details });
  } catch {
    return reply({ error: 'service temporarily unavailable' }, 503);
  }
}
