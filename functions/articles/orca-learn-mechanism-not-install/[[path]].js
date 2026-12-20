// 付費會員文章（2026-12-20 江江「照這樣做」）：標題、封面、導讀公開（repo 裡的 index.html），完整教學只在 R2，付費會員登入後才看得到
// 邏輯在 cloudflare/gated-course.mjs；完整版用 scripts/member-access.mjs put 上傳到 members/articles/orca-learn-mechanism-not-install/
import { gatedCourse } from '../../../cloudflare/gated-course.mjs';
export const onRequest = gatedCourse({
  prefix: '/articles/orca-learn-mechanism-not-install/',
  r2Prefix: 'articles/orca-learn-mechanism-not-install/',
  allow: ['role:member:p3000'],
  joinUrl: '/members/',
  publicRobots: true,
});
