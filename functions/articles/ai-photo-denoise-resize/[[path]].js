// 付費會員文章（2026-12-27 江江「这篇可以发布了」）：導讀與解鎖清單公開（repo 裡的 index.html），完整教學與提示詞只在 R2
// 誰看得到：付費會員 role:member:p3000
// 邏輯在 cloudflare/gated-course.mjs；完整版用 scripts/member-access.mjs put 上傳到 members/articles/ai-photo-denoise-resize/
import { gatedCourse } from '../../../cloudflare/gated-course.mjs';
export const onRequest = gatedCourse({
  prefix: '/articles/ai-photo-denoise-resize/',
  r2Prefix: 'articles/ai-photo-denoise-resize/',
  allow: ['role:member:p3000'],
  joinUrl: '/members/',
  publicRobots: true,
});
