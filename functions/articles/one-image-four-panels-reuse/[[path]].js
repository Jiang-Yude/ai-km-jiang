// 付費會員文章（2026-12-30 江江「OK 吧」）：前半公開（repo 裡的 index.html），標籤做法與提示詞只在 R2
// 誰看得到：付費會員 role:member:p3000
// 邏輯在 cloudflare/gated-course.mjs；完整版用 scripts/member-access.mjs put 上傳到 members/articles/one-image-four-panels-reuse/
import { gatedCourse } from '../../../cloudflare/gated-course.mjs';
export const onRequest = gatedCourse({
  prefix: '/articles/one-image-four-panels-reuse/',
  r2Prefix: 'articles/one-image-four-panels-reuse/',
  allow: ['role:member:p3000'],
  joinUrl: '/members/',
  publicRobots: true,
});
