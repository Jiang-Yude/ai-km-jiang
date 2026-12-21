/* ─── 江江教練 課程資料中心 ───
 * 唯一資料源，首頁「最近的課」跟 courses.html 都讀這份
 *
 * ─── 欄位 ───
 *   id           - 唯一識別碼，格式 YYYY-MM-DD-slug
 *   date         - YYYY-MM-DD；籌備中且日期未定可填 null
 *   date_label   - 有填就優先顯示（多日系列課用；date 仍管排序與過期），date=null 時預設「日期待定」
 *   time         - HH:MM 或 null
 *   duration_min - 分鐘數或 null
 *   title        - 課程標題
 *   type_label   - ⚠️ 不是裝飾，是分區路由依據：courses-render.js inferType() 用關鍵字判類。
 *                  含「免費」→免費講座區｜含「付費」→收費課程區｜含「Podcast」／「外部」→邀約授課區。
 *                  機構邀約／專場一律寫「外部授課」。關鍵字都不含＝other：只會出現在近期課程，
 *                  日期一過就從課程頁消失（僅 registration.status="private" 有 fallback 收進邀約區）。
 *                  2026-08-06 事故補記：8/4 卡曾寫「實體課程」，課後整張卡從課程頁消失。
 *   image        - 封面圖 4:5 直幅（"images/courses/xxx.jpg"）或 null
 *   venue_mode   - 場域：online / physical / hybrid / podcast / tbd
 *   host         - 講師
 *   tags         - 主題標籤（內部分類用，不顯示）
 *   summary      - 一段話介紹（給未來內頁用，卡片不顯示）
 *   detail_url   - 該堂課的內頁 URL（之後做才填）
 *   detail_label - 內頁連結文字；不填時預設「完整課程內容與簡報 ↗」
 *   materials    - 簡報、技能包等延伸資源（之後做才填）
 *
 *   pinned       - true = 釘選卡。永遠排在最前面、日期過了也不會掉進過去目錄。
 *                  下架方式＝把這一行拿掉（江江 2026-08-30 指示：沒說下架就不下架）。
 *                  courses.html 的大橫幅也讀這欄，同時間只該有一張卡是 pinned。
 *
 *   phase        - 課程階段：
 *                  不填或 "scheduled" = 依日期排（未來/過去）
 *                  "incubating"        = 籌備中（等邀約、等夥伴、等啟動），歸籌備區
 *
 *   registration - 報名資訊：
 *     status: "open"    - 開放報名（給 url + label）
 *             "private" - 專場（顯示主辦：xxx）
 *             "pending" - 待開放
 *             "ended"   - 已結束（過去場次用）
 *     url:    報名連結
 *     label:  按鈕文字（預設「報名 ↗」）
 *     host_org: 主辦單位（status=private 必填）
 *     note:   補充說明
 *
 *   calendar     - 加入行事曆（2026-12-21 立，江江：「以後我公布所有的課程活動都要有」）。
 *                  單場課不用填：有 date＋time（「14:00～17:00」，或「20:00」加 duration_min）就自動出按鈕。
 *                  sessions: 系列課每一場 [{date, title, time?}]，按一次加入整個系列
 *                  location: 行事曆上的地點（不填用 venue_label）；details: 簡介（不填用 summary）
 *                  member: true = 上課連結只給有權限的人。連結放 R2，用 scripts/member-access.mjs calendar 設定，
 *                          ⚠️ 不准寫在這裡，這個 repo 是公開的
 *                  off: "理由" = 不放按鈕（停開、時間未定）；show: true = 專場也要放
 *                  漏填、內頁沒放按鈕、付費課寫了會議連結，scripts/check-course-calendar.mjs 會擋上線
 *
 * ─── 卡片顯示精簡為四件事 ───
 *   1. 圖（4:5）
 *   2. 時間（date + time）
 *   3. 主題（title）
 *   4. 模式 badge：場域 + 報名狀態
 *   + CTA 按鈕／主辦標示
 */

