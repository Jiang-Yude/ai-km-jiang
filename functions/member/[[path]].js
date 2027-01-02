// 會員登入與留言板：邏輯在 cloudflare/member.mjs；未設定 Google 金鑰時回 503（config 回 enabled:false）
// /member/my（會員區清單，2026-12-02）：邏輯在 cloudflare/member-access.mjs，另有自己的總開關
// /member/course/*（線上課，2026-12-05）：邏輯在 cloudflare/course.mjs，COURSE_ENABLED 沒開就全回 503
// /member/calendar（會員版加入行事曆，2026-12-21）：邏輯在 cloudflare/course-calendar.mjs
// /member/messages*（會員留訊息給江江，2026-12-29）：邏輯在 cloudflare/member-messages.mjs
// /member/sub/*（付費會員月費，2027-01-02）：邏輯在 cloudflare/subscription.mjs，MEMBER_SUB_ENABLED 沒開就全回 503
// /member/article/*（單篇文章 100 元解鎖，2027-01-02）：邏輯在 cloudflare/article-unlock.mjs，ARTICLE_SELL_ENABLED 沒開就不賣
import {handleMember} from '../../cloudflare/member.mjs';
import {handleMy} from '../../cloudflare/member-access.mjs';
import {handleCourse, myCourses} from '../../cloudflare/course.mjs';
import {handleCalendar} from '../../cloudflare/course-calendar.mjs';
import {handleMessages} from '../../cloudflare/member-messages.mjs';
import {handleSubscription} from '../../cloudflare/subscription.mjs';
import {handleArticle} from '../../cloudflare/article-unlock.mjs';
export const onRequest = context => {
  const p = new URL(context.request.url).pathname.replace(/\/+$/, '');
  if (p === '/member/my') return handleMy(context, { myCourses });
  if (p === '/member/calendar') return handleCalendar(context);
  if (p === '/member/messages' || p.startsWith('/member/messages/')) return handleMessages(context);
  if (p.startsWith('/member/course/')) return handleCourse(context);
  if (p.startsWith('/member/article/')) return handleArticle(context);
  if (p.startsWith('/member/sub/')) return handleSubscription(context);
  return handleMember(context);
};
