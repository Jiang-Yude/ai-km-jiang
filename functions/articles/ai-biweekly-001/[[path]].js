// AI 雙週看創刊號（2027-01-01 江江：「AI 雙週看至少是要會員才可以看，免費會員行」「我的創刊號免費會員可以看」）
// 公開頁（repo 裡的 index.html）：刊頭、封面、快速重點、登入框；完整版只在 R2
// 誰看得到：用 Google 登入的人都看得到（免費會員就行）。做法沿用 gatedCourse 的 openUntil：設成很久以後，等於登入就能看
// 完整版用 scripts/member-access.mjs put 上傳到 members/articles/ai-biweekly-001/
import { gatedCourse } from '../../../cloudflare/gated-course.mjs';
export const OPEN_UNTIL = Date.parse('2099-01-01T00:00:00+08:00'); // 創刊號不設期限：登入就能看
export const onRequest = gatedCourse({
  prefix: '/articles/ai-biweekly-001/',
  r2Prefix: 'articles/ai-biweekly-001/',
  allow: ['role:member:p3000'],
  joinUrl: '/members/',
  publicRobots: true,
  openUntil: OPEN_UNTIL,
});
