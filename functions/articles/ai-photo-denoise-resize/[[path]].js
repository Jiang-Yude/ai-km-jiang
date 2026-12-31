// 付費會員文章（2026-12-27 江江「这篇可以发布了」）：導讀與解鎖清單公開（repo 裡的 index.html），完整教學與提示詞只在 R2
// 誰看得到：付費會員 role:member:p3000；2026-12-29 江江「帮我开限时免费一个礼拜」「要登录才可以看哦，但登录之后限时免费」→ 到 openUntil 前，用 Google 登入就能看
// 邏輯在 cloudflare/gated-course.mjs；完整版用 scripts/member-access.mjs put 上傳到 members/articles/ai-photo-denoise-resize/
import { gatedCourse } from '../../../cloudflare/gated-course.mjs';
export const OPEN_UNTIL = Date.parse('2027-01-06T00:00:00+08:00'); // 2027/1/5 23:59 為止，過了自動只給付費會員
// 開放期間公開頁換字，到期自動換回；原字要跟 index.html 一模一樣，tests/denoise-open-week.test.mjs 會比對
export const OPEN_SWAP = [
  // 「曾經限時免費」寫在公開頁，開放期間藏起來、到期自動出現（2026-12-31 江江「让人家知道我有限免」「照選項 1 部署」）
  ['<p class="pastfree"><b>這篇在 2026/12/29 到 2027/1/5 限時免費過</b><a href="https://www.threads.com/@jiang_yude_coach" target="_blank" rel="noopener">追蹤江江教練的 Threads</a>，下次限免才不會錯過</p>', ''],
  ['<li>付費會員（預計 2027 年 1 月開放）：兩段可以複製的提示詞', '<li>登入就能看（限時免費到 2027 年 1 月 5 日）：兩段可以複製的提示詞'],
  ['以下為付費會員內容，請登入', '限時免費，登入就能看'],
  ['付費會員可複製整批處理的提示詞。', '2027 年 1 月 5 日前，用 Google 登入就能免費複製整批處理的提示詞。'], // 分享到 LINE、Threads 的預覽文字
  ['付費會員登入後，就能複製提示詞，下面的段落也會全部解鎖。', '用 Google 登入成為免費會員，就能複製提示詞，下面的段落也會全部解鎖。開放到 2027 年 1 月 5 日 23:59，之後只給付費會員看。'],
  ['付費後，這篇文章會解鎖這些段落', '登入後，這篇文章會解鎖這些段落'],
  ['<b>已經是付費會員？</b>', '<b>限時免費，不用付費</b>'],
  ['<b>還不是付費會員？</b><span>預計 2027 年 1 月開放加入。</span>', '<b>1 月 5 日以後還想看？</b><span>付費會員預計 2027 年 1 月開放加入。</span>'],
  ['這篇前半公開、後半是付費會員內容。', '這篇前半公開，後半限時免費到 2027 年 1 月 5 日，登入就能看，之後只給付費會員。'],
];
export const onRequest = gatedCourse({
  prefix: '/articles/ai-photo-denoise-resize/',
  r2Prefix: 'articles/ai-photo-denoise-resize/',
  allow: ['role:member:p3000'],
  joinUrl: '/members/',
  publicRobots: true,
  openUntil: OPEN_UNTIL,
  openSwap: OPEN_SWAP,
});