window.COURSES = [
  {
    id: "2026-12-20-membership-2027",
    date: "2026-12-20",
    time: "20:00",
    duration_min: 90,
    title: "2027 會員制度說明會",
    type_label: "免費線上講座",
    image: "images/courses/2026-12-20-membership-2027.jpg",
    venue_mode: "online",
    venue_label: "線上",
    host: "江江教練",
    tags: ["會員制度", "知識官網", "AI架站", "資訊安全", "介面設計"],
    summary: "江江把之前 180 位學員、277 堂課的購課紀錄統整好，先講 2027 會員制度和大家的權益：課程一年保固，用買課的 Email 登入官網就看得到自己上過的課。再分享怎麼用 AI 架會員網站、安全怎麼取捨、介面怎麼依每個人的進度自動調整。現場試用，當場收反饋調整。",
    registration: {
      status: "open",
      url: "https://meet.google.com/uts-nhaf-qfb",
      label: "Google Meet 參加 ↗",
      note: "免費，不用報名。今晚 8 點直接點連結進來"
    },
    materials: []
  },
  {
    id: "2026-12-27-ai-editing-desk",
    date: "2026-12-27",
    date_label: "12/27（日）下午",
    time: "14:00～17:00",
    duration_min: 180,
    title: "打造你的 AI 剪輯台：台北實體工作坊",
    type_label: "付費實體工作坊",
    image: "images/courses/2026-12-27-ai-editing-desk.jpg",
    venue_mode: "physical",
    venue_label: "實體（台北中山區・捷運民權西路站旁）",
    host: "江江教練",
    tags: ["AI剪輯台", "影片", "風格卡", "提示詞", "技能包"],
    summary: "3 小時，把你手上的內容做成你的第一支影片。最重要的是打造你自己的風格；上課送 6 款通用影片模板，課後一年同步更新。NT$3,000，最多 10 位，12/18 統計人數，滿 5 位開課，沒有滿 5 位就改到 1 月再開課。",
    calendar: { off: "江江 2026-12-21：12/27 台北工作坊沒有了" },
    detail_url: "courses/2026-12-27-ai-editing-desk/",
    detail_label: "課程介紹與課表 ↗",
    registration: {
      status: "open",
      url: "https://line.me/R/ti/p/@713kczfc",
      label: "用 LINE 報名 ↗",
      note: "NT$3,000。先登記，12/18（五）統計人數，滿 5 位開課"
    }
  },
  {
    id: "2026-12-10-claude-academy-reading",
    date: "2026-12-10",
    date_label: "12/10 起每週四晚上",
    time: "20:00～21:00",
    duration_min: null,
    title: "Claude 官方免費課直播讀書會：一起讀完拿官方完課徽章",
    type_label: "免費線上直播讀書會",
    image: "images/courses/2026-12-10-claude-academy-reading.jpg",
    venue_mode: "online",
    venue_label: "線上（YouTube 直播）",
    host: "江江教練",
    tags: ["Claude", "Claude Academy", "Claude Cowork", "Claude Code", "讀書會", "AI工作流"],
    summary: "江江的直播讀書會，一起讀 Anthropic 在 Claude Academy 上的官方免費課，通過測驗拿完課徽章。適合想用 Claude 做 AI 工作流、知識工作流的人，免費帳號就能跟",
    pinned: true,
    banner: {
      poster: "images/courses/2026-12-10-claude-academy-reading.jpg",
      kicker: "第一季 8 週 · 免費直播讀書會",
      lead: "官方認證個人報不了名，那就先把官方免費課讀完。我讀書，你們來陪讀。",
      points: [
        "讀 Anthropic 在 Claude Academy 上的官方免費課，免費帳號就能上",
        "Claude 101 → Claude Cowork 入門 → Claude Code 101",
        "通過每門課的測驗，拿官方完課徽章"
      ],
      buy_label: "訂閱 YouTube 開小鈴鐺 ↗",
      poster_zoom: true
    },
    calendar: {
      location: "YouTube 直播 https://www.youtube.com/@jiangyude",
      details: "江江的直播讀書會，一起讀 Anthropic 在 Claude Academy 上的官方免費課。免費，不用報名。",
      sessions: [
        { date: "2026-12-10", title: "Claude 101：認識 Claude、怎麼問得更好" },
        { date: "2026-12-17", title: "Claude 101：用專案、技能包整理工作與知識" },
        { date: "2026-12-24", title: "Claude 101：連接工具、深度研究＋測驗" },
        { date: "2026-12-31", title: "Claude Cowork 入門：認識 Cowork，交辦第一個任務" },
        { date: "2027-01-07", title: "Claude Cowork 入門：全域指示、技能包，照你的方式做" },
        { date: "2027-01-14", title: "Claude Cowork 入門：串接 Chrome、Office＋測驗" },
        { date: "2027-01-21", title: "Claude Code 101：安裝、日常流程、上下文管理" },
        { date: "2027-01-28", title: "Claude Code 101：CLAUDE.md、技能包、Hook＋測驗" }
      ]
    },
    detail_url: "courses/2026-12-10-claude-academy-reading/",
    detail_label: "讀書會介紹與課表 ↗",
    materials: [],
    registration: {
      status: "open",
      url: "https://www.youtube.com/@jiangyude",
      label: "訂閱 YouTube 開小鈴鐺 ↗",
      note: "免費，不用報名。直播在江江的 YouTube 頻道"
    }
  },
  {
    id: "2026-12-13-ai-secretary",
    date: "2026-12-13",
    time: "20:00",
    duration_min: 60,
    title: "AI 小秘書：個人 agent 助理怎麼用",
    type_label: "免費線上講座",
    image: null,
    venue_mode: "online",
    venue_label: "線上",
    host: "江江教練",
    tags: ["AI秘書", "AI員工", "Muse", "Dot", "Grok Bot", "AIAgent"],
    summary: "從 AI 員工講到 AI 秘書：獨立身分與權限、輕重緩急怎麼設定、群組訊息到行事曆與撞期提醒、省錢做法，以及資安和權限分兩塊看。",
    detail_url: "courses/2026-12-13-ai-secretary/",
    detail_label: "講座簡報 ↗",
    registration: {
      status: "open",
      url: "https://line.me/R/ti/g2/V63_43ngbs_kq1mpVc9LlxXB-1kchHnwdsy3WQ",
      label: "加入 LINE 社群 ↗",
      note: "免費。上課連結在課前半小時公布在 LINE 社群"
    },
    materials: [
      { label: "講座簡報｜AI 小秘書：個人 agent 助理怎麼用 ↗", url: "https://jiangyude.com/courses/2026-12-13-ai-secretary/" }
    ]
  },
  {
    id: "2026-12-12-muse-website-line-card",
    date: "2026-12-12",
    date_label: "12-12 (六) 下午",
    time: "14:00～17:00",
    duration_min: 180,
    title: "用 Muse AI 做個人網站＋LINE 名片工作坊",
    type_label: "外部授課（永力社活動）",
    image: "images/courses/2026-12-12-muse-website-line-card.jpg",
    venue_mode: "physical",
    venue_label: "實體（育成蕃薯藤餐廳）",
    host: "江江教練",
    tags: ["Muse", "個人網站", "LINE名片", "lineid.link", "AIAgent", "扶輪社"],
    summary: "一個下午用 Muse AI 拍好專業形象照、做出個人網站，再用 LINE 名片小工具做成 LINE 電子名片，貼回網站。整份上課簡報也能丟給 AI 當助教，一步一步帶做。",
    detail_url: "courses/2026-12-12-muse-website-line-card/",
    detail_label: "上課簡報 ↗",
    materials: [
      { label: "活動介紹與報名（永力智庫） ↗", url: "https://www.impactsdgs.com/workshop-namecard" }
    ],
    registration: {
      status: "private",
      host_org: "台北永續影響力扶輪社",
      note: "永力社主辦，活動介紹在永力智庫網站"
    }
  },
  {
    id: "2026-11-29-ai-employee",
    date: "2026-11-29",
    time: "20:00",
    duration_min: 30,
    title: "AI 員工是什麼？ChatGPT Plus 現在也能用 Dot 了",
    type_label: "免費線上講座",
    image: "images/courses/2026-11-29-ai-employee.jpg",
    venue_mode: "online",
    venue_label: "線上",
    host: "江江教練",
    tags: ["AI員工", "ChatGPT", "Dot", "Grok Bot", "AIAgent"],
    summary: "借 ChatGPT Plus 現在也能用 Dot 的話題，講現在所謂的 AI 員工是什麼。江江自己在 100 美元方案時就在用 Dot，也用 Grok Bot，分享實際怎麼做、它可以怎麼做、做什麼事情。",
    registration: {
      status: "open",
      url: "https://line.me/R/ti/g2/V63_43ngbs_kq1mpVc9LlxXB-1kchHnwdsy3WQ",
      label: "加入 LINE 社群 ↗",
      note: "免費。上課連結在課前半小時公布在 LINE 社群"
    },
    detail_url: "courses/2026-11-29-ai-employee/",
    materials: [
      { label: "講座簡報（課後實錄版）｜AI 員工是什麼？ ↗", url: "https://jiangyude.com/courses/2026-11-29-ai-employee/" }
    ]
  },
  {
    id: "2026-11-28-yongli-anniversary",
    date: "2026-11-28",
    date_label: "11-28 (六) 晚上",
    time: null,
    duration_min: 16,
    title: "從記錄故事，到創造故事：永力扶輪社二週年社慶合講",
    type_label: "外部授課（社慶晚會合講）",
    image: "images/courses/2026-11-28-yongli-anniversary.jpg",
    venue_mode: "physical",
    venue_label: "實體",
    host: "江江教練",
    tags: ["永續", "公益", "在地故事", "女性培力", "旅學堂", "扶輪社"],
    summary: "永力扶輪社二週年社慶晚會，旅學堂李琪 Vicky 與江江合講：同一條淡水的路，從記錄故事、說出故事、傳下故事，走到用 AI 陪每個人創造自己的故事。",
    detail_url: "courses/2026-11-28-yongli-anniversary/",
    detail_label: "簡報 ↗",
    materials: [],
    registration: {
      status: "ended",
      host_org: "永力扶輪社",
      note: "已結束"
    }
  },
  {
    id: "2026-11-21-wear-tamsui",
    date: "2026-11-21",
    date_label: "11-21 (六) 下午",
    time: null,
    duration_min: 90,
    title: "把淡水穿在身上：AI 生圖工作坊",
    type_label: "外部授課（旅學堂特約合作）",
    image: "images/courses/2026-11-21-wear-tamsui.jpg",
    venue_mode: "physical",
    venue_label: "實體",
    host: "江江教練",
    tags: ["AI生圖", "攝影", "敘事轉譯", "在地故事", "淡海輕軌", "零基礎"],
    summary: "上午跟著旅學堂走淡海輕軌綠山線，下午用手機把對淡水的感受畫成一張自己的圖。教學簡報加進江江攝影課的遠、中、近、特寫與用畫面說故事。",
    detail_url: "courses/2026-11-21-wear-tamsui/",
    detail_label: "教學簡報 ↗",
    materials: [],
    registration: {
      status: "ended",
      host_org: "旅學堂",
      note: "已結束"
    }
  },
  {
    id: "2026-11-15-ai-security",
    date: "2026-11-15",
    time: "20:00",
    duration_min: 60,
    title: "不會寫程式，也要懂的 AI 資安",
    type_label: "免費線上講座",
    image: "images/courses/2026-11-15-ai-security.jpg",
    venue_mode: "online",
    venue_label: "線上",
    host: "江江教練",
    tags: ["資訊安全", "AI應用", "個資", "API key"],
    summary: "給不會寫程式、工作會碰到客戶或個案資料、已經開始用 AI 的人。用近期資安事件拆解原因，講資料怎麼分級、自己要怎麼準備。",
    detail_url: "courses/2026-11-15-ai-security/",
    materials: [
      { label: "講座簡報｜AI 時代，個人的基本資安概念 ↗", url: "https://jiangyude.com/courses/2026-11-15-ai-security/" }
    ],
    registration: {
      status: "open",
      url: "https://line.me/R/ti/g2/V63_43ngbs_kq1mpVc9LlxXB-1kchHnwdsy3WQ",
      label: "加入 LINE 社群 ↗",
      note: "免費。上課連結在課前半小時公布在 LINE 社群"
    }
  },
  {
    id: "2026-11-27-tianyi-mobile-ai-workshop",
    date: "2026-12-18",
    date_label: "共三場：11/27（五）台北、12/13（日）板橋、12/18（五）桃園",
    time: "10:00",
    duration_min: 240,
    title: "手機 AI 工作坊：做自己的電影海報（天翼國際培訓，共三場）",
    type_label: "外部授課",
    image: "images/courses/2026-11-27-tianyi-mobile-ai-poster.jpg",
    venue_mode: "physical",
    venue_label: "實體",
    host: "江江教練",
    tags: ["樂齡", "手機", "AI生圖", "電影海報", "NotebookLM", "Suno"],
    summary: "一支手機、免費版 AI，用自己的照片做電影海報、插畫短影音和自己的歌。每場 10:00 到 12:00、14:00 到 16:00。",
    detail_url: null,
    materials: [
      { label: "上課簡報 ↗", url: "https://jiangyude.com/courses/tianyi-mobile-ai/class/" }
    ],
    registration: {
      status: "private",
      host_org: "天翼國際培訓",
      note: "共三場：11/27（五）台北、12/13（日）板橋、12/18（五）桃園"
    }
  },
  {
    id: "2026-11-25-wenzao-german-teacher-workshop",
    date: "2026-12-23",
    date_label: "共三場：11/25（三）線上、12/9（三）實體、12/23（三）線上",
    time: null,
    duration_min: 480,
    title: "文藻大學德文系 教師 AI 工作坊｜講師的 Agent 工作流（共三場）",
    type_label: "外部授課",
    image: "images/courses/2026-11-25-wenzao-german-teacher-workshop-poster.jpg",
    venue_mode: "hybrid",
    host: "江江教練",
    tags: ["文藻大學", "德文系", "教師", "AI助教", "Agent", "工作流"],
    summary: "文藻大學德文系邀約的教師 AI 工作坊，共三場 8 小時：11/25 線上 2 小時、12/9 實體 4 小時、12/23 線上 2 小時。",
    detail_url: "courses/2026-11-25-wenzao-german-teacher-workshop/",
    detail_label: "三堂課簡報、教材與錄影",
    materials: [
      { label: "三堂課簡報、教材與錄影", url: "courses/2026-11-25-wenzao-german-teacher-workshop/" }
    ],
    registration: {
      status: "private",
      host_org: "文藻大學德文系",
      note: "共三場：11/25（三）線上、12/9（三）實體、12/23（三）線上"
    }
  },
  {
    id: "2026-11-24-thu-usr-agent-workshop",
    date: "2026-11-24",
    duration_min: 180,
    title: "東海大學 USR 計畫 AI Agent 實作工作坊",
    type_label: "外部授課",
    image: "images/courses/2026-11-24-thu-usr-agent-workshop.jpg",
    venue_mode: "physical",
    host: "江江教練",
    tags: ["東海大學", "USR", "AIAgent", "講師的Agent工作流", "技能包", "知識庫"],
    summary: "東海大學 USR 計畫邀約的三小時實體工作坊。先講 Agent 概念與基礎環境設定，再用「做簡報」示範講師的 Agent 工作流，現場試做技能包，最後分享實際陪跑案例。核心概念：建立自己的知識庫與工作流程，讓 AI 學會怎麼幫自己做事。",
    detail_url: "courses/2026-11-24-thu-usr-agent-workshop/",
    detail_label: "課程介紹 ↗",
    materials: [
      { label: "課程介紹 ↗", url: "courses/2026-11-24-thu-usr-agent-workshop/" }
    ],
    registration: {
      status: "private",
      host_org: "東海大學 USR 計畫"
    }
  },
  {
    id: "2026-11-06-goh-ai-workflow",
    date: "2026-11-06",
    time: "09:30",
    duration_min: 180,
    title: "勵馨三重地區社工 AI 工作坊",
    type_label: "外部授課",
    image: "images/courses/2026-11-06-goh-ai-workflow.jpg",
    venue_mode: "physical",
    host: "江江教練",
    tags: ["勵馨", "三重", "NPO", "社工", "會議紀錄", "結案報告", "AI工作流"],
    summary: "勵馨三重地區社工的小型培訓，只限這一區。用會議紀錄和結案報告當題目，看 AI 現在能做到哪裡，再一起盤點大家的工作需求。",
    detail_url: "courses/2026-11-06-goh-ai-workflow/",
    detail_label: "上課簡報 ↗",
    materials: [
      { label: "上課簡報 ↗", url: "courses/2026-11-06-goh-ai-workflow/" }
    ],
    registration: {
      status: "private",
      host_org: "勵馨三重地區社工"
    }
  },
  {
    id: "2026-11-08-line-ai-workshop",
    date: "2026-11-08",
    time: "14:00",
    duration_min: 120,
    title: "LINE AI 應用：基礎課程二合一",
    type_label: "付費線上工作坊",
    image: "images/courses/2026-11-08-line-ai-workshop.jpg",
    venue_mode: "online",
    venue_label: "線上",
    host: "江江教練",
    tags: ["LINE群組", "AIAgent", "API", "MCP", "行事曆", "雲端硬碟"],
    summary: "把 LINE 群組接到 AI：群組裡有人改時間、交代事情，自動進行事曆與待辦並先查撞期；群組檔案存進自己的 Google 雲端硬碟。有錄影回放，送技能包與講義。",
    detail_url: null,
    materials: [
      { label: "課程說明與操作畫面 ↗", url: "https://jiangyude.com/courses/line-ai-agent/#course" }
    ],
    registration: {
      status: "open",
      url: "https://portaly.cc/Jiang_Yude/product/8q555HyTgPSaHzJpS090",
      label: "報名 ↗",
      note: "11/1 到 11/8 開課前特價 NT$880，限 99 人。ChatGPT、Gemini 都可以用。"
    }
  },
  {
    id: "2026-10-31-gemini-skills",
    date: "2026-10-31",
    time: "20:00",
    duration_min: 60,
    title: "讓 Gemini 變成你的小助理：技能包與個人秘書",
    type_label: "免費線上講座",
    image: "images/courses/2026-10-31-gemini-skills.jpg",
    venue_mode: "online",
    venue_label: "線上",
    host: "江江教練",
    tags: ["Gemini", "技能包", "AI工作流"],
    summary: "用社群圖卡示範 Gemini 技能包：取明確觸發詞、固定角色定妝照、先排分鏡再生圖；再教 Gemini 每天整理行事曆、Gmail、待辦，排成早晚報的個人秘書。",
    detail_url: "courses/2026-10-31-gemini-skills/",
    materials: [
      { label: "完整講座簡報（課後實錄版）｜讓 Gemini 變成你的小助理 ↗", url: "https://jiangyude.com/courses/2026-10-31-gemini-skills/" }
    ],
    registration: {
      status: "ended",
      note: "已結束"
    }
  },
  {
    id: "2026-10-15-xingmu-ai-agent-workshop",
    date: "2026-10-22",
    date_label: "第一梯 10/15–16 已結束；第二梯 10/22–23（週四五）開放報名",
    time: "10:00",
    duration_min: null,
    title: "中小企業 AI Agent 2 天實作工作坊（星睦管理顧問 × 江江教練）",
    type_label: "付費實體工作坊",
    image: "images/courses/2026-10-15-xingmu-ai-agent-workshop.jpg",
    venue_mode: "physical",
    venue_label: "台中實體",
    host: "江昱德（江江教練）· 許家瑜（星睦管理顧問執行長）",
    tags: ["AIAgent", "知識庫", "技能包", "中小企業", "SBIR", "工作坊"],
    summary: "跟星睦管理顧問合開的兩天實體工作坊。第一天用公司自己的資料做出 5 位 AI 員工；第二天排出下一批交給 AI 的工作，再談補助與商業可行性。",
    detail_url: "https://xingmu-ai-agent-workshop.shing-mu.chatgpt.site",
    detail_label: "課程內容、方案與補助說明（星睦）↗",
    materials: [],
    registration: {
      status: "open",
      url: "https://tally.so/r/gD2aZM",
      label: "立即報名 ↗",
      note: "政府補助：完訓者可申請，等於免學費。"
    }
  },
  {
    id: "2026-09-21-more-bots-than-people",
    date: "2026-09-21",
    time: "20:00",
    duration_min: 60,
    title: "網路上的機器人已經比人多了，你的內容現在是寫給誰看？",
    type_label: "外部授課",
    image: "images/courses/2026-09-21-more-bots-than-people.jpg",
    venue_mode: "online",
    venue_label: "線上",
    host: "江江教練",
    tags: ["AI趨勢", "SEO", "AIO", "GEO", "AXO", "WebMCP", "知識管理"],
    summary: "網站不只給人看了。用江江自己的官網當例子，講清楚 SEO、AIO、GEO、AXO、WebMCP 各自在解決誰的問題。",
    detail_url: null,
    materials: [
      { label: "文章｜網路上一半以上的訪問已經不是人了 ↗", url: "https://jiangyude.com/articles/agent-web-turning-point/" },
      { label: "文章｜AI 開始會用網站了，我當天把官網接上（WebMCP） ↗", url: "https://jiangyude.com/articles/webmcp-day-one/" },
      { label: "上課簡報 ↗", url: "https://jiangyude.com/courses/2026-09-21-more-bots-than-people/" }
    ],
    registration: {
      status: "private",
      host_org: "永力社",
      note: "社內線上場（ZOOM），由社秘書處發起，非對外公開報名。"
    }
  },
  {
    id: "2026-10-11-cloud-computer-ai-employees",
    date: "2026-10-11",
    time: "20:00",
    duration_min: 60,
    title: "OpenAI dots、GrokBot 我的實際使用心得：AI 員工怎麼用？",
    type_label: "免費線上講座",
    image: "images/courses/2026-10-11-cloud-computer-ai-employees.jpg",
    venue_mode: "online",
    venue_label: "線上",
    host: "江江教練",
    tags: ["AI員工", "AIAgent", "雲端電腦"],
    summary: "分享把即時語音接上 3D VTuber、讓 AI 以桌面員工樣子出現的嘗試，以及實際跑下來的心得：怎麼交代工作、讓總機分派與追蹤任務。",
    detail_url: "courses/2026-10-11-cloud-computer-ai-employees/",
    materials: [
      { label: "直播畫布（課後實錄版）｜AI 員工實際使用心得 ↗", url: "https://jiangyude.com/courses/2026-10-11-cloud-computer-ai-employees/" }
    ],
    registration: {
      status: "ended",
      note: "已結束"
    }
  },
  {
    id: "2026-09-26-ai-site-and-deploy",
    date: "2026-09-26",
    time: "20:00",
    duration_min: null,
    title: "怎麼用 AI 做網站＋部署平台選哪個？",
    type_label: "免費線上講座",
    image: "images/courses/2026-09-26-ai-site-and-deploy.jpg",
    venue_mode: "online",
    venue_label: "線上",
    host: "江江教練",
    tags: ["4O", "SEO", "AIO", "GEO", "AXO", "WebMCP", "部署平台"],
    summary: "用 AI 做出網站之後：比較 GitHub Pages、Vercel、Cloudflare Pages 怎麼選，再說明 SEO、AIO、GEO、AXO 與 WebMCP。",
    detail_url: "courses/2026-09-26-ai-site-and-deploy/",
    materials: [
      { label: "完整講座簡報｜怎麼用 AI 做網站＋部署平台選哪個？ ↗", url: "https://jiangyude.com/courses/2026-09-26-ai-site-and-deploy/" }
    ],
    registration: {
      status: "ended",
      note: "已結束"
    }
  },
  {
    id: "2026-09-20-ai-series-six-lessons",
    date: "2026-09-20",
    date_label: "9/20 起，每週日",
    time: "19:30",
    duration_min: 120,
    title: "AI 到底能用到什麼程度：我用 Codex 跟 Claude 示範給你看",
    type_label: "付費線上系列課",
    image: "images/courses/2026-09-ai-series.jpg",
    banner: {
      poster: "images/courses/2026-09-ai-series-poster.jpg",
      kicker: "六堂線上系列課 · 中階",
      lead: "你會下提示詞、會叫它整理資料，但你心裡知道，你一直停在同一個位置。",
      points: [
        "技能包 → 迴圈工程 → API・MCP・CLI → 找得到資料 → 找對資料 → 完成自己的工作流",
        "每堂重點是判斷不是操作，開螢幕現場做一件真實的事，示範佔一半以上時間",
        "報名含專屬 LINE 群組，課前課後有思維顧問協助引導"
      ],
    },
    venue_mode: "online",
    venue_label: "線上",
    host: "江昱德（江江教練）· 吳星瑩（思維助教）",
    tags: ["AIAgent", "技能包", "迴圈工程", "MCP", "知識庫", "系列課"],
    summary: "六堂線上系列課，從技能包、迴圈工程、API／MCP／CLI，到 Agent 找得到對的資料，最後走完一個真實的產品開發。",
    detail_url: "courses/2026-09-ai-series/",
    detail_label: "完整課程內容 ↗",
    materials: [
      { label: "第零堂上課簡報（9/13）", url: "https://jiangyude.com/courses/2026-09-ai-series/lesson-0/" },
      { label: "第四堂上課簡報（10/18）", url: "https://jiangyude.com/courses/2026-09-ai-series/lesson-4/" }
    ],
    registration: {
      status: "ended",
      note: "本期已開課、報名已截止；下一期開放時在 LINE 社群公告"
    }
  },
  {
    id: "2026-09-09-npo-impact-report-workshop",
    date: "2026-09-09",
    time: "09:30",
    duration_min: null,
    title: "使命有跡：NPO 永續影響力報告書 AI 共創工作坊",
    type_label: "付費實體課＋線上場",
    image: "images/courses/2026-09-npo-impact-report-workshop.jpg",
    venue_mode: "hybrid",
    venue_label: "實體＋線上",
    host: "永力智庫顧問團隊",
    tags: ["永力智庫", "社會影響力", "永續報告書", "AI工作流", "工作坊"],
    summary: "兩天實體工作坊加兩場線上跟進，帶著真實資料上課，做出可用的永續影響力報告書 1.0。",
    detail_url: "https://www.impactsdgs.com/",
    detail_label: "查看課程資訊 ↗",
    materials: [],
    registration: {
      status: "ended",
      note: "已結束"
    }
  },
  {
    id: "2026-08-30-eight-ai-mechanisms",
    date: "2026-08-30",
    time: "20:00",
    duration_min: null,
    title: "2026 年知識工作者該學的八個 AI 機制",
    type_label: "免費線上講座",
    image: "images/courses/2026-08-30-eight-ai-mechanisms.jpg",
    venue_mode: "online",
    venue_label: "線上",
    host: "江江教練",
    tags: ["AIAgent", "AI工作流", "上下文工程", "記憶管理", "MCP", "迴圈工程"],
    summary: "八個 AI 機制：迴圈工程、事前規劃、上下文工程、記憶工程、工作流圖、子代理、MCP、給 AI 獨立權限。每個都講它幫你省掉什麼。",
    detail_url: null,
    materials: [
      { label: "文章｜2026 年知識工作者的八個 AI 系統概念 ↗", url: "https://jiangyude.com/articles/eight-ai-system-concepts-2026/" }
    ],
    registration: {
      status: "ended",
      note: "已結束"
    }
  },
  {
    id: "2026-09-12-danhai-public-art",
    date: "2026-09-12",
    time: "09:30",
    duration_min: 390,
    title: "如果公共藝術會說話：淡海輕軌走讀 × AI 故事共創",
    type_label: "外部授課（旅學堂特約合作）",
    image: "images/courses/2026-09-12-danhai-public-art.jpg",
    venue_mode: "physical",
    venue_label: "實體",
    host: "江江教練",
    tags: ["公共藝術", "淡海輕軌", "敘事轉譯", "AI生圖", "在地故事", "零基礎"],
    summary: "上午走讀淡海輕軌沿線的公共藝術，下午用 AI 把聽到的故事做成一張以自己為主角的電影海報。一支手機就能參加。",
    detail_url: "courses/2026-09-12-danhai-public-art/",
    detail_label: "上課簡報與課程預告 ↗",
    materials: [
      { label: "三站場景照片複製區", url: "https://jiangyude.com/courses/2026-09-12-danhai-public-art/scenes/" },
      { label: "9/12 成果發表頁（封存版）", url: "https://jiangyude.com/courses/2026-09-12-danhai-public-art/showcase/" }
    ],
    registration: {
      status: "ended",
      host_org: "旅學堂",
      note: "已結束"
    }
  },
  {
    id: "2026-08-21-danhai-public-art",
    date: "2026-08-21",
    time: null,
    duration_min: 180,
    title: "淡水公共藝術 AI 創作課",
    type_label: "實體工作坊（旅學堂特約合作）",
    image: "images/courses/2026-08-danhai-public-art.jpg",
    venue_mode: "physical",
    venue_label: "實體",
    host: "江江教練",
    tags: ["公共藝術", "敘事轉譯", "AI生圖", "提示詞", "在地故事", "零基礎"],
    summary: "上午走讀淡海輕軌沿線的幾米公共藝術，下午用 AI 做出自己的淡水角色，全桌共創六格繪本。一支手機就能參加。",
    detail_url: "courses/2026-08-danhai-public-art/",
    materials: [],
    registration: {
      status: "private",
      host_org: "旅學堂",
      note: "同一套課程兩場：綠山線 8/21（五）、藍海線 9/12（六）。報名與場次資訊以旅學堂公告為準。"
    }
  },
  {
    id: "2026-08-20-senior-ai-story-workshop",
    date: "2026-09-13",
    date_label: "邀約開課",
    time: "09:00",
    duration_min: 180,
    title: "樂齡 AI 工作坊：把你的故事，做成一張海報",
    type_label: "外部授課",
    image: "images/courses/2026-senior-ai-story-workshop.jpg",
    venue_mode: "physical",
    venue_label: "實體",
    host: "江江教練",
    tags: ["樂齡", "AI生圖", "電影海報", "旅行簡報", "說故事", "零基礎"],
    summary: "學員說自己的故事，AI 負責視覺與排版，做出一張以自己為主角的海報。一支手機就能參加，不用電腦基礎。",
    detail_url: "courses/senior-ai-story-workshop/",
    materials: [],
    registration: {
      status: "private",
      host_org: "財團法人社區電腦推廣教育基金會",
      note: "社區居民專場，非對外公開報名。"
    }
  },
  {
    id: "2026-08-15-ai-that-knows-you",
    date: "2026-08-15",
    time: "14:00",
    duration_min: 180,
    title: "讓你的 AI 更懂你：從「懂我」到「能幫我做事」",
    type_label: "工作坊",
    image: "images/courses/2026-08-15-ai-that-knows-you.jpg",
    venue_mode: "physical",
    venue_label: "實體",
    host: "江江教練",
    tags: ["AIAgent", "數位分身", "提示詞", "ChatGPT", "零基礎"],
    summary: "三小時實體工作坊，帶你弄懂 AI 代理人，一步一步完成手機上的設定，讓 AI 從「聊得來」變成「幫得上」。",
    detail_url: "courses/2026-08-15-ai-that-knows-you/",
    materials: [],
    registration: {
      status: "private",
      url: null,
      label: null,
      host_org: "永力智庫",
      note: "扶輪社友與邀請來賓參加，非對外公開報名。詳細內容見課程介紹與上課頁。"
    }
  },
  {
    id: "2026-08-04-digital-creation-1",
    date: "2026-08-25",
    date_label: "8 月四天：8/4、8/11、8/18、8/25",
    time: "09:00",
    duration_min: 360,
    title: "數位起步走 輕鬆玩創作：8 月數位創作課程 四天系列",
    type_label: "外部授課",
    image: "images/courses/2026-08-04-digital-creation-1.jpg",
    venue_mode: "physical",
    venue_label: "臺中",
    host: "江江教練",
    tags: ["AI應用", "圖片生成", "提示詞設計", "零基礎入門", "自媒體"],
    summary: "給只用手機的中高齡學員的四天課：讓 AI 認識你、做形象照，接著圖文創作、剪輯與社群發布。",
    detail_url: null,
    materials: [
      { label: "上課簡報 ↗", url: "https://jiangyude.com/courses/2026-08-04-digital-creation-1/" },
      { label: "第四堂上課簡報（8/25）", url: "https://jiangyude.com/courses/2026-08-04-digital-creation-1/lesson-4/" },
      { label: "學員作品集（29 位學員）", url: "https://jiangyude.com/courses/2026-08-04-digital-creation-1/showcase/" }
    ],
    registration: {
      status: "private",
      host_org: "臺中市女兒館",
      note: "四堂系列課 8/4、8/11、8/18、8/25，機構邀約授課，不對外報名。"
    }
  },
  {
    id: "2026-08-02-dual-model-review-loop",
    date: "2026-08-02",
    time: "20:00",
    duration_min: null,
    title: "文科生也能設計的雙模型互審機制與迴圈工程",
    type_label: "免費線上講座",
    image: "images/courses/2026-08-02-dual-model-review-loop.jpg",
    venue_mode: "online",
    venue_label: "線上",
    host: "江江教練",
    tags: ["AIAgent", "MultiAgent", "跨家審稿", "迴圈工程"],
    summary: "給不會寫程式的知識工作者與 Agent 新手，分享為什麼要讓兩個模型互相審查、迴圈工程怎麼設計，以及從交代任務到收到回報的完整流程。",
    detail_url: null,
    materials: [
      { label: "上課簡報 ↗", url: "https://jiangyude.com/courses/2026-08-02-dual-model-review-loop/" },
      { label: "文章｜當我開始理解迴圈，把三個工作流設計成 Loop ↗", url: "https://jiangyude.com/articles/my-three-loops/" },
      { label: "文章｜讓兩個 AI 互相挑錯：企劃雙軌互審 loop ↗", url: "https://jiangyude.com/articles/dual-track-planning-loop/" }
    ],
    registration: {
      status: "ended",
      note: "已結束"
    }
  },
  {
    id: "2026-06-21-use-knowledge-website",
    date: "2026-06-21",
    time: "20:00",
    title: "怎麼用我的知識官網：技能包是什麼、怎麼運作",
    type_label: "免費線上講座",
    image: null,
    venue_mode: "online",
    host: "江江教練",
    tags: ["知識官網", "Codex", "技能包", "Agent", "零基礎"],
    summary: "給還不熟 Agent 的新手：技能包是什麼、怎麼運作。把官網網址貼給 Codex，網站就會教你怎麼用。現場示範一次。",
    detail_url: null,
    materials: [],
    registration: {
      status: "ended",
      url: null,
      label: null,
      note: "本場已於 2026-06-21 結束"
    }
  },
  {
    id: "2026-05-23-agent-workflow",
    date: "2026-05-23",
    time: "20:00",
    title: "講師的 Agent 工作流",
    type_label: "免費線上講座",
    image: "images/courses/2026-05-23-agent-workflow.jpg",
    venue_mode: "online",
    host: "江江教練",
    tags: ["講師", "Agent", "工作流", "備課"],
    summary: "給講師、知識工作者：用 AI Agent 重新設計備課、知識管理、教材生產流程。",
    // 2026-08-12 設回 null：原本指 https://jiang-yude.github.io/my-0523-agent-workflow/，
    // 但該頁現在整份是「AI 圖文設計工作坊完整教案」（章節 Positioning／Teaching Mainline／
    // Advanced Case／Iteration Log／Takeaway），沒有講師 Agent 工作流的內容。repo 名對得上日期，
    // 內容後來被換掉、repo 名沒改。課程頁「免費講座 · 過去目錄」寫著「含完整簡報或回放，挑有興趣的補看」，
    // 留著會讓想補看這場的訪客點到另一堂課。找到這場真正的簡報頁再補回來。
    detail_url: null,
    materials: [],
    registration: {
      status: "ended",
      note: "已結束，新場次會在 LINE 社群公布"
    }
  },
  {
    id: "2026-05-25-mobile-product-photo",
    date: "2026-05-25",
    time: "14:00",
    title: "手機 + AI 拍出自己的專業商品照",
    type_label: "外部授課",
    image: "images/courses/2026-05-25-mobile-product-photo.png",
    venue_mode: "physical",
    host: "江江教練",
    tags: ["手機攝影", "AI", "商品照", "在地商家"],
    summary: "在地商家專屬。用手機 + AI 工具建立自家品牌的視覺資產庫，不依賴攝影師也能持續產出。",
    detail_url: "https://jiang-yude.github.io/my-mobile-ai-product-photo/",
    materials: [],
    registration: {
      status: "private",
      host_org: "熊姐",
      note: "熊姐邀的在地商家專場"
    }
  },
  {
    id: "2026-05-30-yongli-ai-workshop",
    date: "2026-05-30",
    time: "10:00",
    title: "永力社 AI 應用工作坊",
    type_label: "外部授課",
    image: "images/courses/2026-05-30-yongli-ai-workshop.jpg",
    venue_mode: "physical",
    host: "江江教練",
    tags: ["扶輪社", "ChatGPT", "Gemini", "NotebookLM", "商會"],
    summary: "給商會社員：ChatGPT 專案、Gemini Gem、NotebookLM 三套工具的實作整合。",
    detail_url: "https://jiangyude.com/courses/2026-05-30-yongli-ai-workshop/",
    materials: [
      { label: "上課簡報", url: "https://jiangyude.com/courses/2026-05-30-yongli-ai-workshop/" }
    ],
    registration: {
      status: "private",
      host_org: "永力扶輪社",
      note: "扶輪社內部社員場次"
    }
  },
  {
    id: "2026-06-01-joy-podcast",
    date: "2026-06-01",
    time: null,
    title: "就享知 Joy Podcast 訪談",
    type_label: "Podcast",
    image: null,
    venue_mode: "podcast",
    host: "江江教練",
    tags: ["就享知", "Podcast", "AI輔助決策", "一人公司", "MVP", "思維框架"],
    summary: "就享知 Joy 的 Podcast 訪談主題參考，圍繞 AI 輔助決策、一人公司、MVP 與思維框架。",
    detail_url: null,
    materials: [],
    registration: {
      status: "ended",
      note: "已結束"
    }
  },
  {
    id: "2026-06-07-ai-employee",
    date: "2026-06-07",
    time: "20:00",
    duration_min: 60,
    title: "怎麼訓練自己的 AI 員工",
    type_label: "免費線上講座",
    image: "images/courses/2026-06-03-1719-ai-employee-course-poster.jpg",
    venue_mode: "online",
    host: "江江教練",
    tags: ["AI員工", "AI Agent", "工作流", "一人公司", "創業者", "重複工作"],
    summary: "把 AI 從聊天工具，訓練成真的能幫你做事的 AI 員工。適合老闆、創業者、一人公司、接案者，以及想把 AI 真的放進工作流程的人。",
    detail_url: "https://jiangyude.com/courses/2026-06-03-1719-ai-employee-course.html",
    materials: [
      { label: "完整講座簡報", url: "https://jiangyude.com/courses/ai-employee-deck/" }
    ],
    registration: {
      status: "ended",
      note: "已結束，新場次會在 LINE 社群公布"
    }
  },
  {
    id: "2026-06-14-confluence-workflow",
    date: "2026-06-14",
    time: "20:00",
    title: "把 YouTube 變成簡報：時間軸、截圖、重點一次整理好",
    type_label: "免費線上講座",
    image: null,
    venue_mode: "online",
    host: "江江教練",
    tags: ["YouTube", "簡報", "時間軸", "重點摘要", "AI工作流"],
    summary: "把 YouTube 連結交給 AI，就能整理出時間軸、截圖、重點摘要，甚至直接做成網頁和簡報。這場免費講座，我會拆解這套工作流怎麼跑。",
    // 2026-08-12 補：這場的課程頁一直在線上（HTTP 200、robots index,follow），但沒接進資料，
    // 等於 courses.html 與咪卡都看不到它。標題自證是同一場（「6/14 免費線上講座」）。
    detail_url: "https://jiangyude.com/courses/2026-06-14-youtube-report/",
    materials: [],
    registration: {
      status: "ended",
      note: "已結束，新場次會在 LINE 社群公布"
    }
  },
  {
    id: "2026-06-17-wenzao-agent-workflow",
    date: "2026-06-17",
    time: "12:00",
    duration_min: 60,
    title: "文藻大學「講師的 Agent 工作流」",
    type_label: "外部授課",
    image: "images/courses/2026-06-17-wenzao-agent-workflow.jpg",
    venue_mode: "online",
    host: "江江教練",
    tags: ["文藻大學", "講師", "行政人員", "Agent", "工作流", "知識庫"],
    summary: "給大學教授、講師與行政人員的線上課：從資料收集整理，到建立自己的知識庫與 AI 工作流。",
    detail_url: "https://jiangyude.com/courses/2026-05-23-agent-workflow/",
    materials: [],
    registration: {
      status: "private",
      host_org: "文藻大學",
      note: "教師與行政人員專場，6/17 12:00-13:00"
    }
  },
  {
    id: "2026-06-27-parent-child-ai-story",
    date: "2026-06-27",
    time: "14:00",
    title: "星奇兒親子 AI 故事工作坊",
    type_label: "外部授課",
    image: "images/courses/2026-06-27-parent-child-ai-story.jpg",
    venue_mode: "tbd",
    host: "江江教練 × 陳穎君",
    tags: ["親子", "AI故事", "兒童", "家庭", "角色設定", "三視圖"],
    summary: "陳穎君老師合作邀請的親子場。爸媽帶孩子一起用 AI 共創家庭故事。",
    detail_url: "courses/2026-06-27-parenting-storytelling-ai/",
    materials: [],
    registration: {
      status: "private",
      host_org: "陳穎君",
      note: "親子工作坊邀約場"
    }
  },
  {
    id: "2026-07-05-slide-to-skill",
    date: "2026-07-05",
    time: "20:00",
    duration_min: 60,
    title: "每次都從頭重做簡報？把流程存成技能包",
    type_label: "免費線上講座",
    image: "images/courses/2026-07-05-slide-to-skill.jpg",
    venue_mode: "online",
    host: "江江教練",
    tags: ["簡報", "課前問卷", "技能包", "AI工作流", "知識累積"],
    summary: "從一個實際工作問題出發：把課前問卷加課綱變成一份簡報，再把整套流程存成可重複使用的技能包，附一份合成示範問卷可下載練習。",
    detail_url: "courses/2026-07-05-slide-to-skill/",
    materials: [],
    registration: {
      status: "ended",
      note: "已結束"
    }
  },
  {
    id: "2026-07-08-marketing-1",
    date: "2026-07-08",
    time: "19:00",
    duration_min: 120,
    title: "訓練你的 AI Agent 小編：把 AI 從工具，變成員工",
    type_label: "外部授課",
    image: "images/courses/2026-07-chiayi-marketing-series.jpg",
    venue_mode: "online",
    host: "江江教練",
    tags: ["嘉我好漾", "AI小編", "品牌特色", "靈感池", "開頭公式", "發文節奏"],
    summary: "嘉我好漾線上青創課，把 AI 從工具變成員工：① 先讓它認識你的品牌特色；② 建立靈感池，靈感詞加標籤，不用每次從零想；③ 五種開頭公式加發文節奏，吸睛轉單。",
    detail_url: "https://jiangyude.com/courses/2026-07-08-ai-agent-editor/",
    materials: [
      { label: "上課簡報 ↗", url: "https://jiangyude.com/courses/2026-07-08-ai-agent-editor/" },
      { label: "學員問卷落點地圖 ↗", url: "https://jiangyude.com/courses/2026-07-08-ai-agent-editor/map.html" }
    ],
    registration: {
      status: "ended",
      url: null,
      label: null,
      host_org: "嘉我好漾",
      note: "本場已於 2026-07-08 結束，上課簡報已上線"
    }
  },
  {
    id: "2026-07-12-chatgpt-work-admin",
    date: "2026-07-12",
    time: "20:00",
    title: "ChatGPT Work 到底能幫行政工作做什麼？",
    type_label: "免費線上講座",
    image: "images/courses/2026-07-12-chatgpt-work-admin.jpg",
    venue_mode: "online",
    host: "江江教練",
    tags: ["ChatGPT Work", "行政工作", "AI工作流", "工作交代"],
    summary: "從一般行政工作的角度，帶大家看懂 ChatGPT Work 到底能幫我們做什麼，以及該怎麼交代，才真的能幫你省下時間。",
    detail_url: "https://jiangyude.com/courses/2026-07-12-chatgpt-work/",
    materials: [
      { label: "課後版簡報 ↗", url: "https://jiangyude.com/courses/2026-07-12-chatgpt-work/" }
    ],
    registration: {
      status: "ended",
      url: null,
      label: null,
      note: "本場已於 2026-07-12 結束，課後版簡報已上線"
    }
  },
  {
    id: "2026-07-14-marketing-2",
    date: "2026-07-14",
    time: "19:00",
    duration_min: 120,
    title: "AI 圖文實作：讓 AI 圖不要有 AI 味",
    type_label: "外部授課",
    image: "images/courses/2026-07-chiayi-marketing-series.jpg",
    venue_mode: "online",
    host: "江江教練",
    tags: ["嘉我好漾", "AI圖文", "品牌資產", "降低AI味", "批量產出", "形象頁"],
    summary: "嘉我好漾線上青創課，讓 AI 圖不要有 AI 味：① 把品牌放進 prompt，做出別人複製不走的圖卡；② 一個主題一次做完圖卡、海報、簡報、貼文；③ 用 AI 做產品、形象頁與影片代操判斷。",
    detail_url: "https://ai-visual-ws-4e74f0.vercel.app/",
    materials: [
      { label: "上課簡報 ↗", url: "https://ai-visual-ws-4e74f0.vercel.app/" },
      { label: "學員問卷落點地圖 ↗", url: "https://jiangyude.com/courses/2026-07-08-ai-agent-editor/map.html" }
    ],
    registration: {
      status: "ended",
      url: null,
      label: null,
      host_org: "嘉我好漾",
      note: "本場已於 2026-07-14 結束，上課簡報已上線"
    }
  },
  {
    id: "tbd-ai-design-workshop",
    date: null,
    date_label: "日期待定",
    time: null,
    title: "AI 圖文設計工作坊",
    type_label: "工作坊",
    image: "images/courses/tbd-ai-design-workshop.jpg",
    venue_mode: "tbd",
    host: "江江教練",
    tags: ["AI設計", "圖文", "品牌資產", "三視圖", "定妝照", "角色設定", "角色一致性"],
    summary: "從一張圖到一套品牌資產。教你用三視圖定妝照、品牌風格檔，穩定產出整套品牌視覺。",
    phase: "incubating",
    detail_url: "https://jiang-yude.github.io/my-0523-agent-workflow/",
    materials: [],
    registration: {
      status: "pending",
      note: "歡迎課程主辦單位邀約合辦"
    }
  },
  {
    id: "2026-08-xx-esg-agent",
    date: null,
    date_label: "日期待定",
    time: null,
    title: "Agent 文書處理基礎班 · ESG 場",
    type_label: "付費實體課",
    image: null,
    venue_mode: "tbd",
    host: "江江教練",
    tags: ["ESG", "永續報告", "Agent", "文書處理", "商會"],
    summary: "給扶輪社、商會、ESG 顧問。",
    phase: "incubating",
    detail_url: null,
    materials: [],
    registration: {
      status: "pending",
      note: "等小薇顧問 8 月考完試後敲定日期"
    }
  },

  /* ─── 過去場次（5 場，從 my-resources 補上）─── */
  {
    id: "2026-05-20-relation-non-internal",
    date: "2026-05-20",
    time: "20:00",
    title: "關係不內耗練習課",
    type_label: "免費線上講座",
    image: "images/courses/2026-05-20-relation-non-internal.jpg",
    venue_mode: "online",
    host: "江江教練",
    tags: ["關係", "情緒", "AI輔助", "練習課"],
    summary: "用 AI 輔助練習處理人際關係內耗的線上講座。",
    detail_url: null,
    materials: [],
    registration: { status: "ended", note: "已結束" }
  },
  {
    id: "2026-05-05-mvp-validation",
    date: "2026-05-05",
    time: "19:00",
    title: "創業點子驗證術：AI 幫你試水溫",
    type_label: "外部授課",
    image: "images/courses/2026-05-05-mvp-validation.jpg",
    venue_mode: "online",
    host: "江江教練",
    tags: ["創業", "MVP", "OGSM", "嘉我好漾"],
    summary: "嘉義縣勞青處青創課程。OGSM、MVP 最小成本驗證、三視角拷問（納瓦爾、一人公司、技術）、Mika MVP 迭代軌跡。",
    detail_url: "https://jiang-yude.github.io/my-mvp-validation/",
    materials: [],
    registration: { status: "ended", host_org: "嘉我好漾", note: "已結束，完整資源含課後統整可在內頁查看" }
  },
  {
    id: "2026-05-03-pdf-ai-advisor",
    date: "2026-05-03",
    time: "20:00",
    title: "把書、影片、PDF 變成你的 AI 顧問",
    type_label: "免費線上講座",
    image: "images/courses/2026-05-03-pdf-ai-advisor.png",
    venue_mode: "online",
    host: "江江教練",
    tags: ["人格提煉", "AI顧問", "知識管理", "PDF"],
    summary: "人格思維提煉技能包的講座現場版。把書、論文、影片、Podcast 變成可對話的 AI 顧問。",
    detail_url: "https://gamma.app/docs/2026-05-03-PDF-AI--xc4qvo8va75cjog?mode=doc",
    materials: [],
    registration: { status: "ended", note: "已結束，簡報可在內頁查看" }
  },
  {
    id: "2026-04-29-harness-engineering",
    date: "2026-04-29",
    time: "20:00",
    title: "給文科生的 Harness Engineering × LLM Wiki 通識課",
    type_label: "免費線上講座",
    image: "images/courses/2026-04-29-harness-engineering.jpg",
    venue_mode: "online",
    host: "江江教練",
    tags: ["駕馭工程", "LLMWiki", "通識", "文科生"],
    summary: "大語言模型應用規劃 + LLM Wiki 個人知識管理通識課。",
    detail_url: "https://gamma.app/docs/Harness-Engineering-LLM-Wiki--hnq6v57py04hjch?mode=doc",
    materials: [],
    registration: { status: "ended", note: "已結束，簡報可在內頁查看" }
  },
  {
    id: "2026-03-29-learning-map",
    date: "2026-03-29",
    time: "20:00",
    title: "用 AI 打造你的學習地圖，從此不再資訊焦慮",
    type_label: "免費線上講座",
    image: "images/courses/2026-03-29-agent-learning-map.jpg",
    venue_mode: "online",
    host: "江江教練",
    tags: ["學習地圖", "知識管理", "資訊焦慮", "文科生"],
    summary: "給文科生的工作流學習地圖入門。",
    detail_url: "https://gamma.app/docs/-7dz617zxz58vjwi?mode=doc",
    materials: [],
    registration: { status: "ended", note: "已結束，簡報可在內頁查看" }
  }
];

