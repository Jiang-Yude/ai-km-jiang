// 付費會員文章（2026-12-23 江江「封面做一做就可以上线了」）：導讀與解鎖清單公開（repo 裡的 index.html），完整教學與提示詞只在 R2
// 誰看得到：付費會員 role:member:p3000
// 邏輯在 cloudflare/gated-course.mjs；完整版用 scripts/member-access.mjs put 上傳到 members/articles/aut-walkthrough-playbook/
import { gatedCourse } from '../../../cloudflare/gated-course.mjs';
export const onRequest = gatedCourse({
  prefix: '/articles/aut-walkthrough-playbook/',
  r2Prefix: 'articles/aut-walkthrough-playbook/',
  allow: ['role:member:p3000'],
  joinUrl: '/members/',
  publicRobots: true,
});
