// 官網線上課目錄（2026-12-05 立）：單元、方案、咪卡選課題目
// ⚠️ 目前是示意資料：新錄版「LINE 接 AI 應用」的課名、單元、價格江江還沒定，所以全部 status:'draft'、price:null，
//    結帳 API 只賣 status:'live' 且有價格、有 Portaly planId 的方案，草稿一律回「尚未開賣」。
//    江江定好內容後，改這個檔、跨家審過才上線；開賣要江江當次說「以這組資料開賣」。
//
// 單元（unit）：最小授權單位。prereq＝建議先修（不是強制），skills＝學完會什麼（選課用）。
// 方案（offer）：賣法。version 每次改內容就 +1；買過的人權益照購買當下的快照，不跟著變。
// 影片：streamUid 是 Cloudflare Stream 的影片 ID（要開 requireSignedURLs），空字串＝影片還沒上傳。

export const TERMS_VERSION = '2026-12-05-draft';

export const UNITS = [
  { id: 'line-ai-01-oa-setup', topic: 'line-ai', title: '（示意）LINE 官方帳號開好、Messaging API 打開', level: 0,
    skills: ['oa-setup'], prereq: [], minutes: 0, streamUid: '', status: 'draft' },
  { id: 'line-ai-02-webhook', topic: 'line-ai', title: '（示意）讓 LINE 訊息送到你的程式（Webhook）', level: 1,
    skills: ['webhook'], prereq: ['line-ai-01-oa-setup'], minutes: 0, streamUid: '', status: 'draft' },
  { id: 'line-ai-03-ai-reply', topic: 'line-ai', title: '（示意）接上 AI，讓 LINE 自動回覆', level: 1,
    skills: ['ai-reply'], prereq: ['line-ai-02-webhook'], minutes: 0, streamUid: '', status: 'draft' },
  { id: 'line-ai-04-knowledge', topic: 'line-ai', title: '（示意）讓 AI 照你的資料回答（客服用）', level: 2,
    skills: ['knowledge-reply'], prereq: ['line-ai-03-ai-reply'], minutes: 0, streamUid: '', status: 'draft' },
  { id: 'line-ai-05-group-notify', topic: 'line-ai', title: '（示意）群組通知與排程推播', level: 2,
    skills: ['notify'], prereq: ['line-ai-02-webhook'], minutes: 0, streamUid: '', status: 'draft' },
];

export const OFFERS = [
  { id: 'line-ai-full', version: 1, title: '（示意）LINE 接 AI 應用：完整版', units: UNITS.filter(u => u.topic === 'line-ai').map(u => u.id),
    price: null, portalyPlanId: { test: '', live: '' }, status: 'draft' },
  ...UNITS.filter(u => u.topic === 'line-ai').map(u => ({ id: 'unit:' + u.id, version: 1, title: u.title, units: [u.id],
    price: null, portalyPlanId: { test: '', live: '' }, status: 'draft' })),
];

// 咪卡三題選課（規則式，不叫模型）。答案只能從選項裡選，前端送 value。
export const ADVISOR = {
  'line-ai': {
    title: 'LINE 接 AI 應用',
    questions: [
      { id: 'done', text: '你已經做到哪一步？', options: [
        { value: 'none', label: '還沒開 LINE 官方帳號', knows: [] },
        { value: 'oa', label: '有官方帳號，還沒接程式', knows: ['oa-setup'] },
        { value: 'webhook', label: '訊息已經能送到我的程式', knows: ['oa-setup', 'webhook'] },
        { value: 'ai', label: 'LINE 已經會用 AI 回覆', knows: ['oa-setup', 'webhook', 'ai-reply'] },
      ] },
      { id: 'goal', text: '你最想做到什麼？', options: [
        { value: 'auto-reply', label: '客人問，AI 自動回', wants: ['ai-reply'] },
        { value: 'service', label: '照我的資料回答的客服', wants: ['knowledge-reply'] },
        { value: 'notify', label: '群組通知、定時推播', wants: ['notify'] },
      ] },
      { id: 'code', text: '你願意自己貼程式碼、照步驟操作嗎？', options: [
        { value: 'yes', label: '可以，照著做沒問題' },
        { value: 'guided', label: '希望一步一步帶' },
      ] },
    ],
  },
};
