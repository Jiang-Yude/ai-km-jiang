// 官網線上課目錄（2026-12-05 立；同日改成「按需購買」架構）
// 江江原則：重點不是買整套，按需購買。每個單元是一張能力卡，卡跟卡可以組合，之後還有技能樹。
//   原則正本＝主知識庫「2026-12-05-2229 商品開發：課程與服務按需購買原則」。
// 2026-12-13 江江「照這組開賣」：價格定案 500／300／300／500、組合＝單堂相加，全部改 status:'live'。（舊註：價格是佔位，全部 status:'draft'，結帳 API 只賣
//    status:'live' 且有價格、有 Portaly planId 的方案，草稿一律回「尚未開賣」。）
//    開賣要江江當次說「以這組資料開賣」，改這個檔、跨家審過才上線。
// ✅ 開賣前必修已修（2026-12-06）：Codex 12-05 審出的兩點（同時按兩個方案各開一張付款頁、重疊舊單逾時沒問傳送門就放行），
//    依 Fable＋氖哥研究改成「學員＋單元」預留表（migrations/course/0002_unit_holds.sql）＋逾時舊單先問傳送門＋重複付款異常紀錄，
//    測試見 tests/course.test.mjs「防重複付費」各項。上線前要先對 D1 套 0002 migration。重複付款異常目前只記在 payment_events，還沒接通知。
//
// 單元（unit）：最小授權單位＝一張能力卡。prereq＝建議先修（不強制），skills＝學完會什麼（選課用），
//   outcome＝學完能做到（一句白話），needs＝自備門檻，check＝「已經會了」的自我確認句（可跳過先修）。
// 方案（offer）：kind 'unit' 單張、'combo' 情境組合。version 每次改內容就 +1；買過的人權益照購買當下快照。
// 預告（FUTURE）：之後會有的卡，只展示，不能買；上線後另外加購，不會自動送給已買的人。
// 影片（2026-12-06 江江定改放 R2）：video＝R2（綁定 MEMBER_FILES）裡的物件路徑，放在 _course/ 底下（會員檔案區只讀 members/，所以直接連不到）。
//   播放一律經 /member/course/video，有買才串給你；空字串＝影片還沒上傳。

export const TERMS_VERSION = '2026-12-13-ondemand-7day-refund';

// 更新小技巧（2026-12-17 江江：沒買課的人只看到「幾月幾號更新＋標題」，買過該主題任一堂或有 course 標籤才看全文）。
// repo 是公開的：這裡只放日期與標題；全文與圖卡放 R2 _course/<topic>/tips/<id>.json／.png，經會員路由驗權。
export const TIPS = [
  { id: '2026-12-16-oa-bulk-invite', topic: 'line-ai', date: '2026-12-16', title: '官方帳號拉進大量群組的方法' },
];

const FORMAT = '影片（講清楚概念與流程）＋互動網頁簡報＋提示詞與 Skills（可交給自己的 AI 照著做）';

export const UNITS = [
  { id: 'line-ai-01-basic', topic: 'line-ai', no: '01', title: 'LINE 基礎串接', level: 0,
    outcome: 'LINE 官方帳號接好，群組訊息自動存進 Google 試算表',
    check: '已經能讓群組訊息自動寫進 Google 試算表',
    skills: ['line-sheet'], prereq: [], needs: '', format: FORMAT, minutes: 7, video: '_course/line-ai/01-basic.mp4', status: 'live' },
  { id: 'line-ai-02-secretary-gemini', topic: 'line-ai', no: '02', title: 'AI 小秘書設定（Gemini 版）', level: 1,
    outcome: 'AI 讀群組訊息，抓出約定排進行事曆與待辦，每天早晚回報',
    skills: ['secretary'], prereq: ['line-ai-01-basic'], needs: '', format: FORMAT, minutes: 5, video: '_course/line-ai/02-secretary-gemini.mp4', status: 'live' },
  { id: 'line-ai-03-secretary-chatgpt', topic: 'line-ai', no: '03', title: 'AI 小秘書設定（ChatGPT 版）', level: 1,
    outcome: '同 02 的小秘書，改用 ChatGPT 來做',
    skills: ['secretary'], prereq: ['line-ai-01-basic'], needs: '需自備 ChatGPT Plus', format: FORMAT, minutes: 5, video: '_course/line-ai/03-secretary-chatgpt.mp4', status: 'live' },
  { id: 'line-ai-04-drive', topic: 'line-ai', no: '04', title: '資料備存到 Google 雲端硬碟', level: 1,
    outcome: '群組照片、檔案自動存進 Google 雲端硬碟，不會過期',
    skills: ['drive-backup'], prereq: ['line-ai-01-basic'], needs: '', format: FORMAT, minutes: 6, video: '_course/line-ai/04-drive.mp4', status: 'live' },
];

