// 會員區私密檔：邏輯在 cloudflare/member-access.mjs（預設全擋，MEMBERS_AREA_ENABLED=1 且金鑰、R2 都在才開）
// 會員專區首頁的「我的課程」（2026-12-05）：資料來自 cloudflare/course.mjs，COURSE_ENABLED 沒開就不出現
import {handleMembers} from '../../cloudflare/member-access.mjs';
import {courseOverview} from '../../cloudflare/course.mjs';
export const onRequest = context => handleMembers(context, { courseOverview });
