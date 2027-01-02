// 單篇文章解鎖：付一次 100 元，只打開那一篇付費文章（2027-01-02 江江：「单篇文章赞助一百块就可以解锁」）｜Cloudflare Pages Functions
//
// 路由：
//   GET  /member/article/state?slug=x            → 這個人買了沒、能不能買（順便補查一天內漏接的付款）
//   POST /member/article/checkout {slug,agree}   → 開傳送門付款頁
//   GET  /member/article/status?id=<訂單>         → 付款返回時查結果
// 收款、通知、補查、退款、防重複付款全部沿用線上課那套（cloudflare/course.mjs），每篇文章當成一張單買的卡，
// 存同一組資料表（unit_id＝article-<網址代號>），通知也走 /member/course/portaly-callback。
// 開關：ARTICLE_SELL_ENABLED="1"（公開賣）或 "hidden"（只有拿到 ?coffee=1 網址的人看得到）加上方案編號 PORTALY_PLAN_ARTICLE 才賣；關掉後已經買的人照常看得到。
import { handleCourse, courseConfig, ownedUnits } from './course.mjs';
import { PAID_ARTICLES } from './member-access.mjs';
import { memberConfig, redisClient, currentUser, headersBase } from './member.mjs';
import { paidMember } from './subscription.mjs';

export const ARTICLE_PRICE = 100;
export const ARTICLE_TERMS = '2027-01-02-article100-refund7';
const unitId = slug => 'article-' + slug;
const pathOf = slug => `/articles/${slug}/`;
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...headersBase(), 'Content-Type': 'application/json; charset=utf-8' } });
export const slugOf = prefix => (/^\/articles\/([a-z0-9][a-z0-9-]{1,70})\/$/.exec(String(prefix)) || [])[1] || '';
const listed = slug => PAID_ARTICLES.some(([h]) => h === pathOf(slug));

// 會員區關掉時沒有人看得到全文，所以那時也不收錢
const areaOn = env => env.MEMBERS_AREA_ENABLED === '1' && !!env.ACCESS_SECRET && !!env.MEMBER_FILES;
export function articleSell(env, slug) {
  return courseConfig(env).pay && areaOn(env) && ['1', 'hidden'].includes(env.ARTICLE_SELL_ENABLED) && !!env.PORTALY_PLAN_ARTICLE && listed(slug);
}
const catalog = env => {
  const plan = String(env.PORTALY_PLAN_ARTICLE || '');
  const rows = PAID_ARTICLES.map(([h, t]) => ({ slug: slugOf(h), title: t.split('｜')[0] })).filter(a => a.slug);
  return { TERMS_VERSION: ARTICLE_TERMS, UNITS: rows.map(a => ({ id: unitId(a.slug), topic: '', title: a.title, status: 'live' })),
    OFFERS: rows.map(a => ({ id: 'unit:' + unitId(a.slug), kind: 'unit', version: 1, title: a.title, units: [unitId(a.slug)], price: ARTICLE_PRICE, portalyPlanId: { test: plan, live: plan }, status: 'live' })) };
};

// 這個人有沒有買過這一篇；讀不到就當沒有，不多給
export async function articleUnlocked(env, sub, slug) {
  const { db } = courseConfig(env);
  if (!db || !sub || !slug) return false;
  try { return (await ownedUnits(db, sub)).has(unitId(slug)); } catch { return false; }
}

// 付費框那一頁才載入的程式。停賣（設 "0"）時照放，讓停賣前開好付款頁的人付完仍查得到；從沒開賣過（沒設）就不放
// "hidden"＝隱藏試賣：一般讀者的頁面完全不變，網址帶 ?coffee=1 的人（或付款、登入回來的人）才看得到購買框
const invited = url => ['coffee', 'unlock', 'unlockcancel', 'unlockopen'].some(k => url.searchParams.has(k));
export const unlockScript = (env, slug, url) => env.ARTICLE_SELL_ENABLED !== undefined && (env.ARTICLE_SELL_ENABLED !== 'hidden' || invited(url)) && courseConfig(env).pay && areaOn(env) && listed(slug) ? `<script src="/article-unlock.js?v=20270102b" data-slug="${slug}" defer></script>` : '';

export async function handleArticle(context, deps = {}) {
  const { request, env } = context;
  const url = new URL(request.url), path = url.pathname.replace(/\/+$/, '').replace('/member/article/', '');
  const now = deps.now ? deps.now() : Date.now(), fetchImpl = deps.fetch || fetch;
  // 借線上課的路由：換網址、換目錄、換付款後回到哪一頁
  const course = async (to, slug, init = {}) => {
    const u = new URL('/member/course/' + to, url.origin), h = new Headers(request.headers);
    h.delete('Content-Length');
    const r = await handleCourse({ ...context, request: new Request(u, { method: init.body ? 'POST' : 'GET', headers: h, body: init.body }) },
      { ...deps, catalog: catalog(env), sell: !!slug && articleSell(env, slug), returnPath: slug ? pathOf(slug) : '/articles/', returnParam: 'unlock' });
    const d = await r.json().catch(() => ({}));
    if (d.error) d.error = d.error.replaceAll('同一堂課', '同一篇文章').replaceAll('線上課', '單篇解鎖').replaceAll('到「我的課程」直接看', '重新整理這一頁就看得到').replaceAll('課程', '文章');
    return { d, status: r.status };
  };
  try {
    if (path === 'state' && request.method === 'GET') {
      const slug = url.searchParams.get('slug') || '';
      if (!listed(slug)) return json({ error: 'not found' }, 404);
      const mcfg = memberConfig(env, url.hostname);
      const user = mcfg.enabled ? await currentUser(request, redisClient(mcfg, fetchImpl)) : null;
      const sell = articleSell(env, slug);
      if (!user) return json({ loggedIn: false, sell, price: ARTICLE_PRICE, unlocked: false });
      if (!(await articleUnlocked(env, user.sub, slug)) && courseConfig(env).pay) await course('my', slug);
      return json({ loggedIn: true, sell, price: ARTICLE_PRICE, unlocked: await articleUnlocked(env, user.sub, slug) });
    }
    if (path === 'status' && request.method === 'GET') {
      const { d, status } = await course('status?id=' + encodeURIComponent(url.searchParams.get('id') || ''), '');
      return json(d, status);
    }
    if (path === 'checkout') {
      if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);
      const text = await request.text();
      if (text.length > 2048) return json({ error: 'bad request' }, 400);
      let b; try { b = JSON.parse(text) || {}; } catch { return json({ error: 'bad request' }, 400); }
      const slug = String(b.slug || '');
      if (!listed(slug)) return json({ error: 'not found' }, 404);
      if (!articleSell(env, slug)) return json({ error: '單篇解鎖目前沒有開放' }, 503);
      const mcfg = memberConfig(env, url.hostname);
      const user = mcfg.enabled ? await currentUser(request, redisClient(mcfg, fetchImpl)) : null;
      // 已經是付費會員就不收這 100 元
      if (user && await paidMember(env, user.sub, { fetchImpl, now })) return json({ error: '你已經是付費會員，重新整理這一頁就看得到全文', owned: true }, 409);
      const { d, status } = await course('checkout', slug, { body: JSON.stringify({ offerId: 'unit:' + unitId(slug), agree: b.agree === true }) });
      return json(d, status);
    }
    return json({ error: 'not found' }, 404);
  } catch { return json({ error: '系統忙線中，請稍後再試' }, 503); }
}
