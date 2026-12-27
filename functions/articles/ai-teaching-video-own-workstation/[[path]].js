// 付費會員文章（2026-12-27 江江「然后文章也先部署吧」）：導讀與解鎖清單公開（repo 裡的 index.html），完整教學與提示詞只在 R2
// 誰看得到：付費會員 role:member:p3000
// 邏輯在 cloudflare/gated-course.mjs；完整版用 scripts/member-access.mjs put 上傳到 members/articles/ai-teaching-video-own-workstation/
import { gatedCourse } from '../../../cloudflare/gated-course.mjs';
export const onRequest = gatedCourse({
  prefix: '/articles/ai-teaching-video-own-workstation/',
  r2Prefix: 'articles/ai-teaching-video-own-workstation/',
  allow: ['role:member:p3000'],
  joinUrl: '/members/',
  publicRobots: true,
});
