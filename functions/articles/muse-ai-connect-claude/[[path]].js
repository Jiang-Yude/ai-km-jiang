// 付費會員文章（2026-12-29 江江「放上官網」）：前半公開（repo 裡的 index.html），Slack 設定八步與提示詞只在 R2
// 誰看得到：付費會員 role:member:p3000
// 邏輯在 cloudflare/gated-course.mjs；完整版用 scripts/member-access.mjs put 上傳到 members/articles/muse-ai-connect-claude/
import { gatedCourse } from '../../../cloudflare/gated-course.mjs';
export const onRequest = gatedCourse({
  prefix: '/articles/muse-ai-connect-claude/',
  r2Prefix: 'articles/muse-ai-connect-claude/',
  allow: ['role:member:p3000'],
  joinUrl: '/members/',
  publicRobots: true,
});
