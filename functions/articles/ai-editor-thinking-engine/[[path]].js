// 付費會員文章（2026-12-21 江江「做封面和權限」）：標題、封面、前後對照公開（repo 裡的 index.html），完整教學與技能 Skills 壓縮檔只在 R2
// 誰看得到：付費會員 role:member:p3000（陪跑客戶發同一個標籤就看得到）
// 邏輯在 cloudflare/gated-course.mjs；完整版用 scripts/member-access.mjs put 上傳到 members/articles/ai-editor-thinking-engine/
import { gatedCourse } from '../../../cloudflare/gated-course.mjs';
export const onRequest = gatedCourse({
  prefix: '/articles/ai-editor-thinking-engine/',
  r2Prefix: 'articles/ai-editor-thinking-engine/',
  allow: ['role:member:p3000'],
  joinUrl: '/members/',
  publicRobots: true,
});
