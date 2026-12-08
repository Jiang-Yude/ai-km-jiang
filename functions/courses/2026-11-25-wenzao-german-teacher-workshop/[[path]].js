// 文藻教師 AI 工作坊：課綱公開，三堂詳細內容只給輸入通關密語的會員（2026-12-08，邏輯在 cloudflare/gated-course.mjs）
import { gatedCourse } from '../../../cloudflare/gated-course.mjs';
export const onRequest = gatedCourse({
  prefix: '/courses/2026-11-25-wenzao-german-teacher-workshop/',
  r2Prefix: 'courses/wenzao-1209/',
  allow: ['course:wenzao-agent-1209'],
  joinSlug: 'wenzao',
});
