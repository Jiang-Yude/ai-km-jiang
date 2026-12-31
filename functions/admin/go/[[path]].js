// 短網址後台：只有網站管理員能用，邏輯在 cloudflare/go.mjs
import { handleGoAdmin } from '../../../cloudflare/go.mjs';
export const onRequest = context => handleGoAdmin(context);
