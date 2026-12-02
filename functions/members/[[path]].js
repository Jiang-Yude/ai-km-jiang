// 會員區私密檔：邏輯在 cloudflare/member-access.mjs（預設全擋，MEMBERS_AREA_ENABLED=1 且金鑰、R2 都在才開）
import {handleMembers} from '../../cloudflare/member-access.mjs';
export const onRequest = context => handleMembers(context);
