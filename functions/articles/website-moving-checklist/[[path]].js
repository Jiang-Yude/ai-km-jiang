// 付費會員文章（2026-12-23 江江「就可以上線了」）：導讀與解鎖清單公開（repo 裡的 index.html），完整教學與提示詞只在 R2
// 誰看得到：付費會員 role:member:p3000
// 邏輯在 cloudflare/gated-course.mjs；完整版用 scripts/member-access.mjs put 上傳到 members/articles/website-moving-checklist/
import { gatedCourse } from '../../../cloudflare/gated-course.mjs';
export const onRequest = gatedCourse({
  prefix: '/articles/website-moving-checklist/',
  r2Prefix: 'articles/website-moving-checklist/',
  allow: ['role:member:p3000'],
  joinUrl: '/members/',
  publicRobots: true,
});
