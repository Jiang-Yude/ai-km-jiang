// 會員登入與留言板：邏輯在 cloudflare/member.mjs；未設定 Google 金鑰時回 503（config 回 enabled:false）
// /member/my（會員區清單，2026-12-02）：邏輯在 cloudflare/member-access.mjs，另有自己的總開關
import {handleMember} from '../../cloudflare/member.mjs';
import {handleMy} from '../../cloudflare/member-access.mjs';
export const onRequest = context => {
  const p = new URL(context.request.url).pathname.replace(/\/+$/, '');
  return p === '/member/my' ? handleMy(context) : handleMember(context);
};