// 傳送門方案 ID（2026-12-06 由 scripts/portaly-plans.mjs 建立；傳送門方案測試與正式共用，所以兩邊同一個 ID）。
// 改價格：改上面單價後重跑 scripts/portaly-plans.mjs --apply，它會 PUT 更新同一個方案。
const PLAN_IDS = {
  'unit:line-ai-01-basic': 'L473GKRmB2OeJQT8uls6',
  'unit:line-ai-02-secretary-gemini': 'xa26Cnc3aLhiedhnZZNj',
  'unit:line-ai-03-secretary-chatgpt': 'RSH5G1mEpNXPxomKcwxT',
  'unit:line-ai-04-drive': 'xuH5vPggBUpqjwPkdfJU',
  'combo:line-secretary-gemini': 'vb3BEheagCGWg1Q5HxZE',
  'combo:line-secretary-chatgpt': 'TR2yNTKH82LjPdrYIInj',
  'combo:line-photo-backup': 'yv2C2BudsG66wnLahvVX',
  'combo:line-secretary-gemini-backup': 'feFTjGksY8kc9kfU0tbW',
  'combo:line-secretary-chatgpt-backup': 'ctZhAeZ0q0VK5oHxy80K',
  'combo:secretary-gemini-backup': '9bMTfFUm8JsjArA2N8HD',
  'combo:secretary-chatgpt-backup': 'VXZmGlGQfzwQzUuEP4oz',
};
const PLAN = (offerId) => ({ test: PLAN_IDS[offerId] || '', live: PLAN_IDS[offerId] || '' });
const unitOffer = (id, price) => {
  const u = UNITS.find(x => x.id === id);
  return { id: 'unit:' + id, kind: 'unit', version: 1, title: u.no + ' ' + u.title, units: [id], price, portalyPlanId: PLAN('unit:' + id), status: 'live' };
};

// 組合價先用單價加總（佔位，不預設折扣；要不要打折江江拍板）。listed:false＝不放在情境組合區，只在咪卡推薦剛好吻合時出現。
const combo = (id, title, scenario, units, listed = true) => ({ id: 'combo:' + id, kind: 'combo', version: 1, title, scenario, units, listed,
  price: units.reduce((n, uid) => n + OFFERS_UNIT_PRICE[uid], 0), portalyPlanId: PLAN('combo:' + id), status: 'live' });
const OFFERS_UNIT_PRICE = { 'line-ai-01-basic': 500, 'line-ai-02-secretary-gemini': 300, 'line-ai-03-secretary-chatgpt': 300, 'line-ai-04-drive': 500 };
const [U1, U2, U3, U4] = UNITS.map(u => u.id);

export const OFFERS = [
  ...UNITS.map(u => unitOffer(u.id, OFFERS_UNIT_PRICE[u.id])),
  combo('line-secretary-gemini', 'Gemini 群組小秘書', '群組講好的約，AI 排進行事曆，早晚整理成清單，打開看就不漏', [U1, U2]),
  combo('line-secretary-chatgpt', 'ChatGPT 群組小秘書', '同上，用你已經在付費的 ChatGPT Plus 來做', [U1, U3]),
  combo('line-photo-backup', '群組照片自動留存', '活動照片丟進 LINE 群組，自動存進雲端硬碟，不怕過期', [U1, U4]),
  combo('line-secretary-gemini-backup', 'Gemini 小秘書＋照片留存', '小秘書和照片備存都要', [U1, U2, U4], false),
  combo('line-secretary-chatgpt-backup', 'ChatGPT 小秘書＋照片留存', '小秘書和照片備存都要（ChatGPT 版）', [U1, U3, U4], false),
  combo('secretary-gemini-backup', 'Gemini 小秘書＋照片留存（已會串接）', '已經會 01，直接加這兩張', [U2, U4], false),
  combo('secretary-chatgpt-backup', 'ChatGPT 小秘書＋照片留存（已會串接）', '已經會 01，直接加這兩張（ChatGPT 版）', [U3, U4], false),
];

