// 會員專屬影片：邏輯在 cloudflare/member-video.mjs（比 functions/members/[[path]].js 優先）
import { handleVideo } from '../../../cloudflare/member-video.mjs';
export const onRequest = context => handleVideo(context);
