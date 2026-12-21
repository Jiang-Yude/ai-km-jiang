// 會員「我有興趣的主題」（2026-12-21 江江：「會員區加入，除了填那個邀請密碼之外，也可以填說我對哪些東西有興趣，可以填關鍵字就好」）
// 自由填關鍵字，不是權限標籤：只用來在會員首頁顯示相關消息，跟看不看得到私密檔無關。
// 另存一把 key，不放進 member:user：重新登入時 member:user 會整筆重寫，放進去會不見。
// 沒有寄信（官網不存 email 原文），新消息＝在 TOPIC_NEWS 加一筆並部署，填過該主題的人登入就看得到。
export const MAX_TOPICS = 10;
export const MAX_LEN = 20;
const K = sub => 'member:interest:' + sub;
const INDEX = 'member:interest-index';
const norm = s => String(s).normalize('NFKC').toLowerCase().replace(/\s+/g, '');

// 新的放前面；topic 用關鍵字比對（填「數位商會活動」也算對上「數位商會」）
export const TOPIC_NEWS = [
  { topic: '數位商會', title: '數位商會籌備中：老闆談合作，AI 員工去對接', href: '/cases/digital-chamber-v3', date: '2026-12-21' },
];

// 逗號、頓號、分號、換行都當分隔；回傳 {topics} 或 {error}
export function parseTopics(text) {
  const out = [], seen = new Set();
  for (const raw of String(text || '').normalize('NFKC').split(/[,、;\n\r]+/)) {
    const t = raw.replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim();
    if (!t || seen.has(norm(t))) continue;
    if (Array.from(t).length > MAX_LEN) return { error: `每個主題最多 ${MAX_LEN} 個字，不同主題用頓號分開。` };
    seen.add(norm(t)); out.push(t);
  }
  return out.length > MAX_TOPICS ? { error: `最多填 ${MAX_TOPICS} 個主題。` } : { topics: out };
}
// 網址 ?topic= 只拿來預填，要本人按確認才會存
export const topicParam = v => { const r = parseTopics(String(v || '').slice(0, 60)); return r.topics && r.topics.length === 1 ? r.topics[0] : ''; };
export const mergeTopic = (topics, t) => t && topics.length < MAX_TOPICS && !topics.some(x => norm(x) === norm(t)) ? [...topics, t] : topics;

const parse = raw => { try { const o = JSON.parse(raw); return Array.isArray(o.t) ? o.t.filter(x => typeof x === 'string').slice(0, MAX_TOPICS) : []; } catch { return []; } };
export async function loadTopics(redis, sub) { const [raw] = await redis(['GET', K(sub)]); return raw ? parse(raw) : []; }
export async function saveTopics(redis, sub, topics, now) {
  if (topics.length) await redis(['SET', K(sub), JSON.stringify({ t: topics, at: now })], ['ZADD', INDEX, now, sub]);
  else await redis(['DEL', K(sub)], ['ZREM', INDEX, sub]);   // 清空＝整筆刪掉
}
// 英數主題要整個一樣才算，免得「AI」對上「email」
const hit = (t, topic) => /^[\x20-\x7e]+$/.test(topic) ? norm(t) === norm(topic) : norm(t).includes(norm(topic));
export const newsFor = (topics, news = TOPIC_NEWS) => news.filter(n => topics.some(t => hit(t, n.topic)));
// 沒登入的頁面只唸出已知主題，免得有人用網址塞字冒充官方說明
export const knownTopic = t => TOPIC_NEWS.some(n => n.topic === t) ? t : '';

// 只給管理員頁：每個主題有哪些人填（最近 200 人）
export async function topicSummary(redis, nameOf) {
  const [subs] = await redis(['ZRANGE', INDEX, 0, 199, 'REV']);
  if (!subs || !subs.length) return [];
  const rows = await redis(...subs.map(s => ['GET', K(s)]), ...subs.map(s => ['GET', 'member:user:' + s]));
  const map = new Map();
  subs.forEach((s, i) => {
    let u = null; try { u = JSON.parse(rows[subs.length + i]); } catch { u = null; }
    if (!u) return;
    for (const t of rows[i] ? parse(rows[i]) : []) {
      const e = map.get(norm(t)) || { topic: t, names: [] };
      e.names.push(nameOf(u)); map.set(norm(t), e);
    }
  });
  return [...map.values()].sort((a, b) => b.names.length - a.names.length);
}