// 之後會有的卡（只展示）。cross＝跨課組合示意，標出哪些已上線、哪些開發中。
export const FUTURE = [
  { id: 'line-ai-receipts', topic: 'line-ai', title: 'AI 報帳小幫手', outcome: '群組裡有人打字報帳、有人傳發票，AI 辨識金額，整理成一張報帳圖' },
  // 江江 12-07：專案進度回報先隱藏，開發好再打開（拿掉 hide）
  { id: 'line-ai-progress', hide: 1, topic: 'line-ai', title: 'AI 專案進度回報', outcome: '群組裡大家講的進度，叫 AI 整理成一份回報' },
  { id: 'editor-photo-template', topic: 'editor', title: '剪輯台：照片快速套版', outcome: '一批照片套進版型，很快變成一支短片' },
  { id: 'editor-real-footage', topic: 'editor', title: '剪輯台：真實素材剪輯', outcome: '手機拍的影片丟進來，AI 幫你剪成可發的片' },
  { id: 'editor-animation', topic: 'editor', title: '剪輯台：動畫', outcome: '需要動畫效果的人再加這堂' },
  { id: 'editor-character-sheet', topic: 'editor', title: '剪輯台：角色三視圖', outcome: '要固定角色出場的人再加這堂' },
];
export const CROSS_EXAMPLES = [
  { title: '活動照片丟群組，自動剪成影片', cards: ['line-ai-01-basic', 'line-ai-04-drive', 'editor-photo-template'],
    note: '不需要買動畫、角色三視圖' },
];

// 咪卡三題選課（規則式，不叫模型）。答案只能從選項裡選，前端送 value。
// goal 可複選，決定目標卡；ai 只在選了小秘書時問，決定 02 或 03；done 決定要不要補 01（只有「已經會自動進試算表」才算會）。
export const ADVISOR = {
  'line-ai': {
    title: 'LINE 接 AI 應用',
    questions: [
      { id: 'goal', text: '你這次想做到什麼？（可複選）', multi: true, options: [
        { value: 'secretary', label: '群組裡講好的約，AI 幫我排進行事曆、早晚整理成清單', wants: ['secretary'] },
        { value: 'backup', label: '群組照片、檔案自動存進雲端硬碟', wants: ['drive-backup'] },
        { value: 'video', label: '活動照片丟群組，自動剪成影片', wants: ['drive-backup'],
          note: '自動剪片要等剪輯台「照片快速套版」上線（之後另外加購）；現在能先做到照片自動存好' },
        { value: 'sheet', label: '先把 LINE 接好，群組訊息自動存進試算表', wants: ['line-sheet'] },
      ] },
      { id: 'ai', text: '小秘書想用哪個 AI？', when: { goal: ['secretary'] }, options: [
        { value: 'gemini', label: 'Gemini', prefer: 'line-ai-02-secretary-gemini' },
        { value: 'plus', label: 'ChatGPT，而且有付費 Plus', prefer: 'line-ai-03-secretary-chatgpt' },
        { value: 'free', label: 'ChatGPT，但沒有 Plus', prefer: 'line-ai-02-secretary-gemini',
          why: 'ChatGPT 版要 Plus 才能用，所以先推不用另外付費的 Gemini 版' },
        { value: 'undecided', label: '還沒決定', prefer: 'line-ai-02-secretary-gemini',
          why: '還沒決定就先用不用另外付費的 Gemini 版；之後想換 ChatGPT 版再單買 03' },
      ] },
      { id: 'done', text: '你的群組訊息現在能自動存進 Google 試算表嗎？', options: [
        { value: 'none', label: '還沒有 LINE 官方帳號', knows: [] },
        { value: 'oa', label: '有官方帳號，但還沒接好', knows: [] },
        { value: 'sheet', label: '可以，已經會自動存進去', knows: ['line-sheet'] },
        { value: 'unsure', label: '不確定', knows: [], why: '不確定的話先看 01，確認 LINE 接好了再往下' },
      ] },
    ],
  },
};
