// 咪卡客服全站開關（後端這一半）。2026-12-29 江江：「先不要移除，我們先關掉一陣子」。
// false＝/api/mika-chat 一律回 403、不呼叫模型；前端那一半在 mika-chat-widget.js。
// ⚠️ 不要手改：跑 node scripts/mika-switch.mjs on｜off，兩邊一起改。
export const MIKA_CHAT_ON = false; // mika-switch:api