/* ─── 常設收費課程（課程總覽頁「收費課程」區資料源） ───
 * 與 window.COURSES 分開：COURSES 是有日期的場次，PAID_OFFERS 是常設報名項目。
 * 舊渲染器（首頁最近的課、邀約授課頁）只讀 COURSES，不受這個陣列影響。
 * 2026-08-24 江江指示：服務方案已有 offers.html 專頁，這裡的常設卡先下架，
 * 收費項目確認後再把下方 _PAID_OFFERS_ARCHIVED 的內容放回 PAID_OFFERS。
 */
window.PAID_OFFERS = [];

const _PAID_OFFERS_ARCHIVED = [
  {
    id: "offer-invite",
    title: "課程邀約",
    price: "講師費 2,000 元／小時",
    brief: "企業、學校、社群邀約授課。不含車馬費，主題可客製，或從講過的場次挑。",
    level: "邀約",
    venue_mode: "hybrid",
    venue_label: "到你那裡或線上",
    tags: ["邀約", "企業", "學校", "社群"],
    anchor: "cases.html",
    cta: "談邀約 →"
  },
  {
    id: "offer-online",
    title: "線上課程",
    price: "規劃中",
    brief: "預錄課程重整規劃中，上架後在這裡公告。",
    level: "入門",
    venue_mode: "online",
    venue_label: "線上",
    tags: ["預錄課", "線上課程"],
    anchor: null
  },
  {
    id: "offer-workshop",
    title: "實體一天工作坊＋長期陪跑",
    price: "規劃中",
    brief: "一天實體工作坊加長期陪跑，服務方案設計中，想帶團隊導入可以先聊。",
    level: "團隊導入",
    venue_mode: "physical",
    venue_label: "實體",
    tags: ["工作坊", "陪跑", "團隊"],
    anchor: "cases.html",
    cta: "先聊聊 →"
  }
];

/* ─── 全域 CTA 預設文案 ─── */
window.CTA_DEFAULTS = {
  open_label: "報名 ↗",
  open_url_pending: "即將開放報名，敬請鎖定 Threads",
  pending_text: "時間／報名方式待公告",
  private_prefix: "主辦：",
  private_suffix: "（封閉場次，由主辦邀約）"
};
