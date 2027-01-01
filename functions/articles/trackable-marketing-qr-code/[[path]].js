// 付費會員文章（2027-01-01）：前半公開（repo 裡的 index.html），五段指令與技能 Skills 檔只在 R2
// 誰看得到：付費會員 role:member:p3000
// 邏輯在 cloudflare/gated-course.mjs；完整版用 scripts/member-access.mjs put 上傳到 members/articles/trackable-marketing-qr-code/
import { gatedCourse } from '../../../cloudflare/gated-course.mjs';
export const onRequest = gatedCourse({
  prefix: '/articles/trackable-marketing-qr-code/',
  r2Prefix: 'articles/trackable-marketing-qr-code/',
  allow: ['role:member:p3000'],
  joinUrl: '/members/',
  publicRobots: true,
});
