// 付費會員文章（2026-12-20 江江「付费的这个会员可以看，然后买剪辑台的这个会员也可以看」）：標題、封面、預覽圖、導讀公開（repo 裡的 index.html），完整教學與技能 Skills 壓縮檔只在 R2
// 誰看得到：付費會員 role:member:p3000，加上剪輯課學員 course:ai-editing-desk（打造你的 AI 剪輯台，Claude Code 版）、course:ai-editing-desk-muse（Muse 版）
// 邏輯在 cloudflare/gated-course.mjs；完整版用 scripts/member-access.mjs put 上傳到 members/articles/storybook-storyboard-station/
import { gatedCourse } from '../../../cloudflare/gated-course.mjs';
export const onRequest = gatedCourse({
  prefix: '/articles/storybook-storyboard-station/',
  r2Prefix: 'articles/storybook-storyboard-station/',
  allow: ['role:member:p3000', 'course:ai-editing-desk', 'course:ai-editing-desk-muse'],
  joinUrl: '/members/',
  publicRobots: true,
});
