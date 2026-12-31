// 可追蹤短網址：記一次再轉走，邏輯在 cloudflare/go.mjs
import { handleGo } from '../../cloudflare/go.mjs';
export const onRequest = context => handleGo(context);
