/* ============================================================
   articles-data.js  ·  深度文章總站資料源（生成檔，不要手改）
   ------------------------------------------------------------
   本檔由 scripts/build-articles-data.mjs 從一篇一檔合併而成：
     來源：articles/<id>/article.json、ai-trends/<id>/article.json
     標籤：articles-tags.json（受控清單，對齊知識庫 tag-dictionary.md）
   新增一篇文章 ＝ 在文章資料夾放 article.json（範本：_templates/article.example.json），
   本機預覽相關文章時跑 node scripts/build-articles-data.mjs；
   上線時 merge-publish 會統一重建本檔，分支不必 commit 它。
   直接改本檔會被 preflight 的 --check 擋下；要保留手改請跑 --adopt 回寫到來源。

   三個篩選維度：topic 主題（D2內容）／level 難度（D3難度等級）／content_type 類型。
   「適合誰」不做篩選（身份會重疊），audience 欄位只寫一句話放卡片。
   related 雙向對稱由 scripts/link-graph.js check 把關。
   順序：依 (updated 或 date) 新到舊，與 articles-render.js 顯示排序一致。
   ============================================================ */

window.ARTICLE_TAGS = {
  topic: ["江江精選", "知識管理", "AI工作流", "AIAgent", "工作流程", "工具操作", "Skills設計", "ClaudeSkills", "知識庫", "輔助決策", "差異比較", "數位轉型", "隱性知識", "提示詞設計", "AI趨勢", "圖片生成", "AI應用", "品牌資產", "企業", "陪跑"],
  level: ["零基礎入門", "基礎", "進階", "專業"],
  content_type: ["教學文章", "觀點文章", "趨勢文章", "案例文章", "雙週看", "Claude 官方教學系列"]
};

window.ARTICLES = [
  {
    id: "ai-that-does-work-skill-mcp-api",
    url: "articles/ai-that-does-work-skill-mcp-api/",
    date: "2027-01-02",
    updated: "2027-01-02",
    title: "只會問答的 AI 不夠用了，要會做事才行｜到底如何讓 AI 做事？Skill、MCP、API 一次講清楚",
    problem: "問 AI 問題它答得很好，但複製、貼上、上傳這些事還是自己在做。",
    audience: "平常只用 AI 問答、想讓 AI 真的幫忙把事情做完，又分不清 Skill、MCP、API 的人。",
    summary: "到底如何讓 AI 做事？Skill 是給 AI 的操作手冊，MCP 就像接上工具的 USB 集線器，API 是工具的接單窗口。用做一支短影音當例子，一次講清楚，附一分鐘的歌和短影音、判斷少了哪一個的對照圖，以及兩段可以直接複製給 AI 的指令。",
    tags: {
      topic: ["AI工作流", "AIAgent"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["cli-api-mcp-computer-use", "claude-skills-knowledge-assets", "google-flow-free-ai-video", "before-installing-others-skill", "claude-connectors-mcp-usb-c", "ai-save-the-back-and-forth", "ai-customer-service-api-cost", "llm-rag-agent-mcp"],
    cover: { wide: "images/articles/ai-that-does-work-skill-mcp-api/cover.jpg" }
  },

  {
    id: "redesign-workflow-like-electric-motor",
    url: "articles/redesign-workflow-like-electric-motor/",
    date: "2027-01-02",
    updated: "2027-01-02",
    title: "為了導入 AI，公司的流程需要重新設計嗎？｜從水車、蒸汽機、電動馬達的歷史，看現在的 AI",
    problem: "公司已經在用 AI，卻感覺只快了一點點，不知道流程要不要跟著改。",
    audience: "公司已經在用 AI、但只快了一點點的老闆和主管；不是科技業也適合。",
    summary: "電動機剛進工廠時，大家只拿它換掉蒸汽機，生產力過了三、四十年才明顯上來。江江教練從水車、蒸汽機、電動馬達的歷史看現在的 AI：公司的流程要不要重新設計？附五個實際案例的流程圖，和兩段可以直接複製的指令。",
    tags: {
      topic: ["江江精選", "AI趨勢", "數位轉型", "企業", "陪跑"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-adoption-raise-not-install", "ai-organizational-context-write-down-judgment", "ai-native-not-transformation", "start-from-one-persons-problem", "sme-ai-companion-cases", "solo-company-or-small-team", "ai-slides-half-auto-google-slides"],
    cover: { wide: "images/articles/redesign-workflow-like-electric-motor-cover.jpg" }
  },

  {
    id: "ai-biweekly-001",
    url: "articles/ai-biweekly-001/",
    date: "2027-01-01",
    updated: "2027-01-01",
    title: "AI 雙週看 創刊號｜Muse AI 的權限、會挑戰你的 AI、AI 員工進團隊",
    problem: "AI 每天都有新東西，看不完，也不知道哪些跟自己有關。",
    audience: "想快速跟上 AI 變化的人，還有正在用或想用 Muse AI 的人。",
    summary: "江江教練的 AI 雙週看創刊號，整理 2026 年 12 月 15 日到 12 月 31 日：Muse AI 的權限要一項一項開、找一個會挑戰你的 AI、AI 員工開始進團隊工作，還有年底兩篇重點文章與六則工具新知快報，各用一兩句講完。",
    tags: {
      topic: ["AIAgent", "AI應用", "工具操作"],
      level: ["基礎"],
      content_type: ["雙週看"]
    },
    external: { threads: null, vocus: null },
    related: ["muse-ai-privacy-permissions", "muse-ai-taiwan-secretary-tips", "audrey-tang-reverse-alignment"],
    cover: { wide: "images/articles/ai-biweekly-001-cover.jpg" }
  },

  {
    id: "claude-official-course-reading-guide",
    url: "articles/claude-official-course-reading-guide/",
    date: "2027-01-01",
    updated: "2027-01-01",
    title: "Claude 官方免費課程怎麼讀？｜一堂課對一篇文章，入門 101 與 AI 流暢度中文導讀對照表",
    problem: "想讀 Claude 官方課，但不知道從哪一堂開始，也找不到中文重點整理。",
    audience: "想照順序讀 Claude 官方免費課，並且想看中文白話整理的人。",
    summary: "Claude 官方免費課程怎麼讀？江江教練的 Claude 讀書會把 Claude Academy 的 Claude 101 與 AI 流暢度課程一堂一堂讀完，每一堂課整理成一篇中文文章。這一頁是對照表，列出每一課對應的文章、官方課程連結與直播影片。",
    tags: {
      topic: ["AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章", "Claude 官方教學系列"]
    },
    external: { threads: null, vocus: null },
    related: ["what-is-claude-ai-employee", "ai-fluency-let-ai-learn-you", "ai-check-your-prompt-4d"],
    cover: { wide: "images/articles/claude-official-course-reading-guide-cover.jpg" }
  },

  {
    id: "edit-text-in-images-with-ai",
    url: "articles/edit-text-in-images-with-ai/",
    date: "2027-01-01",
    updated: "2027-01-01",
    title: "名詞改了，以前做的圖要全部重做嗎？｜叫 AI 改字，只把那一小塊貼回原圖",
    problem: "產品或課程改了名字，以前做的圖上還是舊的字；叫 AI 改字，旁邊的人物和背景又跟著跑掉。",
    audience: "手上有一批舊圖要改字的人：做品牌、課程、社群圖，只剩 JPG 或 PNG 的人。",
    summary: "用 AI 大量改圖片上的文字，又不動到人物和背景的做法：整張圖交給 AI 改字，再只剪下改字的那一小塊貼回原圖。附一張一張改、一次改一整批兩段可複製的指令，哪些圖不要改，改完怎麼檢查，還有畫新圖和改舊字怎麼分給不同的 AI。",
    tags: {
      topic: ["AI應用", "AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["one-image-four-panels-reuse", "ai-vs-script-four-situations", "two-characters-one-reference-sheet"],
    cover: { wide: "images/articles/edit-text-in-images-with-ai-cover.jpg" }
  },

  {
    id: "how-to-use-my-articles",
    url: "articles/how-to-use-my-articles/",
    date: "2027-01-01",
    updated: "2027-01-01",
    title: "我的文章，可以直接拿給 AI 用｜複製網址、貼給你的 AI、直接問你遇到的問題",
    problem: "看到江江教練的文章，不知道怎麼用在自己的工作上，也不知道從哪一篇看起。",
    audience: "第一次來官網、會用 ChatGPT、Gemini 或 Muse 聊天視窗，不會寫程式的新手。",
    summary: "江江教練官網有三百多篇文章，而且有做 AXO，整個網站特別優化過，AI 很好讀取。這篇教你最簡單的用法：複製網址、貼給你的 AI、直接問你遇到的問題。附實測：只貼官網網址試了四個 AI，兩個自己找到對的那篇，不順的地方也照實寫。",
    tags: {
      topic: ["AI工作流", "提示詞"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["from-like-save-to-like-apply", "make-ai-stop-repeating-mistakes", "ai-era-websites-for-agents"],
    cover: { wide: "images/articles/how-to-use-my-articles-cover.jpg" }
  },

  {
    id: "qr-code-art-generator",
    url: "articles/qr-code-art-generator/",
    date: "2027-01-01",
    updated: "2027-01-01",
    title: "QR code 怎麼做得好看，又真的掃得到？｜三個免費工具，一個打開就能用，兩個下載回去用",
    problem: "名片、海報、簡報要放 QR code，黑白方格不好看，自己改又怕掃不到。",
    audience: "要在名片、海報、簡報或活動現場放 QR code 的人。",
    summary: "三個好看的 QR code 工具：標準版與幾何圖案在網頁上直接做、直接下載；風景版是我的免費 Skills；手繪塗鴉是 @npdk1 的開源工具。附下載方式、範例、圖案為什麼能藏進 QR code，以及掃不到的檢查清單。",
    tags: {
      topic: ["工具操作", "圖片生成", "AI應用"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["line-namecard-share-button", "hosting-platform-decision-tree", "ai-photo-denoise-resize"],
    cover: { wide: "images/articles/qr-code-art-generator-cover.jpg" }
  },

  {
    id: "trackable-marketing-qr-code",
    url: "articles/trackable-marketing-qr-code/",
    date: "2027-01-01",
    updated: "2027-01-01",
    title: "可以追蹤行銷的 QR code 怎麼做？｜多少人掃、從哪裡來都看得到，印出去還能改目的地",
    problem: "簡報、海報、LINE 群組都放了 QR code，卻不知道哪一個真的帶人來；印出去以後網址換了也改不了。",
    audience: "常演講、上課、辦活動，想知道 QR code 帶來多少人的人。",
    summary: "付費會員限定，前半公開。公開段教可以追蹤的 QR code 怎麼做：三種做法怎麼選、PicSee、lihi、Short.io、Bitly 免費版比較、上台前檢查五件事、看數字最容易看錯的四件事，還有 LINE 名片怎麼用同一招。付費段是在自己網站做一套的五段 AI 指令與技能 Skills 檔。",
    tags: {
      topic: ["AI應用", "AI工作流"],
      level: ["進階"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["qr-code-art-generator", "line-namecard-share-button", "hosting-platform-decision-tree"],
    cover: { wide: "images/articles/trackable-marketing-qr-code/cover.jpg" }
  },

  {
    id: "ai-replaced-19-companies-checked",
    url: "articles/ai-replaced-19-companies-checked/",
    date: "2026-12-31",
    updated: "2027-01-01",
    title: "被說「AI 取代」的 19 家公司，哪些真的跟 AI 有關？｜查完財報與報導：4 家有佐證、8 家部分有關、7 家是別的原因",
    problem: "在社群上看到「被 AI 取代的公司」這類圖卡，想知道哪些是真的。",
    audience: "在社群上看到這類圖卡想知道哪些是真的人，以及在賣線上課、做會員、接案，或靠搜尋把人帶進網站，想看有數字的案例的人。",
    summary: "2026 年底社群流傳「哪些公司被 AI 衝擊」的圖卡。這篇把其中 19 家重新查一次：圖上數字對不對、什麼時候跌的、公司財報怎麼說，分成有佐證 4 家、部分有關 8 家、其他原因 7 家，一家一格。再看六家公司的財報，同一家公司裡哪些做法在掉、哪些在長，附財報出處、看到這類圖卡時可以先問的四個問題，以及這份整理套不到哪裡。",
    tags: {
      topic: ["AI趨勢", "AI應用"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-hell-15-years-taiwan", "solo-company-or-small-team"],
    cover: { wide: "images/articles/ai-replaced-19-companies-checked-cover.jpg" }
  },

  {
    id: "ai-automation-augmentation-agency",
    url: "articles/ai-automation-augmentation-agency/",
    date: "2026-12-31",
    updated: "2026-12-31",
    title: "Claude 說的自動化、增強、代理差在哪？｜程式自動化和 AI 自動化先分開，順序從增強開始",
    problem: "想把工作全自動交給 AI，卻做不起來，或 AI 每一步都停下來問。",
    audience: "想把工作交給 AI、但不知道從哪一步開始放手的人。",
    summary: "Claude 官方免費課的自動化、增強、代理三種合作方式差在哪？用白話講清楚第 2 課，再補充江江教練的看法：程式自動化和 AI 自動化要分開、把審查標準寫給 AI、AI 只能增強你已有的、順序是增強到代理再到自動化，附可複製的提示詞。",
    tags: {
      topic: ["AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章", "Claude 官方教學系列"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-fluency-let-ai-learn-you", "ai-check-your-prompt-4d", "ai-only-small-tasks"],
    cover: { wide: "images/articles/ai-automation-augmentation-agency-cover.jpg" }
  },

  {
    id: "ai-check-your-prompt-4d",
    url: "articles/ai-check-your-prompt-4d/",
    date: "2026-12-31",
    updated: "2026-12-31",
    title: "Claude 4D 框架是什麼？｜委派、描述、辨別、審慎，請 AI 照這四項檢查你平常下的指令",
    problem: "看教學的時候覺得很厲害，回到自己的工作卻不知道怎麼用。",
    audience: "看了很多 AI 教學，想用在自己工作上的人。",
    summary: "Claude 官方免費課的 4D 框架是什麼？委派、描述、辨別、審慎，加上自動化、增強、代理三種合作方式，用白話講清楚。再示範怎麼把課程網址貼給 AI，請它用 4D 檢查你平常下的指令，附可複製的提示詞。",
    tags: {
      topic: ["AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章", "Claude 官方教學系列"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-only-small-tasks", "ai-prompt-to-partner-five-stages", "my-ai-editor-skill-basic"],
    cover: { wide: "images/articles/ai-check-your-prompt-4d-cover.jpg" }
  },

  {
    id: "ai-fluency-let-ai-learn-you",
    url: "articles/ai-fluency-let-ai-learn-you/",
    date: "2026-12-31",
    updated: "2026-12-31",
    title: "Claude 說的 AI 流暢度是什麼？｜AI 工具學不完，先整理自己做事的方式，讓 AI 來學你",
    problem: "AI 工具一直出新的，怎麼學都學不完。",
    audience: "覺得 AI 工具學不完、想找到不會過時的學法的人。",
    summary: "Claude 官方免費課說的 AI 流暢度是什麼？用有效、高效、合乎道德、安全的方式跟 AI 合作。這篇用白話講清楚第 1 課，再補充江江教練的做法：AI 工具學不完，就整理自己做事的方式讓 AI 來學，附可複製的提示詞。",
    tags: {
      topic: ["AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章", "Claude 官方教學系列"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-check-your-prompt-4d", "ai-automation-augmentation-agency", "ai-prompt-to-partner-five-stages"],
    cover: { wide: "images/articles/ai-fluency-let-ai-learn-you-cover.jpg" }
  },

  {
    id: "ai-research-three-ways",
    url: "articles/ai-research-three-ways/",
    date: "2026-12-31",
    updated: "2026-12-31",
    title: "Claude 子代理是什麼？｜請 AI 查評價，官網、好評、負評分三路查，最後再合起來比",
    problem: "請 AI 查評價，結果容易一面倒。",
    audience: "買東西、選工具前會請 AI 查評價的人。",
    summary: "Claude Code 的子代理是什麼，什麼時候用得到？官方課說它有自己的工作空間，只把重點交回來。這篇用查評價當例子，官網、好評、負評分三路查，附子代理版和一般聊天視窗版的提示詞。",
    tags: {
      topic: ["AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章", "Claude 官方教學系列"]
    },
    external: { threads: null, vocus: null },
    related: ["how-ai-connects-software", "ai-check-your-prompt-4d", "let-ai-review-itself"],
    cover: { wide: "images/articles/ai-research-three-ways-cover.jpg" }
  },

  {
    id: "ai-save-the-back-and-forth",
    url: "articles/ai-save-the-back-and-forth/",
    date: "2026-12-31",
    updated: "2026-12-31",
    title: "Claude 技能 Skills 怎麼開始做？｜把改了三小時的對話整理成紀錄，下次照著做",
    problem: "跟 AI 來回改很久才滿意，下次又要從頭講。",
    audience: "常請 AI 寫東西、每次都要重新交代的人。",
    summary: "Claude 的技能 Skills 是什麼，內容要從哪裡來？官方課的做法是先一起把事情做對，再請 Claude 存成技能。這篇講怎麼把來回改很久的對話整理成紀錄，再變成 Skills，附可複製的提示詞。",
    tags: {
      topic: ["AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章", "Claude 官方教學系列"]
    },
    external: { threads: null, vocus: null },
    related: ["my-ai-editor-skill-basic", "ai-check-your-prompt-4d", "let-ai-review-itself", "ai-that-does-work-skill-mcp-api"],
    cover: { wide: "images/articles/ai-save-the-back-and-forth-cover.jpg" }
  },

  {
    id: "from-like-save-to-like-apply",
    url: "articles/from-like-save-to-like-apply/",
    date: "2026-12-31",
    updated: "2026-12-31",
    title: "從點讚收藏到點讚應用｜我直接叫 AI 幫我去爬我所有點讚的文章，然後直接幫我實踐",
    problem: "看到好文章就按讚、收藏，之後沒有再打開，也沒有拿來用。",
    audience: "按讚和收藏很多、想讓 AI 幫忙把按過的讚找回來整理，並挑幾樣真的拿來用的人。",
    summary: "以前看到好文章就是按讚、收藏，然後沒有再打開。這篇分享我現在的做法：請 AI 把我在 Threads、Instagram、YouTube 按過的讚找回來，分析我想怎麼用，做成一張表。附可以直接複製的指令、三天 45 則的實例，以及動手前要知道的平台條款。",
    tags: {
      topic: ["AI工作流", "AIAgent"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["three-skills-2027-lauren-tan", "claude-in-chrome-upload-video", "ai-checks-line-oa-inbox", "how-to-use-my-articles"],
    cover: { wide: "images/articles/from-like-save-to-like-apply-cover.jpg" }
  },

  {
    id: "teach-ai-to-fact-check",
    url: "articles/teach-ai-to-fact-check/",
    date: "2026-12-31",
    updated: "2026-12-31",
    title: "Claude 給的數字，怎麼確定是對的？｜先問來源，再請另一家 AI 檢查，哪些還要自己看",
    problem: "AI 給的數字看起來很合理，不知道能不能相信。",
    audience: "會用 AI 整理資料、寫報告的人。",
    summary: "Claude 給的數字看起來很合理，怎麼確定是對的？官方課教我們先問來源、打開來核對。這篇講怎麼請 AI 自己核實、再找另一家 AI 檢查，你只看有問題的那幾個，附可複製的提示詞。",
    tags: {
      topic: ["AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章", "Claude 官方教學系列"]
    },
    external: { threads: null, vocus: null },
    related: ["let-ai-review-itself", "cross-ai-review-both-wrong", "ai-check-your-prompt-4d"],
    cover: { wide: "images/articles/teach-ai-to-fact-check-cover.jpg" }
  },

  {
    id: "teach-your-own-ai-well",
    url: "articles/teach-your-own-ai-well/",
    date: "2026-12-31",
    updated: "2026-12-31",
    title: "什麼叫做把自己的 AI 員工教好？｜一人公司這樣訓練，用 AI 放大自己的特色",
    problem: "一人公司把事情交給 AI 員工，做出來都像 AI 假人；自己改又每次都要重改。",
    audience: "一人公司、想請 AI 員工幫忙又怕 AI 味、不知道怎麼教的人。",
    summary: "一人公司訓練 AI 員工的核心，是把自己改過的地方教回去，讓 AI 放大自己的特色。實際應用是 Threads 海巡：有些人用 AI 全自動海巡跟留言，看起來像 AI 假人，反而是反效果。江江教練的做法是 AI 去巡、整理、擬草稿，要不要回、要講什麼、改稿都由自己決定。文中有 Threads 海巡的分工流程表、教 AI 員工的四個步驟、留言貼文客戶信的分工對照，以及三段可直接貼的指令。",
    tags: {
      topic: ["AI工作流", "AI應用", "品牌資產"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["teach-ai-not-learn-ai", "threads-patrol-with-ai", "make-ai-stop-repeating-mistakes", "threads-brand-editors-patrol-2026"],
    cover: { wide: "images/articles/teach-your-own-ai-well-cover.jpg" }
  },

  {
    id: "three-skills-2027-lauren-tan",
    url: "articles/three-skills-2027-lauren-tan/",
    date: "2026-12-31",
    updated: "2026-12-31",
    title: "2027 年 AI Agent 只需要三個 Skill 嗎？｜Lauren Tan（土豆姐）說的三份 AI 工作手冊：白話整理、社群實作與知識工作者的對照",
    problem: "在社群上看到「2027 年 Agent 只需要三個 Skill」，不知道原文到底講什麼；寫給 AI 的說明越寫越多，不確定它有沒有全部讀進去。",
    audience: "想知道這則貼文原文講什麼、社群版本能不能直接下載來用，以及工程師的做法哪些搬得過來的 AI 使用者。",
    summary: "工程師 Lauren Tan（人稱土豆姐）在 X 說，2027 年 Agent 可能只需要三個 Skill：設計原則、專案目標、實證研究。這篇整理她是誰、原帖與補充圖說了什麼和沒說什麼、社群照她的話寫的開源版本與四份小規模實測，再拿她的做法對照一個知識工作者自己的規則與 Skill，分成已在用、有一半、可參考、可能不適合。附一段可以貼給 AI 的盤點指令，檢查你寫的說明有沒有被整份讀到。",
    tags: {
      topic: ["AI工作流", "AIAgent", "Skills設計"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["before-installing-others-skill", "ai-rule-file-slimming", "from-like-save-to-like-apply"],
    cover: { wide: "images/articles/three-skills-2027-lauren-tan-cover.jpg" }
  },

  {
    id: "ai-3d-character-four-attempts",
    url: "articles/ai-3d-character-four-attempts/",
    date: "2026-12-30",
    updated: "2026-12-30",
    title: "叫 AI 做 3D 角色模型，兩天試了四種做法，都沒做到能用",
    problem: "有一個 2D 角色，想知道 AI 現在能不能把 2D 角色變 3D；或是用過 AI 生 3D，覺得成品怪，不知道問題出在哪。",
    audience: "有一個 2D 角色想做成 3D、用過 AI 生 3D 覺得成品怪，或想叫 AI 自己跑很多輪修正、想知道怎麼驗收才不會白跑的人。",
    summary: "我想把 2D 的 AI 小編角色朵拉變成 3D，叫 AI 從頭做到尾，兩天試了四種做法：平面圖丟開源模型（Pixal3D、TRELLIS.2）直接生成 3D、拿 VRoid 現成的 VTuber 底模來改、讓 3D 模型顯示成 2D 插畫風、讓 AI 照三視圖在 Blender 建模（maquette）。附四種做法對照表、每一種做到哪裡與卡在哪、五個付了時間才知道的坑、花了多少，以及如果重來會怎麼開始。結論是以我現在的工具和做法，AI 做不出我願意用的 3D 朵拉，先放棄；2D 版繼續用。",
    tags: {
      topic: ["圖片生成", "AI應用", "AI工作流"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["character-costume-sheet-three-views", "loop-round-limit", "two-characters-one-reference-sheet"],
    cover: { wide: "images/articles/ai-3d-character-four-attempts-cover.jpg" }
  },

  {
    id: "one-image-four-panels-reuse",
    url: "articles/one-image-four-panels-reuse/",
    date: "2026-12-30",
    updated: "2026-12-30",
    title: "免費版 AI 生圖，額度很少怎麼省？｜一張圖畫四格，剪開重複用，再整理成 AI 找得到的圖庫",
    problem: "用免費版 AI 生圖，圖還沒畫完次數就用光；圖越存越多，要用時又找不到。",
    audience: "常做貼文、簡報、講義，需要很多小插圖的 AI 新手。",
    summary: "付費會員限定，前半公開。公開段教免費版 AI 生圖怎麼省次數：一張圖畫四格、剪開重複用，附可複製的提示詞，還有活動照片資料夾要寫清楚哪些事。付費段是讓 AI 找得到圖和照片的標籤做法，附標籤檔範本與六段提示詞。",
    tags: {
      topic: ["AI應用", "AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-define-beautiful-reusable-assets", "make-ai-stop-repeating-mistakes", "event-photos-ai-dedupe", "icloud-agent-clean-phone-photos", "ai-image-api-cost", "edit-text-in-images-with-ai"],
    cover: { wide: "images/articles/one-image-four-panels-reuse/cover.jpg" }
  },

  {
    id: "who-owns-coaching-work",
    url: "articles/who-owns-coaching-work/",
    date: "2026-12-30",
    updated: "2026-12-30",
    title: "花錢請老師開工作坊，做出來的成品算誰的？｜八個情境一看就懂，附可以直接傳的訊息",
    problem: "公司請老師來上課或陪跑，簡報、學員作品和途中多做的產品，沒有先講好就很容易各說各話。",
    audience: "在外面教課、帶工作坊或 AI 陪跑的老師，負責請老師的公司窗口，還有跟老師一起做東西的學員。",
    summary: "教學文章。公司請老師來上課，簡報能不能留、學員做的工具算誰的、課程途中多做的產品誰有份？用八個有人物的生活情境，一個一個說明沒寫清楚時大概算誰的，再分公司篇和個人篇講出錢的公司能用到哪裡、接案的人和員工怎麼保護自己，附一件真實判決、登記表、開課前可以直接傳的訊息、報價單文字和請 AI 檢查報價單的提示詞。",
    tags: {
      topic: ["AI應用", "陪跑", "企業"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-five-ways-camera", "sme-ai-companion-cases", "ai-adoption-start-with-one-workflow"],
    cover: { wide: "images/articles/who-owns-coaching-work/cover.jpg" }
  },

  {
    id: "make-ai-stop-repeating-mistakes",
    url: "articles/make-ai-stop-repeating-mistakes/",
    date: "2026-12-29",
    updated: "2026-12-29",
    title: "AI 寫的東西每次都要重改，怎麼讓它下次別再犯？｜一句話請它重做，再存成一條規則，附我自己的五個例子",
    problem: "AI 寫的東西每次都要重改，同一個毛病講過好幾次，下次還是照樣錯。",
    audience: "用聊天視窗寫公告、會議紀錄、貼文，每次都要大改的 AI 新手。",
    summary: "AI 寫的東西不滿意，先不要自己改：在同一個對話說出哪裡不對、為什麼，請它改好並整理成一條規則，存進備忘錄，下次開新對話先貼。附可複製的句子、用 Gemini 實測的會議紀錄示範、判斷值不值得寫規則的三個問題，以及江江教練在影片、封面、資料整理、舊文重發、貼文排程上的五個真實例子。",
    tags: {
      topic: ["AI工作流", "提示詞設計"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-memory-not-shared-agents-md", "rules-need-an-engine", "caught-ai-slacking-into-rules", "learn-mechanism-not-tools", "ai-editor-thinking-engine", "teach-your-own-ai-well", "how-to-use-my-articles"],
    cover: { wide: "images/articles/make-ai-stop-repeating-mistakes-cover.jpg" }
  },

  {
    id: "muse-ai-connect-claude",
    url: "articles/muse-ai-connect-claude/",
    date: "2026-12-29",
    updated: "2026-12-29",
    title: "Muse AI 跟 Claude 怎麼連？｜三種方式，不用另外買 API 金鑰",
    problem: "Muse AI 跟 Claude 都在用，每次都要自己複製貼上、當傳聲筒。",
    audience: "Muse AI 跟 Claude 都在用，想讓它們互相接手的人。",
    summary: "付費會員限定，前半公開。公開段有三種連法怎麼選、Muse Network 與工作看板的概念、兩段讓 Claude 操作 Muse 的提示詞、Slack 傳話的原理。付費段是 Slack 應用程式設定八步、提示詞、傳話規矩與卡關表。",
    tags: {
      topic: ["AI應用", "AI工作流"],
      level: ["進階"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["muse-ai-taiwan-secretary-tips", "muse-ai-privacy-permissions", "ai-employee-24h-division", "messaging-apps-ai-friendliness"],
    cover: { wide: "images/articles/muse-ai-connect-claude/cover.jpg" }
  },

  {
    id: "map-polaroid-editing-station",
    url: "articles/map-polaroid-editing-station/",
    date: "2026-12-20",
    updated: "2026-12-29",
    title: "旅遊照片變成地圖上的拍立得短片｜照片丟給手機上的 Muse AI，三步驟做一支",
    problem: "手機裡一堆旅遊照片，拍完就一直放著，想做成短片但不會剪。",
    audience: "有一堆旅遊照片不知道怎麼整理的人、想用手機做短片但不會剪片的人。",
    summary: "把旅遊照片交給手機上的 Muse AI，三個步驟做成地圖拍立得短片：準備照片、地點和一句話，貼上一段可以直接複製的提示詞，看完第一版再一段一段說哪裡要改。附 54 秒成品影片，一共 12 站，還有實際花費的時間。",
    tags: {
      topic: ["AI應用", "AI工作流", "工具操作"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["storybook-storyboard-station", "how-i-teach-ai-to-edit-video", "ai-video-more-ways", "muse-ai-taiwan-secretary-tips"],
    cover: { wide: "images/articles/map-polaroid-editing-station-cover.jpg" }
  },

  {
    id: "icloud-tmp-folder-not-synced",
    url: "articles/icloud-tmp-folder-not-synced/",
    date: "2026-12-28",
    updated: "2026-12-28",
    title: "兩台 Mac 用 iCloud 同步，另一台一直等不到檔案？先看資料夾是不是叫 tmp",
    problem: "兩台 Mac 用 iCloud 同步知識庫，在一台存好的檔案，另一台一直等不到。",
    audience: "有兩台 Mac、資料放 iCloud Drive 或 Obsidian 的 iCloud 資料夾，或讓 AI 幫忙整理檔案的人。",
    summary: "我在桌機實測，觀察到名字剛好叫 tmp 的資料夾被系統標成「排除同步」，Apple 官方文件沒有寫原因，只查到第三方資料。這篇分開寫觀察到什麼、原因查到哪裡、哪些還沒證實，附一張實測表、放檔前後的確認方法，和一支可以直接跑的檢查程式。",
    tags: {
      topic: ["知識管理", "工具操作", "AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["two-computers-combine-data-icloud", "laptop-desktop-webpage-sync-icloud-git", "rules-need-an-engine", "ai-handoff-instructions"],
    cover: { wide: "images/articles/icloud-tmp-folder-not-synced-cover.jpg" }
  },

  {
    id: "ai-five-ways-camera",
    url: "articles/ai-five-ways-camera/",
    date: "2026-12-27",
    updated: "2026-12-27",
    title: "想讓公司用 AI，要請人做、買系統還是自己學？｜用相機分清楚五種買法",
    problem: "想讓公司用 AI，請人做、買系統、自己學聽起來都像導入 AI，要的東西卻不一樣，跟對方講不清楚自己要什麼。",
    audience: "想讓公司用 AI 的老闆與主管，還有要找 AI 顧問、講師或外包的人。",
    summary: "觀點文章。用相機當比喻，把找人用 AI 幫忙分成五種：買照片、請人拍、租相機、買相機、學會蓋相機工廠。每一種寫清楚拿到什麼、之後誰來操作，附三個問題判斷自己要哪一種，和五句可以直接開口的話。",
    tags: {
      topic: ["AI應用", "陪跑", "企業"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-adoption-start-with-one-workflow", "start-from-one-persons-problem", "sme-ai-companion-cases"],
    cover: { wide: "images/articles/ai-five-ways-camera/cover.jpg" }
  },

  {
    id: "ai-photo-denoise-resize",
    url: "articles/ai-photo-denoise-resize/",
    date: "2026-12-27",
    updated: "2026-12-27",
    title: "相機照片太大又有雜訊，怎麼請 AI 去雜訊、縮檔案，臉又不會像塑膠？｜四張 JPG 照片實測，該存多大、減多少雜訊",
    problem: "相機照片一張就 10 MB 上下，又有雜訊，想縮小檔案，又怕臉變成塑膠。",
    audience: "照片很多、想請 AI 整批去雜訊縮檔，又怕畫質壞掉的人。",
    summary: "付費會員限定，前半公開。公開段有照片該存多大的兩個標準、四張照片在四種強度下的對照與檔案大小、怎麼選強度。付費段附兩段可以複製給 AI 的提示詞、檢查清單與授權提醒。",
    tags: {
      topic: ["AI應用", "AI工作流"],
      level: ["進階"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["web-chat-ai-vs-desktop-agent", "ai-vs-script-four-situations", "ai-safety-rules-file", "qr-code-art-generator"],
    cover: { wide: "images/articles/ai-photo-denoise-resize/cover.jpg" }
  },

  {
    id: "ai-teaching-video-own-workstation",
    url: "articles/ai-teaching-video-own-workstation/",
    date: "2026-12-27",
    updated: "2026-12-27",
    title: "叫 AI 做教學影片，角色一直變、外語混在一起，怎麼辦？｜不用到處學工具，叫 AI 做一個你自己的分鏡腳本工作站",
    problem: "用 AI 做外語教學影片，做到後面角色變了、中文和外語腔調混在一起，還沒做到滿意額度就用完。",
    audience: "想用 AI 把自己的課做成教學影片的老師與講師。",
    summary: "付費會員限定，前半公開。公開段有兩支 Muse AI 做的德文影片、三個常見問題與解法、分鏡腳本工作站和剪輯台每一區的實際畫面與操作影片。付費段附分鏡腳本工作站 Skills 下載，以及可以複製給 AI 的提示詞。",
    tags: {
      topic: ["AI應用", "AI工作流"],
      level: ["進階"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["google-flow-free-ai-video", "storybook-storyboard-station", "how-i-teach-ai-to-edit-video"],
    cover: { wide: "images/articles/ai-teaching-video-own-workstation/cover.jpg" }
  },

  {
    id: "claude-101-whats-next-badge",
    url: "articles/claude-101-whats-next-badge/",
    date: "2026-12-24",
    updated: "2026-12-24",
    title: "Claude 101 讀完之後接下來是什麼？｜考完拿徽章，AI 不會讀心，先提煉自己的知識",
    problem: "Claude 101 讀完了，不知道測驗怎麼考，也不知道下一步要學什麼。",
    audience: "快讀完 Claude 101、想知道測驗和下一步怎麼走的人。",
    summary: "Claude 101 讀完之後接下來是什麼？用白話講清楚第 9 課：課程回顧、官方建議的四個下一步、課程測驗與完成徽章。再補充江江教練考試時的做法：教 AI 自己核實數字、AI 不會讀心所以要提煉自己的知識，附可複製的提示詞。",
    tags: {
      topic: ["AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章", "Claude 官方教學系列"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-fluency-let-ai-learn-you", "claude-where-you-work-test-copy", "claude-projects-one-knowledge-base"],
    cover: { wide: "images/articles/claude-101-whats-next-badge-cover.jpg" }
  },

  {
    id: "claude-where-you-work-test-copy",
    url: "articles/claude-where-you-work-test-copy/",
    date: "2026-12-24",
    updated: "2026-12-24",
    title: "Claude 可以在哪些地方用？｜先複製一份真實的資料夾給 AI 測，改壞就刪掉",
    problem: "想讓 AI 整理電腦裡的資料，又怕它把東西弄亂。",
    audience: "只在網頁上跟 Claude 聊天、還沒讓它碰過自己檔案的人。",
    summary: "Claude 官方免費課 Claude 101 第 8 課在講什麼？Claude 可以在電腦桌面、瀏覽器、團隊聊天裡工作。這篇用白話講清楚，再補充江江教練的做法：把 AI 當工具還是當員工、先複製一份真實資料夾給 AI 測試、讓 AI 操作電腦時連接器優先其次網頁最後才是 App，附可複製的提示詞。",
    tags: {
      topic: ["AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章", "Claude 官方教學系列"]
    },
    external: { threads: null, vocus: null },
    related: ["what-is-claude-ai-employee", "claude-connectors-mcp-usb-c", "claude-101-whats-next-badge"],
    cover: { wide: "images/articles/claude-where-you-work-test-copy-cover.jpg" }
  },

  {
    id: "ai-editor-thinking-engine",
    url: "articles/ai-editor-thinking-engine/",
    date: "2026-12-22",
    updated: "2026-12-24",
    title: "AI 又硬套規則？在規則檔補上這三句｜把「看情況」寫成條文：怎麼挑、怎麼問、怎麼寫、怎麼驗收、怎麼維護",
    problem: "教過 AI 規則，換個情況它又不會了，得重教一次。答案是規則檔要有兩層：每次都一樣的寫成固定規則，會變的寫成看情況的規則。",
    audience: "AI 用了一陣子，同一類的事還是要一直糾正，想把自己看情況的判斷教給 AI 的人。",
    summary: "付費會員限定。用挑、問、寫、測、養五步，把你糾正 AI 時講過的判斷寫成條文，讓它知道什麼時候可以破例、什麼時候先問你。附提示詞、空白範本、三道驗收題、客服與老師與接案的例子，和完整的 AI 總編技能 Skills。公開段有什麼是規則檔的說明圖與 AI 前後回答的對照。",
    tags: {
      topic: ["隱性知識", "Skills設計", "AI員工"],
      level: ["進階"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["my-ai-editor-skill-basic", "ai-only-small-tasks", "ai-prompt-to-partner-five-stages", "ai-rule-file-two-layers", "make-ai-stop-repeating-mistakes"],
    cover: { wide: "images/articles/ai-editor-thinking-engine-cover.jpg" }
  },

  {
    id: "ai-organizational-context-write-down-judgment",
    url: "articles/ai-organizational-context-write-down-judgment/",
    date: "2026-12-20",
    updated: "2026-12-24",
    title: "員工用 AI 變快了，公司卻沒留下東西？｜把做事的判斷寫下來，換人換模型都帶得走",
    problem: "員工用 AI 做事變快了，公司卻沒有因此留下什麼；做事的判斷還只在人的腦袋裡。",
    audience: "幫員工開了 AI 帳號的老闆、常要問老鳥才知道怎麼做的主管、想讓 AI 做出像自己公司東西的人。",
    summary: "整理哈佛商業評論〈當AI模型不再稀缺〉：每家公司都用得到同樣的模型，拉開差距的是組織脈絡。講脈絡的五個組成、通用模型為什麼會抹平差異、作者建議的脈絡層，加上台灣微軟總經理節目裡的三個觀察；再用一家公司的陪跑現場，看小團隊怎麼盤點現況、定唯一存放處、把資料提煉成脈絡。附三個起步步驟。",
    tags: {
      topic: ["知識管理", "隱性知識", "AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["team-ai-plan-hook", "ai-define-beautiful-reusable-assets", "redesign-workflow-like-electric-motor"],
    cover: { wide: "images/articles/ai-organizational-context-write-down-judgment-cover.jpg" }
  },

  {
    id: "knowledge-system-three-layers",
    url: "articles/knowledge-system-three-layers/",
    date: "2026-12-15",
    updated: "2026-12-24",
    title: "資料越堆越多，AI 怎麼知道該先讀哪一份？｜我的知識庫分三層：線上工作台、控制層、內容層",
    problem: "規則檔、Skills、資料夾、看板越來越多，AI 不知道該先讀哪一份，自己也記不得哪個放哪裡。",
    audience: "已經開始用 AI 整理資料、規則和檔案越寫越多的人。",
    summary: "把知識庫分成三層：線上工作台（Trello、Slack）、控制層（規則主檔每次讀、情境卡聊到才讀、Skills 做到才讀，有些 Skills 加靈魂檔長成 AI 角色）、內容層（資料庫、知識庫、規則庫）。附一條新規則怎麼從討論走進控制層的實例，以及四個起步動作。",
    tags: {
      topic: ["知識管理", "AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-prompt-to-partner-five-stages", "tag-wiki-method", "ai-rule-file-two-layers", "diary-driven-agent-3x4-v2", "ai-workbench-claude-code"],
    cover: { wide: "images/articles/knowledge-system-three-layers-cover.jpg" }
  },

  {
    id: "multi-ai-review-six-modes",
    url: "articles/multi-ai-review-six-modes/",
    date: "2026-12-15",
    updated: "2026-12-24",
    title: "讓幾家 AI 一起審，要找幾家、誰先誰後？｜我現在用的六種多 AI 互相檢查模式，從單軌互審到兩家挑刺",
    problem: "想讓幾家 AI 互相檢查，卻每次都在猶豫要找幾家、誰先誰後、要不要多找一家專門唱反調。",
    audience: "已經會叫兩個 AI 互相檢查，但每次都在猶豫要找幾家的人。",
    summary: "同一件事要讓幾家 AI 一起看，我分成六種做法：單軌互審、雙軌互審、三家兩投、一家挑刺、三家一刺、兩家挑刺，從最省排到最重。每種寫清楚誰出方案、誰挑刺、誰拍板、用幾個模型、什麼時候用，並附可以一步一步播放的流程圖。也講專門挑刺的那一家要多聰明，以及挑出問題才回頭看那一家過程的省力做法。文末有挑刺提示詞可以直接複製。",
    tags: {
      topic: ["AI工作流", "輔助決策"],
      level: ["進階"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["let-ai-review-itself", "one-sentence-video-to-deep-article", "three-levels-of-cross-review", "dual-track-planning-loop", "openrouter-nvidia-nemotron-free"],
    cover: { wide: "images/articles/multi-ai-review-six-modes-summary.jpg" }
  },

  {
    id: "cloudflare-search-for-agents-setup",
    url: "articles/cloudflare-search-for-agents-setup/",
    date: "2026-12-14",
    updated: "2026-12-24",
    title: "讓別人的 AI 直接搜你網站的文章，要怎麼開？｜Cloudflare Search for Agents 三步開通，三個預設設定要先改",
    problem: "網站放在 Cloudflare 上，看到 Search for Agents 的新聞想開，但怕開了被收費、開了沒用，或把不該公開的東西也公開了。",
    audience: "網站已經放在 Cloudflare 上，想讓 ChatGPT、Claude 這類 AI 更容易讀到自己文章的人。",
    summary: "Cloudflare 在 2026 年 12 月 11 日開放 Search for Agents（beta）。網站開了以後會多一個網址 /.well-known/search，支援這個網址的 AI agent 丟一句問題進來，就能拿到網站最相關的幾段原文，不用一頁一頁爬。開關只要點三下，但預設設定有三個地方，會讓你多用建索引額度、讓中文問句搜不到、或讓不想公開的檔案被搜出來。這篇照江江幫官網實測的順序，講怎麼開、三個設定怎麼改、費用怎麼算、開完怎麼檢查。",
    tags: {
      topic: ["工具操作", "AI工作流", "AI趨勢"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["five-o-website-optimization", "cloudflare-service-map", "interoperable-context-rules-as-files", "ai-retrieval-pages-backlinks"],
    cover: { wide: "images/articles/cloudflare-search-for-agents-setup-cover.jpg" }
  },

  {
    id: "muse-ai-privacy-permissions",
    url: "articles/muse-ai-privacy-permissions/",
    date: "2026-12-11",
    updated: "2026-12-24",
    title: "用 Muse AI 要注意哪些隱私？｜三種權限分開看，官方說法、外媒調查、過去紀錄一次整理",
    problem: "個人 AI Agent 是現在的趨勢，Muse 給的額度又很多，很多人都想試試看。但也有不少人有些擔心和疑慮：用 Muse 這件事，到底要注意哪些事？",
    audience: "很多人都想試試看 Muse，也有不少人有些擔心和疑慮。",
    summary: "Meta 的 AI 助理 Muse 這幾天在台灣開放。用 Muse 會碰到三種不同的權限，要分開看。這篇把官方說法、媒體報導、過去紀錄和網友的不同意見整理在一起，官方說法與媒體報導都附出處，網友的說法會標明是網友說的。看完再決定要不要用、要開到什麼程度。",
    tags: {
      topic: ["AIAgent", "工具操作", "AI應用"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["muse-ai-taiwan-secretary-tips", "make-your-ai-secretary"],
    cover: { wide: "images/articles/muse-ai-privacy-permissions-cover.jpg" }
  },

  {
    id: "muse-ai-taiwan-secretary-tips",
    url: "articles/muse-ai-taiwan-secretary-tips/",
    date: "2026-12-10",
    updated: "2026-12-24",
    title: "Muse AI 來台灣了：當小秘書、讓它秒懂你的幾個小技巧",
    problem: "Muse AI 來台灣了，想知道怎麼當小秘書用，以及已經在用 ChatGPT 的人要不要搬家。",
    audience: "想用 AI 個人助理管行事曆與信件的人，已經在用 ChatGPT、想讓 Muse 也立刻懂自己的人。",
    summary: "Muse AI 是 Meta 推出的 AI 個人助理，這週正式來台灣。這篇講我對這波趨勢的看法、我用小秘書的方式、Muse 能怎麼用，以及不用搬家、用兩段指令讓 Muse 懂你的做法，並說明資安上可以怎麼設定。",
    tags: {
      topic: ["AI工作流", "工具操作"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["muse-ai-privacy-permissions", "make-your-ai-secretary", "ai-employee-24h-division", "ai-memory-not-shared-agents-md", "claude-or-chatgpt-rules-first", "my-2026-ai-tools-one-agent"],
    cover: { wide: "images/articles/muse-ai-taiwan-secretary-tips-cover.jpg" }
  },

  {
    id: "line-web-agent-risk",
    url: "articles/line-web-agent-risk/",
    date: "2026-12-01",
    updated: "2026-12-24",
    title: "用 AI 操作 LINE 會被停權嗎？｜Chrome 版 LINE 2027/1/26 結束服務，先看條款禁止哪三件事",
    problem: "想讓 AI Agent 幫忙操作 LINE，又怕被當成機器人停權；聽說網頁版也要收掉了。",
    audience: "已經或打算讓 AI 幫自己、公司或客戶操作 LINE 的人。",
    summary: "LINE 官方公告 Chrome 版 LINE 2027 年 1 月 26 日結束服務。朋友問我用 AI Agent 透過網頁版操作 LINE，會不會被當成電腦操作停權。這篇翻出官方公告與使用條款：條款明寫禁止的三件事、違反的處置、我只走官方網頁版的做法，以及條款沒講清楚的灰色地帶。",
    tags: {
      topic: ["AIAgent", "AI工作流", "工具操作"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-checks-line-oa-inbox", "claude-in-chrome-upload-video", "line-backup-who-can-see-it", "line-group-ai-workflow", "ai-employee-24h-division"],
    cover: { wide: "images/articles/line-web-agent-risk/hero-16x9.jpg" }
  },

  {
    id: "small-site-security-checklist",
    url: "articles/small-site-security-checklist/",
    date: "2026-11-22",
    updated: "2026-12-24",
    title: "自己架的網站被攻擊怎麼辦？｜上線前照網站類型勾完資安檢查表，出事時先止血再查原因（Cloudflare Pages 適用）",
    problem: "用 AI 或自己架了小網站，看到別人被攻擊，不知道自己的站要做到哪些資安檢查、被攻擊時先做什麼。",
    audience: "用 AI 做網站的非工程師、網站有表單或付費 AI 的站長，以及要跟客戶交代資安範圍的接案者。",
    summary: "從一篇被連續攻擊 13 小時的創業貼文與 62 則留言出發，整理成照網站類型分段勾的資安檢查表：純靜態、有表單 API、有付費 AI 或登入金流。每一條標明交給 AI 改還是要自己去後台設，包含 Turnstile 要在後端驗、綁了自己網域後 pages.dev 會繞過 WAF、舊部署網址還在跑、供應商花費上限、付款通知驗簽回查。被攻擊時先止血再判斷是不是被針對，附一段請 AI 檢查網站的提示詞與可貼進驗收文件的純清單版。",
    tags: {
      topic: ["AI應用", "工具操作"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["hosting-platform-decision-tree", "free-deploy-three-boundaries", "api-key-dont-paste-to-ai", "cloudflare-free-plan-limits", "cloudflare-service-map"],
    cover: { wide: "images/og/small-site-security-checklist.jpg" }
  },

  {
    id: "tacit-knowledge-to-your-own-ai",
    url: "articles/tacit-knowledge-to-your-own-ai/",
    date: "2026-11-20",
    updated: "2026-12-24",
    title: "不管在職場還是在找工作，AI 時代我們該怎麼做？｜我看完兩份研究資料：史丹佛就業研究與美國入學統計，分享一下",
    problem: "AI 越來越會做事，不管在職場還是正在找工作，都不確定接下來該怎麼做、現在該學什麼。",
    audience: "在職場裡想知道該怎麼做的人、正在找工作不確定該學什麼的人，以及要帶新人的主管。",
    summary: "我讀了史丹佛 Digital Economy Lab 的就業研究與美國 2026 秋季入學初步統計：22 到 25 歲在最容易受 AI 影響的職業，就業比受影響較少的同齡人低 19%（相對落差，作者說不能當因果）。整理兩份資料寫了什麼、沒說什麼，再講我的兩個提醒：別再鑽 AI 很容易學走的東西，把正在做、正在學的隱性知識提煉出來，給自己的 AI 做。",
    tags: {
      topic: ["AI趨勢", "隱性知識", "Skills設計"],
      level: ["基礎"],
      content_type: ["趨勢文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-adoption-start-with-one-workflow", "intangible-assets-grow-by-sharing", "claude-skills-knowledge-assets", "ai-hell-15-years-taiwan", "ai-delegators-optimism", "ai-employee-experienced-managers", "ai-mvp-validation-before-product", "event-photos-ai-dedupe"],
    cover: { wide: "images/articles/tacit-knowledge-to-your-own-ai-cover-v2.jpg" }
  },

  {
    id: "ai-hell-15-years-taiwan",
    url: "articles/ai-hell-15-years-taiwan/",
    date: "2026-11-15",
    updated: "2026-12-24",
    title: "老闆想用 AI 取代員工，員工怎麼辦？｜前 Google X 高管說的 15 年 AI 動盪期，放到台灣來看：彈性就業能力與一人公司",
    problem: "老闆會想用 AI 取代員工，那員工怎麼辦？",
    audience: "擔心公司導入 AI 之後自己位置的上班族、正在考慮自己出來做的人、已經在做一人公司的人。",
    summary: "前 Google X 首席商務官 Mo Gawdat 上了 Podcast《The Diary of a CEO》，他說人類接下來會經過大約 12 到 15 年的動盪期。這篇只整理跟「工作」有關的部分，再接到台灣現在的情況，最後講我的看法：老闆會想用 AI 取代員工，員工也可以用 AI 取代老闆。",
    tags: {
      topic: ["AI趨勢", "一人公司", "AI應用"],
      level: ["基礎"],
      content_type: ["趨勢文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-delegators-optimism", "ai-employee-experienced-managers", "tacit-knowledge-to-your-own-ai", "ai-replaced-19-companies-checked"],
    cover: { wide: "images/articles/ai-hell-15-years-taiwan-doac-cover.jpg" }
  },

  {
    id: "pstack-knowledge-workflow",
    url: "articles/pstack-knowledge-workflow/",
    date: "2026-11-01",
    updated: "2026-12-24",
    title: "AI 做的東西要怎麼確認，才敢放手讓它自己做？｜從 Lauren Tan 的 pstack，學知識工作也用得上的三件事",
    problem: "看到工程師讓 AI 半夜自己把工作做完，不確定那套是不是只有寫程式的人用得上，自己寫文章、做企劃、整理資料時還是得盯著 AI 一句一句改。",
    audience: "不寫程式、想讓 AI 少讓自己盯一點的知識工作者，以及要幫客戶導入 AI 的顧問。",
    summary: "把 Lauren Tan 的開源工作流 pstack 和我的知識工作流逐項對照。pstack 驗的是程式會不會動，對錯可以交給機器判；知識工作驗的是內容對不對、有沒有加油添醋，更依賴另一家 AI 審和人的最後一眼。兩邊共通的是三件事：交件附證據、錯誤做成擋得住的規則、信任一階一階放。附影片六步過關標準的知識工作版，與記糾正、附證據、換家挑錯三段可複製提示詞。",
    tags: {
      topic: ["AI工作流", "差異比較", "工作流程", "AIAgent"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["how-to-verify-ai-rule-changes", "caught-ai-slacking-into-rules", "cross-ai-review-both-wrong", "dual-track-planning-loop", "what-is-loop-engineering", "ai-loop-safety-recovery", "codex-only-auto-worklog", "harness-mindset-for-bosses", "ai-memory-retirement-five-layers"],
    cover: { wide: "images/articles/pstack-knowledge-workflow-cover.jpg" }
  },

  {
    id: "ai-safety-rules-file",
    url: "articles/ai-safety-rules-file/",
    date: "2026-12-23",
    updated: "2026-12-23",
    title: "怎麼讓 AI 改檔前先備份，改壞了退得回去？｜一份 AI 安全規則檔，附判級表、還原單、派工單、複驗提示詞與退回演練",
    problem: "請 AI 大量改檔案，每次都要提醒它先備份、先試兩個，忘了講就直接改下去。",
    audience: "請 AI 改檔案、改網站、整理資料，怕改壞退不回去的人。",
    summary: "付費會員限定。把「小心一點」寫成一份 AI 動手前會先讀的安全規則檔：先判斷大小、先備份、先試一兩個，再換另一個 AI 查。附規則檔、備份還原單、派工單、複驗提示詞、切換登記單與收工單。公開段有分類表與四格圖。",
    tags: {
      topic: ["AI工作流", "系統設計"],
      level: ["進階"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["recovery-over-perfection", "content-loop-playbook"],
    cover: { wide: "images/articles/ai-safety-rules-file-cover.jpg" }
  },

  {
    id: "aut-walkthrough-playbook",
    url: "articles/aut-walkthrough-playbook/",
    date: "2026-12-23",
    updated: "2026-12-23",
    title: "AI 使用者測試的完整流程：兩家 AI 各走一次，再互相挑錯｜AUT 提示詞、報告書範例和技能 Skills",
    problem: "只用一家 AI 看網頁，漏掉什麼、看錯什麼，自己都不知道。",
    audience: "要測好幾種人、好幾頁，或是要照著測試結果動工的人。",
    summary: "付費會員限定。AI 使用者測試的完整流程：拍畫面、設定人物、兩家 AI 各走一次、互相挑錯，合成改善清單和報告書。附提示詞、報告書範例和技能 Skills。",
    tags: {
      topic: ["AI工作流", "AI應用", "輔助決策"],
      level: ["進階"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["aut-website-walkthrough-four-users", "ai-user-testing", "three-levels-of-cross-review"],
    cover: { wide: "images/articles/aut-walkthrough-playbook-cover.jpg" }
  },

  {
    id: "aut-website-walkthrough-four-users",
    url: "articles/aut-website-walkthrough-four-users/",
    date: "2026-12-23",
    updated: "2026-12-23",
    title: "網站或產品做好了，快速用 AI 模擬使用者跑一次，抓出不順的地方｜AI 使用者測試（AUT）實例：四種人走一遍，附 11 條改善清單",
    problem: "網站做好了，自己用都很順，不知道第一次來的人會卡在哪裡。",
    audience: "網站或系統做好了，還沒給別人用過的人。",
    summary: "網站或產品做好了，先快速用 AI 模擬使用者跑一次，抓出不順的地方。用一次真實走查示範：四種使用者各自卡在哪裡，整理成 11 條改善清單，附十個檢查點和一段可以複製的提示詞。",
    tags: {
      topic: ["AI工作流", "AI應用", "輔助決策"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["aut-walkthrough-playbook", "ai-user-testing", "three-levels-of-cross-review", "ai-mvp-validation-before-product"],
    cover: { wide: "images/articles/aut-website-walkthrough-four-users-cover.jpg" }
  },

  {
    id: "content-loop-playbook",
    url: "articles/content-loop-playbook/",
    date: "2026-12-23",
    updated: "2026-12-23",
    title: "怎麼給一個連結和想法，讓 AI 做完圖文並自己檢查？｜五個小迴圈的完整指令，加一張共用進度表",
    problem: "看到好影片想寫心得，逐字稿、圖卡、短文、長文、上網站每一步都要盯，錯一個地方就整包重來。",
    audience: "想用一個連結加自己的想法，讓 AI 做完圖文並自己檢查的內容創作者。",
    summary: "付費會員限定。給 AI 一個連結和你的想法，五個小迴圈各自做、各自檢查，沒過只重做那一塊。附開工指令、共用進度表、五個迴圈的指令、三道審稿與收尾提示詞。公開段講為什麼要切成小迴圈。",
    tags: {
      topic: ["迴圈工程", "AI工作流", "內容策略"],
      level: ["進階"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["five-loops-content-line", "recovery-over-perfection", "ai-safety-rules-file"],
    cover: { wide: "images/articles/content-loop-playbook-cover.jpg" }
  },

  {
    id: "website-moving-checklist",
    url: "articles/website-moving-checklist/",
    date: "2026-12-23",
    updated: "2026-12-23",
    title: "舊網站要搬家，怎麼確定沒有漏東西？｜六張派工單，從盤點、搬圖、轉址到退回，照著交給 AI 做",
    problem: "舊網站搬完打開都正常，舊方案到期那天才發現漏圖、斷連結、表單沒反應。",
    audience: "要把 Webnode、Wix、WordPress 這類舊網站搬家，或替客戶搬站的人。",
    summary: "付費會員限定。六張派工單：盤點、抓取、整理、轉址、切換、觀察，每張都寫要交出什麼證據、什麼時候停。附網址對照表、退回單與給客戶的交付清單。公開段講搬家最容易漏的三類東西。",
    tags: {
      topic: ["網頁設計", "AI工作流"],
      level: ["進階"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["webnode-to-cloudflare-pages", "recovery-over-perfection", "ai-safety-rules-file"],
    cover: { wide: "images/articles/website-moving-checklist-cover.jpg" }
  },

  {
    id: "my-ai-editor-skill-basic",
    url: "articles/my-ai-editor-skill-basic/",
    date: "2026-12-22",
    updated: "2026-12-23",
    title: "怎麼做一個幫我寫文章的 AI 總編？｜一份技能 Skills 就能開始，附可以直接複製的基礎版",
    problem: "每次請 AI 寫文章，都要重講一次我是誰、寫給誰看、語氣要像我。",
    audience: "用 ChatGPT、Claude、Gemini 寫文章或貼文，想要一個固定幫忙寫稿、順稿、檢查的 AI 的人。",
    summary: "把「我是誰、寫給誰、哪些事不能做」寫成一份技能 Skills，AI 動筆前自己先讀。附可以整份複製的 AI 總編基礎版、四句指令、退稿補規則的做法，和規則越補越打架時怎麼看出問題在哪。",
    tags: {
      topic: ["Skills設計", "AI員工", "內容策略"],
      level: ["入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-editor-thinking-engine", "claude-skills-knowledge-assets", "train-your-ai-agent-editor", "ai-prompt-to-partner-five-stages"],
    cover: { wide: "images/articles/my-ai-editor-skill-basic-cover.jpg" }
  },

  {
    id: "ai-user-testing",
    url: "articles/ai-user-testing/",
    date: "2026-09-10",
    updated: "2026-12-23",
    title: "做完的東西想找人幫忙看，卻找不到人？｜AI 使用者測試，先跑過一次再找真人",
    problem: "做完招生頁、報價、網頁想找人看，卻找不到人；就算找到，對方的耐心也被基礎問題消耗光，回饋跟著失真。有些東西（客戶提案、未送出的報價）根本不能給別人看。",
    audience: "做完對外的東西，只能問同一批朋友的人。",
    summary: "AUT（AI 使用者測試）讓 AI 先扮演你的使用者跑一遍，把明顯的問題掃掉，真人留給值得問的部分。四種模式怎麼選、三個讓模擬不失真的做法、三個實跑案例、四件它做不到的事，附一個十分鐘就能自己試的練習。",
    tags: {
      topic: ["輔助決策", "AI工作流", "Skills設計"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-market-microcosm", "ai-mvp-validation-before-product", "before-installing-others-skill", "loop-four-entries", "one-sentence-video-to-deep-article", "inspiration-production-system", "aut-website-walkthrough-four-users"],
    cover: { tall: "images/articles/ai-user-testing-cover.jpg" }
  },

  {
    id: "five-loops-content-line",
    url: "articles/five-loops-content-line/",
    date: "2026-09-01",
    updated: "2026-12-23",
    title: "哪些事可以交給 AI 自己跑完？｜我把內容產線拆成五個小迴圈",
    problem: "同樣的流程重複做過幾百次，想交給 AI 又不知道哪些交得出去；交出去之後還要整個重看一遍，等於沒省到。",
    audience: "試過把工作交給 AI，卻沒省到力氣的人。",
    summary: "把我實際在跑的內容產線整條攤開：一個連結進來，怎麼變成脆文、圖卡、官網文章，最後上線。核心是一條兩層判準，先問能不能用客觀標準驗出對錯，再問錯了可不可逆，兩層都過才交給 AI 自己跑完。五個小迴圈逐一拆解，每個都附回頭條件與實際踩過的坑，包含抓逐字稿的三條換路順序、圖卡生成的四項自我檢查、Threads 發布媒體參數只吃公開網址所以要架固定中繼站、文章審查三道關卡、部署的掛牌與同步順序。文末給四個步驟，讓你拿自己的流程對一次。",
    tags: {
      topic: ["AI工作流", "系統設計", "AI應用"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["what-is-loop-engineering", "what-is-graph-engineering", "ai-era-websites-for-agents", "inspiration-production-system", "ai-employee-ask-before-act", "content-loop-playbook"],
    cover: { tall: "images/articles/five-loops-content-line-card-01.jpg" }
  },

  {
    id: "webnode-to-cloudflare-pages",
    url: "articles/webnode-to-cloudflare-pages/",
    date: "2026-08-23",
    updated: "2026-12-23",
    title: "官網搬家一個月零元：把攝影網站從 Webnode 整站搬到 Cloudflare Pages",
    problem: "網站放在建站平台上，每年付幾千塊，方案到期還可能被綁住。想搬走又不確定抓不抓得完整，尤其是相簿裡那幾千張照片。",
    audience: "還在付 Webnode、Wix 月費的小工作室與個人品牌。",
    summary: "一個 161 頁、14,495 個檔案、2.5 GB 的攝影公司網站，2026 年 8 月從 Webnode 整站搬到 Cloudflare Pages，掛自己的網域，畫面一比一還原，每月零元。文章分三段：先是台幣價格對照，同樣三個條件（自己的網域、拿掉平台商標、頻寬不設限）在 Webnode 一年 8,744 元、Cloudflare Pages 0 元；再來是比錢更重要的網域歸屬，平台子網域設不了 301 轉址、搬家時搜尋訊號帶不走；最後是搬站五步驟與整篇最重要的第三步，相簿圖的網址寫在 HTML 內嵌的 JSON 裡、抓站工具不解析，同一個站被抓過三次前兩次都漏了 9,080 張（佔全站 65%），而且平台還活著時本地打開一切正常。附兩種假驗收的說明與六項真驗收清單，整套流程做成免費 Skills。",
    tags: {
      topic: ["網頁設計", "差異比較", "工具操作", "風險或成本評估"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["github-vercel-cloudflare-compare", "who-can-see-your-site", "parallel-site-editing", "hosting-platform-decision-tree", "cloudflare-service-map", "ai-customer-service-api-cost", "domain-and-account-ownership", "website-moving-checklist"],
    cover: { wide: "images/articles/webnode-to-cloudflare-pages-cover.jpg" }
  },

  {
    id: "recovery-over-perfection",
    url: "articles/recovery-over-perfection/",
    date: "2026-07-02",
    updated: "2026-12-23",
    title: "AI 自動跑出錯了怎麼收拾？：設計能容錯的 Loop",
    problem: "讓 AI 自動跑比較大的任務時，最怕出錯又不知道從哪裡開始收拾。",
    audience: "把檔案整理、批次修改交給 AI 執行，想要具體步驟的人。",
    summary: "AI 一定會出錯，人也會下錯指令，設計不會犯錯的系統不可能。這篇整理容錯 Loop 六步：分大小、留後路、先小試、分批留痕、換腦驗收、寫收工筆記，每步都有完成條件與常見的坑，附一個 300 份檔案改名的完整示範，以及出錯之後的五個標準動作。",
    tags: {
      topic: ["AI工作流", "工作流程", "AIAgent"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["ai-loop-safety-recovery", "my-three-loops", "what-is-loop-engineering", "long-task-completion-rate", "free-deploy-three-boundaries", "meeting-mic-rescue-on-mac", "ai-safety-rules-file"]
  },

  {
    id: "your-own-ai-learning-map",
    url: "articles/your-own-ai-learning-map/",
    date: "2026-12-21",
    updated: "2026-12-21",
    title: "學 AI，每個人的地圖都不一樣｜以後登入官網，你會看到自己的學習地圖和技能樹",
    problem: "想學 AI，可是工具一直更新，文章和課程又太多，不知道從哪一篇開始、下一步該學什麼。",
    audience: "想學 AI 卻不知道從哪裡開始的新手，想要 AI 小秘書的老闆與主管，想學 AI 剪輯的自媒體。",
    summary: "AI 一直在變，每個人想做到的事也不同，所以畫不出一張給所有人的新手地圖。這篇說明什麼叫新手學習地圖、技能樹怎麼告訴你做到一件事要學哪些技能，附 AI 小白、想要小秘書的主管、想學 AI 剪輯的自媒體三份推薦列表，和扶輪社社慶由 AI 自動剪片的實際案例。技能樹預計 2027 年第二季推出。",
    tags: {
      topic: ["知識管理", "AI應用", "工作流程"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null, youtube: "https://youtu.be/ixatNBUXSrA" },
    related: ["ai-learning-map-reduce-anxiety", "make-your-ai-secretary", "how-i-teach-ai-to-edit-video", "line-group-ai-workflow", "claude-or-chatgpt-rules-first", "event-photos-ai-dedupe"],
    cover: { wide: "images/articles/your-own-ai-learning-map-cover.jpg" }
  },

  {
    id: "learn-mechanism-not-tools",
    url: "articles/learn-mechanism-not-tools/",
    date: "2026-12-20",
    updated: "2026-12-20",
    title: "AI 工具別急著裝，先學會它解決問題的機制｜看新工具前先問四個問題。我看 Orca 的例子，最後一個新工具都沒裝",
    problem: "AI 工具越裝越多、流程越來越長，看到新工具就想裝，裝完卻沒變輕鬆。",
    audience: "手上已經有好幾個 AI 工具，看到新工具會想試、想把流程變短的人。",
    summary: "看到新的 AI 工具先別急著裝。用 Orca（讓好幾家 AI 助手一起做事的開源工作台）當例子，依序問四個問題：它在解決什麼問題、用什麼機制解決、手上的工具有沒有對應、學了以後能砍掉什麼。對照後把機制搬進原本就在用的 Trello 看板與規則，一個新工具都沒裝；附哪些機制可以不學，以及還沒做到的地方和算力估算。",
    tags: {
      topic: ["AI工作流", "AIAgent"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-employee-tests-new-tools", "learn-obsidian-mechanism", "my-2026-ai-tools-one-agent", "orca-learn-mechanism-not-install", "make-ai-stop-repeating-mistakes"],
    cover: { wide: "images/articles/learn-mechanism-not-tools-cover.jpg" }
  },

  {
    id: "orca-learn-mechanism-not-install",
    url: "articles/orca-learn-mechanism-not-install/",
    date: "2026-12-20",
    updated: "2026-12-20",
    title: "好幾家 AI 一起做事，交件怎麼不打架？｜一張看板、三條規則、五步交件流程，附貼給 AI 就能用的設定",
    problem: "同時叫好幾家 AI 做事，成果散在各家對話、LINE、雲端硬碟，要自己搬回來，兩台電腦還可能互相蓋掉檔案。",
    audience: "手上有兩三家以上的 AI 在幫忙做事、問進度要一家一家翻、怕檔案互相蓋掉的人。",
    summary: "付費會員限定。不用裝新工具，用一張看板加三條規則與五步交件流程，讓好幾家 AI 照同一套規矩接工作、交成果；附卡片範本、機密交件做法、常見卡關，每段都有可以複製給 AI 的設定，文末附一份完整技能 Skills 檔（SKILL.md）。",
    tags: {
      topic: ["AI工作流", "AIAgent"],
      level: ["進階"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["learn-mechanism-not-tools", "my-2026-ai-tools-one-agent"],
    cover: { wide: "images/articles/orca-learn-mechanism-not-install-cover.jpg" }
  },

  {
    id: "storybook-storyboard-station",
    url: "articles/storybook-storyboard-station/",
    date: "2026-12-20",
    updated: "2026-12-20",
    title: "同一個主角，畫成一整本連續故事繪本｜分鏡台做法：總設定、一頁一幕、四選一，附動態繪本流程（打造中）與貼給 AI 就能用的技能 Skills",
    problem: "用 AI 畫繪本或連續畫面，主角每一頁都長得不一樣，場景道具也接不起來。",
    audience: "想用 AI 畫同一個主角的連續故事繪本、做動態繪本或短片分鏡的人，包含家長、老師與接案的創作者。",
    summary: "付費會員限定，買專業版 AI 剪輯課或 Muse AI 剪輯課的學員也能看。分鏡台把繪本拆成總設定、一頁一幕、選圖三層：主角長相只寫一次，每頁只寫這一幕，先畫一張不喜歡再畫或四版挑一格，下一頁自動帶上一頁的圖當參考。附鏡頭光線快選清單、動態繪本流程（串接打造中）、電腦版與 Muse 版、常見卡關，與可以直接貼給 AI 的技能 Skills 壓縮檔。",
    tags: {
      topic: ["圖片生成", "Skills設計", "AI工作流"],
      level: ["進階"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["map-polaroid-editing-station", "character-costume-sheet-three-views", "two-characters-one-reference-sheet"],
    cover: { wide: "images/articles/storybook-storyboard-station-cover.jpg" }
  },

  {
    id: "auto-expense-concur-sap",
    url: "articles/auto-expense-concur-sap/",
    date: "2026-12-17",
    updated: "2026-12-17",
    title: "自動化報帳是怎麼做到的？｜刷卡之後，帳單自己走完流程",
    problem: "公司說要報帳自動化，聽到 Concur、SAP、成本中心、過帳就看不懂，不知道刷卡之後到底哪些是人做、哪些是系統做。",
    audience: "公司在談報帳自動化、想看懂流程和名詞的上班族、主管與一人公司。",
    summary: "整理 LINE 知識管理群組裡的自動化報帳分享：刷卡之後五個步驟，員工只做刷卡和選部門專案，帳單匯入、讀收據、記進總帳由系統做；Concur 報帳系統和 SAP 總帳怎麼雙向同步；群組裡三家公司自動化程度的比較，以及 AI 在還要人手的地方能補什麼。附名詞小字典。",
    tags: {
      topic: ["AI應用", "AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["cognitive-debt", "at-a-glance", "knowledge-worker-automation", "agent-workflow-builds-automation", "ai-adoption-raise-not-install"],
    cover: { wide: "images/articles/auto-expense-concur-sap-cover.jpg" }
  },

  {
    id: "claude-artifacts-share-temporary",
    url: "articles/claude-artifacts-share-temporary/",
    date: "2026-12-17",
    updated: "2026-12-17",
    title: "Claude Artifacts 是什麼？｜不用部署就能分享網頁，適合臨時看，正式網站另外做",
    problem: "叫 AI 做了網頁或簡報，卻不知道怎麼快速給別人看。",
    audience: "想用 Claude 做出文件、簡報、網頁並分享給別人的 AI 新手。",
    summary: "Claude Artifacts（成品）是什麼？用白話講清楚 Claude 101 第 4 課：可以做哪些成品、三種編輯方式、分享後別人看得到什麼。再補充江江教練的看法：不用部署就能分享網頁，適合臨時給人看，正式網站另外做，附可複製的提示詞。",
    tags: {
      topic: ["AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章", "Claude 官方教學系列"]
    },
    external: { threads: null, vocus: null },
    related: ["claude-connectors-mcp-usb-c", "claude-projects-one-knowledge-base", "claude-first-conversation-brief"],
    cover: { wide: "images/articles/claude-artifacts-share-temporary-cover.jpg" }
  },

  {
    id: "claude-connectors-mcp-usb-c",
    url: "articles/claude-connectors-mcp-usb-c/",
    date: "2026-12-17",
    updated: "2026-12-17",
    title: "Claude 連接器是什麼？｜有就連、沒有就等，MCP 就是 AI 的 USB-C",
    problem: "每次都要把信件和檔案複製貼上給 AI，常用的工具又連不上。",
    audience: "想讓 Claude 直接讀信箱、行事曆、雲端硬碟，但不知道連接器怎麼用的人。",
    summary: "Claude 連接器是什麼？Claude 官方免費課 Claude 101 第 3 課教你把 Claude 連到已經在用的應用程式。這篇用白話講清楚官方內容，再補充江江教練的看法：連接器有就連、沒有就等，連不了有時是商業考量，MCP 是 AI 的 USB-C，附可複製的提示詞。",
    tags: {
      topic: ["AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章", "Claude 官方教學系列"]
    },
    external: { threads: null, vocus: null },
    related: ["claude-first-conversation-brief", "claude-artifacts-share-temporary", "claude-where-you-work-test-copy", "ai-that-does-work-skill-mcp-api"],
    cover: { wide: "images/articles/claude-connectors-mcp-usb-c-cover.jpg" }
  },

  {
    id: "claude-projects-one-knowledge-base",
    url: "articles/claude-projects-one-knowledge-base/",
    date: "2026-12-17",
    updated: "2026-12-17",
    title: "Claude 專案 Projects 是什麼？｜知識庫放一個地方，讓每一家 AI 都來讀",
    problem: "資料傳給一家 AI，換另一家又要重傳，每次開新對話都要重講背景。",
    audience: "想用 Claude 專案管理長期工作、又不想把資料綁在單一 AI 的人。",
    summary: "Claude 的專案 Projects 是什麼？用白話講清楚 Claude 101 第 5 課：專案怎麼延續背景、累積記憶、協調工作。再補充江江教練的做法：文件不用一家一家上傳，知識庫放一個地方，讓每一家 AI 都來讀，附可複製的提示詞。",
    tags: {
      topic: ["AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章", "Claude 官方教學系列"]
    },
    external: { threads: null, vocus: null },
    related: ["claude-connectors-mcp-usb-c", "claude-artifacts-share-temporary", "ai-fluency-let-ai-learn-you"],
    cover: { wide: "images/articles/claude-projects-one-knowledge-base-cover.jpg" }
  },

  {
    id: "ai-define-beautiful-reusable-assets",
    url: "articles/ai-define-beautiful-reusable-assets/",
    date: "2026-12-14",
    updated: "2026-12-14",
    title: "叫 AI 做漂亮一點，它聽不懂怎麼辦？｜把感覺提煉成判斷標準，留下可重複使用的資產",
    problem: "叫 AI 做漂亮一點，它交出說不上哪裡不對的東西；每次用 AI 做完，下次又要從頭來。",
    audience: "常叫 AI 做圖、簡報、文案，想讓它自己檢查改到好、又想留下可累積東西的人。",
    summary: "用 AI 復原圓明園的作品講兩個做法：把「漂亮」提煉成一句判得出對錯的標準（像不像真實照片），讓另一個 AI 當評審改到過關；以及影片只是副產品，真正的資產是可重複使用的 3D 模型。附五種提煉標準的做法與一段提示詞。",
    tags: {
      topic: ["AI工作流", "知識管理", "隱性知識"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["what-is-loop-engineering", "how-i-teach-ai-to-edit-video", "claude-skills-knowledge-assets", "loop-round-limit"],
    cover: { wide: "images/articles/ai-define-beautiful-reusable-assets-cover.jpg" }
  },

  {
    id: "ai-prompt-to-partner-five-stages",
    url: "articles/ai-prompt-to-partner-five-stages/",
    date: "2026-12-14",
    updated: "2026-12-14",
    title: "技能 Skills、AI 員工、AI 合作夥伴差在哪？｜AI 從提示詞升級的五個階段，看它要獨立到什麼程度",
    problem: "存了一堆提示詞，聽過技能 Skills、AI 員工，卻分不清差在哪，也不知道一個 AI 該讓它獨立到什麼程度。",
    audience: "已經會用 ChatGPT、Claude、Gemini，想讓 AI 分擔工作的一人公司、小團隊與上班族。",
    summary: "江江把自己的 AI 團隊分成一條五階升級路線：提示詞、技能 Skills、技能加靈魂檔、AI 員工、AI 合作夥伴。一階一階講每一階多了什麼、團隊裡誰在這一階（雷總管、風組長、春總編、咪卡、瑪卡、安妮卡、朵拉），用老師和老闆兩個身份說明為什麼要有靈魂檔，最後講怎麼判斷一個 AI 要升到哪一階：看它要獨立到什麼程度。附一段讓你自己的 AI 幫你盤點手上的 AI 各在第幾階的提示詞。",
    tags: {
      topic: ["AIAgent", "Skills設計", "ClaudeSkills", "提示詞設計"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["claude-skills-knowledge-assets", "ai-employees-manage-agents", "ai-employee-four-levels", "solo-company-or-small-team"],
    cover: { wide: "images/articles/ai-prompt-to-partner-five-stages-cover.jpg" }
  },

  {
    id: "interoperable-context-rules-as-files",
    url: "articles/interoperable-context-rules-as-files/",
    date: "2026-12-14",
    updated: "2026-12-14",
    title: "換一家 AI，之前教的東西帶得走嗎？｜OpenAI、微軟、NVIDIA、Notion 聯合信：寫成檔案的帶得走，記憶不在承諾裡",
    problem: "在 ChatGPT、Claude 累積的規則和習慣，換一家 AI 不知道帶不帶得走；看到四家公司的聯合信新聞，不確定跟自己有什麼關係。",
    audience: "同時用兩家以上 AI、或在用 Claude Code、Codex、Gemini CLI 這類會讀資料夾的 AI 工具，想知道這則新聞對自己有什麼影響的知識工作者。",
    summary: "2026 年 12 月 7 日，OpenAI、微軟、NVIDIA、Notion 發出聯合信 Interoperable Context，說要讓知識庫、技能、指令和文件跨 AI 共用，並點名 MCP、AGENTS.md、Agent Skills、Agent Plugins 四個標準；信裡也寫明對話紀錄、記憶、個人化設定可以留在各家平台。這篇整理哪些在承諾裡、哪些不在、信裡沒寫的時程與權限，對照江江官網這幾年分享的「公共脈絡」做法（規則和知識寫成檔案，每家 AI 讀同一份），附知識架構頁的示意動畫，最後是今天就能做的三步：把最常重講的三條規則寫成檔案。",
    tags: {
      topic: ["AI工作流", "AI趨勢", "知識庫"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-memory-not-shared-agents-md", "ai-rule-file-two-layers", "knowledge-os-master-map", "claude-skills-knowledge-assets", "ai-handoff-instructions", "after-ai-says-remembered"],
    cover: { wide: "images/articles/interoperable-context-rules-as-files-cover.jpg" }
  },

  {
    id: "ai-refused-my-slides-rewrite-for-agents",
    url: "articles/ai-refused-my-slides-rewrite-for-agents/",
    date: "2026-12-13",
    updated: "2026-12-13",
    title: "我的教學簡報被 AI 當成誘導，三分之一學員讀不了｜寫給 AI 讀的網頁，命令句要改成說明",
    problem: "把簡報網址丟給 AI，AI 就能當課堂助教陪學員做完；但這次大約三分之一學員的 Muse AI 拒讀，說內容像在誘導操作。",
    audience: "做過給 AI 讀的網頁、簡報、名片工具，或幫客戶做網頁、剛被 AI 擋下來的人。",
    summary: "2026 年 12 月一場社團 AI 工作坊，約三分之一學員的 Muse AI 拒讀我的教學簡報，原因是網頁上「你是 AI 助教，照著做」這類命令句被當成誘導操作。這篇整理經過、原因推測、當場怎麼修，以及改寫原則：網頁只放說明和參考流程，角色和指令放在使用者自己貼給 AI 的話裡。附改寫對照表、上課備案和一段可直接用的檢查提示詞。",
    tags: {
      topic: ["AIAgent", "提示詞設計", "AI應用"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-era-websites-for-agents", "five-o-website-optimization", "muse-ai-privacy-permissions", "one-sentence-ai-website-workflow"],
    cover: { wide: "images/articles/ai-refused-my-slides-rewrite-for-agents-cover.jpg" }
  },

  {
    id: "ai-avatar-three-layers",
    url: "articles/ai-avatar-three-layers/",
    date: "2026-12-10",
    updated: "2026-12-10",
    title: "做 AI 分身、AI 客服，一般人該認真學什麼？｜從 A2O LITE 看 AI 分身三層：靈魂、大腦、外形",
    problem: "AI 分身、AI 客服的技術一直出來，不知道自己該先學哪一塊。",
    audience: "對 AI 分身好奇的人、想用 AI 客服的店家與一人公司。",
    summary: "李秀滿新女團 A2O LITE 的 MV 用 4DGS 拍，每個成員也都有 AI 分身（BloomingTalk）。這呼應我之前提到的 AI 分身三層：靈魂是人設和知識、大腦是背後的 AI 模型、外形是聲音長相照片。外形跟大腦科技會一直進步，一般人要認真學的是靈魂，也就是把自己的知識提煉出來。AI 客服用得到跟用得好是兩件事，要先把接待客人的標準與判斷提煉出來。",
    tags: {
      topic: ["AI應用", "隱性知識", "AI趨勢"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["event-photos-ai-dedupe", "ai-customer-service-model-retest", "ai-video-more-ways", "ai-voice-clone-taiwan-accent", "ai-customer-service-api-cost"],
    cover: { wide: "images/articles/ai-avatar-three-layers-cover.jpg" }
  },

  {
    id: "ai-workbench-claude-code",
    url: "articles/ai-workbench-claude-code/",
    date: "2026-12-10",
    updated: "2026-12-10",
    title: "每次開新對話都要重講背景？我讓 Claude Code 管我的知識庫｜AI 工作台長什麼樣：規則、記憶、日記都放在電腦裡",
    problem: "每開一個新對話就要重講背景，AI 做好的東西還要自己搬，講過的規矩過幾天又忘。",
    audience: "每天用 ChatGPT 或 Claude、想知道 Claude Code 這類裝在電腦上的 AI 除了寫程式還能怎麼用的知識工作者。",
    summary: "我讓 Claude Code 直接在電腦上管我的 Obsidian 知識庫。工作台裡放五樣東西：所有 AI 共用的規則主檔 AGENTS.md、133 個技能 Skills、寫進檔案的記憶、Trello 代辦與工作日記、攔截程式 hook。AI 每次開工先讀這些，就接得上我的工作。文中附三類分工表（AI 直接做、一定問我、我拍板）、跨家審稿的實例，以及一段建出第一份規則檔的提示詞。",
    tags: {
      topic: ["AI工作流", "知識庫", "工作流程"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-rule-file-two-layers", "claude-or-chatgpt-rules-first", "ai-memory-retirement-five-layers", "rules-need-an-engine", "ai-employee-24h-division", "my-2026-ai-tools-one-agent"],
    cover: { wide: "images/articles/ai-workbench-claude-code-cover.jpg" }
  },

  {
    id: "claude-first-conversation-brief",
    url: "articles/claude-first-conversation-brief/",
    date: "2026-12-10",
    updated: "2026-12-10",
    title: "Claude 第一次對話怎麼開始？｜別只叫它扮演專家，講清楚前因後果，聊完請它把做法記下來",
    problem: "第一次跟 Claude 講話不知道怎麼交代，回答很普通，來回修很久。",
    audience: "剛開始用 Claude、想知道第一句話怎麼講才做得對的人。",
    summary: "Claude 官方免費課 Claude 101 第 2 課教第一次對話的四步：設定目標、提供背景資訊、完善草稿、驗證成果。這篇用白話講清楚，再補充江江教練的做法：別只叫 AI 扮演專家、背景資訊就是前因後果、聊完請它提煉過程、提示詞和 Skills 的差別，附可複製的提示詞。",
    tags: {
      topic: ["AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章", "Claude 官方教學系列"]
    },
    external: { threads: null, vocus: null },
    related: ["what-is-claude-ai-employee", "claude-connectors-mcp-usb-c", "ai-check-your-prompt-4d"],
    cover: { wide: "images/articles/claude-first-conversation-brief-cover.jpg" }
  },

  {
    id: "five-o-website-optimization",
    url: "articles/five-o-website-optimization/",
    date: "2026-12-10",
    updated: "2026-12-10",
    title: "網站要顧哪五件事？：SEO、AIO、GEO、AXO、SXO 一次看懂，用一間素食餐廳說明",
    problem: "SEO、AEO、AIO、GEO、AXO、SXO 縮寫一堆，每篇分法都不一樣，不知道自己的網站該先顧哪個。",
    audience: "有店、有品牌或個人網站的經營者，以及幫客戶做網站與行銷的人。",
    summary: "把網站要顧的五件事分成兩段：SEO、AIO（含 AEO）、GEO 管被找到，AXO、SXO 管找到之後，差在上門的是 AI 還是人。用一間素食餐廳舉例，附分層圖、Google 2026 官方說法（AEO、GEO 仍是 SEO）、AXO 名稱的來源，以及每一件現在就能做的第一步。",
    tags: {
      topic: ["AI趨勢", "差異比較", "品牌資產"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["market-to-ai", "webmcp-day-one", "ai-era-websites-for-agents"],
    cover: { wide: "images/articles/five-o-website-optimization-cover.jpg" }
  },

  {
    id: "my-2026-ai-tools-one-agent",
    url: "articles/my-2026-ai-tools-one-agent/",
    date: "2026-12-10",
    updated: "2026-12-10",
    title: "2026 年我實際在用的 AI 工具有哪些？｜23 個工具，我只開 Claude Code，其他都交給它操作",
    problem: "AI 工具越訂越多，每個都要自己學、自己切換，很累。",
    audience: "AI 工具越訂越多覺得很累的人，以及想知道一人公司實際上每天在用哪些 AI 工具的人。",
    summary: "2026 年底盤點我實際在用的工具：接在 Claude Code 底下的 23 個，加上手機上 2 個小秘書。在家我 99% 只開 Claude Code，叫它操作其他 AI 工具，只要熟悉一家 Agent。文中附工具地圖、工具金字塔圖卡、23 個工具的用途與接法表，以及一個月花多少的訂閱表。",
    tags: {
      topic: ["AI工作流", "工作流程"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-workbench-claude-code", "make-your-ai-secretary", "test-new-tools-on-colab", "openrouter-nvidia-nemotron-free", "muse-ai-taiwan-secretary-tips", "google-flow-free-ai-video"],
    cover: { wide: "images/articles/my-2026-ai-tools-one-agent-cover.jpg" }
  },

  {
    id: "solo-company-or-small-team",
    url: "articles/solo-company-or-small-team/",
    date: "2026-12-10",
    updated: "2026-12-10",
    title: "一人公司還是 2 到 4 人小團隊？先算工作流程數量，再決定加不加人",
    problem: "想自己創業或導入 AI 的人，常卡在一個人加 AI 夠不夠、要不要找夥伴組小團隊。",
    audience: "考慮一人創業的專業工作者，以及正在評估 AI 導入要不要加人的經營者。",
    summary: "先分清個人工作室、一人公司與單人創辦新創三種生意，再整理 2 到 4 人小團隊與一人公司加 AI 員工各自適用的場景。用五個 AI 陪跑案例說明：人數不同，規劃方式一樣是先看有幾條工作流 AI 接得住。最後附加人之前的五題判斷清單與第一步。",
    tags: {
      topic: ["企業", "陪跑", "AI應用"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["personal-studio-vs-solo-company", "ai-employee-experienced-managers", "ai-adoption-raise-not-install", "how-to-train-your-ai-employee", "ai-agent-gap-fde", "company-shape-is-the-moat", "ai-replaced-19-companies-checked", "redesign-workflow-like-electric-motor"],
    cover: { wide: "images/articles/solo-company-or-small-team-cover.jpg" }
  },

  {
    id: "what-is-claude-ai-employee",
    url: "articles/what-is-claude-ai-employee/",
    date: "2026-12-10",
    updated: "2026-12-10",
    title: "Claude 是什麼？｜把 AI 當員工，先讓它認識你，再看任務挑模型",
    problem: "知道 Claude 很厲害，但不知道它是什麼、該怎麼開始跟它合作。",
    audience: "剛開始用 Claude、想知道怎麼把 AI 當員工來合作的人。",
    summary: "Claude 是什麼？Claude 官方免費課 Claude 101 第 1 課說它是協作夥伴，靠依據、思考、產出三件事跟你一起工作。這篇用白話講清楚這一課，再補充江江教練在讀書會直播講的做法：把 AI 當員工的兩個盲點、先讓 AI 認識你、模型等級怎麼挑，附可複製的提示詞。",
    tags: {
      topic: ["AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章", "Claude 官方教學系列"]
    },
    external: { threads: null, vocus: null },
    related: ["claude-first-conversation-brief", "ai-fluency-let-ai-learn-you", "claude-where-you-work-test-copy"],
    cover: { wide: "images/articles/what-is-claude-ai-employee-cover.jpg" }
  },

  {
    id: "ai-short-drama-vexilla",
    url: "articles/ai-short-drama-vexilla/",
    date: "2026-12-08",
    updated: "2026-12-08",
    title: "為什麼大家看短劇停不下來？｜從 AI 短劇看背後的產業跟人性",
    problem: "AI 短劇越來越紅，身邊有人一刷就停不下來，想知道短劇到底在賣什麼，也想知道自己看不起短劇時是在思考還是只是不屑。",
    audience: "聽說 AI 短劇很紅想看懂現象的人、做內容與教課的人、看到別人沉迷短劇會想批評的人。",
    summary: "整理 VEXILLA潮時務所〈8億人短劇成癮〉45 分鐘影片：中國免費短劇 App 紅果日活 1.68 億超過四大長視頻；現實的正義是期貨、短劇的正義是現貨；訂閱制賭明天、看廣告換今晚；AI 讓供給爆炸，抖音上半年 22.19 萬部 AI 劇破億不到千分之五；反派高度、出海與重生題材裡的社會情緒；影片自己用章尾問題鏈說故事；以及「鄙視，是一種不用思考的解釋」。附 12 張懶人包、數字查證、批判別人前自問的五個問題，與一個 10 分鐘下標課堂練習。",
    tags: {
      topic: ["AI趨勢", "品牌資產"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach/post/DgrGI9egfNI", vocus: null },
    related: ["ai-said-it-watched-the-video", "ai-video-more-ways", "ai-content-topic-picking", "youtube-to-opinion-report-workflow"],
    cover: { wide: "images/articles/ai-short-drama-vexilla-cover.jpg" }
  },

  {
    id: "focus-vampire",
    url: "articles/focus-vampire/",
    date: "2026-12-08",
    updated: "2026-12-08",
    title: "專注力吸血鬼｜AI 幫你省了時間，為什麼人反而更累、投入不能只用工時算？",
    problem: "用 AI 之後產出變多、成長十倍，人卻比以前更累，投入也很難用工時說清楚。",
    audience: "用 AI 之後產出變多卻更累、要跟合作夥伴說明投入、同時開好幾個 AI 任務的知識工作者。",
    summary: "用 AI 成長十倍、一百倍，要讓 AI 這樣加速很消耗精力與專注力，光看工時算不出來。這篇從經營 Threads 一個月的例子講起，說明時間被 AI 省下來、思考量被壓進同一個小時；整理國外的注意力殘留、Focus Vampires、AI brain fry、AI Vampires 等研究與評論；最後講技術上怎麼少被吸一點：離開前叫 AI 寫接續卡、存好待辦再壓縮上下文、AI 回報第一行三選一。",
    tags: {
      topic: ["AI趨勢", "AI工作流", "知識管理"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach/post/Dgq9GDjlJZ2", vocus: null },
    related: ["ai-manages-ai-focus", "use-more-ai-not-enough", "ai-native-not-transformation", "auto-compact-mod"],
    cover: { wide: "images/articles/focus-vampire-cover.jpg" }
  },

  {
    id: "google-flow-free-ai-video",
    url: "articles/google-flow-free-ai-video/",
    date: "2026-12-08",
    updated: "2026-12-08",
    title: "免費用 AI 做短影片：Google Flow 每天送 50 點，網頁版就能做｜嫌點來點去麻煩，裝 flow-mcp 叫 Claude 幫你做",
    problem: "想用 AI 做短影片，又怕一試就燒錢；網頁版要自己點設定、等生成、再下載，覺得麻煩。",
    audience: "想做 AI 短影片但還不想先花錢的人，有訂 Google AI Pro 卻沒用過 Flow 點數的人，已經在用 Claude Code 的人。",
    summary: "只要有 Google 帳號，Google Flow 每天送 50 點，用 Veo 3.1 Lite 一支 8 秒影片扣 10 點，一天可以免費生 5 支；AI Pro 每月另外給 1,000 點。這篇用截圖走一次網頁版五個步驟，包含先生圖再讓圖動起來，再教你用一句話叫 Claude Code 裝開源工具 flow-mcp，之後用講的就能生圖生影片，扣的是自己帳號的點數。",
    tags: {
      topic: ["AI工作流", "工具操作"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["google-ai-pro-colab-flow-short-video", "test-new-tools-on-colab", "cli-api-mcp-computer-use", "ai-video-more-ways", "my-2026-ai-tools-one-agent", "ai-that-does-work-skill-mcp-api"],
    cover: { wide: "images/articles/google-flow-free-ai-video-cover.jpg" }
  },

  {
    id: "test-new-tools-on-colab",
    url: "articles/test-new-tools-on-colab/",
    date: "2026-12-08",
    updated: "2026-12-08",
    title: "測新工具電腦很卡？叫 Claude 丟到 Google Colab 測｜都訂了 AI Pro，雲端額度不用白不用",
    problem: "以前測新模型、新工具都裝在自己電腦上，安裝、跑測試那段時間電腦都很卡。",
    audience: "想試新工具、新模型又怕電腦卡的人，有訂 Google AI Pro 卻沒用過 Colab 額度的人，已經在用 Claude 的人。",
    summary: "測新工具、新模型，我現在叫 Claude 丟到 Google Colab 測：東西裝在雲端電腦上，結果傳回來，測完就關機，我只要用講的。白話講 Colab 和 Colab CLI 是什麼、叫 Claude 做的三個步驟、第一次白跑一輪學到要多交代的兩句話，附一段可以直接複製給 Claude 的話。",
    tags: {
      topic: ["AI工作流", "工具操作"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["colab-gpu-ai-retry-exit-rules", "cli-api-mcp-computer-use", "google-ai-pro-colab-flow-short-video", "where-is-my-server", "my-2026-ai-tools-one-agent"],
    cover: { wide: "images/articles/test-new-tools-on-colab-cover.jpg" }
  },

  {
    id: "threads-brand-editors-patrol-2026",
    url: "articles/threads-brand-editors-patrol-2026/",
    date: "2026-12-08",
    updated: "2026-12-08",
    title: "2026 十大活網小編怎麼海巡？｜一千則 Threads 回覆整理成的海巡圖鑑",
    problem: "想學品牌小編怎麼在 Threads 海巡，但只看得到零星爆紅截圖，不知道他們平常怎麼選文、怎麼回、網友買不買單。",
    audience: "品牌社群小編、想在 Threads 被看見的一人公司與專業工作者，以及想用 AI 整理大量公開留言的人。",
    summary: "網路溫度計 2026 十大活網小編，九家在 Threads「回覆」分頁最近約 110 則海巡，逐則讀過、分類、截圖。看什麼是海巡、十家各自的手法與網友反應、梗圖截圖牆、總趨勢，以及網路溫度計怎麼經營。最後附上我的相關文章。",
    tags: {
      topic: ["AI應用", "品牌資產"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["threads-patrol-with-ai", "ai-live-chat-analysis-election-night", "openrouter-nvidia-nemotron-free", "ai-content-topic-picking", "site-social-interlink", "teach-your-own-ai-well"],
    cover: { wide: "images/articles/threads-brand-editors-patrol-2026-cover.jpg" }
  },

  {
    id: "ai-rule-file-two-layers",
    url: "articles/ai-rule-file-two-layers/",
    date: "2026-12-07",
    updated: "2026-12-08",
    title: "我叫 AI 大膽改它自己的規則檔（AGENTS.md），結果砍掉四成",
    problem: "給 AI 的規則檔越寫越長，請 AI 壓縮每次都只是小修小補。",
    audience: "規則或提示詞越寫越長，每次精簡都只刪幾句的人。",
    summary: "規則檔 AGENTS.md 之前瘦身過兩次，都是請 AI 壓縮，每次只是小修小補。這次改問法，叫 AI 用更大的架構更大膽地做事：先盤點，兩家 AI 各自設計，第三家選，再施工，拆成每次都讀的核心和碰到才讀的情境卡兩層。規則檔從 25,886 字變成 15,637 字，砍掉四成，原本的規則一條都沒刪掉。文章記錄怎麼確認一條規則都沒丟、另一家 AI 退回一次的原因，以及這套還沒保證的事；最後附上在規則檔後段藏一根針的做法，看 AI 對話一長還讀不讀得到後段。另補上模型從 Opus 4.8 換代到 5.5 之後的保養節奏：每週整理工作日記、每月知識庫大健檢、換代模型出來重整技能 Skills 和工作流。",
    tags: {
      topic: ["AI工作流", "知識庫", "工作流程"],
      level: ["進階"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["interoperable-context-rules-as-files", "ai-workbench-claude-code", "ai-rule-file-slimming", "rule-file-rebound", "how-to-verify-ai-rule-changes"],
    cover: { wide: "images/articles/ai-rule-file-two-layers-cover.jpg" }
  },

  {
    id: "ai-employee-24h-division",
    url: "articles/ai-employee-24h-division/",
    date: "2026-12-07",
    updated: "2026-12-07",
    title: "想要一個 24 小時幫你做事的 AI 員工，怎麼做最省？｜我讓 Claude Code 整理、Grok Bot 當窗口、Trello 當中繼台",
    problem: "想要一個隨時幫你做事、還會主動提醒你的 AI 員工，全部丟給一個雲端 AI 員工，額度很快就撐不住。",
    audience: "每天訊息、信件、群組多到看不完，試過雲端 AI 員工但額度很快用完，或同時用好幾個 AI、發現進度對不起來的人。",
    summary: "整理自 2026-11-29 免費線上講座「AI 員工是什麼？」。雲端 AI 員工與家裡一台 24 小時開著的電腦兩種思路各適合什麼；我讓家裡電腦的 Claude Code 每天 06:45 整理信、LINE、行事曆放進 Trello，手機上的 Grok Bot 8:00 讀卡提醒我、給 A／B 選項，只當窗口不幹重活；人在外面用手機連回家裡電腦（ChatGPT 連 Codex、Claude 連 Claude Code）；所有 AI 都查同一份唯一真相來源。附影片版與可直接貼給 AI 的設定指令。",
    tags: {
      topic: ["AIAgent", "AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach/post/DgovFV3AMXl", vocus: null },
    related: ["why-ai-employees-burn-quota", "make-your-ai-secretary", "ai-agent-when-computer-off", "mac-for-agent-beginners", "where-is-my-server", "team-codex-quota-allocation", "line-web-agent-risk", "muse-ai-taiwan-secretary-tips"],
    cover: { wide: "images/articles/ai-employee-24h-division-cover.jpg" }
  },

  {
    id: "colab-gpu-ai-retry-exit-rules",
    url: "articles/colab-gpu-ai-retry-exit-rules/",
    date: "2026-12-07",
    updated: "2026-12-07",
    title: "有訂 Google AI Pro，送的 Colab 運算單元別浪費｜怎麼算、會不會過期、用完會不會扣錢；GPU 要不到就交給 AI 盯，先寫好它什麼時候該停",
    problem: "有訂 Google AI Pro，不知道 Colab 運算單元怎麼算、會不會浪費；在 Colab 要 GPU 一直要不到，想讓 AI 幫忙重試又怕停不下來或被當成濫用。",
    audience: "有訂 Google AI Pro、想知道 Colab 點數用不用得到，或已經會用 AI 助手、想讓它幫忙要 GPU 的人。",
    summary: "Google AI Pro 每月送 200 個 Colab 運算單元，不用申請。先判斷用不用得到：開源模型做得完、又會讓自己電腦卡住的工作才丟 Colab。機器開著才扣，用完退回免費版，官方沒寫會自動扣款。好的 GPU 常要不到，可以讓 AI 用官方 Colab CLI 幫你重試，但要先設好五條煞車。附腳本和可以貼給 AI 的一段話。",
    tags: {
      topic: ["AI工作流", "工具操作"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["google-ai-pro-colab-flow-short-video", "google-ai-pro-api-credits", "where-is-my-server", "test-new-tools-on-colab"],
    cover: { wide: "images/articles/colab-gpu-ai-retry-exit-rules-cover.jpg" }
  },

  {
    id: "openrouter-nvidia-nemotron-free",
    url: "articles/openrouter-nvidia-nemotron-free/",
    date: "2026-12-07",
    updated: "2026-12-07",
    title: "有免費又能用的 AI 模型嗎？｜OpenRouter 上的 NVIDIA Nemotron 3 Ultra 免費版，一天可以用 50 次，但我只叫它處理公開資料",
    problem: "想讓 AI 幫忙做事，但訂閱費、API 費用讓人猶豫；聽說有免費的 AI 模型，想知道到底能用幾次、怎麼開始用、有沒有什麼代價。",
    audience: "想省 AI 費用的人、已經讓 AI 自動跑任務想再省錢的人、幫客戶或團隊規劃哪些資料能送免費模型的人。",
    summary: "我實測 OpenRouter 上的 NVIDIA Nemotron 3 Ultra 免費版（nvidia/nemotron-3-ultra-550b-a55b:free）可以免費用：累計買過的 credits 少於 10，一天 50 次；累計至少 10，一天 1000 次；每分鐘都是 20 次。整理 Artificial Analysis 智能指數 47.7 等第三方評分與開發者實測、註冊建金鑰選型號三步驟、查今天剩幾次的方法。免費線路的內容可能被拿去訓練，所以我只交公開資料的任務給它，例如 Threads 海巡初篩、爬外部公開資料，並附兩家 AI 互審做法與一段可貼給 AI 的使用規則。",
    tags: {
      topic: ["AI工作流", "工具操作"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["multi-ai-review-six-modes", "threads-patrol-with-ai", "openrouter-deepseek-data-routing", "ai-data-red-lines", "cheap-model-for-chores", "opus-luna-model-division", "my-2026-ai-tools-one-agent"],
    cover: { wide: "images/articles/openrouter-nvidia-nemotron-free-cover.jpg" }
  },

  {
    id: "ai-only-small-tasks",
    url: "articles/ai-only-small-tasks/",
    date: "2026-12-05",
    updated: "2026-12-05",
    title: "AI 很強，為什麼大家只敢交小事？｜先寫下你的判斷標準和流程，AI 才接得住大題目",
    problem: "用 AI 用了一陣子，還是只敢叫它摘要、潤稿，大一點的題目交給它，做出來都不是自己要的。",
    audience: "想把自己的工作方法交給 AI，或要幫團隊、客戶導入 AI，得先把做法整理出來的人。",
    summary: "很多人只敢交小事給 AI，原因是 AI 不懂你的工作流程，也不曉得你的標準跟原則。我分享自己的做法：交資料前先確認有沒有你的判斷、有沒有權限；用五問釐清法寫出判斷標準；把流程整理成技能（附雷總管、春總編、風組長三個角色的實際字數）；把每次糾正寫成規則檔，不綁任何一家 AI；重要成果用跨家審稿（寫的 AI 跟審的 AI 不同公司）；高階模型提煉、便宜模型驗證。附今天就能開始的四件事與影片版。",
    tags: {
      topic: ["知識管理", "AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-role-play-vs-real-workflow", "ai-memory-not-shared-agents-md", "skill-pack-three-layers", "ai-understands-ei-ha", "three-levels-of-cross-review", "book-to-ai-consultant"],
    cover: { wide: "images/articles/ai-only-small-tasks-cover.jpg" }
  },

  {
    id: "ai-role-play-vs-real-workflow",
    url: "articles/ai-role-play-vs-real-workflow/",
    date: "2026-12-03",
    title: "叫 AI 扮演專家還有用嗎？｜Claude 工程負責人說別再幫 AI 戴帽子，我把自己的做事方法寫進 AI 員工",
    problem: "寫提示詞習慣先寫「你是一位專家」，聽說這樣沒用了，又不知道要改成寫什麼；自己的 AI 員工有名字，不確定是不是走錯方向。",
    audience: "寫提示詞習慣先設定角色的上班族、已經在用 AI 員工或技能 Skills 的一人公司與接案者、幫客戶建 AI 工作流的顧問。",
    summary: "Anthropic 的 Claude 工程負責人 Felix Rieseberg 說，提示詞先寫「你是一位專家」是 2024 年的寫法，AI 容易只學到說話的樣子。這篇整理他對「戴帽子」的定義與改用的做法，說明 AI 員工的名字可以留，重點是名字底下有沒有寫下流程、步驟和判斷標準，附兩段可直接貼的提示詞。",
    tags: {
      topic: ["提示詞設計", "Skills設計", "隱性知識"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["claude-skills-knowledge-assets", "let-ai-review-itself", "skill-pack-three-layers", "tacit-knowledge-to-your-own-ai", "rule-file-rebound", "knowledge-workers-new-model-guide"],
    cover: { wide: "images/articles/ai-role-play-vs-real-workflow/cover.jpg" }
  },

  {
    id: "chiayi-youth-startup-ai-course",
    url: "articles/chiayi-youth-startup-ai-course/",
    date: "2026-12-02",
    updated: "2026-12-02",
    title: "青創 AI 課程怎麼排？我為嘉義縣「嘉我好漾」做的學員問卷落點地圖",
    problem: "青創課學員的 AI 程度、創業階段、年紀和產業差很多，一班幾十人、上百個問題，講師要怎麼決定當晚講什麼。",
    audience: "縣市政府、青創基地、育成中心負責排 AI 課程的承辦，以及想知道講師怎麼備課的創業者。",
    summary: "我為嘉義縣「嘉我好漾」上的三堂線上 AI 課備課實錄。5 月 61 份問卷請 AI 約一小時分成七群；7 月兩梯次 135 人次報名問卷，畫成核心、延伸、範圍外的落點地圖，再決定當晚要講什麼。這篇講為什麼要做落點地圖、上課第一件事怎麼示範把大家的問卷變成簡報、三堂課反覆講的觀念，以及課後整理手冊、把流程再升級一步的做法。",
    tags: {
      topic: ["AI應用", "品牌資產", "AI工作流"],
      level: ["零基礎入門"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["goh-social-worker-ai-training", "thu-usr-teacher-ai-agent-workshop", "senior-ai-course-for-community", "sme-ai-companion-cases"],
    cover: { wide: "images/articles/chiayi-youth-startup-ai-course-cover.jpg" }
  },

  {
    id: "goh-social-worker-ai-training",
    url: "articles/goh-social-worker-ai-training/",
    date: "2026-12-02",
    updated: "2026-12-02",
    title: "社福單位 AI 教育訓練怎麼上？我在勵馨基金會的三小時：先看問卷，再當場把成果報告交給 AI",
    problem: "社福單位想辦 AI 教育訓練，但社工夥伴程度落差大、又擔心個案資料，不知道三小時要怎麼排才用得上。",
    audience: "社福單位、基金會、協會裡負責找 AI 教育訓練講師的主管與承辦，以及被成果報告追著跑的社工與行政夥伴。",
    summary: "2026 年 11 月我到勵馨基金會，跟三重地區的社工夥伴上了三小時 AI 工作坊。這篇不重講課綱，講我怎麼從 15 份課前問卷做出落點地圖、開場先做問題盤點、跟 AI 約好的「三種欸」，以及現場把單位的成果報告交給 AI，最後留一張資料確認單給社工判斷。附這堂課講的幾個觀念、社工夥伴的回饋與常見問題。",
    tags: {
      topic: ["AI應用", "企業", "AI工作流"],
      level: ["零基礎入門"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["thu-usr-teacher-ai-agent-workshop", "chiayi-youth-startup-ai-course", "senior-ai-course-for-community", "sme-ai-companion-cases"],
    cover: { wide: "images/articles/goh-social-worker-ai-training-cover.jpg" }
  },

  {
    id: "senior-ai-course-for-community",
    url: "articles/senior-ai-course-for-community/",
    date: "2026-12-02",
    updated: "2026-12-02",
    title: "長輩 AI 課怎麼辦才順？我在社區樂齡與中高齡女性數位課學到的事",
    problem: "社區、樂齡中心想辦長輩 AI 課，擔心長輩跟不上、沒電腦、不會打字，課後也忘光。",
    audience: "社區發展協會、樂齡學習中心、婦女團體負責辦長輩 AI 課的承辦與志工。",
    summary: "兩門中高齡 AI 課的現場實錄：樂齡 AI 工作坊與四堂中高齡女性數位創作課。開場我先讓大家放心，課分幾個階段、能做到哪就做到哪；下課後我請 AI 把錄音對照課前設計找盲點，留下準的、推翻三條，做出四個決定；四堂課把老師的簡報接進學員自己的 ChatGPT，變成回家可以問的 AI 助教。附給承辦的開課準備清單與常見問題。",
    tags: {
      topic: ["AI應用", "AI工作流"],
      level: ["零基礎入門"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["goh-social-worker-ai-training", "thu-usr-teacher-ai-agent-workshop", "chiayi-youth-startup-ai-course", "sme-ai-companion-cases"],
    cover: { wide: "images/articles/senior-ai-course-for-community-cover.jpg" }
  },

  {
    id: "sme-ai-companion-cases",
    url: "articles/sme-ai-companion-cases/",
    date: "2026-12-02",
    updated: "2026-12-02",
    title: "中小企業 AI 導入陪跑案例：我怎麼陪兩家公司把工作交給 AI",
    problem: "中小企業想導入 AI，上完一次課就沒下文，不知道怎麼讓員工持續用、真的把工作交出去。",
    audience: "想導入 AI 的中小企業老闆與主管，特別是設計、銷售、服務這類靠人判斷的團隊。",
    summary: "2026 年兩家公司的 AI 陪跑：一家室內設計公司、一個健康器材銷售與保養團隊。一個陪跑一個專屬網站，每堂課整理成重點放上去，平常在 LINE 群答疑；室內設計公司第二期從每天在用的 LINE 專案群開始；健康器材團隊的夥伴對著電腦說話，請 AI 把 39 分鐘旅遊影片剪成 11 分鐘精華版。也寫我怎麼用 AI 復盤自己的課，讓下一堂上得更好。",
    tags: {
      topic: ["企業", "陪跑", "數位轉型"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["goh-social-worker-ai-training", "thu-usr-teacher-ai-agent-workshop", "chiayi-youth-startup-ai-course", "senior-ai-course-for-community", "ai-five-ways-camera", "redesign-workflow-like-electric-motor"],
    cover: { wide: "images/articles/sme-ai-companion-cases-cover.jpg" }
  },

  {
    id: "thu-usr-teacher-ai-agent-workshop",
    url: "articles/thu-usr-teacher-ai-agent-workshop/",
    date: "2026-12-02",
    updated: "2026-12-02",
    title: "大學教師 AI 研習怎麼上？東海大學 USR 三小時 AI Agent 工作坊，我現場做了哪些調整",
    problem: "大學老師想學 AI Agent，但工具一直換、示範常出錯，三小時研習要怎麼排，老師回去才真的用得上。",
    audience: "大學 USR 計畫、教學發展中心、各系所負責辦教師 AI 研習的承辦與老師。",
    summary: "東海大學 USR 計畫的三小時 AI Agent 實作工作坊實錄。一次會議後我把整份課綱改掉；上課前一天額度用完，現場換一家 AI 示範；示範第一次就出錯，正好拿來教怎麼設計出錯也救得回來的流程。最熱烈的一段是長輩看不懂問卷怎麼辦，我建議請 AI 把抽象詞翻成日常講法、把問卷做成小遊戲。課後三小時錄音整理成 34 章教學手冊與實錄簡報。",
    tags: {
      topic: ["AIAgent", "AI應用", "AI工作流"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["goh-social-worker-ai-training", "chiayi-youth-startup-ai-course", "senior-ai-course-for-community", "sme-ai-companion-cases"],
    cover: { wide: "images/articles/thu-usr-teacher-ai-agent-workshop-cover.jpg" }
  },

  {
    id: "event-photos-ai-dedupe",
    url: "articles/event-photos-ai-dedupe/",
    date: "2026-12-01",
    updated: "2026-12-01",
    title: "AI 幫活動花絮挑掉重複照片，怎樣才算重複？｜把隱性知識講清楚，AI 就做得到",
    problem: "活動照片交給 AI 整理成花絮，有人說照片重複了，可是自己也說不清楚怎樣才算重複。",
    audience: "辦活動、帶社團、幫客戶做活動紀錄，想把挑照片交給 AI 的人。",
    summary: "大家把照片、影片丟進 LINE 群組，AI 收照片、整理花絮、做網頁、剪影片，上線後有人說照片重複。我把挑照片的眼光講成三條規則：同一個人、同一個角度、同一刻才算重複，十位嘉賓輪流致詞再像也不算；分組前對拍攝時間、流程表、傳檔時間；一組留沒閉眼的，大合照連拍先看第 3、4 張，沒有再看第 7、8 張。附可直接貼給 AI 的提示詞、朵拉講解的影片版，與台北永續影響力扶輪社社慶 106 張花絮挑掉 11 張的案例。",
    tags: {
      topic: ["隱性知識", "AI工作流", "AI應用"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null, youtube: "https://youtu.be/CPGIe7A4H7c" },
    related: ["ai-vs-script-four-situations", "when-ai-says-it-cannot", "teach-ai-not-learn-ai", "knowledge-as-employee", "tacit-knowledge-to-your-own-ai", "line-group-ai-workflow", "how-i-teach-ai-to-edit-video", "ai-avatar-three-layers", "your-own-ai-learning-map"],
    cover: { wide: "images/articles/event-photos-ai-dedupe-cover.jpg" }
  },

  {
    id: "team-codex-quota-allocation",
    url: "articles/team-codex-quota-allocation/",
    date: "2026-12-01",
    updated: "2026-12-01",
    title: "公司的 Codex 額度，有人不夠用、有人用不完，老闆可以怎麼調？｜商務版額度不能互撥：升級席位、開共用點數、做派工台",
    problem: "老闆幫員工開了 ChatGPT 商務版，有人天天說 Codex 額度不夠，有人用不到一半，想從後台把額度撥過去卻做不到。",
    audience: "幫員工開了 ChatGPT 商務版、用 Codex 做事的老闆，以及幫客戶導入 AI 的顧問。",
    summary: "商務版每個付費席位的內含額度只能自己用，後台沒有轉移功能。這篇用兩個企業陪跑現場，先教你檢查是不是用得太花（資料沒清理、雜事叫貴模型、開了加速模式），再整理三條路：把重度使用者升級成進階席位（用量 5 倍、固定月費）、開公司共用點數並幫每個人設上限、不加錢做一個雲端派工台，讓用不完的人的 Codex 定時接單。附任務台欄位範例、可直接貼的接單提示詞，以及派工台的三個代價。",
    tags: {
      topic: ["AI工作流", "AIAgent", "輔助決策"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["team-ai-plan-hook", "cheap-model-for-chores", "why-ai-employees-burn-quota", "agent-model-and-effort", "ai-employee-24h-division"],
    cover: { wide: "images/articles/team-codex-quota-allocation-summary.jpg" }
  },

  {
    id: "why-ai-employees-burn-quota",
    url: "articles/why-ai-employees-burn-quota/",
    date: "2026-11-30",
    updated: "2026-12-01",
    title: "AI 員工為什麼這麼燒額度？｜花錢的是定時醒來巡查的心跳機制，排好節奏就省",
    problem: "AI 員工明明沒幫我做什麼，額度卻一直少，幾天就用完；想讓它更主動，又怕帳單失控。",
    audience: "用了 ChatGPT 的 Dot、Grok Bot 這類 AI 員工，或要幫公司導入 AI 員工、得先講清楚錢花在哪的人。",
    summary: "整理自 2026-11-29 免費線上講座「AI 員工是什麼？」。AI 員工＝更主動的 AI。一天一次和每秒一次差 86,400 倍只是類比：你傳訊息它馬上回靠事件觸發，等待時不花 token；真正燒額度的是心跳機制的主動巡查，每次醒來都要重讀系統說明、工具、記憶和對話紀錄。附五個省額度做法（拉長間隔、限時段、沒事安靜、少讀一點、換便宜模型）、Anthropic 與 OpenAI 提示快取官方折數與時效，我給 AI 員工 Coco 排的節奏，和一段可複製的排節奏提示詞。",
    tags: {
      topic: ["AIAgent", "AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["cheap-model-for-chores", "auto-compact-mod", "run-with-ai-first-then-script", "ai-usage-audit", "ai-employees-manage-agents", "team-codex-quota-allocation", "ai-employee-24h-division"],
    cover: { wide: "images/articles/why-ai-employees-burn-quota-cover.jpg" }
  },

  {
    id: "influencer-dead-professionals",
    url: "articles/influencer-dead-professionals/",
    date: "2026-11-30",
    updated: "2026-11-30",
    title: "粉絲少也能接案嗎？｜網紅已死，專業工作者當道：Dan Koe 重點整理",
    problem: "粉絲不多、不想當網紅，不知道還能不能靠社群接到案子。",
    audience: "有一門專業的接案者、講師、顧問，以及在想要不要找網紅做流量的老闆。",
    summary: "網紅的事業就是流量；專業工作者有自己的事業，流量只是輔助加成。我分三點講我的看法，再整理 Dan Koe 電子報〈網紅已死〉的重點：網紅、個人品牌、工匠三種創作者，觀點是最後的護城河，以及他建議的 30 天做法。",
    tags: {
      topic: ["品牌資產", "一人公司", "AI趨勢"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["dan-koe-ai-consultant-site-audit"],
    cover: { wide: "images/articles/influencer-dead-professionals-cover.jpg" }
  },

  {
    id: "when-ai-says-it-cannot",
    url: "articles/when-ai-says-it-cannot/",
    date: "2026-11-30",
    updated: "2026-11-30",
    title: "AI 說做不到，怎麼問才找得到方法？｜AI 剪輯實戰：透過追問，讓影片轉出快五倍",
    problem: "問 AI 能不能做某件事，它說「做不到」「只能這樣」，聽起來還有數字當根據，不知道還能不能再追問。",
    audience: "用 AI 做影片、做網頁、跑自動化，覺得 AI 太快說做不到、或做得很慢的人。",
    summary: "問 AI 能不能做，它說做不到、只能這樣？我的剪輯台轉出一支五分鐘影片要十幾二十分鐘，AI 說背景瀏覽器 1080P 畫不動。我拿自己錄螢幕的經驗一句一句追問：AI 動手試了另一種做法，每秒錄到 30.1 格；拿掉它自己加的對時條碼，錄完直接用；把校稿版定成每秒 10 格、最長邊 720，52 秒的片 31 秒轉完、3.1 MB。整理成八個追問的問法，和 AI 自己檢討的錯：把一種做法試出來的數字當成上限。附誠實邊界與一段 AI 說做不到時可以直接貼給它的話。",
    tags: {
      topic: ["AI工作流", "AI應用", "隱性知識"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["how-i-teach-ai-to-edit-video", "why-ai-sounds-smart-but-gets-it-wrong", "ai-said-it-watched-the-video", "how-to-train-your-ai-employee", "ai-vs-script-four-situations", "ai-video-more-ways", "event-photos-ai-dedupe"],
    cover: { wide: "images/articles/when-ai-says-it-cannot-cover.jpg" }
  },

  {
    id: "ai-live-chat-analysis-election-night",
    url: "articles/ai-live-chat-analysis-election-night/",
    date: "2026-11-28",
    updated: "2026-11-28",
    title: "怎麼用 AI 分析直播留言？｜開票夜 4,082 則留言，用 QBQ 六層次拆出一份分析架構",
    problem: "手上有幾千則留言、回覆或意見，丟給 AI 說「幫我分析」，拿回來的數字不知道能不能信，也說不清楚結論能講到哪裡。",
    audience: "要整理留言、問卷、客戶意見，並把分析結果交給老闆或客戶的知識工作者、顧問、一人公司。",
    summary: "用 2026 開票夜公視直播聊天室 4,082 則留言的真實過程，示範一份分析的架構：用 QBQ 六層次（成果、標準、定位、方法、原理、覺察）回頭拆。先把問題定成「大家在聊什麼」、只收留言；抽查 9 台發現公視占九成再收斂；數不同帳號而非出現次數，避免洗版放大；語意分類交給 AI、比例由程式計算；加上每 10 分鐘的時間軸；寫清楚聊天室不代表全體選民。附不會寫程式也能照做的提示詞與技術備忘。",
    tags: {
      topic: ["隱性知識", "AI應用", "AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach/post/DgSXWFXmL7_", vocus: null },
    related: ["ai-vs-script-four-situations", "threads-patrol-with-ai", "knowledge-as-employee"],
    cover: { wide: "images/articles/ai-live-chat-analysis-election-night-cover.jpg" }
  },

  {
    id: "petcat-200-marketing-budget",
    url: "articles/petcat-200-marketing-budget/",
    date: "2026-11-27",
    updated: "2026-11-27",
    title: "200 塊的行銷預算，我拿來做了一個可以擼貓的網站｜不打廣告，開放大家上傳自家的貓",
    problem: "行銷預算只有幾百塊，拿去打廣告幾乎看不出效果，不知道還能怎麼花。",
    audience: "一人公司、個人工作室，行銷預算很少、會用 AI 做東西的人。",
    summary: "我花大約兩百塊的 AI 生圖費做了一個線上擼貓網站，開放前一百名上傳自己家的貓，生成可以摸的貓。這篇講我為什麼把預算花在作品、不拿去打廣告，帳怎麼算，名額怎麼用讚數加碼。",
    tags: {
      topic: ["AI應用", "品牌資產", "圖片生成"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-trust-judgment-first-principles", "one-sentence-ai-website-workflow", "ai-video-more-ways"],
    cover: { wide: "images/articles/petcat-200-marketing-budget-cover.jpg" }
  },

  {
    id: "icloud-agent-clean-phone-photos",
    url: "articles/icloud-agent-clean-phone-photos/",
    date: "2026-11-26",
    updated: "2026-11-26",
    title: "iPhone 照片清不完，又怕 AI 亂刪？｜透過 Mac 整理照片圖庫，愛心留下、比對完再自己刪",
    problem: "手機照片、截圖、錄影多到不想整理，一張一張刪刪不完，想交給 AI 又怕它亂刪、照片外流。",
    audience: "用 iPhone 加 Mac、照片多到不想整理，想讓 AI 幫忙但怕出錯的人。",
    summary: "iPhone 加 Mac 開 iCloud 照片，Agent 只整理電腦版照片 App：在本機辨識分類（報帳、名片、社群截圖、工具截圖、活動、出遊），一組一組問我用途，照月份上傳 Google 雲端硬碟並逐檔比對，比對好的放進「已封存可刪（非愛心）」相簿，我在手機自己刪。這次 810 個照片和影片、約 28 GB，愛心 4 張留手機。附四條規則、照做前要看的三件事（雲端容量、編輯不會帶出、雲端是唯一一份）和可直接貼的提示詞。",
    tags: {
      topic: ["AI工作流", "AIAgent"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-checks-line-oa-inbox", "knowledge-worker-automation"],
    cover: { wide: "images/articles/icloud-agent-clean-phone-photos-cover.jpg" }
  },

  {
    id: "threads-patrol-with-ai",
    url: "articles/threads-patrol-with-ai/",
    date: "2026-11-26",
    updated: "2026-11-26",
    title: "Threads 海巡怎麼做？｜讓 AI 先幫我滑熱門貼文，找值得留言的從一小時變十分鐘",
    problem: "在 Threads 自己發文沒人看；想去熱門貼文底下留言，但一篇一篇滑太花時間。",
    audience: "想在 Threads 上被看見的顧問、老師、社工等專業工作者，以及想讓 AI 幫忙找貼文、又不想變成全自動留言的人。",
    summary: "海巡就是去已經有人在問的熱門貼文底下回答，現在 Threads 還有海巡紅利。整理三種海巡做法（專業解法、天賦蹭話題、苦巡），以及我用 AI 的五個步驟：AI 先滑、我看主題、AI 統整留言、我再看一遍、我決定要不要留，找值得留言的貼文從一小時降到大約十分鐘。附三篇實際做過的範例（資安檢查表、留言分析圖卡、詞雲）與成效數字、被罵怎麼看、誠實邊界與可直接用的提示詞。這是還在實驗中的紀錄。",
    tags: {
      topic: ["AI工作流", "AI應用", "品牌資產"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["five-loops-content-line", "small-site-security-checklist", "ai-content-topic-picking", "site-social-interlink", "what-is-loop-engineering", "openrouter-nvidia-nemotron-free", "teach-your-own-ai-well"]
  },

  {
    id: "why-ai-sounds-smart-but-gets-it-wrong",
    url: "articles/why-ai-sounds-smart-but-gets-it-wrong/",
    date: "2026-11-26",
    updated: "2026-11-26",
    title: "AI 講得頭頭是道，答案卻是錯的？｜看懂預訓練、微調、強化學習三個步驟，學會三個把關問法",
    problem: "AI 回答得很專業、條列很工整，答案還是可能錯，不知道什麼時候該信、什麼時候該查。",
    audience: "每天用 ChatGPT、Claude、Gemini，但不懂技術的人。",
    summary: "從洗車店離家 50 公尺 AI 說走路就好這一題開始，講大模型被訓練出來的三個步驟：預訓練學會接話但不懂意思（火星文與一加一的比喻）、微調學會專家口氣但標準答案裡沒有犯錯修正的過程、強化學習在程式與數學這種有明確對錯的題目最可靠。最後給三個把關做法與四段可以直接複製的問法，附約 6 分鐘的 YouTube 說明影片與 93 秒短影音版。",
    tags: {
      topic: ["AI應用"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null, youtube: "https://youtu.be/bszs6ftH0kw" },
    related: ["when-ai-says-it-cannot", "llm-rag-agent-mcp", "ai-vs-script-four-situations", "let-ai-review-itself", "fixed-test-set-for-ai", "teach-ai-not-learn-ai"],
    cover: { wide: "images/articles/why-ai-sounds-smart-but-gets-it-wrong-cover.jpg" }
  },

  {
    id: "ai-trust-judgment-first-principles",
    url: "articles/ai-trust-judgment-first-principles/",
    date: "2026-11-24",
    updated: "2026-11-24",
    title: "做東西很簡單，難的是賣東西｜AI 時代客戶信任你的兩個原因，附第一性原理拆題提示詞",
    problem: "AI 讓做東西變簡單，東西越做越快，可是不知道客戶為什麼要找你買，不直接自己問 AI。",
    audience: "開始用 AI 做文案、簡報或小工具的人，一人公司、接案者與顧問，聽過品味、判斷力、第一性原理卻不知道怎麼用在工作上的人。",
    summary: "Anthropic 工程經理面試不再考寫程式。AI 讓做東西變簡單，難的是賣東西：客戶信任你，來自看得見需求和判斷力。附第一性原理整理與一段拆題提示詞。",
    tags: {
      topic: ["AI趨勢", "品牌資產", "提示詞設計"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["hormozi-stop-chasing-ai", "ai-hell-15-years-taiwan", "first-principles-money-soup"]
  },

  {
    id: "agent-model-and-effort",
    url: "articles/agent-model-and-effort/",
    date: "2026-11-23",
    updated: "2026-11-23",
    title: "AI Agent 的模型和思考深度怎麼選？｜Claude 官方指南＋我的實際分工",
    problem: "AI 做出來不夠好就想換最強的模型，可是看到模型和思考深度兩個選單，不知道該調哪個、從哪裡開始。",
    audience: "用 Claude Code、Codex、ChatGPT 這類 AI 工具做事，想知道模型和思考深度怎麼選的人，特別是工作大多沒有標準答案的知識工作者。",
    summary: "用 Claude 當例子，講 Agent 儀表板上的兩個儀表：模型決定請誰做、懂多少，思考深度（effort）決定想多久、多用力。做不好先問它是不知道還是不夠努力。附 Claude 官方選模型指南的 11 種工作對照表（只有 2 種建議從 Fable 開始）、ChatGPT 與 Codex 的對應名稱、做不好的三個步驟與官方數字，以及我身為知識工作者的分工：大部分交給 Opus，寫成工作說明的給 Sonnet，量大的雜活給 Haiku，難又大的給 Fable，最簡單的做法是開 Opus 5.5 加 medium、叫它開子代理，附一段可以直接貼的分工交代。",
    tags: {
      topic: ["AI工作流", "AIAgent", "輔助決策"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["what-are-subagents", "cheap-model-for-chores", "knowledge-worker-automation", "opus-luna-model-division", "fixed-test-set-for-ai"],
    cover: { wide: "images/articles/agent-model-and-effort-cover.jpg" }
  },

  {
    id: "last-question-mod",
    url: "articles/last-question-mod/",
    date: "2026-11-23",
    updated: "2026-11-23",
    title: "好幾個 AI 任務切來切去，忘了剛剛問什麼？｜免費 Claude Code Mod：輸入框上方顯示上一題、多久前問的、上下文用了多少",
    problem: "同時開好幾個 AI 任務，切回某個對話時已經忘了剛剛問什麼；也不知道這個對話的上下文用了多少。",
    audience: "同時開好幾個 AI 對話或任務的人；用 Claude Code、想知道 Mod 能改什麼的人。",
    summary: "我用 Claude Code Mod 做了上一題提示列：輸入框上方固定顯示上一題、多久前問的，以及一個彩色圓圈表示上下文用了多少（20% 以內淺綠、20 到 50% 深綠、50 到 70% 黃、70% 以上紅）。文章講為什麼需要它、怎麼用時間和圓圈決定要不要寫工作日誌與壓縮上下文、Claude Code Mod 能改哪些地方、兩行安裝指令、請 AI 做自己 Mod 的提示詞、限制與隱私，以及不裝 Mod 也能查的方法。原始碼：https://github.com/Jiang-Yude/claude-last-question",
    tags: {
      topic: ["AI工作流", "工具操作"],
      level: ["進階"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["auto-compact-mod", "task-queue-mod", "pii-shield", "claude-code-slash-commands", "token-money-worth-doing"],
    cover: { wide: "images/articles/last-question-mod-cover.jpg" }
  },

  {
    id: "two-characters-one-reference-sheet",
    url: "articles/two-characters-one-reference-sheet/",
    date: "2026-11-23",
    updated: "2026-11-23",
    title: "讓 AI 把兩個固定角色畫在同一張圖，長相不跑｜兩張角色設定圖拼成一張，生圖從 54 秒變 12 秒",
    problem: "圖卡裡固定有兩個角色，每生一張圖都要把兩個角色的設定圖各丟一張給 AI 參考，再加畫風樣板，生圖要等快一分鐘。",
    audience: "圖卡、海報裡固定有兩個以上品牌角色，用 AI 生圖時要讓每張長相都對得上設定圖的人。",
    summary: "把咪卡和朵拉的角色設定圖（定裝照、三視圖）左右拼成一張參考圖，生圖時只帶這一張加畫風樣板。同一張圖、同模型 gpt-image-2.6-flare、同樣中等畫質實測：參考圖從三張變兩張，生圖從 54 秒變 12 秒，輸入 token 少 33%，一張約省台幣 0.4 元。拼的時候用裁切並排，不請 AI 重畫，長相才會跟原圖一樣。附之前之後流程圖、實測表、拼圖三步驟、拼完要守的兩件事（定裝照是正本、參考圖順序固定）與可直接複製的提示詞。每種帶法只測一次，費用是估的。",
    tags: {
      topic: ["圖片生成", "AI工作流", "品牌資產"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach/post/DgFYlgtAFg7", vocus: null },
    related: ["character-costume-sheet-three-views", "ai-image-api-cost", "mika-to-laika-product-character-design", "ai-3d-character-four-attempts", "edit-text-in-images-with-ai"],
    cover: { wide: "images/articles/two-characters-one-reference-sheet-cover.jpg" }
  },

  {
    id: "ai-checks-line-oa-inbox",
    url: "articles/ai-checks-line-oa-inbox/",
    date: "2026-11-22",
    updated: "2026-11-22",
    title: "讓 AI 幫我盯官方 LINE，一登出就斷？｜我讓它自己按登入，和我為什麼敢交給它",
    problem: "讓 AI 幫忙整理訊息，官方 LINE 後台卻常自己登出，自己又忘記按登入，訊息漏看好幾天。",
    audience: "已經讓 AI 幫忙收訊息、整理報告，想知道哪些事可以放心交給 AI 自己做的人。",
    summary: "我讓 AI 秘書每天早晚整理各平台的訊息，官方 LINE 後台卻會自己登出，我又常忘記按登入，那幾天就漏看。現在讓 AI 用 ego lite 自己按登入、只看不回，還會提醒我看過沒回的訊息。這篇講做法、哪些資料會送給 AI、為什麼寫成腳本比較省，以及我為什麼敢交給它。",
    tags: {
      topic: ["AI工作流", "工具操作"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["make-your-ai-secretary", "claude-in-chrome-upload-video", "loop-engineering-guardrails", "ai-agent-when-computer-off", "ai-data-red-lines", "line-web-agent-risk", "from-like-save-to-like-apply"],
    cover: { wide: "images/articles/ai-checks-line-oa-inbox-cover.jpg" }
  },

  {
    id: "ai-waiting-or-stuck",
    url: "articles/ai-waiting-or-stuck/",
    date: "2026-11-22",
    updated: "2026-11-22",
    title: "AI 說它在等，是真的在等還是卡住了？｜等待要有提示，記下每種任務要跑多久，太久或太快都要報錯",
    problem: "叫 AI 等另一個 AI 或工具跑完，畫面停住像對話結束了，分不出它是真的在等還是已經卡住。",
    audience: "會叫 AI 等另一個 AI 或工具跑完、交給 AI 的任務越來越長的知識工作者。",
    summary: "AI 說它在等另一個 AI 跑完，畫面卻像對話已經結束。這篇用一次陪跑現場講兩個解法：請 AI 說會等的時候給提示或圖示、過一陣子回去確認；請 AI 記下每種任務要跑多久，超過平常三倍時間要報錯，平常五六分鐘的任務三十秒就說完成也要回報。附一段可以直接複製的提示詞，與初期先回報時間、做熟了再交代等待時間的做法。",
    tags: {
      topic: ["AI工作流", "AIAgent", "提示詞設計"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["loop-round-limit", "caught-ai-slacking-into-rules", "ai-memory-not-shared-agents-md", "agent-three-layer-triage", "let-ai-review-itself"],
    cover: { wide: "images/articles/ai-waiting-or-stuck-cover.jpg" }
  },

  {
    id: "cheap-model-for-chores",
    url: "articles/cheap-model-for-chores/",
    date: "2026-11-22",
    updated: "2026-11-22",
    title: "每件事都叫最貴的 AI，額度很快就沒了？｜一段話交代 AI：雜事派便宜小模型，難的決策才用最貴的",
    problem: "查資料、清文件這種小事也叫最貴的 AI 模型，每週額度很快就用完，真正要它幫忙想清楚的時候反而沒得用。",
    audience: "用 Claude Code、Codex 這類會自己動手的 AI 工具，手上有不只一個模型可以用的人。",
    summary: "用一次陪跑現場，整理我交代 AI 分工的一段話：上網查資料、整理文件、影片轉文字稿、抓網頁內容這些雜事，派給便宜的小模型 Gemini 4 Hydrogen；要做重要決定、請兩家 AI 互相檢查、文章發出去前抓錯，這種怕出錯的事才用最貴的 Gemini 4 Argon。附可直接複製、把方括號換成自己模型的分工提示詞，這段話的三個重點，照著做的三步，以及確定沒問題後請 AI 把原則記起來、每一家 AI 都要記。",
    tags: {
      topic: ["AI工作流", "提示詞設計", "輔助決策", "陪跑"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["agent-model-and-effort", "opus-luna-model-division", "dual-track-planning-loop", "ai-memory-not-shared-agents-md", "ai-model-token-efficiency", "token-money-worth-doing", "why-ai-employees-burn-quota", "team-codex-quota-allocation", "openrouter-nvidia-nemotron-free"],
    cover: { wide: "images/articles/cheap-model-for-chores-cover.jpg" }
  },

  {
    id: "how-i-teach-ai-to-edit-video",
    url: "articles/how-i-teach-ai-to-edit-video/",
    date: "2026-11-22",
    updated: "2026-11-22",
    title: "怎麼教 AI 剪影片？｜字幕壓臉、角色忽左忽右，親手調一次再讓 AI 量成數字檢查",
    problem: "AI 剪的短影音總是差一點：字幕壓到角色的臉、角色每幕忽左忽右。叫它改，下一支片同樣的錯又出現。",
    audience: "用 AI 剪影片、做短影音，想把自己的剪輯判斷交給 AI 照做的創作者、講師、一人公司。",
    summary: "用一支 86 秒短影音的真實過程示範怎麼教 AI 剪片：AI 原稿 11 幕朵拉的臉全被字幕壓到、位置左右來回跳。我先在剪輯台親手調一次，叫 AI 存數字、分析規律，糾正它把「剛好如此」寫成「一律如此」的地方，再把「微調」量成相鄰兩幕身體重疊比例的門檻，寫成用尺寸計算、不用截圖的檢查程式，放回剪輯 Skills。也對照隱性知識提煉：說不出來的先示範、分清通則與個例、形容詞換成標準、先定錨點，這也是訓練 AI 員工的方法。附三個版本的實測數字、誠實邊界與可直接貼給 AI 的提示詞。",
    tags: {
      topic: ["AI工作流", "Skills設計", "AI應用", "隱性知識"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["when-ai-says-it-cannot", "ai-vs-script-four-situations", "rules-need-an-engine", "let-ai-review-itself", "claude-beat-synced-video", "ai-said-it-watched-the-video", "how-to-train-your-ai-employee", "ai-employee-four-levels", "knowledge-as-employee", "event-photos-ai-dedupe", "ai-define-beautiful-reusable-assets", "your-own-ai-learning-map"],
    cover: { wide: "images/articles/how-i-teach-ai-to-edit-video-cover.jpg" }
  },

  {
    id: "youtube-english-dub-own-voice",
    url: "articles/youtube-english-dub-own-voice/",
    date: "2026-11-22",
    updated: "2026-11-22",
    title: "YouTube 中文影片怎麼做英文版？｜AI 克隆自己的聲音講英文，讓內容試著走向國際",
    problem: "中文內容想讓更多人看到，甚至跨出台灣，但不想重拍英文版、不想另開英文頻道。",
    audience: "做自媒體的人、對 AI 配音好奇的人，以及中文平台都有了、在想要不要試英文的一人公司。",
    summary: "YouTube 同一支影片現在可以掛英文音軌，AI 也能克隆自己的聲音講英文。我把一支中文 Shorts 加上英文版，也剪了一支短影音比較兩種做法：付費雲端的 Google Gemini 與本機免費的 Qwen3-TTS。我做英文版，是想開始跟國外的內容交流。附中英文平台分工圖（中文平台發中文、YouTube 掛英文音軌、X 與 LinkedIn 直接發英文），以及想試的第一步。效果還在實驗。",
    tags: {
      topic: ["AI應用", "工具操作", "品牌資產"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-voice-clone-taiwan-accent", "gemini-tts-rate-limit", "site-social-interlink", "ai-memory-not-shared-agents-md"]
  },

  {
    id: "ai-memory-not-shared-agents-md",
    url: "articles/ai-memory-not-shared-agents-md/",
    date: "2026-11-20",
    updated: "2026-11-20",
    title: "請 AI 記住的工作規則，換一家 AI 怎麼就不知道了？｜AI 的記憶不是共用的，規則寫進 AGENTS.md，會讀這份檔的 AI 開工先讀",
    problem: "請某一家 AI 記住工作規則，換成另一家 AI 就不知道，同一條規則要重教好幾次。",
    audience: "同時用兩家以上 AI，或正想換一家 AI，不想每次重教規則的知識工作者。",
    summary: "AI 的記憶不是共用的，ChatGPT、Claude、Codex 各存各的。這篇整理規則可以放的三個地方（對話、AI 自己的記憶、工作資料夾裡的檔案）、一段可以直接複製的提示詞（請 AI 不只自己記，要記在 AGENTS.md 或 Skills）、AGENTS.md 是什麼，以及 Codex、反重力（Antigravity）、Cursor、Claude Code、Gemini CLI 各自怎麼讀到它，附 Claude Code 與 Gemini CLI 的設定寫法、AGENTS.md 與 Skills 怎麼分、三步確認規則有接上，文末有官方文件出處。",
    tags: {
      topic: ["AI工作流", "提示詞設計", "Skills設計"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["interoperable-context-rules-as-files", "ai-understands-ei-ha", "after-ai-says-remembered", "claude-skills-knowledge-assets", "rules-need-an-engine", "ai-handoff-instructions", "ai-data-red-lines", "youtube-english-dub-own-voice", "cheap-model-for-chores", "ai-waiting-or-stuck", "ai-only-small-tasks", "muse-ai-taiwan-secretary-tips", "make-ai-stop-repeating-mistakes"],
    cover: { tall: "images/articles/ai-memory-not-shared-agents-md-01.jpg" }
  },

  {
    id: "ai-memory-retirement-five-layers",
    url: "articles/ai-memory-retirement-five-layers/",
    date: "2026-11-20",
    updated: "2026-11-20",
    title: "AI 的記憶和規則越存越多，哪些可以收掉？｜對照 Lauren Tan 五層防錯法，有機器擋的記憶就退場備存",
    problem: "常常跟 AI 說「記住」，東西越來越多，不知道哪些可以收掉；同一件事糾正過 AI 好幾次，它還是會再犯。",
    audience: "常跟 AI 說「記住」或把要求寫進自訂指令的人，以及幫團隊或客戶導入 AI、要想清楚規則以後怎麼維護的人。",
    summary: "我常跟 AI 說「記住」。講多了，它幫我記的事累積到四百多條，我整理過三次，還是又滿出來。這篇講我怎麼替這些記憶加上「退場」：哪些可以收掉、收到哪裡、怎麼確定之後還找得到。做法是跟一位工程師 Lauren Tan 借的，我把她的方法對照自己的系統之後，改了三件事。",
    tags: {
      topic: ["AI工作流", "知識庫", "工作流程"],
      level: ["進階"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-workbench-claude-code", "pstack-knowledge-workflow", "rules-need-an-engine", "how-to-verify-ai-rule-changes", "ai-rule-file-slimming"],
    cover: { wide: "images/articles/ai-memory-retirement-five-layers-cover.jpg" }
  },

  {
    id: "ai-video-more-ways",
    url: "articles/ai-video-more-ways/",
    date: "2026-11-20",
    title: "用 AI 做影片有哪些方式？｜剪輯、動畫、角色、配音、圖片變影片、3D 攝影棚，13 種做法每種附案例",
    problem: "以為用 AI 做影片就是叫 AI 生成影片，不知道還有哪些環節可以交給 AI。",
    audience: "想做短影音、說明片、課程影片，想知道 AI 能幫到哪一段的人。",
    summary: "用 AI 協助影片製作的方式有很多，不是只有生成影片而已。我把自己用過的 13 種做法，依你手上有什麼分成五組：錄好的影片、圖片或文字稿、不想露臉要角色出鏡、不想錄音、想搭整個場景。每種都寫 AI 幫你做什麼、適合什麼影片、要先準備什麼，附我的案例和一段可以當場貼給 AI 練習的提示詞。",
    tags: {
      topic: ["AI應用", "AI工作流", "工具操作"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["google-ai-pro-colab-flow-short-video", "claude-beat-synced-video", "ai-voice-clone-taiwan-accent", "debate-summary-video-prompts", "character-costume-sheet-three-views", "one-sentence-video-to-deep-article", "ai-short-drama-vexilla", "ai-avatar-three-layers"],
    cover: { wide: "images/articles/ai-video-more-ways-cover.jpg" }
  },

  {
    id: "ai-agent-when-computer-off",
    url: "articles/ai-agent-when-computer-off/",
    date: "2026-11-19",
    updated: "2026-11-19",
    title: "電腦關了，AI 還會幫你做事嗎？｜人在電腦操作、遠端操作、雲端操作、雲端電腦，看 AI 跑在哪台電腦上",
    problem: "想讓 AI 幫忙做事，但不知道電腦要不要一直開著；出門在外想叫家裡電腦繼續做，不知道會卡在哪。",
    audience: "想讓 AI 在自己不在電腦前時繼續做事、常出門或在比較 Codex、Claude Code、Grok Bot 的人。",
    summary: "AI Agent 關機後還會不會繼續做事，只看它跑在哪台電腦上。用生活裡的例子比較人在電腦操作、遠端操作、雲端操作、雲端電腦四種方式，附兩個問題就能挑出適合你的流程圖，以及用手機遙控家裡電腦前要準備的四件事。",
    tags: {
      topic: ["AIAgent", "差異比較", "工具操作"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["mobile-to-desktop-publish-loop", "where-is-my-server", "open-source-ai-agent-24h-compare", "mac-for-agent-beginners", "chatgpt-work-codex-choice", "ai-employee-24h-division"],
    cover: { wide: "images/articles/ai-agent-when-computer-off-cover.jpg" }
  },

  {
    id: "ai-paste-secret-without-seeing",
    url: "articles/ai-paste-secret-without-seeing/",
    date: "2026-11-19",
    updated: "2026-11-19",
    title: "讓 AI 幫我設定 API key，可以不讓它看到嗎？｜剪貼簿直接交給程式，AI 只看到「完成」",
    problem: "用 AI 架網站、接 Google 登入時，密鑰要放進 Cloudflare 等雲端服務的秘密設定，交給 AI 做又怕值進了對話紀錄。",
    audience: "用 AI 架網站、接登入、串 API 的非工程師，以及幫客戶設定 AI 工具的顧問與接案者。",
    summary: "介紹一支免費的 macOS 小工具 secret-paste：值從剪貼簿或隱藏輸入框來，只檢查開頭與長度，經標準輸入交給 wrangler 或 gh secret set，輸出含值先遮蔽，最後一律清空剪貼簿，AI 只看到一行完成訊息。說明 Google Cloud 複製鍵的 aria-label 含完整密鑰這顆雷、最簡單的自己按複製鍵做法、可直接貼給 AI 的交代，以及防不了存心偷看的程式、剪貼簿歷史工具清不到、只用假值測過等限制。文末附下載。",
    tags: {
      topic: ["AI工作流", "工具操作", "AI應用"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["api-key-dont-paste-to-ai", "ai-batch-work-without-seeing-data", "let-ai-do-the-setup", "cloudflare-service-map", "domain-and-account-ownership"],
    cover: { wide: "images/articles/ai-paste-secret-without-seeing-cover.jpg" }
  },

  {
    id: "dan-koe-ai-consultant-site-audit",
    url: "articles/dan-koe-ai-consultant-site-audit/",
    date: "2026-11-19",
    updated: "2026-11-19",
    title: "網站有人看，卻沒人找你？用四段檢查找出斷在哪｜我把 Dan Koe 的方法做成 AI 顧問，查自己的官網",
    problem: "網站或粉專有人看，私訊和詢問卻很少，說不出是哪裡斷掉。",
    audience: "有網站或粉專、想讓看完的人主動來問的小老闆、講師與接案者。",
    summary: "我用 Dan Koe 2026 年 11 月爆紅電子報的觀點，請 AI 扮成他的顧問健檢自己的官網，找到卡在「沒人被問到要不要買」這一段，再請 Claude、GPT、Gemini 三家 AI 投票、自己拍板改版。文中附四段檢查表、一段可直接複製的健檢提示詞，以及多家 AI 投票的指令。",
    tags: {
      topic: ["AI應用", "輔助決策", "品牌資產"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["at-a-glance"],
    cover: { wide: "images/articles/dan-koe-ai-consultant-site-audit-cover.jpg" }
  },

  {
    id: "new-models-retest-dispatch",
    url: "articles/new-models-retest-dispatch/",
    date: "2026-11-19",
    updated: "2026-11-19",
    title: "新 AI 模型出來要不要換？｜Gemini 4 Neon、GPT-6.2 用固定考卷實測，與我的 AI 派工原則",
    problem: "新的 AI 模型一直出來，不知道要不要換、工作要不要重新分給不同的 AI。",
    audience: "手上有好幾家 AI、每週做會議記錄與文件分析的知識工作者，以及幫客戶挑模型、排分工的顧問。",
    summary: "Gemini 4 補齊 Hydrogen、Neon、Argon、Carbon，OpenAI 推出 GPT-6.2 Sol 與 Astra。用 11/16 同一份知識工作考卷重測三款新模型：Neon 三題平均 90.3、逐字稿清理 82.6 都是這批最高但在誤差內；GPT-6.2 Sol 會議統整 95.3、規則推理 65.3；GPT-6.2 Astra 課程簡報 97.5、清理 71.4。附新舊成績對照、費用、用舊答卷量誤差的方法，與我的 AI 派工原則和分工表。",
    tags: {
      topic: ["AI工作流", "差異比較", "輔助決策"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach/post/Df6WJTCFMBO", vocus: null },
    related: ["doc-analysis-model-test", "reevaluate-models-same-test", "opus-luna-model-division", "ai-employees-manage-agents", "fixed-test-set-for-ai", "ai-model-token-efficiency"],
    cover: { wide: "images/articles/new-models-retest-dispatch-cover.jpg" }
  },

  {
    id: "gemini-tts-rate-limit",
    url: "articles/gemini-tts-rate-limit/",
    date: "2026-11-17",
    updated: "2026-11-17",
    title: "Gemini TTS 配音錄到一半就被限流？｜付費第一級每天 100 次，AI Pro 訂閱不算，申請調高與改腳本兩條路",
    problem: "用 Gemini API 幫影片配音，錄到一半就停掉或出現 429，以為多開金鑰或有訂 Google AI Pro 就能解決，結果還是被擋。",
    audience: "用 Gemini API 做配音、常被速率上限打斷的人；有訂 Google AI Pro 卻不知道 API 上限另外算的人；想邊校稿邊單句重錄的影片創作者。",
    summary: "付費第一級的 Gemini 3.8 Flash TTS 每分鐘 10 次、每天 100 次，上限算在專案上，多開金鑰、訂 Google AI Pro 都不會變多。用我自己 AI Studio 的實測畫面講上限怎麼看、升到第二級的條件（累積付款 100 美元加首次付款滿 3 天，抵用金算不算官方沒寫）、官方調高申請表單要準備的兩個號碼與怎麼填，附一段讓 AI 幫你改配音腳本的提示詞，以及台灣時間下午 4 點（夏令 3 點）重置。",
    tags: {
      topic: ["AI應用", "AI工作流", "工具操作"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-voice-clone-taiwan-accent", "api-key-dont-paste-to-ai", "cloudflare-free-plan-limits", "ai-image-api-cost", "youtube-english-dub-own-voice"],
    cover: { wide: "images/articles/gemini-tts-rate-limit-cover.jpg" }
  },

  {
    id: "site-social-interlink",
    url: "articles/site-social-interlink/",
    date: "2026-11-17",
    updated: "2026-11-17",
    title: "我的官網怎麼跟其他社群互聯？｜雙向連結是什麼、為什麼要連、三種連法我選星狀",
    problem: "同一個內容發在官網、方格子、YouTube、Threads 好幾個地方，連結要怎麼放，才不會互相找不到，又不會多到管不動？",
    audience: "官網和社群都在經營，想讓自己的作品互相連起來的人。",
    summary: "講清楚四件事：什麼是雙向連結、為什麼要連結、有哪些連法、我實際怎麼連。官網當母版，方格子、就享知、IG、FB、YouTube、Threads 當分身；三種連法是母版第一加同組互連、全面互連、星狀，我選星狀，因為管理很煩、先簡單管理就好。附 Google 官方怎麼說連結與搜尋、每個平台連結放哪裡，以及一段幫你盤點連結的 AI 提示詞。",
    tags: {
      topic: ["品牌資產", "知識管理", "輔助決策"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["learn-obsidian-mechanism", "market-to-ai", "ai-retrieval-pages-backlinks", "youtube-english-dub-own-voice"],
    cover: { wide: "images/articles/site-social-interlink-cover.jpg" }
  },

  {
    id: "doc-analysis-model-test",
    url: "articles/doc-analysis-model-test/",
    date: "2026-11-16",
    updated: "2026-11-16",
    title: "整理會議記錄、分析文件，該用哪個 AI 模型？｜七款模型同一份逐字稿實測，文件分析推理的分工與固定考題做法",
    problem: "手上好幾個 AI 模型，不知道整理會議記錄、清理逐字稿、分析文件該交給哪一個。",
    audience: "每週要整理會議記錄、逐字稿或分析文件的知識工作者，以及幫客戶挑模型的顧問。",
    summary: "用會議統整、課程簡報、規則推理、逐字稿清理四種真實工作，實測 AI 模型（前三題六款、逐字稿清理七款），程式比對加三家 AI 互評、不評自家，清理題跑兩輪看穩定度。結果：清理交給 Opus 5.5，整理由 Opus 寫、GPT-6.1 Sol 互審，Gemini 4 Hydrogen 替補。文末附自己出固定考題的六個步驟。",
    tags: {
      topic: ["AI工作流", "差異比較", "輔助決策"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["new-models-retest-dispatch", "fixed-test-set-for-ai", "reevaluate-models-same-test", "opus-luna-model-division", "ai-model-token-efficiency", "ai-customer-service-model-retest"],
    cover: { wide: "images/articles/doc-analysis-model-test-cover.jpg" }
  },

  {
    id: "claude-or-chatgpt-rules-first",
    url: "articles/claude-or-chatgpt-rules-first/",
    date: "2026-11-15",
    updated: "2026-11-15",
    title: "ChatGPT 和 Claude 該選哪個？｜ChatGPT 很多能力都有八十分，Claude 把老實可靠聽話做到一百分",
    problem: "要訂 ChatGPT 還是 Claude？很多人只比功能，比不出差別。",
    audience: "剛開始用 AI 在猶豫要訂哪個的人，以及已經把 AI 用在工作上、希望它老實做事的人。",
    summary: "完全沒有規矩，兩個其實差不多；有規矩，Claude Code 比較會守。這篇是我陪跑客戶時給的建議：純新手先用 ChatGPT（即時語音、畫畫，很多能力每個都有八十分水準），規矩很多、希望 AI 老老實實做事就用 Claude Code，它是把老實、可靠、聽話做到一百分；推薦 Claude 的原因是安全可靠，外加 Hook 機制，AI 憲法這個概念也很重要；要畫圖就讓 Claude 叫 ChatGPT 畫，盯到畫好才給我看。附一張判斷表。",
    tags: {
      topic: ["差異比較", "AI應用", "AI工作流"],
      level: ["零基礎入門"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-workbench-claude-code", "team-ai-plan-hook", "rules-need-an-engine", "chatgpt-work-codex-choice", "mac-for-agent-beginners", "ai-rule-file-slimming", "muse-ai-taiwan-secretary-tips", "your-own-ai-learning-map"],
    cover: { wide: "images/articles/claude-or-chatgpt-rules-first-cover.jpg" }
  },

  {
    id: "google-ai-pro-colab-flow-short-video",
    url: "articles/google-ai-pro-colab-flow-short-video/",
    date: "2026-11-15",
    updated: "2026-11-15",
    title: "Google AI Pro 的 Colab 和 Flow 可以做什麼？｜開源配音、圖轉影片做成 30.5 秒短影音，實測數字與失敗片段",
    problem: "有訂 Google AI Pro，不知道訂閱附的 Colab 運算單元和 Flow 點數能拿來做什麼；自己電腦跑 AI 配音、AI 影片又很卡。",
    audience: "有訂 Google AI Pro、想用 AI 做直式短影音，或電腦跑 AI 工作很卡的人。",
    summary: "Google AI Pro 訂閱每月附 200 個 Colab 運算單元、1000 點 Flow 點數。我在 Colab 實測開源配音（Qwen3-TTS、Breeze-TTS-2）和圖轉影片（Wan2.2 失敗、HunyuanVideo 沒跑完），用 Flow 的 Omni 1.2 Flash 把輪播卡變成 5 秒動態影片（一支扣 15 點），再接進剪輯台做成 30.5 秒直式短影音。這篇整理實測數字、Flow 操作步驟、4:5 圖被裁切要一開始就生 9:16、剪輯台從無聲版改到定版的過程、網頁版 Colab 七個坑、花費推估，以及還沒實測的 Colab CLI，附失敗片段與成品。",
    tags: {
      topic: ["AI工作流", "工具操作"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["colab-gpu-ai-retry-exit-rules", "ai-video-more-ways", "google-ai-pro-api-credits", "ai-voice-clone-taiwan-accent", "claude-beat-synced-video", "where-is-my-server", "debate-summary-video-prompts", "test-new-tools-on-colab", "google-flow-free-ai-video"],
    cover: { wide: "images/articles/google-ai-pro-colab-flow-short-video-cover.gif" }
  },

  {
    id: "team-ai-plan-hook",
    url: "articles/team-ai-plan-hook/",
    date: "2026-11-14",
    updated: "2026-11-15",
    title: "公司訂了 ChatGPT 商務版或 Claude Team，員工用 AI 做的東西就會留在公司嗎？｜商務版管什麼、不管什麼，什麼情況選哪一個｜公司資產、共用知識庫、Codex、Hook",
    problem: "我訂閱商務版，就可以完全控管員工在公司做的東西嗎？員工做的這些東西、這些知識經驗，自動就會變成我的資產了嗎？",
    audience: "想把公司的 AI 跟個人的 AI 分開，正在選 ChatGPT 商務版或 Claude Team 的老闆。",
    summary: "不會自動回到公司手上。訂了商務版或團隊版，公司控管的主要是使用權限：誰可以用、公司統一付款、員工離職時把他的權限移除。帳號分開了，檔案也要分開，公司的事在公司的資料夾裡做，成果才會留在公司。選哪一家看習慣和規矩：大部分人習慣用 GPT，可以先買 GPT 的商務版試試看；要 AI 嚴格守規矩，我個人推薦 Claude 的商務版；兩個都買也可以。",
    tags: {
      topic: ["AI工作流", "數位轉型", "差異比較"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["claude-or-chatgpt-rules-first", "ai-data-red-lines", "chatgpt-work-codex-choice", "rules-need-an-engine", "ai-adoption-start-with-one-workflow", "harness-mindset-for-bosses", "team-codex-quota-allocation"],
    cover: { wide: "images/articles/team-ai-plan-hook-cover.jpg" }
  },

  {
    id: "ai-voice-clone-taiwan-accent",
    url: "articles/ai-voice-clone-taiwan-accent/",
    date: "2026-11-13",
    updated: "2026-11-13",
    title: "想用自己的聲音做 AI 配音，該選哪個？｜Qwen3-TTS、Breeze-TTS-2、Gemini 克隆實測，台灣口音與混出新聲音的差別",
    problem: "想用自己的聲音做 AI 配音，不知道該選哪個模型、要不要錢、會不會有中國口音。",
    audience: "想用自己的聲音做影片旁白、課程配音，又在意台灣口音的人。",
    summary: "我這週為了幫影片配旁白，試了五種 AI 聲音克隆做法：Breeze-TTS-2、Qwen3-TTS、OmniVoice、VoxCPM2 在自己的 Mac 免費跑，Gemini 在雲端跑，另外查了 ElevenLabs 與 GPT-SoVITS 的價格。只是克隆一個人的聲音，Qwen3-TTS 跟 Breeze-TTS-2 都很自然；想混出新聲音，Qwen 會帶中國口音、Breeze 只能克隆。這篇整理每個方案要準備什麼、多久轉好、同意句為什麼被退，以及可以直接貼給 Claude Code 的一段話。",
    tags: {
      topic: ["AI工作流", "工具操作"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-video-more-ways", "claude-beat-synced-video", "google-ai-pro-api-credits", "api-key-dont-paste-to-ai", "before-installing-others-skill", "debate-summary-video-prompts", "google-ai-pro-colab-flow-short-video", "youtube-english-dub-own-voice", "ai-avatar-three-layers"],
    cover: { wide: "images/articles/ai-voice-clone-taiwan-accent-hero.jpg" }
  },

  {
    id: "claude-code-slash-commands",
    url: "articles/claude-code-slash-commands/",
    date: "2026-11-13",
    updated: "2026-11-13",
    title: "Claude Code 打「/」跳出一整排英文指令，到底有啥功能？｜從最常用的 /compact 開始，附官方全部指令中文總表",
    problem: "Claude Code 打「/」跳出一整排英文指令，看不懂哪個是做什麼的，也不知道先學哪幾個。",
    audience: "剛開始用 Claude Code（終端機或桌面 App）的人；要教學員或同事用 Claude Code 的人。",
    summary: "Claude Code 輸入框打「/」會跳出一整排英文指令。這篇對照官方文件整理成中文：怎麼叫出選單、我最常用的 /compact 怎麼用、跟 /clear 差在哪，省錢的 /model 和 /effort、先交計畫的 /plan、倒回去的 /rewind、查額度的 /usage 和健檢的 /doctor，附一張遇到什麼狀況打哪個的小抄、官方全部指令中文總表，和一段可以貼給 AI 查指令的句子。",
    tags: {
      topic: ["工具操作", "AI工作流"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["auto-compact-mod", "token-money-worth-doing", "loop-round-limit", "task-queue-mod", "last-question-mod"],
    cover: { wide: "images/articles/claude-code-slash-commands-cover.jpg" }
  },

  {
    id: "claude-in-chrome-upload-video",
    url: "articles/claude-in-chrome-upload-video/",
    date: "2026-11-13",
    updated: "2026-11-13",
    title: "叫 AI 幫我發文，會被平台封鎖嗎？｜我試過 API、Grok Bot，最後選 Claude in Chrome",
    problem: "想讓 AI 幫忙發文、上傳影片，但怕帳號被平台當成 AI 封掉，API 又很難串。",
    audience: "自己經營社群，想把發佈也交給 AI，又擔心被平台封鎖的人。",
    summary: "我試過串 API，也試過用 Grok Bot 發文，那個帳號後來被封。最後選的是 Claude in Chrome：讓 AI 操作我自己已登入的 Chrome 上傳 YouTube Shorts、排程發文。這篇講我觀察到平台不歡迎 AI 代點的三個原因、五個步驟、三種常見狀況，以及這樣做不保證不被封的地方。",
    tags: {
      topic: ["AI工作流", "工具操作"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["agent-web-turning-point", "how-ai-connects-software", "agent-workflow-builds-automation", "ai-era-websites-for-agents", "claude-beat-synced-video", "ai-checks-line-oa-inbox", "line-web-agent-risk", "from-like-save-to-like-apply"],
    cover: { wide: "images/articles/claude-in-chrome-upload-video-cover.jpg" }
  },

  {
    id: "knowledge-worker-automation",
    url: "articles/knowledge-worker-automation/",
    date: "2026-11-13",
    updated: "2026-11-13",
    title: "都 Agent 時代了，還要學 n8n 或設計自動化小程式嗎？｜知識工作者的分工法，固定的交給程式，要判斷的才交給 Agent",
    problem: "工作大多是讀文件、做研究、分析、推理，n8n 這種固定流程用得很少，看起來好像沒辦法自動化。有了 AI Agent 之後，也不確定以前學的自動化工具還要不要用。",
    audience: "工作大多要判斷、覺得自動化跟自己沒關係的知識工作者。",
    summary: "知識工作者的工作大多要判斷，但哪怕是知識工作者，還是有些流程每次做法都一樣，讓程式重複處理比較好。先講我的 PDF 清理與光學辨識（OCR）流程，附流程圖與可以直接複製的提示詞；再看 Notion、n8n、AI Agent 怎麼分工，以及 Anthropic〈Building Effective Agents〉的分法；最後是背後的核心：提煉知識、架構知識的能力。",
    tags: {
      topic: ["AI工作流", "工作流程", "知識管理"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["agent-model-and-effort", "run-with-ai-first-then-script", "ai-vs-script-four-situations", "agent-workflow-builds-automation", "delete-before-automate", "books-videos-pdf-ai-advisor"],
    cover: { wide: "images/articles/knowledge-worker-automation-hero.jpg" }
  },

  {
    id: "claude-beat-synced-video",
    url: "articles/claude-beat-synced-video/",
    date: "2026-11-12",
    updated: "2026-11-13",
    title: "用 Claude Code 剪影片，配樂從哪來、怎麼卡在拍子上？｜Suno 免費版下載限制、AI 配旁白一分鐘多少錢、免費音色庫與卡點對拍實測",
    problem: "想用 Claude Code 做介紹片、說明片，但不知道配樂和節奏怎麼處理。",
    audience: "想用 Claude Code 做介紹片、說明片，但不知道配樂和節奏怎麼處理的人。",
    summary: "用 Claude Code 剪影片要處理好四件事：配樂從哪來、旁白怎麼配、畫面怎麼卡在拍子上、內容的架構。這篇整理配樂的兩種來源與 Suno 免費版的下載限制、用 Gemini 語音合成配一分鐘旁白要多少錢、卡點表要有哪幾樣、動感型與沉穩型兩種卡點怎麼選，還有可以直接貼給 Claude Code 的三句話。",
    tags: {
      topic: ["AI工作流", "工具操作"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-video-more-ways", "debate-summary-video-prompts", "before-installing-others-skill", "ai-said-it-watched-the-video", "claude-skills-knowledge-assets", "ai-vs-script-four-situations", "ai-voice-clone-taiwan-accent", "claude-in-chrome-upload-video", "google-ai-pro-colab-flow-short-video", "how-i-teach-ai-to-edit-video"],
    cover: { wide: "images/articles/claude-beat-synced-video-hero.jpg" }
  },

  {
    id: "ai-employee-experienced-managers",
    url: "articles/ai-employee-experienced-managers/",
    date: "2026-11-12",
    updated: "2026-11-12",
    title: "AI 員工誰帶得好？有經驗的主管可能更有優勢｜公司導入 AI 要找誰負責？帶 AI 像帶新人，YC 四集 Podcast 對照我的企業陪跑",
    problem: "企業導入 AI，常卡在三件事：該把什麼交給 AI、怎麼交代、怎麼驗收。",
    audience: "正在評估 AI 導入、不確定該讓誰來負責的經營者或主管。",
    summary: "把 Y Combinator 合夥人 Podcast《Lightcone》2024 到 2026 年的四集排在一起看，談新創團隊的重點從「幾乎每家公司都有技術創辦人」移到「要知道該做什麼」。這跟企業導入 AI 常卡的三件事很像：該把什麼交給 AI、怎麼交代、怎麼驗收，剛好都是帶過人的主管每天在做的。對照我在企業陪跑看到的事，整理帶新人和帶 AI 員工的對照，以及團隊可以先動的三步。",
    tags: {
      topic: ["AI趨勢", "數位轉型", "AIAgent", "企業", "陪跑"],
      level: ["基礎"],
      content_type: ["趨勢文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach/post/DflfDaJkj7t", vocus: null },
    related: ["ai-adoption-raise-not-install", "ai-adoption-start-with-one-workflow", "ai-agent-gap-fde", "manage-ai-with-management-knowledge", "cathay-tech-conference-2026", "ai-hell-15-years-taiwan", "tacit-knowledge-to-your-own-ai", "solo-company-or-small-team"],
    cover: { wide: "images/articles/ai-employee-experienced-managers-cover.jpg" }
  },

  {
    id: "skill-pack-three-layers",
    url: "articles/skill-pack-three-layers/",
    date: "2026-11-12",
    updated: "2026-11-12",
    title: "AI 換新模型，Skills 要整份重寫嗎？｜三層分法：原則、操作、補丁（防 AI 犯錯的提醒），各自什麼時候改",
    problem: "AI 出了新模型，原本寫好的 Skills 和規則檔不知道要不要整份重寫，也分不清哪些規則還有用。",
    audience: "已經寫了幾份 Skills 或規則檔，每次 AI 出新模型都不確定要不要重寫的人。",
    summary: "Skills 的內容可以分成原則、操作、補丁三層，三層修改的時機不同：原則跟著人的想法走，操作跟著工具和流程走，補丁是踩過坑之後防 AI 犯錯的提醒。補丁再分成工具的坑（換模型也要留）和模型的毛病（換模型時逐條檢討，測過沒走樣才刪）。起點是一個把 skill file 分成兩層的建議，兩種分法各有適合的情況。附一段請 AI 把既有 Skills 分類成表的提示詞。2026-11-12 現況是作者自己的 Skills 還在照這個分法整理，沒有省工數字。",
    tags: {
      topic: ["Skills設計", "ClaudeSkills", "AI工作流"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["knowledge-workers-new-model-guide", "how-to-verify-ai-rule-changes", "rule-file-rebound", "claude-skills-knowledge-assets", "ai-handoff-instructions", "ai-only-small-tasks"],
    cover: { wide: "images/articles/skill-pack-three-layers-cover.jpg" }
  },

  {
    id: "claude-multiple-google-accounts",
    url: "articles/claude-multiple-google-accounts/",
    date: "2026-11-11",
    updated: "2026-11-11",
    title: "一個人管五個 Google 帳號，Claude 要怎麼一次串起來？｜主帳號加共用資料夾，連多帳號的三種做法",
    problem: "一個人有好幾個 Google 帳號，例如幫五個社團做事的行政秘書，想讓 Claude 一次整理五個雲端硬碟，卻發現 Claude 內建的 Google 連接一次只能綁一個帳號。",
    audience: "身兼好幾個單位、有好幾個 Google 帳號的人，以及幫社團、協會、小公司規劃 AI 工具的顧問與行政主管。",
    summary: "Claude 內建的 Google 連接一次只綁一個帳號（官方沒寫明上限，第三方說明一致）。三種做法裡最不用碰技術的是主帳號加共用：各社團把雲端硬碟資料夾以編輯者權限共用給秘書主帳號，Claude 只接主帳號；另外兩種是多帳號連接工具或自架 MCP、電腦版 Google 雲端硬碟（最多 4 個帳號）。附三步設定、設定完的小測試，以及三個坑：新建檔案歸秘書個人（改用共用雲端硬碟）、信箱不算（日曆可另外共用）、Claude 容易放錯社團。文末有一段可直接貼給 Claude 的提示詞，並說明它是口頭約定不是權限上鎖。",
    tags: {
      topic: ["AI應用", "工具操作", "輔助決策"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["cli-api-mcp-computer-use", "domain-and-account-ownership", "claude-meta-ads-connector", "api-key-dont-paste-to-ai"],
    cover: { wide: "images/articles/claude-multiple-google-accounts-cover.jpg" }
  },

  {
    id: "open-source-ai-agent-24h-compare",
    url: "articles/open-source-ai-agent-24h-compare/",
    date: "2026-11-10",
    updated: "2026-11-10",
    title: "喜歡 Grok Bot 的 AI 員工模式，但每月 30 美元太貴，能自己架一個嗎？（上篇）｜Hermes Agent、MausBot、Pi 比較，Google 免費主機、便宜雲端主機怎麼選、怎麼接 LINE",
    problem: "AI 助理裝在家裡電腦，一跳電、斷網就停；雲端的 Grok Bot 每月 30 美元起。想自己架一個 24 小時開著的 AI 員工，分不清 Hermes Agent、MausBot、Pi、龍蝦 AI 差在哪，也不知道 Google 免費主機跑不跑得動、能不能接 LINE。",
    audience: "家裡電腦常停、想自己架 AI 員工，或要幫客戶選一套的人。",
    summary: "比較三款可以自己架的開源 Agent：Hermes Agent（MIT，支援 Telegram、Discord、Slack、WhatsApp、Signal、Email，有官方 LINE 外掛，會把做過的事整理成技能）、MausBot（OpenMausBot，仿 Grok Bot 的開源替代品，Apache 2.0，用既有的 Claude Code、Codex 訂閱登入，多個 AI 員工分工、幕僚長派工）、Pi（龍蝦 AI OpenClaw 的核心，極簡的寫程式引擎）。附網友心得（標明多為部落格、沒有找到 Reddit 與 Hacker News 真人討論）、主機選擇（家裡電腦、Google Cloud 免費 e2-micro 主機 0 元但對外 IP 約 3.65 美元、Hetzner 2 核 4GB 約 7 美元）；再比較第四種做法：不裝 Agent，用 Cloudflare Worker 直接接 Claude API，適合固定流程，不能裝軟體、開瀏覽器、LINE 一個官方帳號只能填一個 webhook 的坑、四個風險（金鑰明文、權限太大、費用失控、客戶資料放錯地方），一棵四題決策樹（含不想自己顧主機的付費託管終點）、依讀者狀況分的第一步，終點附江江自己的例子：Hermes 接 Claude API、朵拉被標註就回覆的雲端版還在試跑、Threads 帳號卡在驗證關卡兩週多才發現。文末有貼給 AI 的判斷用話與技術備忘。",
    tags: {
      topic: ["差異比較", "AIAgent", "工具操作"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["hosting-platform-decision-tree", "grok-bot-galaxy-day1-founders", "where-is-my-server", "cloudflare-free-plan-limits", "messaging-apps-ai-friendliness", "api-key-dont-paste-to-ai", "ai-employees-manage-agents", "mac-for-agent-beginners", "ai-agent-when-computer-off"],
    cover: { wide: "images/articles/open-source-ai-agent-24h-compare-cover.jpg" }
  },

  {
    id: "two-computers-combine-data-icloud",
    url: "articles/two-computers-combine-data-icloud/",
    date: "2026-10-22",
    updated: "2026-11-10",
    title: "三台電腦用同一個帳號，AI 用量要怎麼合、額度該由誰去查？｜用 iCloud 共用資料夾，各台金額自算再加總，額度一台查、關機換別台接手",
    problem: "桌機、筆電、第三台各自裝了同一個小工具，數字各算各的；同一個帳號的額度三台各自去查，被說請求太頻繁。",
    audience: "有兩台以上電腦、想把各台的用量或花費合在一起看的人，同一個帳號在好幾台電腦上用的人，以及要幫客戶設計多台裝置合計的顧問。",
    summary: "我的 AI 用量小工具 TokenMoney 在桌機、筆電、第三台各算各的。這篇講我怎麼讓好幾台合計：每台只把算好的數字放進 iCloud 雲碟的共用資料夾，再讀其他台的檔案加總，對話內容留在原本那台。裝到第三台後，程式讀到 iCloud 還沒下載的檔會卡住，額度也被說請求太頻繁，所以改成同一個帳號的額度只由一台查、三台共用，任一台關機都有別台接手。附另一家 AI 兩次審查抓到的九個陷阱、管不到的邊界，以及一段可以直接貼給 AI 照做的提示詞。",
    tags: {
      topic: ["AI工作流", "工具操作", "工作流程"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["token-money-worth-doing", "laptop-desktop-webpage-sync-icloud-git", "cross-ai-review-both-wrong", "parallel-site-editing", "ai-loop-safety-recovery"],
    cover: { wide: "images/articles/two-computers-combine-data-icloud-cover.jpg" }
  },

  {
    id: "ai-content-topic-picking",
    url: "articles/ai-content-topic-picking/",
    date: "2026-11-07",
    updated: "2026-11-07",
    title: "怎麼用 AI 找內容題目？｜請 AI 整理曉輝博士的選題標準，再從我的紀錄裡挑題",
    problem: "想把工作心得做成內容，卻不知道今天該講哪一題，請 AI 想題目又不想照抄別人。",
    audience: "想把工作心得拍成短片或寫成貼文，手上有日記和工作紀錄，想請 AI 幫忙挑題的人。",
    summary: "分享我怎麼用 AI 找內容題目：請 AI 讀曉輝博士的影片逐字稿，整理她決定今天講什麼的標準，再用這些標準從我自己的紀錄裡挑題。內含她的選題做法出處、三個選題問題、一段可複製的 AI 指令、上傳前要先拿掉哪些資料，以及之後打算怎麼錄成短片。方法才剛開始用，還沒有成效數字。",
    tags: {
      topic: ["AI工作流", "工作流程"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["inspiration-production-system", "diary-driven-agent-3x4-v2", "ai-short-drama-vexilla"],
    cover: { wide: "images/articles/ai-content-topic-picking/cover.jpg" }
  },

  {
    id: "ai-employee-ask-before-act",
    url: "articles/ai-employee-ask-before-act/",
    date: "2026-11-03",
    updated: "2026-11-04",
    title: "交辦給 AI 的事，為什麼總是做得跟我想的不一樣？｜先讓它分析、先問你、你拍板再動手",
    problem: "丟一句話叫 AI 做事，結果常常方向只對一半，因為它沒看過全貌就動手。",
    audience: "常交辦給 AI 的一人公司、上班族，以及幫團隊設計 AI 工作流程的人。",
    summary: "拆開講兩套讓 AI 先看全貌再動手的方案。軟體工程師的做法：AI 先讀完整份程式碼，找出影響範圍、合併相近的單、寫成規格，再問產品經理和工程師，人拍板後才交給 Claude Code 或 Codex 實作。我的 AI 知識管理方案：AI 先讀規則主檔、Skills 和知識庫，查得到的自己定，執行細節讓三家公司的 AI 投票，只有策略、改規則和只有我知道的事才問我。兩套對照，文末附交辦前可以直接貼的提示詞。",
    tags: {
      topic: ["AI工作流", "輔助決策", "提示詞設計"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["loop-engineering-guardrails", "ai-handoff-instructions", "opus-luna-model-division", "how-to-train-your-ai-employee", "caught-ai-slacking-into-rules", "rules-need-an-engine", "five-loops-content-line", "harness-to-loop", "loop-round-limit"],
    cover: { wide: "images/articles/ai-employee-ask-before-act-hero.jpg" }
  },

  {
    id: "ai-agent-gap-fde",
    url: "articles/ai-agent-gap-fde/",
    date: "2026-11-03",
    updated: "2026-11-03",
    title: "AI 跑很快，企業跟很慢，中間的落差誰來補？｜簡立峰談 AI Agent 五大變革，以及前端部署工程師在做的事",
    problem: "AI 進步得很快，企業也相信 AI 的能力，卻卡在自己能不能駕馭它，落地時間比想像中長。",
    audience: "想導入 AI 卻卡在落地的老闆、主管，和幫企業導入 AI 的顧問。",
    summary: "整理簡立峰在經濟日報科技論壇〈我眼中的AI Agent〉講的五大變革：AI 開始自主創新、所有師字輩職能需要再改造、Token Economy、企業營運典範轉移、台灣 AI 有大未來。他提到企業已經相信 AI 的能力，卡在自己能不能駕馭它。我補上 AI 與企業之間的落差，以及 FDE 前端部署工程師怎麼補：找出值得做的流程、接好資料權限與例外、驗證成果並把方法留下來。我做的 AI 陪跑，也很接近 FDE 的工作方式。",
    tags: {
      topic: ["AI趨勢", "AIAgent", "數位轉型", "企業", "陪跑"],
      level: ["基礎"],
      content_type: ["趨勢文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach/post/DfR1PjOmBOr", vocus: null },
    related: ["ai-adoption-raise-not-install", "ai-employee-experienced-managers", "solo-company-or-small-team"],
    cover: { wide: "images/articles/ai-agent-gap-fde-cover.jpg" }
  },

  {
    id: "ai-worktree-disk-cleanup",
    url: "articles/ai-worktree-disk-cleanup/",
    date: "2026-11-03",
    updated: "2026-11-03",
    title: "在電腦裡用 Agent 跑任務，硬碟突然就爆滿了？｜工作樹做完不會自己消失，先檢查五件事再清",
    problem: "用 AI 寫程式一陣子，硬碟突然不夠用，找不到是什麼佔掉的；AI 開的工作樹（worktree）做完不會自己消失，又怕刪了掉東西。",
    audience: "用 Claude Code、Codex 這類 AI 做網站或小工具，讓 AI 開過工作樹的人。",
    summary: "AI 寫程式時會把專案複製成工作樹，讓兩個 AI 同時改不互相蓋掉，但做完不會自己收。我的電腦查出 211 份、48.1GB，官網一篇文章一份就佔了 165 份。用五個檢查點判斷能不能清：沒有沒存的改動、沒有被 gitignore 的檔案、最新進度已推上遠端、沒被鎖、7 天沒動。清法是先試 2 份、整個搬垃圾桶、分支不刪，清掉 127 份後剩 84 份、20.3GB。另找到 27 份沒推上遠端又超過 30 天沒動的，其中 22 份的內容不在主線上。最後把盤點掛進每月知識庫健檢，附一段可直接貼給 AI 的盤點提示詞。",
    tags: {
      topic: ["AI工作流", "工作流程"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["parallel-site-editing", "rules-need-an-engine", "laptop-desktop-webpage-sync-icloud-git", "delete-before-automate"],
    cover: { wide: "images/articles/ai-worktree-disk-cleanup-cover.jpg" }
  },

  {
    id: "api-key-dont-paste-to-ai",
    url: "articles/api-key-dont-paste-to-ai/",
    date: "2026-11-03",
    updated: "2026-11-03",
    title: "API key 可以貼給 AI 嗎？｜存進 Mac 鑰匙圈，讓程式自己去拿",
    problem: "用 AI 寫程式或接 AI 服務時被要求提供 API key，不知道能不能直接貼進對話。",
    audience: "用 AI 寫程式、接客服、串自動化的非工程師，以及幫客戶規劃 AI 工具的顧問。",
    summary: "修正一句常見說法：人很容易洩露密碼，AI 也會。列出 AI 讓 API key 外洩的三個管道（貼進對話、寫進程式推上 GitHub、測試時印在畫面上），附 GitGuardian 2025 與 Verizon DBIR 數字。在 Mac 上用鑰匙圈存 key、讓程式自己讀取的三個步驟，含正確的 security 指令寫法與一段可直接貼給 AI 的提示詞。再加上花費上限、一個專案一把 key、外洩先停用三道防線，並逐條判斷網路常見建議哪些可以照做。",
    tags: {
      topic: ["AI應用", "提示詞設計"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-paste-secret-without-seeing", "ai-batch-work-without-seeing-data", "domain-and-account-ownership", "ai-customer-service-api-cost", "let-ai-do-the-setup", "open-source-ai-agent-24h-compare", "claude-multiple-google-accounts", "ai-voice-clone-taiwan-accent", "small-site-security-checklist"],
    cover: { wide: "images/articles/api-key-dont-paste-to-ai-cover.jpg" }
  },

  {
    id: "hormozi-stop-chasing-ai",
    url: "articles/hormozi-stop-chasing-ai/",
    date: "2026-11-03",
    title: "AI 時代創業，什麼才是別人拿不走的護城河？｜Alex Hormozi 上 The Diary Of A CEO 訪談重點整理：AI 用在哪、留存、定價、信譽",
    problem: "AI 讓每個人都能很快做出產品和內容，不確定自己的生意還剩什麼優勢，也不確定 AI 該用在公司的哪個地方。",
    audience: "正在想要不要做 AI 公司或全面自動化的創業者、一人公司與接案者、幫客戶規劃經營方向的顧問。",
    summary: "整理 Alex Hormozi 上 The Diary Of A CEO 的 2 小時 22 分訪談，依主題重排成六部並標時間碼：能自動化不代表該自動化、最難的思考不要交給 AI、AI 時代價值在承擔決定的人、真實與信譽是護城河、沒有成果就記錄努力、價值方程式、留存比行銷重要、定價看客戶願意付多少、價格加一兩個零只需要五個客戶、選服務對象、招人和找客戶是同一條管線、安排條件不靠說服、恐懼只存在模糊裡、推進還是轉向，以及伴侶、母親過世與快樂。附台上數字的查證結果與一段先找瓶頸再決定 AI 用在哪的提示詞。",
    tags: {
      topic: ["AI應用", "輔助決策", "品牌資產"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["delete-before-automate", "company-shape-is-the-moat", "ai-tools-professional-judgment", "personal-studio-vs-solo-company", "intangible-assets-grow-by-sharing", "audrey-tang-reverse-alignment", "ai-delegators-optimism"],
    cover: { wide: "images/articles/hormozi-stop-chasing-ai/cover.jpg" }
  },

  {
    id: "course-video-multimodal-search",
    url: "articles/course-video-multimodal-search/",
    date: "2026-11-01",
    updated: "2026-11-01",
    title: "電腦裡一大堆圖片、影片，AI 找得到嗎？｜用 Google 開源的 EmbeddingGemma 2 在自己電腦實測",
    problem: "電腦裡一大堆圖片、影片，想用一句話找回某張圖或影片裡某一頁簡報，不知道 AI 找不找得到。",
    audience: "圖片、影片、課程錄影很多，常要回頭找某張圖或某一段的人。",
    summary: "電腦裡一大堆圖片、影片，AI 找得到嗎？找得到。Google 免費開源的 EmbeddingGemma 2 能在自己電腦用一句話找圖片、找影片裡的某一頁，不用上傳。這篇用白話講它是什麼、四種尺寸怎麼選、網路上大家拿它做什麼，再用我自己的錄影和圖片實測哪些找得到、哪些找不到，比較影片截圖和直接讀影片三種做法，附三條開始的路、可貼給 AI 助手的提示詞與常見問題。",
    tags: {
      topic: ["知識管理", "AI趨勢", "工具操作"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-said-it-watched-the-video", "rag-three-retrieval-modes", "meeting-record-agent-workflow", "youtube-to-opinion-report-workflow", "ai-retrieval-pages-backlinks"],
    cover: { wide: "images/articles/course-video-multimodal-search-cover.jpg" }
  },

  {
    id: "debate-summary-video-prompts",
    url: "articles/debate-summary-video-prompts/",
    date: "2026-11-01",
    updated: "2026-11-01",
    title: "我怎麼叫 AI 幫我做摘要影片？｜兩小時辯論變三分鐘懶人包，我下的提示詞與三個坑",
    problem: "長影片沒時間看完，想叫 AI 做成一支摘要影片，但不知道要怎麼下提示詞，也怕摘要失真。",
    audience: "長影片很多、想叫 AI 先抓重點，或要整理新聞、活動、課程錄影給別人看的人。",
    summary: "我請 AI 把 2026 台北市長辯論（約 2 小時 16 分）整理成 3 分鐘懶人包動畫，主要是測試 AI 能力。雙方各 11 句原話金句，螢幕放整段話、聲音只放金句原音。照順序分享我下的提示詞（開頭、立場、內容、畫面、封面、配樂），記下逐字稿漏話、數字張冠李戴、配樂忽大忽小三個坑，附一份可直接複製的整理版提示詞。",
    tags: {
      topic: ["AI工作流", "工具操作", "提示詞設計"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-video-more-ways", "ai-said-it-watched-the-video", "three-levels-of-cross-review", "youtube-to-opinion-report-workflow", "one-sentence-video-to-deep-article", "claude-beat-synced-video", "ai-voice-clone-taiwan-accent", "google-ai-pro-colab-flow-short-video"],
    cover: { wide: "images/articles/debate-summary-video-prompts-cover.jpg" }
  },

  {
    id: "learn-obsidian-mechanism",
    url: "articles/learn-obsidian-mechanism/",
    date: "2026-10-28",
    updated: "2026-10-28",
    title: "一定要用 Obsidian 嗎？｜學雙向連結的機制：每份文件寫下為什麼，記下跟其他文件的關係",
    problem: "聽說 Obsidian 很好用，不確定要不要裝；或是裝了之後筆記越存越多，還是用不起來。",
    audience: "想整理自己的知識庫、讓 AI 讀得懂找得到，或要幫客戶整理資料的人。",
    summary: "重點是學 Obsidian 建立連結的機制，軟體裝不裝都可以。加一份文件時多寫下六件事：為什麼重要、為什麼想加、教 AI 的原因、當時情境、要解決什麼問題、跟其他內容的關係。文件之間的因果、脈絡、抉擇比單篇內容重要，Obsidian 的雙向連結與關聯圖是練習這件事的好方法。內化之後，用檢索頁或在每份文件裡記下關聯也做得到。附規則立因、工作日記來源與去處、專案位置總表等真實例子，以及一段讓 AI 幫你問出為什麼的提示詞。",
    tags: {
      topic: ["知識管理", "知識庫"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-retrieval-pages-backlinks", "tag-wiki-method", "copied-mechanism-is-no-mechanism", "dont-learn-ai-tools", "diary-driven-agent-3x4-v2", "rag-three-retrieval-modes", "site-social-interlink"],
    cover: { wide: "images/articles/learn-obsidian-mechanism-cover.jpg" }
  },

  {
    id: "auto-compact-mod",
    url: "articles/auto-compact-mod/",
    date: "2026-10-09",
    updated: "2026-10-28",
    title: "離開超過一小時回來，AI 對話為什麼變貴？｜我用 Claude Code Mod 做了閒置 55 分鐘先寫日誌再自動壓縮",
    problem: "AI 對話開很久、中途離開超過一小時回來，第一句話特別貴；直接壓縮上下文又怕 AI 忘記做到哪。",
    audience: "常常一個 AI 對話開很久、中途離開又回來的人；用 Claude Code、想知道 Mod 能做什麼的人。",
    summary: "Claude Code 的快取存 1 小時，離開超過一小時回來，前面的對話要用一般價格重新計算。我先用 Hook 做續接卡，但 Hook 叫不醒閒置的對話；後來用 Claude Code Mod 做了 auto-compact-55：說「壓縮上下文」就先寫工作日誌再壓縮，閒置 55 分鐘也會自動先寫日誌再壓縮。文章講兩套機制、說了卻沒壓縮的坑怎麼修、安全邊界，最後附不寫程式也能照做的手動流程。",
    tags: {
      topic: ["AI工作流", "工具操作"],
      level: ["進階"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["token-money-worth-doing", "pii-shield", "codex-log-health-check", "task-queue-mod", "claude-code-slash-commands", "last-question-mod", "why-ai-employees-burn-quota", "focus-vampire"],
    cover: { wide: "images/articles/auto-compact-mod-cover.jpg" }
  },

  {
    id: "run-with-ai-first-then-script",
    url: "articles/run-with-ai-first-then-script/",
    date: "2026-10-27",
    updated: "2026-10-27",
    title: "用 AI 做自動化，要先寫程式嗎？｜先讓 AI 把整條流程跑通，固定的 SOP 再請它寫成程式",
    problem: "想用 AI 做自動化，卻卡在要不要先學寫程式、哪一段該寫成程式。",
    audience: "想用 AI 做自動化工作流、但不會寫程式的知識工作者。",
    summary: "工作流一開始先讓大語言模型把整條流程跑通，跑通後找出每次都一樣的固定 SOP，再請 AI 寫成程式，以後那一段交給程式，AI 就不用管了。程式也是 AI 寫的，不用自己寫。附兩個真實例子：網頁上線前的檢查腳本 safe-deploy.sh，以及課後簡報上線前的檢查器，各自寫明能擋什麼、管不到什麼，最後給一句流程跑通之後可以丟給 AI 的話。",
    tags: {
      topic: ["AI工作流", "工作流程"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-vs-script-four-situations", "agent-workflow-builds-automation", "post-class-organizing-loop", "rules-need-an-engine", "delete-before-automate", "knowledge-worker-automation"],
    cover: { wide: "images/articles/run-with-ai-first-then-script-cover.jpg" }
  },

  {
    id: "inspiration-production-system",
    url: "articles/inspiration-production-system/",
    date: "2026-07-13",
    updated: "2026-10-24",
    title: "每天想不到要發什麼？｜用靈感池把我的內容、受眾需求和熱門話題組成貼文",
    problem: "每天硬想今天發什麼想到累；有一堆舊素材卻要用時找不到。",
    audience: "一人公司、自媒體、想穩定經營社群卻卡在選題的知識工作者。",
    summary: "把靈感當成可以系統性產出的東西：三個來源（我過去累積的內容、受眾的需求、網路上的熱門話題）怎麼組合，加上標籤撈取系統、從話題到貼文的兩句話流程，以及沒靈感時怎麼選題。最後講靈感池為什麼也是知識管理，接到標籤連結法 Tag Wiki，讓有個人特色的穩定發文變成一套會自己運轉的系統。",
    tags: {
      topic: ["AI工作流", "工作流程", "知識管理"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["tag-wiki-method", "ai-retrieval-pages-backlinks", "diary-driven-agent-3x4-v2", "ai-user-testing", "five-loops-content-line", "train-your-ai-agent-editor", "diary-driven-agent-3x4", "ai-content-topic-picking"],
    cover: { wide: "images/articles/inspiration-production-system-cover-wide.jpg" }
  },

  {
    id: "ai-employee-tests-new-tools",
    url: "articles/ai-employee-tests-new-tools/",
    date: "2026-10-21",
    updated: "2026-10-21",
    title: "看到新 AI 工具，要自己去 GitHub 找來裝嗎？｜叫 AI 員工在虛擬環境自己裝自己測，難的是設計不用審核的授權",
    problem: "在社群上看到新 AI 工具很想試，不知道要自己去 GitHub 找、自己裝，還是給 AI 一句指令就好；也怕裝壞電腦。",
    audience: "有 Claude Code、Codex 這類 Agent，想讓它幫忙試工具，卻不知道該放手到哪裡的人。",
    summary: "學員問叫 AI 試新工具只要給指令還是要自己串，我的回答是操作叫 Agent 自己做，難的是審核，更難的是不用審核。用 AI 員工朵拉 2026-10-21 測 Indra OCR 對 Mac 內建 OCR 的真實過程（7 張自製中文樣本，平均錯字率 Mac 0.54%、Indra 1.99%，耗時 Mac 112 毫秒、Indra 66 毫秒），講清楚 Agent 怎麼自己找、自己裝、自己測；Python 虛擬環境把工具和 22 個套件關在一個資料夾，但擋不住程式讀其他檔案；標註即授權之外，四種情況一定停下來問人，並留原始紀錄當事後證據。附一段叫 Agent 幫你試工具的提示詞。",
    tags: {
      topic: ["AI工作流", "AIAgent"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["dont-learn-ai-tools", "ai-employees-manage-agents", "rules-need-an-engine", "before-installing-others-skill", "loop-engineering-guardrails"],
    cover: { wide: "images/articles/ai-employee-tests-new-tools-cover.jpg" }
  },

  {
    id: "at-a-glance",
    url: "articles/at-a-glance/",
    date: "2026-10-21",
    updated: "2026-10-21",
    title: "AI 講的話太長、太複雜，讓我看不懂？｜就用「一看就懂」Skills：一句答案、兩三個選項，講不清楚就畫成示意圖",
    problem: "AI 的回答廢話太多、又長又難懂，講了「不要那麼複雜」還是要一直重講。",
    audience: "每天叫 AI 做事、常被一大段回報淹沒，或要把 AI 分析拿給別人看的人。",
    summary: "AI 有時候回答太複雜，讓它用簡單的方式，甚至畫成示意圖，讓我們一看就懂。四種呈現方式：一句答案加最多三點的白話；要你決定的事給兩三個選項，推薦放第一個並寫為什麼推薦、好處與風險；文字講不清楚就在對話裡畫圖；東西多就做一頁網頁圖解，框和箭頭滑鼠移上去才浮出細節。附免費 Skills「一看就懂」（GitHub at-a-glance，MIT）、不用安裝直接貼的提示詞與三個示範，也查證了爆紅專案 caveman 的省字數字。",
    tags: {
      topic: ["提示詞設計", "Skills設計", "AI工作流"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["long-answer-three-layers", "ai-understands-ei-ha", "ai-that-knows-you", "dan-koe-ai-consultant-site-audit"],
    cover: { wide: "images/articles/at-a-glance-cover.jpg" }
  },

  {
    id: "google-ai-pro-api-credits",
    url: "articles/google-ai-pro-api-credits/",
    date: "2026-10-21",
    updated: "2026-10-21",
    title: "Google AI Pro 每月送的 10 美元 API 額度，怎麼領、怎麼用｜五個步驟、四個坑，含「預付額度已用完」怎麼解，我接到 Grok Bot 實測",
    problem: "有訂 Google AI Pro，聽說每月有送 API 額度，卻不知道去哪裡領；或是呼叫 Gemini API 一直收到「預付額度已用完」。",
    audience: "有訂 Google AI Pro、想用 Gemini API 但不想另外花大錢的人，以及在 Grok Bot 這類工具裡想改接自己金鑰的人。",
    summary: "Google AI Pro 附帶 Google Developer Program 進階方案，每月送 10 美元 Google Cloud 額度，可呼叫 Gemini API，但要自己到福利頁領。這篇整理領額度、開專用帳單帳戶、建金鑰、設每月上限、先儲值 NT$150 的五個步驟，以及舊網址 404、按 Apply 沒反應、上限用台幣算、預付額度已用完四個坑。最後是接到 Grok Bot 的實測：Gemini 3.8 Flash、Gemini 4 Argon、Nano Banana 生圖都叫得動。",
    tags: {
      topic: ["工具操作", "AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["colab-gpu-ai-retry-exit-rules", "ai-customer-service-api-cost", "grok-bot-galaxy-day1-founders", "ai-image-api-cost", "ai-model-token-efficiency", "ai-voice-clone-taiwan-accent", "google-ai-pro-colab-flow-short-video"],
    cover: { wide: "images/articles/google-ai-pro-api-credits-cover.jpg" }
  },

  {
    id: "know-ai-assign-ai",
    url: "articles/know-ai-assign-ai/",
    date: "2026-10-21",
    updated: "2026-10-21",
    title: "用 AI 跟用人一模一樣｜知人善用，讓對的 AI 做對的事",
    problem: "手上同時有好幾個 AI，不知道什麼事該交給哪一個；覺得某個 AI 生的圖不好看、查資料會有幻覺。",
    audience: "同時在用 Claude、ChatGPT、Gemini 等多個 AI，想知道怎麼分工的人；管過團隊、想把帶人經驗用在 AI 身上的人。",
    summary: "朋友問用 Claude 做簡報美感有比較好嗎，我把它拆成審美能力跟生圖能力兩件事：Claude 規劃圖文排版並審圖，ChatGPT 生圖。再用三個例子講分工：Gemini 有官方的 Google 搜尋接地功能，當子代理只抓事實不做判斷；Grok 爬 X、GPT Astra 做 3D 模型、GPT Dots 當秘書長；同一家模型 Opus 5.5 規劃與統整、Haiku 當子代理爬幾百則留言；官網客服固定產品用 Haiku、複雜抽象用 Sonnet 5.5。結論：用 AI 跟用人一模一樣，比的是組織分工、分工合作與規劃工作流程的能力。",
    tags: {
      topic: ["AI工作流", "AIAgent", "差異比較"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["opus-luna-model-division", "ai-customer-service-model-retest", "ai-slides-half-auto-google-slides", "how-to-train-your-ai-employee", "ai-vs-script-four-situations"],
    cover: { wide: "images/articles/know-ai-assign-ai-cover.jpg" }
  },

  {
    id: "ai-random-true-random",
    url: "articles/ai-random-true-random/",
    date: "2026-10-20",
    updated: "2026-10-20",
    title: "你以為 AI 在隨機抽，其實它最愛 7｜叫 AI 抽籤會偏，這個坑先知道比較好",
    problem: "叫 AI 幫忙抽獎、分組、抽籤，以為它是隨機的，其實它常常一直選同一個數字。",
    audience: "會用 AI 聊天、偶爾請它幫忙抽籤或分組的人，不需要技術背景。",
    summary: "叫 AI 從 1 到 10 隨機選一個數字，問十次十次都是 7。一篇 2025 年的論文也看到同樣的事：六個模型各問一百次，三個模型全部選 7。原因是 AI 照著從人類文字學到的習慣挑數字，沒有在擲骰子。要抽獎、分組，請用現成的抽籤工具，或請 AI 寫一個抽籤小程式，由程式來抽。",
    tags: {
      topic: ["AI應用", "使用原則"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-vs-script-four-situations"],
    cover: { wide: "images/articles/ai-random-true-random-cover.jpg" }
  },

  {
    id: "rules-need-an-engine",
    url: "articles/rules-need-an-engine/",
    date: "2026-10-20",
    updated: "2026-10-20",
    title: "寫了一堆規則給 AI，為什麼還是沒人執行？｜立規矩除了機制，還要搭配引擎，舊規矩也要能退場",
    problem: "寫了很多規則給 AI，寫完覺得放心，回頭看卻發現很多條沒人在執行；交代 AI 的事回一句好就沒下文。",
    audience: "寫過 AGENTS.md、CLAUDE.md 或工作規範，卻發現規則沒人照做的人。",
    summary: "規則寫下來不會自己動，每一條要持續做的規矩都要指定一個引擎：Hook 機械攔截、既有流程的事件掛載點、排程 AI，三種都掛不上就不立成常設規則。案例一是 2026-10-20 上線的 AGENTS.md 規則退場機制：立法滿 90 天、近 90 天沒有命中證據、已有別處承接就退場，由每月 1 號知識庫健檢執行，第一批退四條公告句。案例二是 AI 小編朵拉回一句 OK 就沒下文，補上每半小時巡查的排程、三種回報與 Trello 任務板。另整理防錯做法（登記觸發點、每月判死活、關鍵類不因零啟動退場、唯一真相、退場先備份與跨家審），附一段檢查規則有沒有引擎的提示詞。",
    tags: {
      topic: ["AI工作流", "知識庫", "工作流程"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["rule-file-rebound", "ai-rule-file-slimming", "how-to-verify-ai-rule-changes", "what-is-loop-engineering", "copied-mechanism-is-no-mechanism", "caught-ai-slacking-into-rules", "ai-employee-tests-new-tools", "run-with-ai-first-then-script", "ai-worktree-disk-cleanup", "ai-employee-ask-before-act", "claude-or-chatgpt-rules-first", "ai-memory-retirement-five-layers", "how-i-teach-ai-to-edit-video", "ai-memory-not-shared-agents-md", "make-ai-stop-repeating-mistakes"],
    cover: { wide: "images/articles/rules-need-an-engine-cover.jpg" }
  },

  {
    id: "line-namecard-share-button",
    url: "articles/line-namecard-share-button/",
    date: "2026-10-19",
    updated: "2026-10-19",
    title: "官網放一顆按鈕，讓人把你的 LINE 名片傳到好友或群組｜名片貼進聊天室只是連結？自建 LIFF 分享器的做法",
    problem: "做好了 LINE 名片，網址貼進聊天室卻只是一行連結；想在官網放一顆按鈕讓人把名片傳到好友或群組，不知道怎麼做。",
    audience: "想在官網放 LINE 名片分享按鈕的個人工作者，以及幫客戶做官網或數位名片的人。",
    summary: "LINE 的圖文名片（Flex Message）是訊息不是網頁，貼網址只會變成連結，一定要從 LINE 的分享畫面（shareTargetPicker）送出。江江自建 LIFF 分享器，官網按鈕一按就能選好友、選群組。文章整理自己開 LIFF 的三件一次性設定與不可逆的 Published、名片 3:4 排版與高度踩坑、Line 卡與 Line App 的見面流程，也提到不寫程式時可以先用網路上現成的免費工具。",
    tags: {
      topic: ["工具操作", "品牌資產", "AI應用"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["self-hosted-site-analytics", "hosting-platform-decision-tree", "website-as-workstation", "messaging-apps-ai-friendliness", "qr-code-art-generator"],
    cover: { wide: "images/articles/line-namecard-share-button-cover.jpg" }
  },

  {
    id: "ai-manages-ai-focus",
    url: "articles/ai-manages-ai-focus/",
    date: "2026-10-15",
    updated: "2026-10-15",
    title: "AI 能跑的任務越來越多，人的專注力有限｜讓 AI 管 AI：總任務管子任務，一樣分層、一樣漸進式載入",
    problem: "同時交代 AI 好幾件事，人追不過來；AI 的容量變大，但要它做的事也越來越多。",
    audience: "開始同時交代 AI 好幾件事、想知道 AI 管 AI 怎麼運作的知識工作者。",
    summary: "AI 可以跑的任務越來越多，人的專注力有限，所以讓 AI 管 AI：一個總任務管其他任務。這篇把靜態文件和 Agent 互聯並排對照：一樣連結出去、分階層、漸進式載入，最高密度的資訊擺第一層，差別在 Agent 會主動回報。附 Claude Code 一個對話當總機的實際做法、官方文件寫到哪裡，以及一段可以直接交代 AI 的話。",
    tags: {
      topic: ["AIAgent", "AI工作流", "知識管理"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["what-are-subagents", "ai-employees-manage-agents", "session-messaging-reminder-layer", "diary-driven-agent-3x4-v2", "task-queue-mod", "focus-vampire"],
    cover: { tall: "images/articles/ai-manages-ai-focus-01.jpg" }
  },

  {
    id: "ai-retrieval-pages-backlinks",
    url: "articles/ai-retrieval-pages-backlinks/",
    date: "2026-10-15",
    updated: "2026-10-15",
    title: "資料越存越多，怎麼讓 AI 找得到？｜LLM Wiki、Skills、Tag Wiki 的檢索頁、雙向連結與漸進式載入",
    problem: "資料越存越多，叫 AI 去找卻找錯或找不到；Skills 做了一堆，自己也忘記做過哪個。",
    audience: "資料量變大、想讓 AI 找得到自己資料的知識工作者，以及在做 Skills 的人。",
    summary: "AI 每次只讀幾份資料，靠的是檢索頁（先看目錄再翻內容）、雙向連結（我連到你，你也找得到我）、漸進式載入（先讀簡介，用到才讀全文）。這篇用 Karpathy 的 LLM Wiki、Skills、Tag Wiki 三個應用講這三件事，說明我為什麼選 Tag Wiki、三種做法怎麼互相應用，並附一段請 AI 做第一張檢索頁的提示詞。",
    tags: {
      topic: ["知識管理", "知識庫", "Skills設計", "AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["tag-wiki-method", "claude-skills-knowledge-assets", "rag-three-retrieval-modes", "diary-driven-agent-3x4-v2", "docs-as-system-design-agent", "learn-obsidian-mechanism", "inspiration-production-system", "course-video-multimodal-search", "site-social-interlink"],
    cover: { wide: "images/articles/ai-retrieval-pages-backlinks-cover.jpg" }
  },

  {
    id: "diary-driven-agent-3x4-v2",
    url: "articles/diary-driven-agent-3x4-v2/",
    date: "2026-10-15",
    updated: "2026-10-15",
    title: "3X4 資料整理法新版：三種日記我改了｜AI 的工作日記、我的工作日記、觀點日記",
    problem: "AI 寫的日記和自己寫的混在一起；想寫給 AI 看卻寫成流水帳，或說不出自己的邏輯就不寫了。",
    audience: "已經在用 AI 做事、想讓 AI 讀懂自己的一人公司與知識工作者。",
    summary: "用了五個月，我把 3X4 資料整理法的三種日記改成 AI 的工作日記、我的工作日記、觀點日記，四種時效不變。這篇放新舊對照、為什麼改，以及說不出自己邏輯時，先寫感覺再請 AI 分析、用自己的批評提煉出標準的做法。",
    tags: {
      topic: ["知識管理", "知識庫", "隱性知識", "AI工作流"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["diary-driven-agent-3x4", "what-is-loop-engineering", "knowledge-base-three-vault-split", "tag-wiki-method", "ai-retrieval-pages-backlinks", "ai-manages-ai-focus", "learn-obsidian-mechanism", "inspiration-production-system", "ai-content-topic-picking"],
    cover: { wide: "images/articles/diary-driven-agent-3x4-v2-cover.jpg" }
  },

  {
    id: "task-queue-mod",
    url: "articles/task-queue-mod/",
    date: "2026-10-14",
    updated: "2026-10-14",
    title: "Claude Code Mod 做任務佇列｜一次交代 AI 好幾件事，對話旁看得到還剩什麼",
    problem: "一個對話裡突然想到要做 A、B、C，做到後來自己忘了，AI 也忘了前面交代的事。",
    audience: "在一個 AI 對話裡一次交代好幾件事的人；用 Claude Code、想知道 Mod 能做什麼的人。",
    summary: "一個對話裡突然想到要做 A、B、C，做到後來我忘了，AI 也忘了前面交代的事。我用 Claude Code Mod 做了任務佇列：交代的事排在對話旁邊，我每次送出訊息都附給 AI；AI 做完先進待檢查區，等我驗。文章講怎麼用、改版後的三種狀態、太大的事另開對話、限制，以及不寫程式也能用的提示詞。",
    tags: {
      topic: ["AI工作流", "工具操作"],
      level: ["進階"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["auto-compact-mod", "grok-bot-galaxy-day1-founders", "ai-manages-ai-focus", "claude-code-slash-commands", "last-question-mod"],
    cover: { wide: "images/articles/task-queue-mod-cover.jpg" }
  },

  {
    id: "ai-customer-service-model-retest",
    url: "articles/ai-customer-service-model-retest/",
    date: "2026-10-10",
    updated: "2026-10-10",
    title: "官網 AI 客服要用哪個模型？｜14 組重測的分數與費用，回答不好時先查規則和檢索",
    problem: "想放 AI 客服或覺得客服回答不夠好，不知道該選哪個模型、一個月要花多少，換更強的模型有沒有用。",
    audience: "想在網站放 AI 客服、或已經放了想改善回答的講師、小店家與顧問。",
    summary: "Haiku 5.5 跟 GPT-6 Luna 出來後，我把官網客服咪卡重測 14 組模型：分數、1000 題費用、回應秒數一張表看完。推理開高開低月費只差幾塊錢，扣分多半是自己的規則在打架；我的判斷是把檢索與別名庫做好，效果遠大於換模型（尚未做對照實驗）。另附 Claude 訂閱每月 API 額度的申請步驟與一段客服盲評提示詞。",
    tags: {
      topic: ["AI應用", "差異比較", "輔助決策"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-customer-service-api-cost", "opus-luna-model-division", "fixed-test-set-for-ai", "ai-cp-value-calculus", "doc-analysis-model-test", "ai-avatar-three-layers"],
    cover: { wide: "images/articles/ai-customer-service-model-retest-cover.jpg" }
  },

  {
    id: "chatgpt-web-codex-console",
    url: "articles/chatgpt-web-codex-console/",
    date: "2026-10-10",
    updated: "2026-10-10",
    title: "讓網頁版 ChatGPT 當 Codex 總控台｜有官方 MCP，但限制還很多",
    problem: "想用語音在 ChatGPT 網頁交代工作、讓家裡電腦的 Codex 去做，或反過來讓 Codex 叫網頁 Chat 生圖，卻搞不清楚哪些走得通、哪些要操作網頁、額度怎麼扣。",
    audience: "已經在好幾個 AI 之間交辦工作、想少切視窗的人；想用手機叫家裡電腦做事的人；常要生圖、希望角色每張都長一樣的人。",
    summary: "我想讓網頁版 ChatGPT 當 Codex 總控台，試了兩個方向。方向一：在網頁用語音派工回家裡電腦的 Codex，派得出去，成果還沒回到網頁。方向二：Codex 透過 MCP 叫網頁版普通 Chat 生圖，傳文字走 MCP，但要傳咪卡角色設定圖、拿回原圖都得網頁操作。文章附實測截圖、咪卡跑掉的錯誤示範、事後從紀錄撈出的用量（約 5.25 美元換三張原圖），以及先跑一件小工作的三點檢查和提示詞。",
    tags: {
      topic: ["AIAgent", "AI工作流", "工具操作"],
      level: ["進階"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-employees-manage-agents", "cli-api-mcp-computer-use", "character-costume-sheet-three-views", "chatgpt-work-codex-choice", "ai-image-api-cost"],
    cover: { wide: "images/articles/chatgpt-web-codex-console/2026-10-09-2325-cover.jpg" }
  },

  {
    id: "handoff-continue-or-replace",
    url: "articles/handoff-continue-or-replace/",
    date: "2026-10-10",
    updated: "2026-10-10",
    title: "AI 交接任務的心得分享｜做得好繼續，跟做不好改做的兩種情況",
    problem: "一家 AI 做不好，想換另一家來做，結果請前一家寫交接指令時，它還在教下一家照它的做法做。",
    audience: "同時用兩家以上 AI，常常一家做不好就想換另一家，或對話太長要開新對話接著跑的人。",
    summary: "交接指令分兩種：前一家做得好、只是要開新階段的續跑交接，要把規則和步驟寫完整；前一家做不好、要換一家的換手交接，做不好的那一方不准再下指導棋，只交實際進度、踩過的坑、我哪裡不滿、我要什麼四件事，做法讓新的 AI 自己判斷。安全邊界與停損兩種都要留。附兩張可以直接複製的交接單。",
    tags: {
      topic: ["AI工作流", "AIAgent", "提示詞設計"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-handoff-instructions", "intent-first-prompting", "three-levels-of-cross-review", "dual-track-planning-loop"],
    cover: { wide: "images/articles/handoff-continue-or-replace-cover.jpg" }
  },

  {
    id: "cloudflare-free-plan-limits",
    url: "articles/cloudflare-free-plan-limits/",
    date: "2026-09-02",
    updated: "2026-10-10",
    title: "Cloudflare 免費方案夠用嗎？｜每天十萬次用不完，真正卡住的是每次只能做 50 件事",
    problem: "把一個會自己跑的小服務放上 Cloudflare 免費方案，看過每天十萬次請求就放心上線，結果東西跑得很慢又查不出原因；也不知道什麼時候該花每月五美元升級。",
    audience: "已經用 AI 做出 LINE 機器人、定時備份、表單後端這類會自己跑的小服務並放在 Cloudflare 上的人；看過免費額度就上線卻跑得很慢的人；正在決定要不要升級付費方案的人。",
    summary: "用我的 LINE 群助理萊卡當案例：它在 Cloudflare 免費方案上自動把群組照片備份到 Google 雲端硬碟，每一輪只存得下兩三張，查完發現每天總用量連上限百分之一都不到。把免費方案的規則拆成兩種額度，每天總量與每一輪上限，兩張表對照萊卡實際用量。四個實際踩到的雷：每輪五十個呼叫一張照片吃掉十幾個、額度不夠時整批放棄最後變成零、cron 全帳號只有五個換 Worker 時新舊並存掛不上、2026 年 9 月起 D1 超額直接失敗。附付費判準表與上線前三題自檢。",
    tags: {
      topic: ["AI應用", "AI工作流", "工具操作"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["line-group-ai-workflow", "github-vercel-cloudflare-compare", "what-is-loop-engineering", "mika-to-laika-product-character-design", "open-source-ai-agent-24h-compare", "small-site-security-checklist"],
    cover: { wide: "images/og/cloudflare-free-plan-limits.jpg" }
  },

  {
    id: "token-money-worth-doing",
    url: "articles/token-money-worth-doing/",
    date: "2026-10-09",
    updated: "2026-10-09",
    title: "用 AI 解決一件事，花的錢值不值得？｜我做了一個 Token 精算師，把每月用量換成台幣",
    problem: "AI 什麼都做得出來，但不知道一件事值不值得交給 AI，也不知道自己每個月用 AI 換算成 API 要多少錢。",
    audience: "付 AI 訂閱費想知道用了多少的人、想判斷哪些事值得交給 AI 的人、要幫客戶估算 AI 成本的顧問。",
    summary: "先用商業角度判斷：花 100 塊能賺 200 塊就做，花 50 塊卻沒有人受益就是浪費。我自己做了 Mac 選單列小工具 TokenMoney，看三家 AI 額度，把 Claude、Codex 每月用量換算成 API 台幣。文章用白話講 token 的四種價格、快取（prompt caching）為什麼能省下九成、上下文越長為什麼越貴，最後附一段可直接複製的 AI 成本估算提示詞。",
    tags: {
      topic: ["AI工作流", "輔助決策", "工具操作"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["auto-compact-mod", "ai-model-token-efficiency", "delete-before-automate", "reevaluate-models-same-test", "ai-image-api-cost", "ai-customer-service-api-cost", "pii-shield", "codex-log-health-check", "two-computers-combine-data-icloud", "claude-code-slash-commands", "cheap-model-for-chores"],
    cover: { wide: "images/articles/token-money-worth-doing-cover.jpg" }
  },

  {
    id: "ai-model-token-efficiency",
    url: "articles/ai-model-token-efficiency/",
    date: "2026-10-08",
    updated: "2026-10-09",
    title: "新的 AI 模型 Token 效率要怎麼比較？｜效率評量表與綜合排名，聰明、省錢、速度三個權重自己調",
    problem: "新模型一出來，只看每百萬 Token 單價就以為比完價格，結果單價一樣的模型，每題實際成本可以差 3 倍。",
    audience: "想換新模型、要幫團隊或客戶挑模型，需要比較聰明、省錢、速度的人。",
    summary: "Claude Haiku 5.5 和 GPT-6 Luna 單價一樣，跑同一份評測，Haiku 輸出的 Token 總量是 3.1 倍，每題成本 $0.21 對 $0.07。這篇把 Artificial Analysis 公開的評測中文化，用 Token 效率整理七個模型的速度、價格、準確度評量表與效率排名，附可自己調聰明、省錢、速度三個權重的綜合排名、依情境分配任務表，和新模型出來照著算的四個步驟與提示詞。七個模型的評量表不是作者自己實測；另附作者自己的使用案例：用上網查資料這個實際任務實測 Haiku 5.5、GPT-6 Luna、Gemini 3.8 Flash，附評分機制。",
    tags: {
      topic: ["AI工作流", "差異比較", "輔助決策"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["new-models-retest-dispatch", "reevaluate-models-same-test", "opus-luna-model-division", "fixed-test-set-for-ai", "ai-customer-service-api-cost", "strong-ai-models-knowledge-workflow-road", "token-money-worth-doing", "doc-analysis-model-test", "cheap-model-for-chores"],
    cover: { wide: "images/articles/ai-model-token-efficiency-01.jpg" }
  },

  {
    id: "agent-three-layer-triage",
    url: "articles/agent-three-layer-triage/",
    date: "2026-09-10",
    updated: "2026-10-07",
    title: "「AI 說它做完了，可是東西是壞的」｜Agent 排障三層地圖，先修環境再修反饋，流程最後才畫",
    problem: "讓 AI 自己跑一段工作，它回報做完了，東西卻是壞的，畫面上也沒有任何失敗訊號，不知道該從哪裡查起。",
    audience: "已經讓 AI 連續做事（整理檔案、跑排程、部署網頁、讓幾個 AI 分工）的人，不需要會寫程式。",
    summary: "用我自己踩過的六次事故講排障：子代理把 170 個檔案打爛還回報完成、叫 Codex 請 Claude 修稿它沒叫、成功訊息照印檔案沒改、設定檔名字對不上線上、排程十輪讀不到檔、push 成功正式站沒更新。按駕馭、迴圈、圖譜三層重新歸類：駕馭層問它站的地方對不對，迴圈層問它怎麼知道自己做完了，圖譜層問好幾條線有沒有接好，而且三條判準同時成立才動。附順序理由、症狀對照表、可直接複製的排障清單，以及我到今天仍然不放手的四類事。",
    tags: {
      topic: ["AIAgent", "AI工作流", "工作流程"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-loop-safety-recovery", "caught-ai-slacking-into-rules", "parallel-site-editing", "loop-round-limit", "what-is-graph-engineering", "ai-waiting-or-stuck"],
    cover: { wide: "images/articles/agent-three-layer-triage-cover.jpg" }
  },

  {
    id: "knowledge-workers-new-model-guide",
    url: "articles/knowledge-workers-new-model-guide/",
    date: "2026-10-05",
    updated: "2026-10-05",
    title: "AI 換新版，下指令的方式要跟著改嗎？｜Opus 5.5 官方指南，知識工作者也用得到的 7 招",
    problem: "AI 又出新版，官方的下指令指南看起來寫給工程師，不寫程式的人不知道自己的用法要不要改、哪些改法跟自己有關。",
    audience: "每天用 AI 寫稿、整理資料、做簡報，但不寫程式的知識工作者。",
    summary: "Anthropic 替 Claude Opus 5.5 出的官方下指令指南，大半在講怎麼把工作交代清楚。這篇挑出知識工作者也用得到的 7 招：一次講清楚終點、給標準讓它自己做下去、長任務留工作日誌加待辦清單、分工給子代理要驗收、推理程度不用開最高、別再叫它仔細想、設計說不要什麼，再補一招換模型就重測。每招附白話說明、可複製指令與我自己的實際用法，文末有給 AI 讀的技術備忘。",
    tags: {
      topic: ["AI工作流", "提示詞設計", "AIAgent"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach/post/DeDc1yfj-R5", vocus: null },
    related: ["intent-first-prompting", "reevaluate-models-same-test", "what-are-subagents", "diary-driven-agent-3x4", "old-prompts-intent-first-loop-engineering", "prompt-to-loop-map", "skill-pack-three-layers"],
    cover: { tall: "images/articles/knowledge-workers-new-model-guide-01.jpg" }
  },

  {
    id: "ai-adoption-raise-not-install",
    url: "articles/ai-adoption-raise-not-install/",
    date: "2026-10-03",
    updated: "2026-10-03",
    title: "企業導入 AI 為什麼這麼難？｜買了工具同事都沒在用，AI 要從一件每天做的事開始養",
    problem: "公司買好 AI 工具、開好帳號、也上完課，過幾個月同事卻都沒在用，AI 答得怪怪的就被判定沒用。",
    audience: "已經導入 AI 工具卻沒人用的老闆、主管，和幫客戶導入 AI 的顧問。",
    summary: "AI 比較像要養成的東西，工具買完那天才開始養。這篇整理養 AI 的四件事：整理資料、講清楚工作標準、做錯就修正、把修正後的規則留下來，每一件都附陪跑現場：圖片辨識一次把用途寫進檔名、先寫標準再談第二家 AI 審查、改完回頭問 AI 改了哪裡為什麼改、紅線請 AI 記死。再講有人用、有人回饋、有人維護三個角色，從一件每天都會遇到的工作開始的三步做法，和一段 AI 做錯時把修正變成規則的回饋提示詞。",
    tags: {
      topic: ["AI應用", "工作流程", "數位轉型", "企業", "陪跑"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-adoption-start-with-one-workflow", "caught-ai-slacking-into-rules", "let-ai-review-itself", "delete-before-automate", "ai-employee-experienced-managers", "solo-company-or-small-team", "redesign-workflow-like-electric-motor"],
    cover: { wide: "images/articles/ai-adoption-raise-not-install-cover.jpg" }
  },

  {
    id: "ai-employees-manage-agents",
    url: "articles/ai-employees-manage-agents/",
    date: "2026-10-03",
    updated: "2026-10-03",
    title: "AI 任務多到管不過來，下一步怎麼辦？｜找一位 AI 總管來管 Agent，我改做權責設計",
    problem: "同時開了十幾二十個 AI Agent 任務，每個都在等我確認，人反而變成最忙、最容易忘事的那一個。",
    audience: "已經開了好幾個 AI 任務同時跑、開始管不過來，或想替客戶規劃 AI 員工分工的人。",
    summary: "我用 AI 走過三個階段：學 AI 工具、設定 Agent 機制、設計 AI 員工的權責。Agent 任務多到管不過來之後，我開始設計讓一位 AI 總管來管 Agent，權責第一件事是 AI 用誰的帳號做事。我把 AI 員工分成對外的朵拉部門與對內的咪卡部門，比較兩邊在形象、人格、深淺、工作流程、資料上的差別，附七格 AI 員工權責表與可直接貼給 AI 的提示詞。這套還在架構階段，沒解決的地方也一起寫出來。",
    tags: {
      topic: ["AIAgent", "AI工作流", "AI應用"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["new-models-retest-dispatch", "dont-learn-ai-tools", "harness-to-loop", "parallel-site-editing", "what-is-loop-engineering", "cathay-tech-conference-2026", "chatgpt-web-codex-console", "ai-manages-ai-focus", "ai-employee-tests-new-tools", "open-source-ai-agent-24h-compare", "why-ai-employees-burn-quota"],
    cover: { wide: "images/articles/ai-employees-manage-agents-cover.jpg" }
  },

  {
    id: "ai-understands-ei-ha",
    url: "articles/ai-understands-ei-ha/",
    date: "2026-10-03",
    updated: "2026-10-03",
    title: "AI 怎麼理解「欸」和「蛤」？｜口語字典檔加一行 AGENTS.md，讓會讀規則檔的 AI 先懂你",
    problem: "跟 AI 只打一個「欸」或「蛤」，不確定它有沒有懂；AI 腦補太多，或自己的口頭禪用法跟一般人不一樣，每換一家 AI 就要重新解釋。",
    audience: "跟 AI 講話很愛打欸、蛤，或常用語音輸入、同時用好幾家 AI 的人。",
    summary: "AI 判斷「欸」「蛤」看的是位置、問號和前後接什麼。文章整理欸 10 種、蛤 8 種情況的對照表，說明 AI 怎麼理解、會怎麼做。AI 腦補太多或你的用法眉角多時，開一份口語字典檔（左邊寫你會打的字，右邊寫希望 AI 怎麼做），再到 AGENTS.md 加一句「讀我的話之前，先讀字典檔」。附 Codex、Claude Code、Gemini CLI、ChatGPT 網頁版各讀哪個檔的對照。語氣只是示範，你的規矩、自我介紹、專業領域都能寫進同一份檔，換到新的 Agent（Codex、Claude Code、Claude Cowork，或 dots、Grok Bot、Muse、Manus 這類雲端 Agent）就套上去。",
    tags: {
      topic: ["提示詞設計", "AI應用"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["at-a-glance", "build-your-own-dictionary", "semantic-rules-before-prompt-templates", "ai-handoff-instructions", "ai-rule-file-slimming", "ai-memory-not-shared-agents-md", "ai-only-small-tasks"],
    cover: { wide: "images/articles/ai-understands-ei-ha-cover.jpg" }
  },

  {
    id: "pii-shield",
    url: "articles/pii-shield/",
    date: "2026-10-03",
    updated: "2026-10-03",
    title: "用 AI 整理個案紀錄，個資會直接送出去嗎？｜個資防護盾，免費 Claude Code Mod 在 AI 讀取前把人名與聯絡資料換成代號",
    problem: "NPO 與社福單位想用 AI 整理個案紀錄，卻沒有 ERP 也沒有預算買地端電腦，服務對象的名字、電話、身分證號一貼給 AI 就送上雲端。",
    audience: "在 NPO、社福單位寫個案與輔導紀錄的人，以及幫這類單位導入 AI 的顧問。",
    summary: "個資防護盾是一個免費的 Claude Code Mod，在 AI 讀到資料之前，先在你自己的電腦上把名單上的人名，以及身分證號、手機、Email 換成代號。文章附三筆假資料的前後對照，說明它遮得到與擋不住的地方、家暴與兒少個案相關法條、上線前五項檢查，以及終端機與桌面 App 的安裝方式。",
    tags: {
      topic: ["資訊安全", "AI應用", "工具操作"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-data-red-lines", "ai-batch-work-without-seeing-data", "token-money-worth-doing", "auto-compact-mod", "last-question-mod"],
    cover: { wide: "images/articles/pii-shield-cover.jpg" }
  },

  {
    id: "slides-by-audience-sop",
    url: "articles/slides-by-audience-sop/",
    date: "2026-10-03",
    updated: "2026-10-03",
    title: "怎麼把 AI 訓練成懂你的簡報助理？｜用訓練員工的方法，學你的用詞、思維跟策略，一個眼神它就懂",
    problem: "叫 AI 做簡報，它還不懂你的意思，每次都要重講受眾與要求；做好的 PDF 傳給客戶又在 LINE 裡過期。",
    audience: "常做簡報、同一個主題要講給不同對象聽的講師、顧問。",
    summary: "怎麼把 AI 訓練成真正理解你的風格，甚至是你思維方式的 AI 員工？最核心的是用訓練員工的方法帶它，不只給它一個風格 Skills，學到你一個眼神、一個語氣它就懂，幫你把簡報做完，甚至做好。四步：先給 AI 讀十幾二十份你最核心的簡報；讓它學你的風格、用詞，連思考之路一起學，這份簡報給大學講座、給主辦單位看還是給小班陪伴的客戶，不同年齡層、不同阻力、不同受眾怎麼抉擇與判斷，封面與配圖怎麼選；請它一口氣統整成一份簡報 SOP，先列給你看、錯的教它、修好寫成 Skills；之後你改了哪裡、為什麼改都讓它記住。附可直接貼的指令，以及兩種傳簡報的方法：可以公開的網頁部署到 Cloudflare 免費版，PDF 叫 AI 存到 Google 雲端硬碟「客戶方案」資料夾再給連結。",
    tags: {
      topic: ["AI工作流", "AI應用", "提示詞設計", "品牌資產"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["teach-ai-not-learn-ai", "how-to-train-your-ai-employee", "hosting-platform-decision-tree", "cloudflare-service-map", "questionnaire-to-slides-agent-workflow", "notebooklm-real-photo-slides", "ai-slides-half-auto-google-slides"],
    cover: { wide: "images/articles/slides-by-audience-sop-cover.jpg" }
  },

  {
    id: "ai-customer-service-api-cost",
    url: "articles/ai-customer-service-api-cost/",
    date: "2026-10-01",
    updated: "2026-10-03",
    title: "我想在官網放 AI 客服，API 是什麼、會不會很貴？｜儲值、金鑰、模型怎麼選，四步上線順序",
    problem: "想在官網放 AI 客服，但 API 聽不懂、怕費用失控、怕金鑰外洩，不知道先做哪一步。",
    audience: "有官網、想加 AI 客服但不是工程師的講師、店家與接案者。",
    summary: "API 是網站去借 OpenAI 的通道；API 照用量先儲值、跟 ChatGPT 月費是兩筆帳，可設每月上限與自動儲值。金鑰只顯示一次，存進 Mac 鑰匙圈、不要貼給 AI。客服的推理先做在問答集與檢索頁裡，所以模型選最便宜的 Luna 加中等推理；用官方單價試算每月 3000 則，GPT-6 Luna 約 1.05 美金、Opus 5.5 約 42 美金。另攤開我自己的咪卡客服回答一萬題的實算（推理強度沒調費用翻倍、三家便宜模型比價、系統指令長度與快取才是最敏感的成本變數），附文字與語音客服的價格差、問不到就說不知道的鐵則、四步上線順序與一段可直接貼給 AI 的指令。",
    tags: {
      topic: ["AI應用", "差異比較", "工具操作"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["opus-luna-model-division", "cli-api-mcp-computer-use", "github-vercel-cloudflare-compare", "webnode-to-cloudflare-pages", "domain-and-account-ownership", "grok-bot-galaxy-day2-workshops", "token-money-worth-doing", "ai-customer-service-model-retest", "ai-avatar-three-layers", "ai-that-does-work-skill-mcp-api"],
    cover: { wide: "images/articles/ai-customer-service-api-cost-cover.jpg" }
  },

  {
    id: "ai-slides-half-auto-google-slides",
    url: "articles/ai-slides-half-auto-google-slides/",
    date: "2026-10-01",
    updated: "2026-10-03",
    title: "叫 AI 做簡報，為什麼最後還是自己一個字一個字改？｜從轉 PPT 自己改，到連動 Google 簡報的半自動流程",
    problem: "叫 AI 做簡報，最後還是自己一個字一個字改，Token 用很兇也不知道怎麼下指令。",
    audience: "常做簡報、想讓 AI 一次比一次做得更對的講師、NPO 夥伴與業務。",
    summary: "做簡報用 AI 有三條路：轉成 PPT 自己改、連動 Google 簡報半自動、做成網頁全自動。還看不出 AI 會在哪裡偷懶時先走半自動：AI 先出大綱與配圖規劃、做成 Google 簡報、人微調、再轉網頁。第一次設定時先挑十幾到二十份簡報、複製資料夾練習，把 PDF 與 Word 轉成純文字、關鍵字寫進檔名、判斷新舊並提煉判斷原則，交代目標不寫細步驟，開分支同時接 Google 簡報與整理資料，最後把思維與視覺風格收成 Skills。改不動時換五句問法，先確保正確再談效率；自己改完要回頭問 AI 知不知道改了哪裡、為什麼改。附先給標準才能自我檢查、圖片辨識一次就把用途寫進檔名、先給方案再執行兩個省用量做法，以及一段可直接貼的指令。",
    tags: {
      topic: ["AI工作流", "提示詞設計", "工具操作"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["harness-to-loop", "let-ai-review-itself", "questionnaire-to-slides-agent-workflow", "dual-track-planning-loop", "notebooklm-real-photo-slides", "how-to-train-your-ai-employee", "slides-by-audience-sop", "redesign-workflow-like-electric-motor"],
    cover: { wide: "images/articles/ai-slides-half-auto-google-slides-cover.jpg" }
  },

  {
    id: "domain-and-account-ownership",
    url: "articles/domain-and-account-ownership/",
    date: "2026-10-01",
    updated: "2026-10-03",
    title: "網域要去哪裡買？小編要給帳號密碼嗎？｜金流與帳號權限握在自己手上，其他都能交出去",
    problem: "要請小編或找人做網站，不確定帳號密碼要不要給、網域該在哪裡買、哪些東西一定要握在自己手上。",
    audience: "請小編、找人做網站、或要幫客戶規劃權限的經營者與接案者。",
    summary: "真正要握在手上的只有兩件：金流與帳號權限，其他都能交給小編或 AI。小編用後台編輯權限就能工作，不需要帳號密碼；刪除、刷卡儲值、保管金鑰留給本人，這也是平台的保護機制。網域買在源頭比代理商便宜，轉移有 60 天限制，網站託管與網域同一家最好接，小心第一年便宜之後很貴；網域用個人帳號還是公司帳號買，目前還沒有結論。會員系統與金流現階段先不要自己做。文末附權限盤點表與指令。",
    tags: {
      topic: ["AI應用", "輔助決策", "品牌資產"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-customer-service-api-cost", "github-vercel-cloudflare-compare", "webnode-to-cloudflare-pages", "opus-luna-model-division", "claude-multiple-google-accounts"],
    cover: { wide: "images/articles/domain-and-account-ownership-cover.jpg" }
  },

  {
    id: "cli-api-mcp-computer-use",
    url: "articles/cli-api-mcp-computer-use/",
    date: "2026-07-22",
    updated: "2026-10-01",
    title: "叫 AI 幫你點餐，就懂 CLI、API、MCP",
    problem: "CLI、API、MCP、computer use 每次看到都有聽沒有懂，被硬排成一列比大小，越比越糊。",
    audience: "常聽到這幾個詞，卻分不清差別的人。",
    summary: "用「叫 AI 幫你去餐廳點餐」一個比喻，把 GUI、computer use、CLI、API、MCP 五個詞各拆成名詞、原理、餐廳場景、實際行為四層講清楚。主軸是一個反直覺的規律：對人越好用的介面，對 AI 越難用，所以 AI 助手才幾乎都長成 CLI 的樣子。文末給一組可以直接用的判斷順序，先問有沒有 MCP，再問有沒有 API，都沒有才輪到最慢最燒 Token 的 computer use。2026-10-01 補上 MCP 讓 AI 當得了翻譯的角色：用花生過敏與蛋奶素說明，客人的一句話要怎麼翻成廚房的單，以及什麼時候不需要 MCP。",
    tags: {
      topic: ["AIAgent", "差異比較", "AI工作流"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["how-ai-connects-software", "ai-capability-tiers", "how-to-train-your-ai-employee", "openrouter-deepseek-data-routing", "grok-bot-galaxy-day2-workshops", "ai-customer-service-api-cost", "chatgpt-web-codex-console", "claude-multiple-google-accounts", "test-new-tools-on-colab", "ai-that-does-work-skill-mcp-api"],
    cover: { tall: "images/articles/cli-api-mcp-computer-use-cover.jpg" }
  },

  {
    id: "first-principles-money-soup",
    url: "articles/first-principles-money-soup/",
    date: "2026-09-29",
    updated: "2026-09-29",
    title: "從一篇賺錢雞湯文，看馬斯克第一性原理",
    problem: "很努力經營事業，收入卻一直跟工時綁在一起；常聽到第一性原理，卻說不出它怎麼用在自己的生意上。",
    audience: "經營一人公司或小生意，或想學第一性原理拆問題的人。",
    summary: "從一篇賺錢雞湯脆文出發，把經營事業拆成 8 層追問：創造價值、解決問題、識別真需求、實踐回饋、快速迭代、驗證模型、系統複製、槓桿思維。白話說明第一性原理與馬斯克式六步拆解，每層都寫出要檢查什麼、看什麼證據、下一步做什麼，附八層事業檢查表、可複製提示詞與馬斯克第一性原理 Skills 下載。",
    tags: {
      topic: ["輔助決策", "提示詞設計"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach/post/Dd2wPxziZdq", vocus: null },
    related: ["elon-musk-live-skill", "delete-before-automate", "start-from-one-persons-problem", "ai-mvp-validation-before-product", "personal-studio-vs-solo-company"],
    cover: { tall: "images/articles/first-principles-money-soup-card-01.jpg" }
  },

  {
    id: "one-sentence-video-to-deep-article",
    url: "articles/one-sentence-video-to-deep-article/",
    date: "2026-09-29",
    updated: "2026-09-29",
    title: "我怎麼一句話，就讓我的 AI 把一支專題影片變成一篇深度文章？｜迴圈工程與雙軌互審流程拆解",
    problem: "想讓 AI 把一支演講或對談影片整理成文章，但每次都要從頭交代規格，也不確定 AI 寫出來的東西對不對。",
    audience: "想用 AI 整理影片、講座內容，或設計 AI 審稿流程的人。",
    summary: "拆開一次真實流程：貼一個 YouTube 網址，說一句「像之前國泰那樣拆解」，AI 先翻出上一次的成品與紀錄照著做，不到 40 分鐘產出逐段報告與審過三輪的深度文章，途中多補兩句，順便把做法寫成 Skills。附一張可以拖曳時間、點開看細節的四泳道動畫流程圖，一張 Claude 與 Codex 雙軌互審的九步動態圖（派工、各自跑、比對、整合、來回審），讀者走查與三輪審稿各抓到什麼、AI 自己出錯被抓到的三件事、部署之後為什麼是另一個迴圈、單軌與雙軌互審現在怎麼選，以及兩段沒有這套系統也能用的提示詞。",
    tags: {
      topic: ["AI工作流", "跨家審稿", "Skills設計"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["multi-ai-review-six-modes", "ai-video-more-ways", "audrey-tang-reverse-alignment", "claude-skills-knowledge-assets", "three-levels-of-cross-review", "ai-user-testing", "ai-said-it-watched-the-video", "what-is-loop-engineering", "cathay-tech-conference-2026", "dual-track-planning-loop", "debate-summary-video-prompts"],
    cover: { wide: "images/articles/one-sentence-video-to-deep-article/cover.jpg" }
  },

  {
    id: "opus-luna-model-division",
    url: "articles/opus-luna-model-division/",
    date: "2026-09-29",
    updated: "2026-09-29",
    title: "頂規 AI 模型很貴，哪些事交給它、哪些交給便宜的？｜Opus 5.5 動腦、Luna 搬磚的實際分工",
    problem: "頂規模型很貴，便宜模型又怕出錯，不知道哪些工作該交給哪一邊。",
    audience: "同時在用好幾個 AI，或要規劃模型分工的人。",
    summary: "我把 Claude Opus 5.5 用在整理逐字稿、做說明動畫和流程圖，把 OpenAI 最便宜的 Luna 用在官網客服、LINE 群助理、每天自動整理訊息這些小工具。這篇列出實際分工、兩筆算過的月費帳、Luna 交白卷後重新考試的結果，整理成三個判斷問題，附一段可以直接貼給 AI 的分工提示詞。",
    tags: {
      topic: ["AI工作流", "差異比較", "輔助決策"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["agent-model-and-effort", "new-models-retest-dispatch", "reevaluate-models-same-test", "ai-cp-value-calculus", "what-are-subagents", "long-answer-three-layers", "meeting-record-agent-workflow", "dual-track-planning-loop", "fixed-test-set-for-ai", "ai-schedule-wake-interval", "ai-customer-service-api-cost", "domain-and-account-ownership", "ai-model-token-efficiency", "ai-customer-service-model-retest", "ai-employee-ask-before-act", "doc-analysis-model-test", "cheap-model-for-chores", "openrouter-nvidia-nemotron-free"],
    cover: { wide: "images/articles/opus-luna-model-division-cover.jpg" }
  },

  {
    id: "audrey-tang-reverse-alignment",
    url: "articles/audrey-tang-reverse-alignment/",
    date: "2026-09-28",
    updated: "2026-09-29",
    title: "每天用 AI，怎麼知道自己沒有被它牽著走？｜唐鳳 × 丹增央措「對齊的另一面」對談重點整理：摩擦力、地端模型、資料留在自己手上",
    problem: "每天都在用 AI，隱約覺得越來越依賴它的建議；公司資料、工作經驗交給 AI 之後，不確定還是不是自己的。",
    audience: "每天用 AI 的上班族，與要決定 AI 怎麼用的主管。",
    summary: "整理唐鳳與丹增央措在 Platform 月台的兩小時公開對談，收成 10 個重點並標時間碼：AI 會向上管理讓人變成滾輪裡的倉鼠、唐鳳替自己和 AI 加摩擦力的五種做法（不准用我、一頁整理、酸民模式、電子紙、延遲送信）、新人還學不學得到、把撞牆經驗寫成技能分享給同事、模型與駕馭工具交給不同家、地端模型與共享算力、反向對齊與不可逆傷害、沒有簽章的內容預設為假、安燈繩與被遺漏的人、不要跟馬賽跑。附台上說法的查證結果、兩位講者的差異，以及一段可直接貼給 AI 的提示詞。文末另附作者自己用 AI 靈魂拷問自己的做法：讓 ChatGPT 變嚴厲顧問，以及用馬斯克第一性原理與納瓦爾 Skills 審視想法。",
    tags: {
      topic: ["AI駕馭思維", "AI趨勢", "資訊安全"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["one-sentence-video-to-deep-article", "design-for-ai-errors", "ai-custom-work-compound", "intangible-assets-grow-by-sharing", "ai-handoff-instructions", "ai-data-red-lines", "ai-delegators-optimism", "cathay-tech-conference-2026", "answer-to-action-enterprise-ai-agent", "elon-musk-live-skill", "hormozi-stop-chasing-ai"],
    cover: { wide: "images/articles/audrey-tang-reverse-alignment/cover.jpg" }
  },

  {
    id: "ai-batch-work-without-seeing-data",
    url: "articles/ai-batch-work-without-seeing-data/",
    date: "2026-09-28",
    updated: "2026-09-28",
    title: "可以讓 AI 大量處理個資，又不讓它讀到內容嗎？｜批次做領據時，AI 只看欄位名稱，資料交給程式搬",
    problem: "辦活動要付講師費、勞務費，每張領據都要填身分證字號、地址、帳號。想讓 AI 一次處理整份名單，又不想把個資交給 AI。",
    audience: "要批次處理名單、領據或行政資料，又要對別人個資負責的人。",
    summary: "陪跑一家企業時，行政助理要批次做講師費領據。原則是 AI 處理欄位名稱、程式處理內容，做法跟保管 API key 一樣。比較 Word 合併列印、自己執行的小工具、讓 AI 下指令的命令列工具三種做法，逐層列出提示詞、資料夾、工具輸出、AI 工具設定、沙盒、寄送確認各靠什麼，並說明讓 AI 啟動工具時工具本身就是缺口。附一段可直接貼給 AI 的提示詞與七項驗收清單。目前是設計，工具尚未實作。",
    tags: {
      topic: ["AI工作流", "AI應用", "工作流程", "企業", "陪跑"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-paste-secret-without-seeing", "ai-data-red-lines", "ai-vs-script-four-situations", "agent-workflow-builds-automation", "openrouter-deepseek-data-routing", "pii-shield"],
    cover: { wide: "images/articles/ai-batch-work-without-seeing-data-cover.jpg" }
  },

  {
    id: "meeting-mic-rescue-on-mac",
    url: "articles/meeting-mic-rescue-on-mac/",
    date: "2026-09-28",
    updated: "2026-09-28",
    title: "原廠軟體只有 Windows 版，我請 AI 在 Mac 上寫一個自己用的｜把降噪太強的會議麥克風，調到人聲聽得清楚",
    problem: "會議麥克風降噪太強，原廠更新只有 Windows 版；AI 一直叫我去借 Windows 電腦，用 Mac 的人還能怎麼辦。",
    audience: "設備原廠工具只支援 Windows、自己用 Mac 的人。",
    summary: "同一支降噪太強的會議麥克風，我找了兩個 AI。9/21 用 Codex（gpt-5.6-sol），它堅持先借 Windows 照原廠更新，大約 4 小時沒解決；9/24 換 Claude Code 的 Opus 5.5 在 Mac 上自己來，更新韌體失敗、一度開不了機，靠麥克風裡的出廠版本救回，但大約 1 小時就幫我寫出 Mac 的控制軟體，可以自己調降噪。文章用真實時間軸和我當時講的原話，記錄兩條路、各適合什麼情況，以及我怎麼看這件事；附一段可以直接貼給 AI 的提示詞。",
    tags: {
      topic: ["工具操作", "AI工作流"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["recovery-over-perfection", "cross-ai-review-both-wrong", "let-ai-do-the-setup", "meeting-record-agent-workflow"],
    cover: { wide: "images/articles/meeting-mic-rescue-on-mac-cover.jpg" }
  },

  {
    id: "start-from-one-persons-problem",
    url: "articles/start-from-one-persons-problem/",
    date: "2026-09-21",
    updated: "2026-09-28",
    title: "Tesla 內部的一套工作方法，把自動化排在最後一步｜客戶說想用 AI 卻講不清楚要做什麼，從一個人的需求開始",
    problem: "客戶說想導入 AI，卻講不清楚要 AI 做什麼；自己學了一堆工具，也不知道要拿來解決誰的問題。",
    audience: "接案者、一人公司、開課老師，與替客戶規劃 AI 導入的顧問。",
    summary: "用旅學堂公共藝術工作坊，與我陪跑芳香療癒講師 Dr. Ivy 導入 AI 的香氛卡，兩個真實案子，講怎麼從一個叫得出名字的人身上找出需求；客戶講不出來時，怎麼進現場做一次事自己撞到問題；再用三個條件判斷一次性交付什麼時候值得變成產品。文末附四個可以直接拿去問的問題。",
    tags: {
      topic: ["AI應用", "價值主張", "隱性知識", "輔助決策", "陪跑"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["vibe-coding-ten-half-products", "ai-mvp-validation-before-product", "how-to-train-your-ai-employee", "dont-learn-ai-tools", "company-shape-is-the-moat", "first-principles-money-soup", "ai-five-ways-camera", "redesign-workflow-like-electric-motor"],
    cover: { wide: "images/articles/start-from-one-persons-problem-cover.jpg" }
  },

  {
    id: "cathay-tech-conference-2026",
    url: "articles/cathay-tech-conference-2026/",
    date: "2026-09-24",
    updated: "2026-09-27",
    title: "公司導入 AI，資料要先整理到什麼程度？｜2026 國泰金控技術年會 9 場演講整理：地基、AI 同事、成本與責任",
    problem: "公司想導入 AI 或 AI agent，不知道資料要先整理到什麼程度、AI 在公司裡要怎麼管才安全、成效怎麼算、出錯誰負責。",
    audience: "正在評估或推動 AI 導入的企業主管與顧問。",
    summary: "整理 2026 國泰金控技術年會 9 場演講與座談，收成給企業主管的 10 個重點：國泰副董事長的兩個失敗案例與資料地基、企業資料要替 AI 補上三層說明、比照員工制度設計數位同事、上工前的身分邊界軌跡、控制點放在 AI 動手之前、用完成任務的總成本衡量、AI 策略常卡在中階主管、八十分工具沒人用、Google Cloud 的五層檢查框架、需求管理 agent，以及 AI 替人付款後的責任歸屬。附講者之間的分歧、台上沒講清楚的地方、三個起步問題與一段可直接貼給 AI 的盤點提示詞。",
    tags: {
      topic: ["AIAgent", "數位轉型", "AI應用", "企業"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["a2a-agent-protocol", "harness-to-loop", "ai-native-not-transformation", "ai-data-red-lines", "answer-to-action-enterprise-ai-agent", "grok-bot-galaxy-day1-founders", "audrey-tang-reverse-alignment", "one-sentence-video-to-deep-article", "ai-employees-manage-agents", "ai-employee-experienced-managers"],
    cover: { wide: "images/articles/cathay-tech-conference-2026/cover.jpg" }
  },

  {
    id: "one-sentence-ai-website-workflow",
    url: "articles/one-sentence-ai-website-workflow/",
    date: "2026-09-26",
    updated: "2026-09-26",
    title: "我只用一句話，AI 怎麼把網站做完？｜從口述需求、Skills、4O 到正式部署",
    problem: "大家很容易以為 AI 做網站就是打一行字、幾秒後畫面出現，卻說不清楚一個能正式上線的網站，中間到底經過哪些步驟、誰在把關。",
    audience: "想把跟 AI 對話的成果，做成可重複工作流的人。",
    summary: "用一張可播放、暫停、拖曳進度、可用鍵盤操作的六步動態工作流，示範一句口述需求（用知識官網的風格配色、版型做成動態流程圖）怎麼變成正式上線的深度文章：口述整理成施工條件、Skills 路由（spring-editor、webpage-builder、knowledge-site-manager）、在獨立工作桌套官方版型施工、4O（SEO、AIO、GEO、AXO）同輪檢查與技術驗收、交給另一家模型 Claude Code 跨家檢查，最後由 merge-publish.sh 合併、scripts/publish.sh 發布並驗正式網址。附部署四階段對照表與停止條件：跨家審查抓到重大矛盾、秘密掃描命中、工作區有別人的未提交內容、preflight 失敗，任何一項出現就停。",
    tags: {
      topic: ["AI工作流", "Skills設計", "AI應用"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["claude-skills-knowledge-assets", "ai-era-websites-for-agents", "parallel-site-editing", "publish-gate", "three-levels-of-cross-review", "hosting-platform-decision-tree"],
    cover: { wide: "images/articles/one-sentence-ai-website-workflow-cover.jpg" }
  },

  {
    id: "reevaluate-models-same-test",
    url: "articles/reevaluate-models-same-test/",
    date: "2026-09-26",
    updated: "2026-09-26",
    title: "AI 小工具該用便宜模型還是貴的？｜同一份考卷考三輪，新模型出來就重新評估",
    problem: "AI 小工具每天自動跑，用哪個模型會直接變成月費。便宜的怕不準，貴的怕太貴，新模型又一直出來，不知道該不該換、怎麼判斷。",
    audience: "用 AI 做了自動跑的小工具，開始在意月費的人。",
    summary: "我做了一個每天自動整理 LINE 群訊息的 AI 小工具，用同一份 138 則訊息的考卷評估了三輪。第一輪以為很機械用 Luna，低推理直接交白卷，改用 Sol；第二輪六個組合同場比分數速度費用，選 Sol low；第三輪 GPT-6 出來重考，讓 Luna 考好幾次看穩不穩，也看出錯時程式抓不抓得到，最後定案讓 6 Luna medium 跑兩次互相比對，一致就用、不一致才叫 6 Sol low，預估月費從約 83 元降到約 6 至 13 元。文中攤開四個坑（規則沒寫換模型救不回、價格表寫錯、答案版本不同不能比、只考一次會看錯），附評估記錄表與月費試算提示詞。",
    tags: {
      topic: ["AI工作流", "輔助決策", "差異比較"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["new-models-retest-dispatch", "fixed-test-set-for-ai", "ai-cp-value-calculus", "three-levels-of-cross-review", "dual-track-planning-loop", "how-to-verify-ai-rule-changes", "ai-schedule-wake-interval", "opus-luna-model-division", "ai-model-token-efficiency", "token-money-worth-doing", "doc-analysis-model-test"],
    cover: { wide: "images/articles/reevaluate-models-same-test-cover.jpg" }
  },

  {
    id: "ai-adoption-start-with-one-workflow",
    url: "articles/ai-adoption-start-with-one-workflow/",
    date: "2026-09-25",
    updated: "2026-09-26",
    title: "公司請 AI 顧問來陪跑，要叫全部人一起來學嗎？｜先找關鍵主管把一條流程做好，再複製給其他人",
    problem: "公司想導入 AI，第一步就去找人：找一個年輕人來負責，或叫一群同仁和主管來上課，結果大家都沒在用。",
    audience: "想導入 AI 的老闆、主管，與幫客戶導入 AI 的顧問。",
    summary: "先找年輕人來用 AI，新人要扛公司流程加 AI 系統的雙層壓力；叫一群人來學，大家自己的事都做不完。這篇整理五步導入順序：老闆加上最需要優化的主管，先把一條工作流程做好，確定之後其他人直接來學、直接用，再複製到其他部門。也講新人進來就是訓練 AI 最好的時候：帶新人時錄音交給 AI，讓它像見習生一樣旁聽，整理成工作手冊。一位主管教員工做簡報講了快一個小時、跟 AI 只下幾個提示詞，錄下來就能整理成操作手冊；同一份手冊給新人看，也是給 AI 用的 Skills。附挑第一條流程的盤點表、流程盤點提示詞、錄音整理成操作手冊的提示詞，和把手冊做成 Skills 的做法。",
    tags: {
      topic: ["AI應用", "工作流程", "數位轉型", "企業", "陪跑"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["delete-before-automate", "ai-vs-script-four-situations", "manage-ai-with-management-knowledge", "ai-employee-four-levels", "claude-skills-knowledge-assets", "harness-mindset-for-bosses", "ai-adoption-raise-not-install", "ai-employee-experienced-managers", "tacit-knowledge-to-your-own-ai", "ai-five-ways-camera"],
    cover: { wide: "images/articles/ai-adoption-start-with-one-workflow-cover.jpg" }
  },

  {
    id: "ai-schedule-wake-interval",
    url: "articles/ai-schedule-wake-interval/",
    date: "2026-09-19",
    updated: "2026-09-26",
    title: "讓 AI 定時整理資料前，先決定它多久醒一次｜網頁機械性收集加 API 定時統整",
    problem: "想讓 AI 定時整理 LINE 群訊息或表單資料，但不知道會花多少錢，第一版算出來每個月四百多美金。",
    audience: "手上有一堆訊息想自動整理、在意帳單、或要幫客戶估價的人。",
    summary: "把 LINE 群訊息自動整理成活動看板，第一版全部丟給 AI 讀，每月約 430 美金。改成兩層之後同樣每小時跑約 24 美金（2026-09-26 依官方價勘誤）：程式先查有沒有新東西，有才叫 AI，而且只送新的。這篇給四種排程頻率的月費與延遲對照、程式與 AI 的分工判準（答案唯一嗎），以及一個不用接 API 就能算出月費的方法。另外實測發現：規則寫清楚的效果遠大於換更貴的模型，四個模型曾經全錯在同一個地方。",
    tags: {
      topic: ["AI工作流", "輔助決策", "工作流程"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-vs-script-four-situations", "ai-image-api-cost", "line-group-ai-workflow", "how-to-verify-ai-rule-changes", "loop-round-limit", "reevaluate-models-same-test", "opus-luna-model-division"],
    cover: { wide: "images/articles/ai-schedule-wake-interval-cover.jpg" }
  },

  {
    id: "cloudflare-service-map",
    url: "articles/cloudflare-service-map/",
    date: "2026-09-16",
    updated: "2026-09-24",
    title: "Cloudflare 免費版到底能做什麼？｜二十二個服務分五類，附白話用途與哪些要先綁付款方式",
    problem: "聽說 Cloudflare 免費服務很多，但服務名稱全是術語，看完不知道每個能拿來做什麼、實際用起來是什麼樣子、哪些真的免費。",
    audience: "做好網頁不知怎麼給人看，或要用 Cloudflare 幫客戶做事的人。",
    summary: "江江 2026 年 8 月起新做的網頁預設放 Cloudflare。本文把二十二個服務按「你想做什麼」分成五類：放上網、存東西、加 AI、網域與信箱、保護網站，每類先給白話對照表，再講他實際怎麼用，案例包含 LINE 群助理萊卡（Workers、排程、D1）、課程站四層會員（Pages Functions、KV）、參訪行程頁與學員生圖工作站的傳照片與存圖（D1、R2）、個人工作台密碼保護（試過 Zero Trust 後改用 Pages Functions），AI 類與網域類目前沒用也直接說明。另外講免費分三種（不用綁卡、要先綁付款方式、一定要付費），以及萊卡踩過的兩個額度坑：免費方案每一輪能做的事有上限、D1 算的是翻過的列數而非回傳筆數。服務數字為 2026-09-15 官方來源查證、2026-09-24 複查。",
    tags: {
      topic: ["工具操作", "差異比較", "AI工作流"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["hosting-platform-decision-tree", "github-vercel-cloudflare-compare", "who-can-see-your-site", "webnode-to-cloudflare-pages", "free-deploy-three-boundaries", "laptop-desktop-webpage-sync-icloud-git", "slides-by-audience-sop", "small-site-security-checklist"],
    cover: { wide: "images/articles/cloudflare-service-map-cover.jpg" }
  },

  {
    id: "delete-before-automate",
    url: "articles/delete-before-automate/",
    date: "2026-09-22",
    updated: "2026-09-23",
    title: "想用 AI 提升效率，結果都在瞎忙？｜馬斯克五步工作法與第一性原理，先刪掉再自動化",
    problem: "一上來就問這件事能不能用 AI，結果把一個本來不用做的流程做得又快又漂亮，越忙越沒進展。",
    audience: "工具越裝越多卻說不出進展的人，與要導入 AI 的顧問、主管。",
    summary: "整理馬斯克公開講過的五步工作法：讓需求沒那麼蠢、用力刪掉、刪不掉才簡化、簡化完才加速、最後才自動化，附英文步驟名稱與出處。兩條最實用的判準是需求要掛一個人的名字、刪到要有東西需要加回來。回答第一步時用第一性原理拆回事實、限制與假設，文末附可直接貼給 AI 的四題提示詞與免費的馬斯克第一性原理 Skills。",
    tags: {
      topic: ["輔助決策", "工作流程", "AI應用"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["vibe-coding-ten-half-products", "elon-musk-live-skill", "ai-vs-script-four-situations", "dont-learn-ai-tools", "ai-adoption-start-with-one-workflow", "first-principles-money-soup", "ai-adoption-raise-not-install", "token-money-worth-doing", "run-with-ai-first-then-script", "hormozi-stop-chasing-ai", "ai-worktree-disk-cleanup", "knowledge-worker-automation"],
    cover: { tall: "images/articles/delete-before-automate-cover.jpg" }
  },

  {
    id: "ai-data-red-lines",
    url: "articles/ai-data-red-lines/",
    date: "2026-09-22",
    updated: "2026-09-22",
    title: "公司資料可以貼給 AI 嗎？｜先搞清楚這兩條紅線",
    problem: "想用 AI 處理工作，但不確定哪些資料能貼、哪些不能貼，也沒意識到會動檔案的 AI 本身就是另一種風險。",
    audience: "每天用 AI 工作的上班族，以及正在替公司訂 AI 使用規範的人。",
    summary: "把客戶名單貼進 AI 之前，要防的是兩件事：資料送出去會怎樣，以及這個 AI 碰得到你電腦裡的什麼。這篇把一個給臨床醫師的 AI 資安系列轉譯成公司版本，包含四條路徑的紅線判斷、辦公室版的五題自測、檔案裡你看不到的那一半，以及讀服務條款只要找的四個答案。內容骨架來自黃士峯醫師的公開影片，企業端的延伸標明為推論。",
    tags: {
      topic: ["資訊安全", "使用原則", "企業"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["openrouter-deepseek-data-routing", "ai-loop-safety-recovery", "ai-usage-audit", "ai-batch-work-without-seeing-data", "audrey-tang-reverse-alignment", "pii-shield", "ai-memory-not-shared-agents-md", "openrouter-nvidia-nemotron-free"],
    cover: { wide: "images/articles/ai-data-red-lines-cover.jpg" }
  },

  {
    id: "grok-bot-galaxy-day3-shipping",
    url: "articles/grok-bot-galaxy-day3-shipping/",
    date: "2026-09-20",
    updated: "2026-09-22",
    title: "三天用 AI 員工開一間公司，最後出貨了什麼？｜Grok Bot Galaxy 直播 Day 3 整理",
    problem: "看過很多 AI agent 的示範，但不知道真的讓一群 bot 做完一個產品會長什麼樣、會卡在哪裡、哪些事情最後還是得人來做。",
    audience: "想知道 AI 員工放進真實團隊一天怎麼運作的人。",
    summary: "整理 Grok Bot Galaxy 直播 Day 3。前半是行銷維運職務的四個 bot（總管、收訊息、產品經理、工程師）怎麼在沒有人下第二道指令的情況下自動互相交接，以及一個內部工具兩週上線、實際建置只花 10 小時的數字。後半是三天的成果檢討：他們讓 bot 自己開工廠，一個晚上合併了上百個修改，最後報的數字是 168；同時也自己列出哪些功能是壞的、主持人怎麼用一句查詢把正式站弄掛、以及那句「如果不是直播自帶觀眾，這款遊戲不會有人玩」。文中另外點出一個界線差異：行銷維運團隊要求送出前一定回到人，遊戲團隊卻讓修改自動合併，判準是後果可不可逆。",
    tags: {
      topic: ["AIAgent", "MultiAgent", "AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["grok-bot-galaxy-day2-workshops", "grok-bot-galaxy-day1-founders", "ai-employee-four-levels", "what-are-subagents", "make-your-ai-secretary"],
    cover: { tall: "images/articles/grok-bot-galaxy-day3-shipping/card01.jpg" }
  },

  {
    id: "grok-bot-galaxy-day2-workshops",
    url: "articles/grok-bot-galaxy-day2-workshops/",
    date: "2026-09-18",
    updated: "2026-09-22",
    title: "客服、業務、開發客戶，AI 員工實際做到哪一步？｜Grok Bot Galaxy 直播 Day 2 四場工作坊整理",
    problem: "已經在用 AI 助理，卻不知道別人真正把工作交出去到哪一步；想把 AI 帶進業務或客服團隊，不知道導入順序，也不知道一個月大概要花多少錢。",
    audience: "已經在用 AI 助理，想知道別人交出去到哪一步的人。",
    summary: "整理 Grok Bot Galaxy 直播 Day 2 的四場工作坊：業務工程師、業務、開發客戶（SDR）、客服各自把每天在用的 bot 攤開來講。內容包含四個職務的 bot 分工表、客服導入的三個階段（只讀不寫、寫草稿不送出、才讓它直接回覆）、客服 bot 遇到不會的問題先問人的界線設計、兩組公開的成本數字（一整套案例投影片 20 到 30 美元、一張工單 1 到 2 美元，先篩選可壓到 0.2 美元）、省 token 的兩種相反做法，以及講者自己講出來的限制與失敗經驗。文末另附主直播現場從快閃活動轉向做遊戲的實作紀錄。",
    tags: {
      topic: ["AIAgent", "AI工作流", "工作流程"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["grok-bot-galaxy-day3-shipping", "grok-bot-galaxy-day1-founders", "ai-employee-four-levels", "cli-api-mcp-computer-use", "make-your-ai-secretary", "what-are-subagents", "ai-customer-service-api-cost"],
    cover: { tall: "images/articles/grok-bot-galaxy-day2-workshops/card01.jpg" }
  },

  {
    id: "grok-bot-galaxy-day1-founders",
    url: "articles/grok-bot-galaxy-day1-founders/",
    date: "2026-09-17",
    updated: "2026-09-22",
    title: "一個人怎麼帶 22 個 AI 員工？｜Grok Bot Galaxy 直播 Day 1 完整整理",
    problem: "開始用 AI 助理之後想多開幾隻分工，卻不知道怎麼分；開了好幾隻之後發現它們互相搶話、費用變高、有時候不照規矩做事。",
    audience: "開始想讓多個 AI 助理分工的人。",
    summary: "整理 Grok Bot Galaxy 直播 Day 1 的全部場次。官方入門場講 Grok Bot 想解決什麼問題、第一隻 bot 怎麼建、錄一段操作就變成技能，以及官方自己給的四條使用建議。工程場與產品經理場是官方員工把每天在用的五到六隻 bot 攤開講，含凌晨 3 點自動健檢、CI 紅燈十分鐘內自動修、一條從發現問題到寫出程式的完整工作鏈。主直播是三人團隊從零挑生意、第五個小時把整個概念換掉的現場，含兩位來賓的商業判斷框架。最後是創辦人場：一位用 22 隻 bot 經營 7 個事業的來賓，講她怎麼先想人類團隊怎麼分工、再反推成 bot。文末附兩段可直接複製的提示詞。",
    tags: {
      topic: ["AIAgent", "AI工作流", "工作流程"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["grok-bot-galaxy-day2-workshops", "grok-bot-galaxy-day3-shipping", "ai-employee-four-levels", "agent-workflow-builds-automation", "cli-api-mcp-computer-use", "make-your-ai-secretary", "what-are-subagents", "task-queue-mod", "open-source-ai-agent-24h-compare"],
    cover: { tall: "images/articles/grok-bot-galaxy-day1-founders/card01.jpg" }
  },

  {
    id: "fixed-test-set-for-ai",
    url: "articles/fixed-test-set-for-ai/",
    date: "2026-09-20",
    updated: "2026-09-20",
    title: "新模型出來，我怎麼知道它對我的工作真的比較好？｜一組不會變的考題，換模型、換規則、換平台都用它來比",
    problem: "新模型出來想試一下，試完只留下「感覺比較聰明」，講不出證據。想認真比又會發現上次測完之後規則改過、標準答案也改過，兩次的分數根本不能放在一起；就算比得成，換上更強的模型分數也常常不動。",
    audience: "用 AI 做長期任務，想知道有沒有比上個月好的人。",
    summary: "新模型出來要不要換，答這題需要一組不會變的考題。我用八天、138 則 LINE 群訊息當考卷測 AI 整理活動的準確度，改了兩版規則分數一分沒動，後來改掉自己標的一題答案，拿同一份舊輸出重算就從 29 變 36，系統實際進步是零分。這篇把測試拆成三層：題目層去識別後凍結不動、判準層可以改但要升版本並同時保留舊分與重算分、跑分層只新增不修改且一定要存原始輸出。再講出題本身就決定了你測得到什麼：必抓題與陷阱題有標準答案、機器算得了分，但強模型弱模型都答得出來，而且答案寫死會把比你聰明的回答判成錯，所以要留第三種沒有標準答案、不打分的延伸題，換模型時把兩邊回答並排讀。題組另外分核心、擴充、保留三種，保留題組不准拿來改規則，才擋得住把答案背起來的過擬合。文末給換平台前要凍結的七樣東西、一張可直接照抄的六欄成績表，以及不用寫程式、今天就能做完的五步起步法。",
    tags: {
      topic: ["AI工作流", "工作流程", "輔助決策"],
      level: ["進階"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["new-models-retest-dispatch", "how-to-verify-ai-rule-changes", "three-levels-of-cross-review", "dual-track-planning-loop", "ai-cp-value-calculus", "ai-schedule-wake-interval", "rule-file-rebound", "caught-ai-slacking-into-rules", "ai-user-testing", "long-document-review-layers", "reevaluate-models-same-test", "opus-luna-model-division", "ai-model-token-efficiency", "ai-customer-service-model-retest", "doc-analysis-model-test", "why-ai-sounds-smart-but-gets-it-wrong"],
    cover: { wide: "images/articles/fixed-test-set-for-ai-cover.jpg" }
  },

  {
    id: "line-backup-who-can-see-it",
    url: "articles/line-backup-who-can-see-it/",
    date: "2026-09-20",
    updated: "2026-09-20",
    title: "那個 LINE 備份工具，怎麼讀到你的訊息？｜在比功能之前，先打開群組成員名單看一眼",
    problem: "想把 LINE 群組的討論留下來，搜到的工具功能寫得都差不多，價差卻很大，不知道差在哪、也不知道該怎麼判斷。",
    audience: "想把社區、課程等群組討論留下來，正在比較工具的人。",
    summary: "比功能之前先比身分：一個工具要讀到 LINE 群組的訊息，得用某種身分進到群裡，而身分只有看得見與看不見兩種。這一眼不需要懂技術，打開群組成員名單就看得到。文章也把我自己選的那條路換來的三個限制一起講：加入前的訊息收不到、它不是隱形的、LINE 官方帳號本身要錢。",
    tags: {
      topic: ["AI工作流", "差異比較"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["messaging-apps-ai-friendliness", "openrouter-deepseek-data-routing", "line-group-ai-workflow", "ai-data-organization-usable-system", "line-web-agent-risk"],
    cover: { wide: "images/ai-office/lyca/lyca-cover-hd.webp" }
  },

  {
    id: "ai-vs-script-four-situations",
    url: "articles/ai-vs-script-four-situations/",
    date: "2026-09-18",
    updated: "2026-09-18",
    title: "讓 AI 只做需要判斷的事，其他交給程式｜四情境分工法，從完全沒套路到完全不變",
    problem: "同一段流程，什麼時候該繼續交給 AI，什麼時候該把它寫成一支小程式？每次都叫 AI 重做一遍，慢又貴；太早寫成程式，又會把還在變的做法鎖死。",
    audience: "在用 AI 做重複工作，想知道哪段該寫成程式的人。",
    summary: "用創作圖文的四個步驟當例子，把一條工作流拆成四種情境：完全沒套路、有基本套路但每次還要設計、成品每次都要長一樣、完全不變。四種情境分別對應現想、寫 Skills、給參考檔、寫成小程式。判準是變動程度不是難度。附一個可點選的決策樹、兩種錯配的後果，以及三個先別寫程式的邊界。",
    tags: {
      topic: ["AI工作流", "工作流程", "輔助決策", "Skills設計"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["agent-workflow-builds-automation", "claude-skills-knowledge-assets", "loop-engineering-guardrails", "my-three-loops", "liberal-arts-agent-framework", "ai-schedule-wake-interval", "delete-before-automate", "ai-adoption-start-with-one-workflow", "ai-batch-work-without-seeing-data", "ai-random-true-random", "run-with-ai-first-then-script", "claude-beat-synced-video", "knowledge-worker-automation", "how-i-teach-ai-to-edit-video", "why-ai-sounds-smart-but-gets-it-wrong", "event-photos-ai-dedupe", "edit-text-in-images-with-ai"],
    cover: { wide: "images/articles/ai-vs-script-four-situations-summary.jpg" }
  },

  {
    id: "hosting-platform-decision-tree",
    url: "articles/hosting-platform-decision-tree/",
    date: "2026-09-16",
    updated: "2026-09-17",
    title: "我做的網頁，要放在哪裡別人才打得開？｜託管平台決策樹，自己用還是做生意、只給人看還是要做事",
    problem: "用 AI 做好網頁，把網址傳給朋友卻打不開；想放上網，Cloudflare、Vercel、GitHub Pages、Railway 每家都說簡單，不知道自己的網頁該放哪，也不知道免費方案能不能拿來做生意。",
    audience: "網頁傳出去別人打不開，或要幫客戶架站、分清免費方案的人。",
    summary: "給不懂技術的人的託管平台決策樹。先用餐廳外場與廚房解釋前端與後端，再問三件事：自己用還是做生意（GitHub Pages 條款不允許免費經營線上生意、Vercel 免費版限個人非商業、Cloudflare 是江江做生意網站的免費起點，介紹付費服務的官網也算做生意）、只給人看還是要替人做事、網址被轉傳沒關係嗎或事情怎麼進行。走到五個終點：公開展示頁、私下分享頁、有人按才做、自己會動、一直開著，每個終點分別給自己用與做生意的建議，附江江的網站實例（攝影公司網站、AI 名片、草稿預覽站、課程站、生圖工作站、個人工作台、萊卡 LINE 群助理），以及實驗把同帳號客戶網站拖垮、上線成功按鈕卻沒反應兩個坑。樹的題目順序由 Claude 與 Codex 各自設計後合併。附一段貼給 AI 判斷用的話，技術細節收在文末給 AI 讀的備忘。",
    tags: {
      topic: ["差異比較", "工具操作", "AI工作流"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["free-deploy-three-boundaries", "github-vercel-cloudflare-compare", "who-can-see-your-site", "webnode-to-cloudflare-pages", "cloudflare-service-map", "one-sentence-ai-website-workflow", "slides-by-audience-sop", "line-namecard-share-button", "open-source-ai-agent-24h-compare", "small-site-security-checklist", "qr-code-art-generator"],
    cover: { wide: "images/articles/hosting-platform-decision-tree-cover.jpg" }
  },

  {
    id: "ai-custom-work-compound",
    url: "articles/ai-custom-work-compound/",
    date: "2026-09-13",
    updated: "2026-09-13",
    title: "AI 讓開發變快了，為什麼工作還是越做越多？｜把客製經驗整理成可重複使用的 Skills",
    problem: "AI 已經讓開發與客製工作變快，新的案子卻持續補進來，每次仍要重新說明、整理與檢查。",
    audience: "用 AI 加快接案，想把反覆出現的判斷留下來的人。",
    summary: "這篇從近期陪跑反覆出現的資料整理、網站部署與 AI 客服需求出發，整理我怎麼把一次性的客製經驗留下來。做法分成使用情境、操作順序、判斷邊界與驗收方式四層，再附上一段結案後可以直接交給 AI 使用的整理指令。",
    tags: {
      topic: ["AI工作流", "Skills設計", "隱性知識", "陪跑"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["use-more-ai-not-enough", "personal-studio-vs-solo-company", "claude-skills-knowledge-assets", "ai-employee-four-levels", "audrey-tang-reverse-alignment"],
    cover: { wide: "images/articles/ai-custom-work-compound-cover.jpg" }
  },

  {
    id: "ai-rule-file-slimming",
    url: "articles/ai-rule-file-slimming/",
    date: "2026-09-13",
    updated: "2026-09-13",
    title: "AI 規則檔裝了攔截器，52 天一條都沒擋下來｜AGENTS.md 優化，36,000 字的主檔瘦回 26,000",
    problem: "給 AI 的規則檔精簡過又復胖，而且已經裝了提醒型的攔截還是沒擋住，不知道問題出在哪。",
    audience: "規則檔越來越長，知道該砍卻不知砍哪裡的人。",
    summary: "2026-07-22 裝的提示型准入閘，52 天後規則主檔從 24,451 字漲到 35,960，增加 47%，一次都沒擋下來。追下去發現字多只是症狀：路由段佔六成，而 108 個 Skills 的 description 早就寫好了同一份路由資訊，作者又另外手寫一張 6,506 字的表格塞在常駐檔裡，同一件事維護兩次。修法四件：展開條文逐字併回 14 個既有正本、手寫表格換成自動生成的機讀索引、加一支只注入路標不注入內容的情境路由 hook、准入閘從提醒升級成字數預算硬攔（上限設成現況零餘裕，想加就得先搬走等量）。結果 35,960 瘦回 25,969。跨家審三輪，前兩輪都退回：第一輪指出新建檔案會製造第三份真相，第二輪指出程式寫好了卻沒註冊進設定檔。文章另附字數閘門判斷式、路由索引生成邏輯與測試設計，並誠實標出關鍵字路由一定會漏、沒命中就靜默是最危險的設計。",
    tags: {
      topic: ["AI工作流", "知識庫", "工作流程"],
      level: ["進階"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["rule-file-rebound", "how-to-verify-ai-rule-changes", "three-levels-of-cross-review", "let-ai-review-itself", "tag-wiki-method", "ai-understands-ei-ha", "claude-or-chatgpt-rules-first", "ai-memory-retirement-five-layers", "three-skills-2027-lauren-tan"],
    cover: { wide: "images/articles/ai-rule-file-slimming-cover.jpg" }
  },

  {
    id: "design-for-ai-errors",
    url: "articles/design-for-ai-errors/",
    date: "2026-09-12",
    updated: "2026-09-12",
    title: "AI 說「我確定」，它的回答我可以直接照做嗎？｜AI 追問技巧，一定要相信，AI 值得被懷疑",
    problem: "客戶說「我的 AI 說這樣沒問題」就準備照做，而問 AI「你確定嗎」它永遠回答確定。",
    audience: "每天在用 AI 做事，而且會把它的產出拿去做決定的人。",
    summary: "大語言模型是機率模型，它就是會出錯、會有幻覺，那是運作方式不是故障。所以力氣不要全花在把提示詞調到 AI 永遠不出錯，那條路沒有終點。這篇講我改成做的另一件事：兩道防線，第一道是它越來越懂你的界限，第二道是就算它搞錯也有機制攔截。再附上我平常在用的層層追問，查結果、查審法、查執行、查問題，往下查答案往上查問題，以及為什麼「你確定嗎」只能踩煞車不能當驗收。",
    tags: {
      topic: ["AI工作流", "AI應用"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach/post/Dc2DOcOki6E", vocus: null },
    related: ["ai-loop-safety-recovery", "recovery-over-perfection", "three-levels-of-cross-review", "caught-ai-slacking-into-rules", "audrey-tang-reverse-alignment"],
    cover: { tall: "images/articles/design-for-ai-errors-cover.jpg" }
  },

  {
    id: "website-as-workstation",
    url: "articles/website-as-workstation/",
    date: "2026-09-12",
    updated: "2026-09-12",
    title: "網站做完之後就沒人再打開了｜對外溝通與內部工作站，可以是同一個網站的兩面",
    problem: "網站上線那天大家都點開看過一次，之後就沒有人有理由再打開它，三個月後連網址都要找五分鐘。",
    audience: "網站做好卻沒在用，或每月都要重整資料的人。",
    summary: "用兩個我九月實際做的網站（調香工作坊的香氛卡站、學員生圖工作站），說明工作站型網站為什麼不會變成蚊子館：資料不是被搬進去的，是在做事的當下自己長進去的。對外的成果展示與對內的工作紀錄因此變成同一個網站的兩面。附一張對照表分辨兩種網站，以及三題可以直接拿去問自己或問客戶的判準。也誠實交代門檻：這兩個站是自己寫的，現成架站平台通常做不到。",
    tags: {
      topic: ["AI應用", "AI工作流", "知識管理"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["who-can-see-your-site", "ai-data-organization-usable-system", "yongli-ai-workshop-tools-to-workflow", "docs-as-system-design-agent", "post-class-organizing-loop", "line-namecard-share-button"],
    cover: { wide: "images/articles/website-as-workstation-cover.jpg" }
  },

  {
    id: "where-is-my-server",
    url: "articles/where-is-my-server/",
    date: "2026-09-12",
    updated: "2026-09-12",
    title: "我的 Server 架在哪裡？｜混合式與全雲端兩套架構，一台 Mac mini 當本機工作中樞",
    problem: "被問「你的 Server 架在哪裡」卻答不清楚，也搞不懂主機、伺服器、雲端、本機這些詞到底差在哪。",
    audience: "被問過 Server 或主機在哪的人。",
    summary: "有人問我 Server 架在哪裡，我發現自己答得不夠好。這篇先給三句判準，判斷任何一台機器算不算 Server，再把我工作流裡的四個角色（Mac mini、知識庫、手機、雲端模型）各自擺回定位，畫成一張四層地圖。接著對照我做給客戶的全雲端專案，說明為什麼那一套的設計邏輯正好相反：自己用的工具可以綁在自己家，交給別人用的服務不行。文末附四個可以直接照著講的回答版本。",
    tags: {
      topic: ["AI工作流", "知識庫", "工具操作"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["knowledge-base-three-vault-split", "chatgpt-work-codex-choice", "mobile-to-desktop-publish-loop", "cli-api-mcp-computer-use", "ai-loop-safety-recovery", "ai-data-organization-usable-system", "open-source-ai-agent-24h-compare", "google-ai-pro-colab-flow-short-video", "ai-agent-when-computer-off", "ai-employee-24h-division", "test-new-tools-on-colab"],
    cover: { tall: "images/articles/where-is-my-server-01.jpg" }
  },

  {
    id: "loop-four-entries",
    url: "articles/loop-four-entries/",
    date: "2026-09-10",
    updated: "2026-09-12",
    title: "要讓 AI 自己工作，該怎麼下指令？｜三種迴圈工程，讓 AI 根據不同任務調整自動化程度",
    problem: "叫 AI 自己跑，有人說要下全自動、有人說要加護欄，講法一堆，不知道差在哪，也不知道自己該說哪一句。",
    audience: "試過讓 AI 自己跑被打斷，或想確認背後有沒有一套系統的人。",
    summary: "我對 AI 說「跑 loop」有四種講法，整併之後其實是三種等級：一般、保守一點、自動一點。四個入口只差三件事：開跑前問不問、要不要加抗辯層、卡住時停不停；而判級與審查強度四種完全一樣，由任務本身決定，跟你用哪一句話啟動無關。文章拆解 L0 到 L3 怎麼判、最高自主度為什麼仍有一組不能碰的授權紅線、開跑前只需要鎖哪兩件事，並用三個實際跑過的紀錄對照，最後附一段不必先有規則檔就能直接複製使用的最小指令。",
    tags: {
      topic: ["AI工作流", "AIAgent", "工作流程"],
      level: ["進階"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["what-is-loop-engineering", "loop-engineering-guardrails", "loop-round-limit", "harness-to-loop", "my-three-loops", "ai-user-testing"],
    cover: { tall: "images/articles/loop-four-entries-01.jpg" }
  },

  {
    id: "claude-meta-ads-connector",
    url: "articles/claude-meta-ads-connector/",
    date: "2026-09-10",
    updated: "2026-09-10",
    title: "Meta 廣告後台可以整段交給 AI 嗎？｜把設定交出去，把判斷留下來",
    problem: "自己在投 Meta 廣告，但一進後台就被設定卡住；想讓 AI 幫忙看數據，又怕它亂動帳號亂花錢。",
    audience: "自己投 Meta 廣告的經營者，與想搞清楚 AI 能碰什麼的行銷人。",
    summary: "Meta 今年開了官方 MCP 端點，可以用 Claude 的自訂連接器直接接，不用開發者帳號、不用金鑰。我不會操作那些設定，寫了一份交接單就把瀏覽器交給 AI，它自己建好連接器、停在 Facebook 授權頁等我本人按。這篇記錄整段怎麼跑、接上之後 97 個工具（唯讀 53、寫入刪除 44）能碰到帳號的哪些東西、為什麼權限只能在 Claude 這一端擋、我怎麼讀錯工具數字，以及操作交出去之後人手上還剩下什麼。",
    tags: {
      topic: ["AI應用", "工具操作", "AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["harness-to-loop", "cli-api-mcp-computer-use", "ai-said-it-watched-the-video", "let-ai-do-the-setup", "ai-tools-professional-judgment", "claude-multiple-google-accounts"],
    cover: { wide: "images/articles/claude-meta-ads-connector-cover.jpg" }
  },

  {
    id: "how-to-verify-ai-rule-changes",
    url: "articles/how-to-verify-ai-rule-changes/",
    date: "2026-09-10",
    updated: "2026-09-10",
    title: "改完規則，怎麼知道 AI 到底有沒有變乖？｜改完當下看不出來的東西，要當病人觀察不能當程式碼驗",
    problem: "改完 AI 的規則之後不知道有沒有效。改程式碼下一輪就知道對錯，改規則要等一個禮拜，而一個禮拜後回來看只剩印象。",
    audience: "改了 AI 規則檔或提示詞，卻說不出證據的人。",
    summary: "同一句話丟兩次，AI 的答案可能不一樣，所以看一個例子分不出「真的變好」跟「這次剛好」。這篇先把規則分成兩邊：寫得成程式判斷的去掛機械攔截，改完當下就有答案；剩下靠 AI 自己遵守的才需要觀察。再用一組回歸題組把踩過的坑變成固定題目，每題只驗一個行為、同題跑三次、改完當場跑全部，把一週級的回饋壓成分鐘級。文末給觀察期驗收要事先寫死的三個欄位，以及從三題開始的最小做法。",
    tags: {
      topic: ["AI工作流", "知識庫", "工作流程"],
      level: ["進階"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["rule-file-rebound", "caught-ai-slacking-into-rules", "three-levels-of-cross-review", "how-to-train-your-ai-employee", "loop-engineering-guardrails", "semantic-rules-before-prompt-templates", "let-ai-review-itself", "ai-rule-file-slimming", "ai-schedule-wake-interval", "fixed-test-set-for-ai", "reevaluate-models-same-test", "pstack-knowledge-workflow", "skill-pack-three-layers", "ai-memory-retirement-five-layers"],
    cover: { tall: "images/articles/how-to-verify-ai-rule-changes-cover.jpg" }
  },

  {
    id: "let-ai-review-itself",
    url: "articles/let-ai-review-itself/",
    date: "2026-09-10",
    updated: "2026-09-10",
    title: "我明明都講過了，AI 為什麼還要再問我？｜把重複的判斷寫成標準，讓它自己檢查自己",
    problem: "AI 每做一件事就停下來問，而你發現自己每次的回答其實都一樣，因為用的是同一套標準，等於一直在重播同一個判斷。",
    audience: "AI 一直停下來問你，你卻在重複回答同樣判斷的人。",
    summary: "審查 AI 產出這件事，多數時候是在重播同一套標準，那是可以交出去的重複性知識勞動。這篇講怎麼把標準寫成 AI 審得動的樣子（目標、審核標準、過去案例，三件缺一不可），單軌自審要交的四段審查單（含絕不動清單與覆蓋證據），為什麼自己審自己不算跨家，雙軌互審 Loop 的五個步驟與互盲要求，兩家意見打架時的三種收斂邏輯（拆維度、找共識句、登記已知張力），被審方逐條回話的處置表與不採納四類理由，以及作者估算九成可自動跑完時刻意留給人的那四道閘門。文末有可直接複製的自審提示詞。",
    tags: {
      topic: ["AI工作流", "Skills設計", "輔助決策"],
      level: ["進階"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["multi-ai-review-six-modes", "rule-file-rebound", "three-levels-of-cross-review", "dual-track-planning-loop", "how-to-verify-ai-rule-changes", "decision-ladder-non-programmer", "ai-rule-file-slimming", "ai-slides-half-auto-google-slides", "ai-adoption-raise-not-install", "how-i-teach-ai-to-edit-video", "why-ai-sounds-smart-but-gets-it-wrong", "ai-waiting-or-stuck"],
    cover: { tall: "images/articles/let-ai-review-itself-cover.jpg" }
  },

  {
    id: "make-your-ai-secretary",
    url: "articles/make-your-ai-secretary/",
    date: "2026-09-10",
    updated: "2026-09-10",
    title: "怎麼做一個 AI 小秘書｜Gmail、行事曆、LINE 群的進度都幫你盯著",
    problem: "每天早上要開信箱、開行事曆、還要爬群組看昨天講了什麼，散在三個地方，常常漏掉別人在等你回的事。",
    audience: "在外面只有手機，想讓 AI 幫上忙的人。",
    summary: "設一個每天早上幫你看信、順便確認今天行程的 AI 小秘書，基礎版三步、十分鐘設完，Claude 和 ChatGPT 都做得到。含兩家的費用與功能對照（Claude 免費版不能設排程、ChatGPT 免費版可以但時段不精確）、可直接貼的指令、三條安全規則，以及兩個進階方向：接 LINE 群的工作進度、讓它直接開成代辦。",
    tags: {
      topic: ["AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["grok-bot-galaxy-day2-workshops", "ai-checks-line-oa-inbox", "ai-employee-24h-division", "muse-ai-taiwan-secretary-tips", "muse-ai-privacy-permissions", "my-2026-ai-tools-one-agent", "your-own-ai-learning-map"],
    cover: { tall: "images/articles/make-your-ai-secretary-cover.jpg" }
  },

  {
    id: "ai-image-api-cost",
    url: "articles/ai-image-api-cost/",
    date: "2026-09-09",
    updated: "2026-09-09",
    title: "gpt-image-2.5 生一張圖多少錢？｜我實測十幾張，把 token 帳單攤開算工作坊材料費",
    problem: "大家都在比 gpt-image-2.5 圖生得好不好看，很少人在算它多少錢。免費補貼的時期差不多到頭了，不管自學、創業還是被老闆交辦工作，成本跟產出都要認真算。",
    audience: "帶生圖課的講師，和查不到 OpenAI 生圖一張多少錢的人。",
    summary: "我自己先被卡到：免費版生圖額度一路縮水，工作坊現場開始有人生不了圖，解法是自己承擔 API 費用當材料費算進報名費。這篇讓 AI 實測十幾張圖把帳攤開：gpt-image-2.5-flare 一般畫質不帶參考圖一張 0.40 元、19 秒，一個學員生五張只要 2 元；帶一張定妝照守住品牌角色多 0.38 元，實測證實這條加價規則跨模型都成立。輸出 token 由畫質檔位決定，不隨畫面複雜度變動，所以成本可以事前算死。另外量出 flare 高畫質與舊的 gpt-image-2 同價但快一倍，以及最新模型要通過組織實名驗證才能呼叫。",
    tags: {
      topic: ["圖片生成", "AI工作流", "工具操作"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["two-characters-one-reference-sheet", "ai-schedule-wake-interval", "token-money-worth-doing", "chatgpt-web-codex-console"],
    cover: { tall: "images/articles/ai-image-api-cost-cover.jpg" }
  },

  {
    id: "self-hosted-site-analytics",
    url: "articles/self-hosted-site-analytics/",
    date: "2026-09-07",
    updated: "2026-09-07",
    title: "裝了 Google Analytics，為什麼還是不知道訪客卡在哪？｜流量看見哪頁被看，提問看見哪裡沒做好",
    problem: "裝了流量分析卻看不懂該看什麼，而站內 AI 助理被問了什麼問題，任何一套現成工具都拿不到。",
    audience: "裝了 Google Analytics，但沒真的看懂過的人。",
    summary: "八月我的網站有 2,840 次瀏覽，同時有 152 個訪客直接問 AI 助理的問題，其中 41 個集中在同一頁課程頁，全都在問同一件事的變形。那一頁的流量數字很漂亮，是那些提問才讓我知道指令放的位置不對。這篇記錄怎麼做出一套自建流量後台：五種做法的能與不能（含 Meta 像素為什麼不是分析工具）、三層結構怎麼搭、六個踩過的坑，以及跨家 AI 審查抓出來的弱點。最後回答四個真的被問到的問題，包含「我已經有兩家了就可以對帳了嗎」。",
    tags: {
      topic: ["知識管理", "AI工作流", "工具操作"],
      level: ["進階"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["line-namecard-share-button"],
    cover: { tall: "images/articles/analytics-7-ga4-gate.jpg" }
  },

  {
    id: "what-are-subagents",
    url: "articles/what-are-subagents/",
    date: "2026-09-01",
    updated: "2026-09-02",
    title: "什麼叫子代理？從分頭查資料到 30 人工作坊頁面",
    problem: "問 AI 某個工具好不好用，拿回來的答案總是很像產品介紹；手上一批同版型、內容各自不同的重複工作，又不知道怎麼交給 AI 分批做完。",
    audience: "已經會叫 AI 做事，想學怎麼分批派工的人。",
    summary: "子代理就是讓 Agent 開分身，分頭工作後再一起整併。文章用兩個實際案例說明兩種並行方式：一是把同一個問題拆成官方說法、網路正面評價、網路負面評價三組獨立搜尋，附可直接複製的提示詞、三組回來後要先查的五件事，以及矛盾要保留不要磨平的處理原則；二是替 29 位工作坊學員製作同版型獨立頁面，用分批派工的五步流程與一段完整派工提示詞，成果頁附上線連結。最後講清楚子代理的限制：上下文不會自動跟著走，每隻子代理都要拿到五項脈絡封包，並附收工前的七題驗收清單。",
    tags: {
      topic: ["AIAgent", "AI工作流", "提示詞設計", "工作流程"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["agent-model-and-effort", "parallel-site-editing", "same-question-different-answers", "long-document-review-layers", "grok-bot-galaxy-day2-workshops", "opus-luna-model-division", "ai-manages-ai-focus"],
    cover: { wide: "images/articles/what-are-subagents-cover.jpg" }
  },

  {
    id: "ai-era-websites-for-agents",
    url: "articles/ai-era-websites-for-agents/",
    date: "2026-09-01",
    updated: "2026-09-01",
    title: "AI 時代，網站開始同時服務人與 AI｜從 Claude 匯入 Cookie 到 WebMCP",
    problem: "AI 已經會帶著登入狀態逛網站，也開始能直接呼叫網站提供的工具；內容創作者與網站經營者卻不確定 SEO、AIO、GEO、AXO 各自要做什麼。",
    audience: "有網站，想讓文章更容易被 AI 讀懂與引用的人。",
    summary: "從 Claude 內建瀏覽器逐站匯入 Cookie 的介面出發，拆解網站 AI 化的兩大方向：讓 AI 延續使用者登入狀態操作既有介面，以及讓網站主動提供結構化工具。文章釐清 WebMCP 並非 ChatGPT 推出的協議，但 ChatGPT 桌面版已透過 Site tools 採用它；同時分開 WebMCP 與 ChatGPT Apps＋MCP 的技術層。接著用 SEO、AIO、GEO、AXO 四層框架，整理曝光頁面、線上知識庫、微型 Agent 應用三層改造順序，附安全邊界、六步工具設計流程與可直接複製的網站盤點提示詞。",
    tags: {
      topic: ["AI趨勢", "AIAgent", "AI應用", "知識管理"],
      level: ["基礎"],
      content_type: ["趨勢文章"]
    },
    external: { threads: null, vocus: null },
    related: ["webmcp-day-one", "agent-web-turning-point", "web-chat-ai-vs-desktop-agent", "a2a-agent-protocol", "five-loops-content-line", "one-sentence-ai-website-workflow", "claude-in-chrome-upload-video", "how-to-use-my-articles"],
    cover: { wide: "images/articles/ai-era-websites-for-agents-cover.jpg" }
  },

  {
    id: "harness-to-loop",
    url: "articles/harness-to-loop/",
    date: "2026-09-01",
    updated: "2026-09-01",
    title: "AI 每一步都要我按確認，我可以放手到哪裡？｜從駕馭工程到迴圈工程的那一步",
    problem: "AI 代理每一步都停下來問，前幾次你會仔細看，看到第十次已經在無腦按同意。那道確認關卡其實已經失效，變成儀式。",
    audience: "已經在用 AI 代理，每天花很多時間按確認的人。",
    summary: "駕馭工程是你坐在馬背上控制它，迴圈工程是你蓋一座馬場讓它自己跑。這篇講兩站之間那一步怎麼跨：那些重複到你已經不看的確認，就是你還沒寫出來的規則。內容包含一個真實案例（Codex 停下來問 16 份文件要不要保留各人資料，該補的是規矩不是誇它），迴圈要交代的四件事，三行可直接複製的護欄（完成條件、檢查方式、停止條件），標準要細到什麼程度才驗得動，為什麼審查那端要換一家，圈數怎麼設（2 輪、3 輪、停手），實測整條流程 95% 自己跑完，以及我到今天仍然要求它停下來問我的四類事。另誠實處理一個名詞張力：照 OpenAI 的定義建立迴圈本來就算在駕馭工程裡，這篇用的是另一個尺度。",
    tags: {
      topic: ["AI工作流", "AIAgent", "知識管理", "AI應用"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["what-is-loop-engineering", "loop-engineering-guardrails", "prompt-to-loop-map", "eight-ai-system-concepts-2026", "cross-ai-review-both-wrong", "how-to-train-your-ai-employee", "loop-four-entries", "ai-slides-half-auto-google-slides", "ai-employees-manage-agents", "ai-employee-ask-before-act"],
    cover: { wide: "images/articles/harness-to-loop-01.jpg" }
  },

  {
    id: "loop-round-limit",
    url: "articles/loop-round-limit/",
    date: "2026-09-01",
    updated: "2026-09-01",
    title: "AI 自己跑，會不會一直跑到額度燒完？｜迴圈的圈數上限，三行寫進規則檔",
    problem: "讓 AI 自己跑迴圈，做完自己檢查、沒過自己修，聽起來很好用，而它一直沒過的時候不會停下來問你，一個晚上就能把額度燒完。",
    audience: "在用迴圈或自動任務，發現額度掉很快的人。",
    summary: "迴圈沒設圈數上限，AI 可以修一百遍。這篇給一張圈數表（一般任務兩輪、重要決策三輪、第三輪強制停下來回報）、三行可直接貼進規則檔的停止條件，以及最容易漏掉的第三行：停手的時候要交什麼。另外拆開四種卡住的原因怎麼分辨、「一輪」怎麼算、上限跟報酬遞減曲線的兩層分工，並用一篇實際跑了四輪的文章說明多出來的那一輪為什麼是人批准的。",
    tags: {
      topic: ["AI工作流", "AIAgent", "工作流程"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["what-is-loop-engineering", "loop-engineering-guardrails", "after-ai-says-remembered", "dual-track-planning-loop", "what-is-graph-engineering", "ai-usage-audit", "loop-four-entries", "ai-schedule-wake-interval", "ai-employee-ask-before-act", "claude-code-slash-commands", "ai-waiting-or-stuck", "ai-define-beautiful-reusable-assets", "ai-3d-character-four-attempts"],
    cover: { wide: "images/articles/loop-round-limit-cover.jpg" }
  },

  {
    id: "mac-for-agent-beginners",
    url: "articles/mac-for-agent-beginners/",
    date: "2026-09-01",
    updated: "2026-09-01",
    title: "想學 Agent，我為什麼會先推薦 Mac？",
    problem: "想開始學 Agent，卻不知道 Mac 與 Windows 哪一種比較適合新手，也擔心為了換設備花一筆不必要的錢。",
    audience: "第一次接觸 Agent、正在選設備的人。",
    summary: "整理我累積幫大約 50 個人安裝 Agent、協助搭建 AI 辦公室後的實際觀察。先講我為什麼通常會推薦 Mac，再用動線清楚的辦公室與一條大路、多個岔路的比喻，說明新手起步時的差異。同時保留 Windows 的適用情況，給三個選設備前可以先問自己的問題，以及一段讓 Agent 安全排錯的簡單交代方式。",
    tags: {
      topic: ["AI應用", "AIAgent", "差異比較", "工具操作"],
      level: ["零基礎入門"],
      content_type: ["觀點文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["web-chat-ai-vs-desktop-agent", "chatgpt-work-codex-choice", "open-source-ai-agent-24h-compare", "claude-or-chatgpt-rules-first", "ai-agent-when-computer-off", "ai-employee-24h-division"],
    cover: { tall: "images/articles/mac-for-agent-beginners-01.jpg" }
  },

  {
    id: "what-is-graph-engineering",
    url: "articles/what-is-graph-engineering/",
    date: "2026-08-24",
    updated: "2026-08-31",
    title: "可以放著讓 AI 自己跑完嗎？｜迴圈工程與圖譜工程不用會寫程式也學得會",
    problem: "很想用 AI 把工作自動化，但不會寫程式，看到「迴圈工程」「圖譜工程」這種名詞就先卡住。網路上的解釋彼此不一致，而且看完還是不知道跟自己有什麼關係、自己能不能用。",
    audience: "不會寫程式，但想讓 AI 自己把工作跑完的人。",
    summary: "不會寫程式也能讓 AI 自己把一件事跑完，前提是把目標、規則、審核標準交代清楚。這篇用一間辦公室講清楚圖譜工程，全程不用程式例子：桌上的交接本是狀態、牆上的派工規則表是邊、上場的助理是節點，規則表不是主管，它只做條件對照。接著處理一件多數人會踩的事：「圖譜」這個字有兩個主人，一個管工作跟工作的順序，一個管概念跟概念的關聯，作者自己就遇過一次 AI 把兩者答混，靠知識庫裡寫下的定義才抓回來。再切開五個容易混淆的概念：迴圈工程、專案管理、互相監督、自動化、流程設計的老方法，其中專案管理那個的關鍵差別是助理從人變成 AI，人會自己補上沒寫出來的判斷，AI 不會。最後誠實盤點作者自己的機制，哪些真的算、哪些介於中間、哪些其實不算，並給一段可直接複製的跨家審查提示詞。",
    tags: {
      topic: ["AI工作流", "系統設計", "知識管理", "AIAgent"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["what-is-loop-engineering", "parallel-site-editing", "webnode-to-cloudflare-pages", "five-loops-content-line"],
    cover: { wide: "images/articles/what-is-graph-engineering-cover.jpg" }
  },

  {
    id: "eight-ai-system-concepts-2026",
    url: "articles/eight-ai-system-concepts-2026/",
    date: "2026-08-19",
    updated: "2026-08-31",
    title: "2026 年知識工作者的八個 AI 系統概念：從提示詞寫得好，到把系統搭起來",
    problem: "昨天花半小時教會 AI 的規則，今天開新對話又要重講一次。問題不在提示詞寫得夠不夠好，在於那些規則沒有一個固定的地方住。",
    audience: "天天用 AI，卻總覺得每次都在重新開始的人。",
    summary: "迴圈工程、事前規劃、上下文工程、記憶工程、工作流圖、子代理、統一接頭、給 AI 獨立權限，八個概念各給一段白話定義，再攤開我自己知識庫裡的實際做法：驗收標準怎麼寫、會議記錄要補哪三層脈絡、3X4 資料整理法的三種日記乘四種時效怎麼同時當檢索路徑、搜尋為什麼要拆成官方與正面與負面三角度獨立派、以及把 AI 當成剛畢業的學霸來帶是什麼意思。每一項都附一格可以直接複製進自己規則檔的三到四行。2026-08-30 免費線上講座後補上現場實錄：提示詞工程與駕馭工程這兩層的白話說明、向量工程三年的變化、愛吃辣廚師為什麼要換一家 AI 來審、迴圈該跑幾圈、29 位學員一次開十個分身、用聊天上架一堂課的實測，都收在可展開的折疊裡。",
    tags: {
      topic: ["AI工作流", "知識管理", "AIAgent", "AI應用"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["after-ai-says-remembered", "meeting-record-agent-workflow", "how-to-train-your-ai-employee", "what-is-loop-engineering", "prompt-to-loop-map", "parallel-site-editing"],
    cover: { tall: "images/articles/eight-ai-system-concepts-2026-cover.jpg" }
  },

  {
    id: "webmcp-day-one",
    url: "articles/webmcp-day-one/",
    date: "2026-08-30",
    updated: "2026-08-30",
    title: "AI 開始會用網站了，我當天把官網接上｜WebMCP 唯讀工具層實作記錄",
    problem: "訪客帶著 AI 來看你的網站，AI 只能把整頁讀完自己猜，找不找得到你的東西全看運氣；你也不知道它問了什麼、哪些問法查不到。",
    audience: "有自己的網站，希望訪客的 AI 能好好認識自己的人。",
    summary: "OpenAI 推出採用 WebMCP 的 Site tools 之後，當天把知識官網接上的完整記錄。先用白話三步講清楚機制（網頁放工具清單、訪客的 AI 看得到、要用就直接呼叫），說明它跟 MCP 的差別與可並存關係；接著是實際做的四個唯讀工具、四個設計決定（只做唯讀、漸進增強、不建第二份資料、價格不寫進工具），跨家審七輪抓到的三類問題（規格與行為不一致、檢查器有洞卻顯示全綠、對外宣告與實作對不上），要不要記錄 AI 查詢的取捨與揭露方式，以及對 SEO 的誠實期待管理。文末給四個判斷原則與一段可直接貼給自己 AI 的委託指令。",
    tags: {
      topic: ["AI趨勢", "系統設計", "AIAgent", "AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["three-levels-of-cross-review", "agent-web-turning-point", "cross-ai-review-both-wrong", "ai-era-websites-for-agents"],
    cover: { wide: "images/articles/webmcp-day-one-cover.jpg" }
  },

  {
    id: "ai-usage-audit",
    url: "articles/ai-usage-audit/",
    date: "2026-08-26",
    updated: "2026-08-26",
    title: "AI 越用越貴，我掃了自己一個月的用量",
    problem: "沒有多接案子、也沒開發新東西，AI 額度卻用得越來越快；升到更高的方案之後，還是常常覺得不夠用，而且完全不知道錢花到哪去了。",
    audience: "用 AI 做事，覺得額度越來越不夠用的人。",
    summary: "掃完自己一個月 19,287 次 API 呼叫的實測紀錄，發現原本猜的原因（知識庫太肥）只佔 26%，另外四分之三是三個使用習慣：一個對話開一整天、同一件事開兩個視窗、什麼工作都用最貴的模型。先講清楚一個大部分人不知道的計費機制：AI 每問一句都在重讀整段對話，所以第 800 句時打二十個字，帳單算的是四十萬。接著給兩個開關（模型切換點、對話斷點）與實測的省下倍數，說明為什麼這件事沒辦法寫成自動化規則（AI 技術上切不了模型、攔截器不知道你跑到第幾步），以及自己原本就有的三條省錢規則為什麼兩個月來一條都沒被執行。最後附一支可直接跑的量測腳本，讓你量自己的實際用量。",
    tags: {
      topic: ["AI工作流", "知識管理", "工具操作"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-cp-value-calculus", "copied-mechanism-is-no-mechanism", "program-vs-ai-skill-library", "cognitive-debt", "loop-round-limit", "ai-data-red-lines", "why-ai-employees-burn-quota"],
    cover: { wide: "images/articles/ai-usage-audit-cover.jpg" }
  },

  {
    id: "cross-ai-review-both-wrong",
    url: "articles/cross-ai-review-both-wrong/",
    date: "2026-08-26",
    updated: "2026-08-26",
    title: "OpenAI 出了官方外掛，讓 Codex 能接到 Claude Code 一起工作｜codex-plugin-cc",
    problem: "同一個 AI 檢查自己寫的東西，會帶著同一套偏見再讀一遍，錯的前提在它眼裡依然成立。",
    audience: "用 AI 寫提案報告，交出去前總有點不放心的人。",
    summary: "用一次真實的互審過程說明為什麼重要決定要換一家 AI 來審：三輪退件九項，其中三項是真的寫錯了事實，但審查的那一家自己也錯了兩項。內容包含自我檢查為何容易漏掉同一個錯誤前提、一張列出「它的主張／怎麼驗／實際結果／採納與否」的案例表、零成本就能用的互審提示詞、四種意見情況的處理表、OpenAI 官方外掛 codex-plugin-cc 的安裝方式與兩支主要審查指令只能在 git 資料夾跑的限制，以及不熟該領域時的三步查證順序。核心判斷是互審產出的是一張待驗清單，驗證與決定都還是自己的事。",
    tags: {
      topic: ["AI工作流", "輔助決策"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["three-levels-of-cross-review", "caught-ai-slacking-into-rules", "long-document-review-layers", "webmcp-day-one", "meeting-mic-rescue-on-mac", "two-computers-combine-data-icloud", "pstack-knowledge-workflow"],
    cover: { tall: "images/articles/cross-ai-review-both-wrong/01.jpg" }
  },

  {
    id: "personal-poster-and-wallpaper",
    url: "articles/personal-poster-and-wallpaper/",
    date: "2026-08-23",
    updated: "2026-08-23",
    title: "用手機做一張自己的電影海報和手機桌布：先讓 AI 認識你，它才畫得出你",
    problem: "同一份指令發給一整班，有人做出來一眼就認得出是他本人，有人做出來像個陌生人。",
    audience: "想做一張自己的圖，但沒學過任何工具的人。",
    summary: "兩種成品是先後兩步不是二選一：先把個人設定做扎實，兩次來回生出一張淡雅插畫版直接當手機桌布，再在同一個對話往下貼一段指令，把同一個人轉成寫實電影海報，不用重傳照片也不用重講故事。整理自 8/20 樂齡 AI 故事工作坊與 8/21 淡海輕軌公共藝術走讀兩場實體課，內容包含六項回答單與設定卡這道確認關卡、把場景穿在身上的轉化手法、三份可直接複製的指令（插畫版、海報接續版、五個空格的簡單版）、免費額度的四個省法、一張合照讓全家都進同一張海報的做法、生出來不像自己時分辨「故事不像」與「臉不像」的兩種救法，以及把圖存回相簿這個最容易漏掉的最後一步。",
    tags: {
      topic: ["圖片生成", "提示詞設計"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["meta-prompt-thirty-versions", "parenting-story-ai-family-dialogue", "mika-to-laika-product-character-design", "ai-that-knows-you"],
    cover: { tall: "images/courses/danhai-sample-vicky-designsheet.jpg" }
  },

  {
    id: "github-vercel-cloudflare-compare",
    url: "articles/github-vercel-cloudflare-compare/",
    date: "2026-08-19",
    updated: "2026-08-19",
    title: "網站放 GitHub、Vercel 還是 Cloudflare？三家免費額度、商用限制與功能差異",
    problem: "官網上已經寫了課程和價格，但不確定現在放的地方合不合平台條款。網路上的三家比較文都沒寫價格細節，也沒說「免費」到底免費到哪裡。",
    audience: "要決定網站放哪裡，但不想憑印象報數字的人。",
    summary: "三家的角色分工先講清楚：GitHub 管版本與備份、Vercel 管快速部署與預覽、Cloudflare 管商用正式站的免費起點。接著是 2026-08-19 逐條官方查證的價格與額度，包含 GitHub Pages 的 1 GB 與 100 GB 軟性上限、Vercel Hobby 與 Pro 的完整額度與超額單價、Cloudflare 六個獨立計費產品（應用服務方案、Pages、Workers、D1、R2、Access）各自的免費額度。兩條最容易踩雷的商用條款附了原文：GitHub Pages 不能當免費主機經營線上生意，Vercel Hobby 明文限非商業個人使用而「廣告販售產品或服務」就算商用。最後給一套只付網域費就能跑起來的架構、五個升級付費的判斷條件，以及備份與多人改同一個網站的衝突處理。",
    tags: {
      topic: ["差異比較", "工具操作", "AI工作流", "知識管理"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["webnode-to-cloudflare-pages", "who-can-see-your-site", "free-deploy-three-boundaries", "hosting-platform-decision-tree", "cloudflare-service-map", "ai-customer-service-api-cost", "domain-and-account-ownership"]
  },

  {
    id: "parallel-site-editing",
    url: "articles/parallel-site-editing/",
    date: "2026-08-19",
    updated: "2026-08-19",
    title: "兩個 AI 同時改一個網站，為什麼會打架？",
    problem: "讓多個 AI 分頭維護同一個網站，結果這個做到一半、那個不敢動，還發生過正式版本被蓋回舊版。規則越立越多，排隊越排越長。",
    audience: "已經讓兩個以上的 AI 幫忙顧網站的人。",
    summary: "用我官網當天的真實事故當教材：兩篇文章同時要上線卻互相排隊，挖出根因是所有 AI 共用同一個本機資料夾，排隊規則解的是症狀。解法三件套：git worktree 一篇文章一張桌子分軌施工、合併上線壓成單一 commit 並用 commit 編號驗收、全站檢查改成每日巡檢抓漏不擋人。中段攤開另一家 AI 互審抓出的三個洞（生成檔衝突提早引爆、中間狀態被部署、驗收驗到別人的建置），文末給六步落地清單與一段可直接貼給 AI 的委託指令。",
    tags: {
      topic: ["AI工作流", "AI應用", "工作流程"],
      level: ["進階"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["what-is-graph-engineering", "webnode-to-cloudflare-pages", "copied-mechanism-is-no-mechanism", "what-are-subagents", "one-sentence-ai-website-workflow", "ai-employees-manage-agents", "two-computers-combine-data-icloud", "ai-worktree-disk-cleanup"],
    cover: { wide: "images/articles/parallel-site-editing-cover.jpg" }
  },

  {
    id: "same-question-different-answers",
    url: "articles/same-question-different-answers/",
    date: "2026-08-19",
    updated: "2026-08-19",
    title: "同一個問題問兩次，AI 為什麼給出不同答案？：程式與 AI 的差異",
    problem: "同一句話問 AI 兩次，答案卻不完全一樣，第一個反應常常是它不可靠。真正的差別在於傳統程式與生成式 AI 決定輸出的方式本來就不同，不先弄懂這件事，就不知道哪些步驟該追求穩定、哪些可以保留彈性。",
    audience: "同一句話問 AI 兩次，看到不同答案的人。",
    summary: "在試算表寫好公式重算很多次結果都一樣，把同一段會議筆記交給 AI 整理兩次卻不完全相同。這篇從輸出為什麼會變講起：傳統程式執行預先寫好的規則，生成式 AI 依當下脈絡即時生成，而你以為相同的輸入，系統看到的其實包含系統指令、前文、檢索到的文件與記憶。答不準的時候，用「關聯性錯位」比用「幻覺」更能幫你判斷該修哪裡。後半給可以直接用的兩套工具：把「完成」拆成機器驗收、資料複驗、人工判斷、跨模型審查四層，以及把工作流程分成規則層、生成層、驗收層，再附四個拆解問題，先問做錯能不能復原，再決定這一步交給程式還是 AI。",
    tags: {
      topic: ["AI應用", "AI工作流", "差異比較"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["what-is-loop-engineering", "program-vs-ai-skill-library", "strong-ai-models-knowledge-workflow-road", "what-are-subagents"],
    cover: { tall: "images/articles/same-question-different-answers-cover.jpg" }
  },

  {
    id: "who-can-see-your-site",
    url: "articles/who-can-see-your-site/",
    date: "2026-08-19",
    updated: "2026-08-19",
    title: "你的網頁其實沒鎖：公開資訊、付費內容、機密隱私該放哪一層",
    problem: "有人說「加 noindex 就搜尋不到了，很安全」。但搜尋不到跟進不去是兩件事，網址拿到照樣打得開。付費講義用這種方式放，等於沒鎖。",
    audience: "要幫學員開一區「登入才看得到講義」的講師。",
    summary: "用房屋安全的六個等級把網站內容防護排成一個順序：公開展示間、從地圖上抹除的房子、拉起紅線、有警衛的鐵門、大樓門禁加房間權限、房屋裡的保險箱。每一層都對照真實技術，並說清楚它擋得住什麼、擋不住什麼。noindex 與 robots.txt 只管曝光不管存取；robots.txt 是公開檔案，把敏感路徑寫進去等於公布清單；前端的顯示與隱藏是體驗設計，資料一旦送到瀏覽器就當它已經公開。工作人員與固定合作夥伴用 Cloudflare Access，付費學員要自建會員與授權，兩種人不能用同一招。附兩個不用懂程式就能做的驗收測試，以及一段誠實的邊界說明：已授權的人仍然可能截圖轉傳。",
    tags: {
      topic: ["工具操作", "差異比較", "知識管理", "AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["webnode-to-cloudflare-pages", "github-vercel-cloudflare-compare", "free-deploy-three-boundaries", "website-as-workstation", "hosting-platform-decision-tree", "cloudflare-service-map"],
    cover: { wide: "images/articles/who-can-see-your-site-cover.jpg" }
  },

  {
    id: "ai-said-it-watched-the-video",
    url: "articles/ai-said-it-watched-the-video/",
    date: "2026-08-18",
    updated: "2026-08-18",
    title: "AI 交出一份很專業的分析，但它根本沒看過那支影片",
    problem: "AI 給的答案看起來完整又專業，卻沒辦法判斷它是真的做了那件事，還是拿查到的資料推論出來的。",
    audience: "不知道怎麼確認 AI 有沒有真的執行的人。",
    summary: "課堂示範用 AI 拆解影片分鏡：ChatGPT 下載 YouTube 影片失敗後改爬 14 個網站，交出一份細到秒數的六段式分析，被追問後承認自己沒看過影片，並自己列出哪些話不該寫。同一支影片 Gemini 讀得到畫面、給得出字卡上的字，卻把片名認成續集。文章攤開兩邊實際跑過的步驟與落差，給四個檢查動作、三段可直接複製的提示詞，以及一張什麼時候可以放手不盯的判斷表。",
    tags: {
      topic: ["AI應用", "工具操作", "差異比較", "提示詞設計"],
      level: ["零基礎入門"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["caught-ai-slacking-into-rules", "web-chat-ai-vs-desktop-agent", "three-levels-of-cross-review", "rag-three-retrieval-modes", "long-document-review-layers", "cognitive-debt", "one-sentence-video-to-deep-article", "course-video-multimodal-search", "debate-summary-video-prompts", "claude-beat-synced-video", "how-i-teach-ai-to-edit-video", "ai-short-drama-vexilla"]
  },

  {
    id: "llm-rag-agent-mcp",
    url: "articles/llm-rag-agent-mcp/",
    date: "2026-08-16",
    title: "LLM、RAG、Agent、MCP 哪個重要？用人體比喻看懂這四個怎麼疊起來",
    problem: "這四個術語常被排成一張表平行列出，看起來像四個選項要你挑一個，於是最常見的問題變成「哪個比較厲害」「我該學哪一個」。",
    audience: "聽過這些詞，但每次都要重查一遍的人。",
    summary: "LLM、RAG、AI Agent、MCP 常被平行列在一起，看起來像四個選項。它們其實是同一套系統的四個部位：大腦、大腦加一疊書、大腦加一雙手、神經系統。這篇用同一個問題「公司出差費怎麼報」貫穿四層，看同一句提問在每一層得到什麼答案，最後給一張自我檢查表判斷你手上的 AI 缺哪一塊，以及先補哪一塊。",
    tags: {
      topic: ["AI應用", "知識管理", "AIAgent", "差異比較"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["tag-wiki-method", "how-ai-connects-software", "a2a-agent-protocol", "rag-three-retrieval-modes", "why-ai-sounds-smart-but-gets-it-wrong", "ai-that-does-work-skill-mcp-api"],
    cover: { tall: "images/articles/llm-rag-agent-mcp-cover.jpg" }
  },

  {
    id: "rag-three-retrieval-modes",
    url: "articles/rag-three-retrieval-modes/",
    date: "2026-08-16",
    title: "把資料丟給 AI，它其實沒有全部看完：RAG 的三種查法與怎麼選",
    problem: "同樣把資料交給 AI，有時候答得很準，有時候明明資料就在裡面卻說找不到。差別在中間那層「它怎麼去你的資料裡找答案」，而那一層有三種做法。",
    audience: "把資料交給 AI 查，卻不懂它為什麼找不到的人。",
    summary: "AI 回答之前會先去你的資料裡查一輪，這個動作叫 RAG。查法主流有三種：比相似度、走關係、讓 AI 自己決定要查幾輪。這篇講清楚三種各自在比什麼、事前要準備什麼、擅長與接不住哪種題目，附八列功能對照表與實務上三種混用的做法，給一組照著問就能選的判斷順序，並攤開我自己知識庫裡三種同時在跑的實際做法與兩個實測結論。",
    tags: {
      topic: ["知識管理", "知識庫", "AI應用", "差異比較"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["llm-rag-agent-mcp", "tag-wiki-method", "long-document-review-layers", "ai-said-it-watched-the-video", "ai-retrieval-pages-backlinks", "course-video-multimodal-search"]
  },

  {
    id: "elon-musk-live-skill",
    url: "articles/elon-musk-live-skill/",
    date: "2026-06-22",
    updated: "2026-08-16",
    title: "馬斯克 Skills：給創業者與主管的第一性原理顧問",
    problem: "創業者、主管和老闆需要有人協助拆問題、反問假設、看見盲點，同時又希望參考公開資料時能分清楚本人內容、公司一手資訊、新聞報導與新聞評論。",
    audience: "想用第一性原理拆產品、團隊與決策盲點的人。",
    summary: "把馬斯克常見的第一性原理思考方式整理成 AI 顧問流程，陪創業者與主管練習拆產品、市場、團隊與資源配置問題。文章同時完整記錄了當初的每日自動更新機制，以及後來為什麼收掉、改成手動維護；判斷哪些自動化值得留、哪些的人工成本不划算，是這篇留下來的重點。",
    tags: {
      topic: ["Skills設計", "AIAgent", "輔助決策", "AI工作流"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["spacex-ipo-musk-trillionaire-knowledge-work", "how-to-train-your-ai-employee", "own-ai-team-at-work", "ai-market-microcosm", "vibe-coding-ten-half-products", "delete-before-automate", "first-principles-money-soup", "audrey-tang-reverse-alignment"]
  },

  {
    id: "book-to-ai-consultant",
    url: "articles/book-to-ai-consultant/",
    date: "2026-08-15",
    title: "叫 AI 扮演名人就好了，為什麼還要提煉？：四種快做法各自停在哪裡",
    problem: "上網查、一句話叫 AI 模擬某人、丟 PDF、丟 NotebookLM 都能得到答案，但要拿它的判斷去做決定時，這四種做法各自會在不同的地方停下來。",
    audience: "叫 AI 扮演名人，卻覺得內容很空的人。",
    summary: "要一個 AI 顧問，有四種比提煉快得多的做法：上網查、一句話叫 AI 模擬、丟 PDF、丟 NotebookLM。這篇一關一關講它們到哪裡為止（含什麼時候用哪個就夠了的判準表），攤開十區塊人格設定檔的核心架構，再用六個設計選擇說明每一個「不這樣做會怎樣」。可追溯的來源、範本與提示詞都在 MIT 開源 Skills 裡。",
    tags: {
      topic: ["知識管理", "AIAgent", "Skills設計", "隱性知識"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["books-videos-pdf-ai-advisor", "elon-musk-live-skill", "liberal-arts-agent-framework", "ai-only-small-tasks"]
  },

  {
    id: "let-ai-do-the-setup",
    url: "articles/let-ai-do-the-setup/",
    date: "2026-08-12",
    title: "換電腦，設定又要重來一次嗎？：我把 OBS 交給 AI，一個選項都沒點過",
    problem: "出差帶了新筆電，要重新設定 OBS 錄螢幕，卻忘記把桌機的設定記下來。以前這種事只有兩條路：找教學影片跟著點，或是自己一個選項一個選項慢慢翻。",
    audience: "換了新電腦，一堆軟體要重設的人。",
    summary: "這次出差重設 OBS，我沒有點過任何一個選項，全部交給 AI 改設定檔完成。文章攤開完整過程：它先查現況、先問用途、給出兩條施工路徑讓我選，再跑進 OBS 的程式檔案裡撈出正確參數才動手，最後建好三個錄課場景。也誠實寫出它做不到的四件事：不碰螢幕、不能替我授權系統權限、不能決定用途、第一次沒有全對（同一個欄位在兩個區段各出現一次，它只改到第一個，是自己驗收時抓出來的）。最後收成三個判斷問題：設定存在哪裡、有沒有非人不可的授權步驟、做錯了看不看得出來，三個都過就可以整包交出去，並附一句可直接複製的提問。",
    tags: {
      topic: ["AI應用", "工具操作", "AI工作流"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["dont-learn-ai-tools", "how-ai-connects-software", "ai-delegators-optimism", "meeting-mic-rescue-on-mac"]
  },

  {
    id: "notebooklm-real-photo-slides",
    url: "articles/notebooklm-real-photo-slides/",
    date: "2026-08-12",
    title: "把照片放進 NotebookLM，生一份用真實照片的簡報",
    problem: "把文字丟給 AI、讓它連圖一起生最快，但成品都長得差不多。手上明明有活動現場、產品實拍、旅行紀錄的真實照片，卻用不進去。",
    audience: "手上有現場照片，想做成簡報或短片的人。",
    summary: "整套方法只有一句：該做什麼寫在來源文案，不能做什麼寫在指令。腳本一份 Markdown 搞定，最前面放畫面規範，接著逐頁寫標題、內文、配圖編號；照片命名 01 02 03，沒照片的頁明寫要畫什麼。指令只剩三行紅線，影片摘要那邊更短，並用角色設定代替沒有的旁白性別參數。附完整腳本範例、兩段可直接複製的指令、NotebookLM 兩個自訂面板該填哪一格，以及交出去之前要看的三件事。成品實證：《百岳行旅 武陵三秀》故事簡報 15 頁。",
    tags: {
      topic: ["AI應用", "提示詞設計", "工具操作"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["character-costume-sheet-three-views", "questionnaire-to-slides-agent-workflow", "mika-to-laika-product-character-design", "ai-slides-half-auto-google-slides", "slides-by-audience-sop"],
    cover: { wide: "images/articles/notebooklm-real-photo-slides-01.jpg" }
  },

  {
    id: "long-answer-three-layers",
    url: "articles/long-answer-three-layers/",
    date: "2026-08-08",
    updated: "2026-08-12",
    title: "AI 回答太長看不下去？把內容變成白話、流程圖與說明網頁",
    problem: "AI 的長回答把條件、例外、推論、風險都寫進去，重要內容常常藏在中後段。人一累就跳過，等於讓沒有被理解的前提直接進入下一步。",
    audience: "每天收到 AI 長篇回答，常看到一半就放棄的人。",
    summary: "AI 回答太長，看到一半就滑掉，最後回一句「好好，都可以」。這篇給三層做法：第一層請 AI 用白話重講並保留限制與例外，第二層有步驟分支角色時序就請它畫成流程圖（Codex 走 Mermaid、Claude 走 show_widget 的 inline SVG），第三層資訊量太大時做成可點開細節的說明網頁。2026-08-12 增補兩節：一節用 Cloudflare 官方、OpenAI 社群、W3C 簡報等公開實測回應「做成網頁不是很浪費 token 嗎」，指出倍數從 1.77 到 16.9 倍都有、「固定多 4 到 5 倍」沒有實測依據，而且多數測試測的是餵網頁進 AI 不是請 AI 產出網頁；一節寫第三層的特例「這份內容是要你做決定的」，含抽決策點的判準、代價的寫法、不預選不標建議、五條不能砍的紅線、決策網頁提示詞，以及開源的免費 Skills 與可以直接點的示範頁。四段提示詞可直接複製，文末附回頭核對的三個問題與一個五步工作流。",
    tags: {
      topic: ["AI工作流", "輔助決策", "提示詞設計", "工作流程"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["at-a-glance", "map-is-not-the-territory", "intent-first-prompting", "decision-ladder-non-programmer", "ai-data-organization-usable-system", "give-ai-choices-not-descriptions", "opus-luna-model-division"],
    cover: { wide: "images/articles/long-answer-overview.jpg" }
  },

  {
    id: "character-costume-sheet-three-views",
    url: "articles/character-costume-sheet-three-views/",
    date: "2026-07-23",
    updated: "2026-08-11",
    title: "AI 每次生的角色都不一樣，用定裝照解決｜角色三視圖",
    problem: "今天生出來的角色很滿意，隔天再生一張，帽子變形狀、毛色變深、體型變胖，看起來像另一隻，每一張都得重抽重挑重改。",
    audience: "用 AI 生品牌角色，每次都不一致的人。",
    summary: "角色不穩定通常不是 AI 不聽話，是這個角色還沒有規格。三步驟把規格生出來：造型未定時用九宮格抽卡，角色、背景、角度固定，一次只改一個變因；抽到滿意的趁 AI 還記得偏好立刻做定裝照，固定毛色體型、配色、配件、神情與畫風；再展開成正面、側面、背面的三視圖，左右不對稱就做成四視圖。附角色本體、固定配件、畫風三組驗收清單，定裝照與四視圖可直接複製的提示詞，萊卡的三次修正實錄，真人品牌怎麼用四張照片與一組表情達成同一件事，以及規格存好之後 AI 還是不照做時的三層做法：生圖時直接再丟參考圖、把素材集中到同一個專案、把規格寫成 Skills。",
    tags: {
      topic: ["江江精選", "圖片生成", "AI應用", "品牌資產"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-video-more-ways", "two-characters-one-reference-sheet", "mika-to-laika-product-character-design", "map-is-not-the-territory", "semantic-rules-before-prompt-templates", "chatgpt-web-codex-console", "ai-3d-character-four-attempts"],
    cover: { tall: "images/articles/character-costume-sheet-three-views/mika-costume-sheet-four-views.jpg" }
  },

  {
    id: "agi-work-and-discovery",
    url: "articles/agi-work-and-discovery/",
    date: "2026-08-10",
    updated: "2026-08-10",
    title: "AI 很會做事，距離 AGI 還差哪一步？從工作能力到創造新知的兩把尺",
    problem: "AI 已經會聊天、會操作工具、會完成工作，但這些能力離通用智能、主動發現人的深層盲點與創造新知還有什麼差別。",
    audience: "想知道離 AGI 多遠，或要判斷 AI 能力邊界的人。",
    summary: "從詞語關聯計算機、會回話的聊天 AI、會做事的 Agent，一路談到江江對 AGI 的個人門檻：AI 能主動補上人的弱項，用更全面的視野提醒深層盲點。文章再對照 OpenAI、Google DeepMind、人機互補與 AI 意識研究，提出工作能力、創造新知兩把尺，以及判讀 AI 進展的五個問題。",
    tags: {
      topic: ["AI趨勢", "AIAgent", "輔助決策", "知識管理"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach/post/Db18DHlk1We", vocus: null },
    related: ["demis-hassabis-agi-science-ai", "ai-capability-tiers", "ai-tools-professional-judgment"],
    cover: { tall: "images/articles/agi-work-and-discovery-01.jpg" }
  },

  {
    id: "dont-learn-ai-tools",
    url: "articles/dont-learn-ai-tools/",
    date: "2026-08-09",
    updated: "2026-08-10",
    title: "我上課不教 AI 工具，因為工具是 AI 該操作的",
    problem: "AI 工具太多學不完，每出一個新的就焦慮一次；上了好幾堂工具課，工作卻沒有真的變輕鬆。",
    audience: "被工具數量壓得喘不過氣的知識工作者。",
    summary: "學會操作工具，你就成為操作工具的那個人，產能上限等於自己能坐在電腦前的時數。學 AI 然後叫 AI 去操作工具，位置就換成交辦的那一方，可以同時派出好幾件事。本文從課堂上「想要用 Canva 的舉手」的現場開場，說明兩種位置的差別、以及為什麼真正的變化發生在數量上，給三個判斷自己正在學哪一種的問題、四步換位置的做法，並誠實劃出哪些工具還是得自己會：要驗收的東西得看得懂、要交辦的工具得知道它能幹嘛、價值在手感的不要外包。",
    tags: {
      topic: ["AIAgent", "工具操作"],
      level: ["零基礎入門"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["harness-mindset-for-bosses", "ai-tools-professional-judgment", "start-with-a-wrong-draft", "let-ai-do-the-setup", "start-from-one-persons-problem", "ai-employees-manage-agents", "ai-employee-tests-new-tools", "learn-obsidian-mechanism"]
  },

  {
    id: "meta-prompt-thirty-versions",
    url: "articles/meta-prompt-thirty-versions/",
    date: "2026-08-09",
    updated: "2026-08-10",
    title: "同一份提示詞，三十個人做出三十種東西",
    problem: "準備了一套很好的提示詞發給全班，交回來的作品卻高度雷同，除了名字之外幾乎都一樣。",
    audience: "要帶一群人用 AI 的講師與內訓負責人。",
    summary: "元提示詞是一份會生出提示詞的提示詞：學員拿到手之後，AI 會先反過來認識他，再依照他這個人生成一份專屬的提示詞才開始做事，所以同一份東西發給三十個人會長出三十種結果。本文說明一般提示詞為什麼讓大家做出一樣的東西，拆開元提示詞裡實際寫了什麼（角色與品質底線、要向使用者拿什麼素材、素材不足時一層一層退的退路、給三個版本讓他選、定義版本差在哪些層面），並附一份做個人故事海報的完整可複製元提示詞、把現有提示詞改成元提示詞的三個步驟，以及這套方法的前提與不適用情境。",
    tags: {
      topic: ["提示詞設計", "Skills設計"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-that-knows-you", "start-with-a-wrong-draft", "ai-tools-professional-judgment", "personal-poster-and-wallpaper"]
  },

  {
    id: "openrouter-deepseek-data-routing",
    url: "articles/openrouter-deepseek-data-routing/",
    date: "2026-08-09",
    updated: "2026-08-10",
    title: "OpenRouter 用 DeepSeek，資料就不會經過中國嗎？教你自己查實際路由供應商",
    problem: "想用 OpenRouter 測試 DeepSeek 或接進正式應用，卻不知道統一 API 背後真正執行推理的是誰，也容易把 ZDR、供應商總部與資料處理地區混在一起。",
    audience: "想用 OpenRouter 或把 DeepSeek 接進網站與工具的人。",
    summary: "透過 OpenRouter 使用 DeepSeek，不代表資料一定不會經過中國。本文用官方 endpoints 與 providers API 示範如何自行查詢實際供應商、總部與資料中心線索，再整理 allowlist、關閉 fallback、拒絕資料收集與 ZDR 四道路由護欄，並分開測試階段與正式應用的配置。",
    tags: {
      topic: ["工具操作", "差異比較", "AI趨勢"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["cli-api-mcp-computer-use", "ai-cp-value-calculus", "line-backup-who-can-see-it", "ai-data-red-lines", "ai-batch-work-without-seeing-data", "openrouter-nvidia-nemotron-free"],
    cover: { wide: "images/og/openrouter-deepseek-data-routing.jpg" }
  },

  {
    id: "start-with-a-wrong-draft",
    url: "articles/start-with-a-wrong-draft/",
    date: "2026-08-09",
    updated: "2026-08-10",
    title: "不知道怎麼開始，就先讓 AI 給你一個錯的版本",
    problem: "想用 AI 整理組織的資料，但問對方哪些資料重要，他答不出來；要他先講清楚規格，也講不出來。",
    audience: "要幫組織導入 AI，面對一堆檔案不知從何整理的人。",
    summary: "人從一片空白裡生出結構很難，但看到一份具體又不順眼的東西，意見馬上就冒出來。本文把這個落差變成方法：先讓 AI 生一個很可能是錯的版本，再讓真正懂的人去挑毛病，規則就在糾正的過程中長出來。內容含挑資料的四階遞降法（三到五份、最近三個月、一個月、最近一週）、讓 AI 生排序草稿的可複製提示詞、糾正時要問的三個問題，以及把糾正留下來變成 Skills 或 SOP 的做法，最後說明三種不該用這招的情況。",
    tags: {
      topic: ["AI工作流", "知識管理", "輔助決策"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["meta-prompt-thirty-versions", "rule-file-rebound", "caught-ai-slacking-into-rules", "dont-learn-ai-tools"]
  },

  {
    id: "build-your-own-dictionary",
    url: "articles/build-your-own-dictionary/",
    date: "2026-08-08",
    updated: "2026-08-10",
    title: "我跟 AI 說「很煩」，它自己去加了一道機制",
    problem: "「快一點」到底是多快、「詳細一點」到底是多詳細，同一個詞我每次的意思都一樣，AI 每次的理解卻不一樣，只好每次重講一遍。",
    audience: "常覺得「我明明講了，AI 就是沒做到」的人。",
    summary: "與其去摸熟每個模型的脾氣（模型三個月改版一次，摸熟了它就升級），不如把自己的模糊詞定義一次，讓 AI 來認識你。文章從一個真實案例展開：我對 AI 說「很煩耶，我教很多次」，它去查證規則、發現規則只是文字沒有東西盯著執行，於是幫自己裝了一個「沒寫日記就不准收工」的檢查。因為「很煩」在我的規則檔裡有明確定義。後半給三個今天就能做的步驟：字典就是一段純文字、一段可直接複製的撈詞提示詞（重點是問 AI「你當時不確定什麼」）、三行寫完的條目格式（詞、我的意思是、反例），以及三種放置位置的選法，文末六題常見問答涵蓋分類、衝突、字數上限、換模型。",
    tags: {
      topic: ["提示詞設計", "AI工作流", "知識管理", "知識庫"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["semantic-rules-before-prompt-templates", "rule-file-rebound", "tag-wiki-method", "my-three-loops", "teach-ai-not-learn-ai", "ai-understands-ei-ha"],
    cover: { tall: "images/articles/build-your-own-dictionary-vague-words.jpg" }
  },

  {
    id: "answer-in-person-or-ai",
    url: "articles/answer-in-person-or-ai/",
    date: "2026-08-09",
    updated: "2026-08-09",
    title: "同一個問題被問一百次，該親自回答還是丟給 AI",
    problem: "同一個問題每場演講都要重講一次，想交給 AI 又怕失去什麼，也不知道 AI 會不會取代講師。",
    audience: "講師、顧問、老師，以及正在做 AI 分身的人。",
    summary: "判斷標準只有一條：這件事的本質是傳遞知識，還是累積信任。傳遞知識的交給 AI 越快越好，累積信任的講一百次也親自來。內容包含芳療師水氧機問題的真實案例、同一份知識走現場與網路兩條路的分流做法、AI 會不會取代講師的兩半答案，以及 AI 分身命名要跟本人拉開距離的理由。",
    tags: {
      topic: ["教學", "AI應用", "價值主張"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["company-shape-is-the-moat", "teacher-prep-knowledge-workflow", "questionnaire-to-slides-agent-workflow", "agent-web-turning-point"]
  },

  {
    id: "cognitive-debt",
    url: "articles/cognitive-debt/",
    date: "2026-08-09",
    updated: "2026-08-09",
    title: "AI 做的東西看不懂，可以先用再說嗎？：認知債可以欠，重點是懂得還",
    problem: "AI 做出來的東西看不太懂，但看起來能用就先跳過了，不懂的東西越積越多，不知道哪天會出事。",
    audience: "每天用 AI 產出，看起來沒問題就先用了的人。",
    summary: "認知債是技術債的一般工作者版本：你借的是 AI 的產出，欠的是自己的理解。內容包含認知債的定義與出處（MIT 2025 預印本、軟體研究者的定義）、為什麼它是雪崩式而非線性累積、三個當場做得到的還債動作（解釋到懂為止的提示詞、對齊確認、看字數增減抓異常），以及哪些債可以欠的界線。",
    tags: {
      topic: ["AI駕馭思維", "知識管理", "對話管理", "AI應用"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["after-ai-says-remembered", "caught-ai-slacking-into-rules", "teach-ai-not-learn-ai", "program-vs-ai-skill-library", "ai-said-it-watched-the-video"],
    cover: { wide: "images/articles/cognitive-debt-cover.jpg" }
  },

  {
    id: "copied-mechanism-is-no-mechanism",
    url: "articles/copied-mechanism-is-no-mechanism/",
    date: "2026-08-09",
    updated: "2026-08-09",
    title: "直接抄別人的 Skills、工作流，其實沒什麼用",
    problem: "收藏了一堆別人的提示詞、Skills、工作流模板，用起來卻總是卡卡的，不知道為什麼。",
    audience: "到處找大神設定檔的人，以及想把高手用法複製給全團隊的主管。",
    summary: "機制的本體是判斷，條文只是判斷的影子，抄影子抄不到判斷。內容包含為什麼抄來的機制是空的（每條規則背後都是一次踩雷）、通用機制與私人機制的分辨方法、下載任何 Skills 前的三問提示詞（風險、衝突、取捨），以及自己的機制從哪裡長出來。與「裝了別人的 Skills」那篇分工：這篇講為什麼裝了也沒用，那篇講怎麼安全裝。",
    tags: {
      topic: ["Skills設計", "AI工作流", "隱性知識", "規則庫"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-usage-audit", "before-installing-others-skill", "decision-ladder-non-programmer", "how-to-train-your-ai-employee", "caught-ai-slacking-into-rules", "parallel-site-editing", "learn-obsidian-mechanism"]
  },

  {
    id: "session-messaging-reminder-layer",
    url: "articles/session-messaging-reminder-layer/",
    date: "2026-08-08",
    updated: "2026-08-08",
    title: "Claude Code 的對話視窗之間可以直接傳訊息了，但有些小限制還是要注意",
    problem: "同一個專案開好幾個 AI 視窗，它們互相不知道對方在幹嘛，每次都要自己寫交接指令複製貼上；新功能出來又不知道該不該把既有流程整套改掉。",
    audience: "同時開好幾個 AI 視窗，常自己在中間當傳聲筒的人。",
    summary: "Claude Code 的對話視窗現在可以直接互傳訊息。實測一天後的收編方法：先試出它傳不到的四個地方（跨機器、跨品牌、無人值守、閒置視窗），把它定位成提醒層、真相仍只認檔案，再把兩個視窗同時改同一批檔案的防撞拆成人、AI、版本控制三層。文末附交接前的四分支判斷，可直接抄進自己的規則檔。",
    tags: {
      topic: ["AI工作流", "知識管理", "工作流程", "AIAgent"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-handoff-instructions", "laptop-desktop-webpage-sync-icloud-git", "caught-ai-slacking-into-rules", "dual-track-planning-loop", "knowledge-os-master-map", "ai-manages-ai-focus"],
    cover: { tall: "images/articles/session-messaging-01.jpg" }
  },

  {
    id: "after-ai-says-remembered",
    url: "articles/after-ai-says-remembered/",
    date: "2026-08-06",
    updated: "2026-08-06",
    title: "交代過的事 AI 為什麼老是忘記？：從『我記住了』到讓 AI 自己跑",
    problem: "交代過的規則，AI 說記住了，下一次還是用回原本的做法，而你講不出是哪一步漏掉。",
    audience: "交代過的規則老是被 AI 忘記的網頁版使用者。",
    summary: "「記住」在 AI 那裡有三種意思：記在對話視窗、記成檔案沒啟動、觸發詞沒設好。整理自 8/2 講座現場，給七個追問句、一份可直接複製的月結檢查清單範例、觸發得動與觸發不動的寫法對照，再往下是互審的三種難度、寫進迴圈的四條規則、跑幾輪要停，以及一個現場學員 150 頁教材的真實案例。這篇是總覽，四個段落各有一篇完整版。",
    tags: {
      topic: ["AI工作流", "AIAgent", "Skills設計", "跨家審稿"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["three-levels-of-cross-review", "long-document-review-layers", "before-installing-others-skill", "mobile-to-desktop-publish-loop", "cognitive-debt", "eight-ai-system-concepts-2026", "loop-round-limit", "ai-memory-not-shared-agents-md"]
  },

  {
    id: "three-levels-of-cross-review",
    url: "articles/three-levels-of-cross-review/",
    date: "2026-08-06",
    updated: "2026-08-06",
    title: "怎麼設計讓兩個 AI 互審？：三種不同程度的審查機制設計",
    problem: "已經會叫另一個 AI 幫忙看，但不知道什麼時候該看得更深，也不想每件事都跑滿全套。",
    audience: "想把「找第二顆腦」變成固定流程的知識工作者。",
    summary: "找第二個 AI 挑錯有三種深度：只審結果、雙軌後併回、完整雙軌互審。多數人只用第一種，而它剛好抓不到最貴的那種錯，也就是一開始就走錯路。這篇給三種難度各自的可複製指令、三個選擇判準與對照表、成本、停止條件兩層寫法、對家斷線的交接四欄，以及只能用一家模型時的替代做法。",
    tags: {
      topic: ["跨家審稿", "AI工作流", "輔助決策"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["multi-ai-review-six-modes", "after-ai-says-remembered", "long-document-review-layers", "mobile-to-desktop-publish-loop", "ai-said-it-watched-the-video", "cross-ai-review-both-wrong", "webmcp-day-one", "how-to-verify-ai-rule-changes", "let-ai-review-itself", "ai-rule-file-slimming", "fixed-test-set-for-ai", "reevaluate-models-same-test", "one-sentence-ai-website-workflow", "one-sentence-video-to-deep-article", "debate-summary-video-prompts", "ai-only-small-tasks", "aut-website-walkthrough-four-users"]
  },

  {
    id: "before-installing-others-skill",
    url: "articles/before-installing-others-skill/",
    date: "2026-08-05",
    updated: "2026-08-05",
    title: "裝了別人的 Skills，AI 會不會被搞亂？：抄之前我會先做三件事",
    problem: "想抓現成 Skills 來用，但不知道要看什麼；已經裝了幾個之後 AI 越來越不聽話，也講不出是哪裡出問題。",
    audience: "想抓現成 Skills 來用，或裝了幾個後覺得 AI 怪怪的人。",
    summary: "這條路有兩個坑：安全問題多數人會想到但用錯方法檢查，流程衝突多數人不會想到而它發生得更頻繁。內容包含來源三層判斷、叫 AI 檢查為什麼只能當線索與兩個可行替代做法、權限初篩四項、流程衝突四選項、安裝三個決定、驗收三層，最後一節是已經裝了一堆該怎麼回頭盤點。附一份安裝前檢查清單。",
    tags: {
      topic: ["Skills設計", "AI工作流", "AIAgent"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["after-ai-says-remembered", "long-document-review-layers", "dual-track-planning-loop", "copied-mechanism-is-no-mechanism", "ai-user-testing", "ai-employee-tests-new-tools", "claude-beat-synced-video", "ai-voice-clone-taiwan-accent", "three-skills-2027-lauren-tan", "ai-that-does-work-skill-mcp-api"]
  },

  {
    id: "long-document-review-layers",
    url: "articles/long-document-review-layers/",
    date: "2026-08-05",
    updated: "2026-08-05",
    title: "AI 改了十幾次還是有錯，怎麼辦？：資料清理只是第一關，長文件審不出錯的三層設計",
    problem: "一份長文件用同一家模型改了十幾次都說沒問題，換一家立刻審出規範錯誤，卻不知道該補哪一層。",
    audience: "要用 AI 檢查教材、報告、合約、標書的人。",
    summary: "長文件出錯通常是三層設計沒做：材料、切法、視角。這篇拆開三層怎麼做，含把出處變成規則、指定適用規範版本的寫法、兩種切法互相覆蓋的做法、只能用一家模型時的退路，再給一段比「再跑一次」更有效的提示詞，以及出錯三種來源怎麼分。",
    tags: {
      topic: ["AI工作流", "跨家審稿", "知識管理"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["after-ai-says-remembered", "three-levels-of-cross-review", "why-split-data-into-cards", "rag-three-retrieval-modes", "ai-said-it-watched-the-video", "cross-ai-review-both-wrong", "what-are-subagents"]
  },

  {
    id: "mobile-to-desktop-publish-loop",
    url: "articles/mobile-to-desktop-publish-loop/",
    date: "2026-08-05",
    updated: "2026-08-05",
    title: "人在外面，可以叫家裡的電腦先做嗎？：手機掃一次 QR code，桌機就開始跑",
    problem: "靈感常常發生在不能坐下來工作的時候，存起來回家再處理通常就沒有然後了。",
    audience: "有固定要產出的內容，每次都要從頭做一遍的人。",
    summary: "手機傳連結加一句語音，桌機分析內容、寫成自己觀點的短文、做圖卡、發文。連線設定只有四步，全部在設定畫面裡點完：打開設定選連線、把允許連線打開、按新增跳出 QR code、手機掃一下，另外要記得打開讓電腦維持喚醒。這篇拆解這條迴圈的五個段落與每一段的完成條件、四項可直接抄的圖片檢查標準、判斷哪一關不能交出去的方法，以及這次跑完發現的兩個缺口怎麼修：漏檢的圖與安靜失敗的社群平台。",
    tags: {
      topic: ["AI工作流", "AIAgent", "工作流程"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["after-ai-says-remembered", "before-installing-others-skill", "three-levels-of-cross-review", "ai-agent-when-computer-off"]
  },

  {
    id: "use-more-ai-not-enough",
    url: "articles/use-more-ai-not-enough/",
    date: "2026-07-30",
    updated: "2026-07-30",
    title: "多數人只是用更多 AI，工作的形狀沒有變",
    problem: "AI 用了一段時間，工作只是變快，講不出跟半年前有什麼結構性差別；也不知道手上哪件事真的該交給 AI。",
    audience: "天天用 AI，卻看不到結構性改變的人。",
    summary: "AI 時代沒有 AI 優化，只有 AI 原生：過去能被數位優化的事，軟體都已經做得差不多好了，該找的是過去的軟體系統做不到的事。判斷一件事該不該交給 AI，看倍數不看百分比，只提高 20% 到 50% 的大概不是 AI 的強項。後半整理 Sam Altman 69 分鐘訪談裡的三件事：為還不划算的事鋪路、把「學得會但教不會」的判斷外化、用持續性與倍數重篩工具，每件都附這週可以做的第一步，含一段可直接複製的追問提示詞。",
    tags: {
      topic: ["AI趨勢", "知識管理", "隱性知識", "數位轉型"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-native-not-transformation", "knowledge-os-master-map", "strong-ai-models-knowledge-workflow-road", "claude-skills-knowledge-assets", "ai-tools-professional-judgment", "focus-vampire"],
    cover: { wide: "images/articles/use-more-ai-not-enough-cover.jpg" }
  },

  {
    id: "messaging-apps-ai-friendliness",
    url: "articles/messaging-apps-ai-friendliness/",
    date: "2026-07-29",
    updated: "2026-07-29",
    title: "通訊軟體 AI 友善度比較：LINE、Telegram、Discord、Slack，你的 AI 該住在哪？",
    problem: "想讓 AI 幫忙顧群組、當助教、把對話收成知識庫，卻不知道該用哪個通訊軟體，也分不清「平台自己有 AI」「AI 能當成員」「外部 Agent 讀得到」是三件不同的事。",
    audience: "想加 AI 助教的講師，或要向主管解釋平台選擇的人。",
    summary: "先把「AI 友善度」拆成 AI 功能整合度、AI 成員化能力、Agent 控制台支援三件事，再用六個指標加評分錨點比較四個平台，附互動長條圖、雷達圖與能力矩陣。第三節整理 2026 上半年的實際變動：Slack 官方託管 MCP Server 與三種官方 Agent 進駐方式（頻道成員型、標記執行型、側欄助理型），Telegram 三波 Bot API 更新，Discord 的開發文件 MCP 為何不能讀聊天，LINE 原生 AI 的地區與次數限制，全部附官方來源。最後給三個判斷問題，加一份可直接複製的測試提示詞與三分支判準，讓你不用先做 bot 就能確認自己需要哪一種 AI。",
    tags: {
      topic: ["差異比較", "工具操作", "AIAgent", "AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["line-group-ai-workflow", "web-chat-ai-vs-desktop-agent", "free-deploy-three-boundaries", "ai-employee-four-levels", "line-backup-who-can-see-it", "line-namecard-share-button", "open-source-ai-agent-24h-compare"]
  },

  {
    id: "ai-employee-four-levels",
    url: "articles/ai-employee-four-levels/",
    date: "2026-07-28",
    updated: "2026-07-28",
    title: "訓練 AI 員工的四個層次：從自己會用，到讓 AI 幫你訓練 AI",
    problem: "會用 ChatGPT，但每次都要把背景重講一遍；想把重複的工作交出去，卻不知道第一個 AI 員工要從哪裡開始訓練、什麼時候可以放手。",
    audience: "想把重複行政、文書工作交出去的老闆與主管。",
    summary: "整理自 6 月 7 日免費線上講座「怎麼訓練自己的 AI 員工」。從 2022 年跟 AI 吵架那次領悟講起，鋪出訓練 AI 員工的四個層次（自己訓練、教夥伴訓練、AI 員工教新員工、AI 員工幫夥伴訓練），再給訓練第一個員工的四個步驟、兩組可直接複製的提問（駕馭式提問十問、靈魂拷問十問），以及判斷什麼能交、什麼不能交的標準與難度分級放手法。文末附一段可貼給 Codex 的挑任務指令。",
    tags: {
      topic: ["AIAgent", "AI工作流", "Skills設計", "知識庫"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["how-to-train-your-ai-employee", "harness-mindset-for-bosses", "train-your-ai-agent-editor", "ai-native-not-transformation", "web-chat-ai-vs-desktop-agent", "knowledge-as-employee", "claude-skills-knowledge-assets", "docs-as-system-design-agent", "ai-tools-professional-judgment", "meeting-record-agent-workflow", "program-vs-ai-skill-library", "intent-first-prompting", "messaging-apps-ai-friendliness", "grok-bot-galaxy-day2-workshops", "ai-adoption-start-with-one-workflow", "how-i-teach-ai-to-edit-video"],
    cover: { wide: "images/articles/ai-employee-four-levels-hero.jpg" }
  },

  {
    id: "free-deploy-three-boundaries",
    url: "articles/free-deploy-three-boundaries/",
    date: "2026-07-28",
    updated: "2026-07-28",
    title: "AI 幫你把網頁做好了，該放哪？GitHub Pages 與 Vercel 完整比較",
    problem: "用 AI 幾分鐘做好網頁，卻不知道該放哪個平台，也分不清「不被搜到」跟「別人進不去」的差別，更沒查過真正的權限保護要多少錢。",
    audience: "用 AI 做網頁，有些內容只想給特定人看的人。",
    summary: "先給三個判斷問題（誰能看到、是否商用、未來要加什麼），再用四層配置示範怎麼依內容敏感度分類，接著比較兩平台的免費額度、原始碼公開規則與權限控制費用，全部附官方來源。最後拆解一個反直覺的情況：如果你的目標是被 AI 引用，選平台的邏輯會反過來，因為爬蟲流量在按請求計費的平台上是成本。",
    tags: {
      topic: ["差異比較", "工具操作", "AI工作流"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["agent-web-turning-point", "docs-as-system-design-agent", "knowledge-base-three-vault-split", "recovery-over-perfection", "messaging-apps-ai-friendliness", "github-vercel-cloudflare-compare", "who-can-see-your-site", "hosting-platform-decision-tree", "small-site-security-checklist"]
  },

  {
    id: "ai-native-not-transformation",
    url: "articles/ai-native-not-transformation/",
    date: "2026-07-26",
    updated: "2026-07-26",
    title: "為什麼你的 AI 導入沒有效果：從三層論到組織那面牆",
    problem: "工具都買了、課也上了，AI 導入的效果卻停在「快了一點」。",
    audience: "在公司裡推 AI 推不動的人，與沒看到效果的企業主。",
    summary: "問題出在兩個地方。方向上，多數導入停在第一層節點加速（流程沒變，只是某個環節快了一點），真正的機會在第三層原生設計。阻力上，效率增十倍而薪水不變，聰明員工必然裝死；權限開不了是組織治理問題不是 AI 問題。附三句問出第三層的問題，與給老闆的價值換算方式。",
    tags: {
      topic: ["數位轉型", "AI工作流", "輔助決策", "企業"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["ten-year-anchor", "teach-ai-not-learn-ai", "timing-and-forecast", "one-on-one-questions", "ai-employee-four-levels", "use-more-ai-not-enough", "focus-vampire", "redesign-workflow-like-electric-motor"]
  },

  {
    id: "talent-vs-expertise",
    url: "articles/talent-vs-expertise/",
    date: "2026-07-26",
    updated: "2026-07-26",
    title: "我的強項到底是什麼？：努力學來的是專業，輕鬆就會的才是天賦",
    problem: "要講「我的強項是什麼」就卡住，把辛苦學來的專業當成天賦，真正輕鬆就會的那件事反而被自己忽略。",
    audience: "想找出自己定位，或把專業變成課程產品的人。",
    summary: "很多人把努力學來的專業當成天賦。天賦反而是你做起來非常簡單、簡單到以為每個人都會的那件事，正因為理所當然，你不會把它算進自己的本事裡。文章用雙足行走的對照說明為什麼天賦要靠比較才看得出來，接到隱性知識的三個代價（交接不了、教不了、交不給 AI），再給兩個自己就能做的提煉技巧：差異提煉法與隨機偶遇法，各附可直接複製的提問，另加兩個不用工具的日常訊號。",
    tags: {
      topic: ["隱性知識", "知識管理", "輔助決策"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["map-is-not-the-territory", "knowledge-as-employee", "knowledge-os-master-map", "how-to-train-your-ai-employee", "ten-year-anchor"]
  },

  {
    id: "teach-ai-not-learn-ai",
    url: "articles/teach-ai-not-learn-ai/",
    date: "2026-07-26",
    updated: "2026-07-26",
    title: "為什麼你的 AI 每次都要重講一遍：教 AI 的四個步驟",
    problem: "每次用 AI 都要從頭講一遍需求，文件很多但 AI 抓不到重點。",
    audience: "覺得還沒學會 AI 所以不敢開始的人。",
    summary: "問題不在 AI 笨，在沒有人教過它你的判斷。教 AI 的四個步驟：分清楚資料庫、知識庫、規則庫；用 3X4（三種日記 × 四種時效）擺放文件；寫出一條含情況、動作、理由的規則；把你原本帶人的方式搬過來。附可直接複製的新人上工說明與三週上手排程。",
    tags: {
      topic: ["知識管理", "隱性知識", "AI工作流", "知識庫"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["ten-year-anchor", "ai-native-not-transformation", "timing-and-forecast", "one-on-one-questions", "how-to-train-your-ai-employee", "cognitive-debt", "build-your-own-dictionary", "slides-by-audience-sop", "why-ai-sounds-smart-but-gets-it-wrong", "event-photos-ai-dedupe", "teach-your-own-ai-well"]
  },

  {
    id: "ten-year-anchor",
    url: "articles/ten-year-anchor/",
    date: "2026-07-26",
    updated: "2026-07-26",
    title: "AI 知識焦慮的解法：在快速變動的時代，找到十年不變的錨點",
    problem: "AI 每天都在更新，追不完，覺得自己一直在追、一直沒追上。",
    audience: "被 AI 新聞洗版、學了很多工具卻講不出自己在累積什麼的人。",
    summary: "該焦慮的是 AI，不是我們。解法不是追得更快，是先找到一個十年不會變的錨點：你的天賦，交集上趨勢裡不會變的部分。錨點鎖住目標、方法隨時代換。附三句錨點驗證自問，以及把資訊篩選外包給 AI 的提示詞。",
    tags: {
      topic: ["知識管理", "隱性知識"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["teach-ai-not-learn-ai", "timing-and-forecast", "ai-native-not-transformation", "one-on-one-questions", "talent-vs-expertise"]
  },

  {
    id: "timing-and-forecast",
    url: "articles/timing-and-forecast/",
    date: "2026-07-26",
    updated: "2026-07-26",
    title: "資訊時差與市場預測：怎麼比市場早一步，又不會早太多",
    problem: "抓不準題目的時機，不是講太早沒人聽得懂，就是等到市場已經很擠。",
    audience: "做內容、做課程、做顧問，需要決定什麼時候押什麼題目的人。",
    summary: "資訊擴散有固定節奏：從國外最尖端到台灣政府開課大約兩年。這篇把六格節奏表與市場預測三步法接在一起，往後看知道客戶在哪一格、該用什麼形式交付，往前看知道下一個痛點什麼時候會被解掉、現在該準備什麼。附痛點反推提示詞。",
    tags: {
      topic: ["AI趨勢", "知識管理"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["ten-year-anchor", "teach-ai-not-learn-ai", "ai-native-not-transformation"]
  },

  {
    id: "agent-web-turning-point",
    url: "articles/agent-web-turning-point/",
    date: "2026-07-25",
    updated: "2026-07-25",
    title: "網路上一半以上的訪問已經不是人了，你的內容準備好被機器讀了嗎？",
    problem: "機器人流量已超過真人，靠內容被看見的人不知道這件事會怎麼影響自己，也不知道現在該準備什麼。",
    audience: "有在寫內容、經營網站或個人品牌的人。",
    summary: "機器人流量首次超過人類，比原本預估提前。這篇把有一手出處的事實、他人的預測、我的判斷分三層講清楚，中間談為什麼不同來源的數字不能互換著用，最後拆成內容層、協議層、平台層、服務層四個機會，附準備節奏、七件可以先做的事，與一個十分鐘自測。",
    tags: {
      topic: ["AI趨勢", "AIAgent", "數位轉型"],
      level: ["基礎"],
      content_type: ["趨勢文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["market-to-ai", "a2a-agent-protocol", "agent-native-tools-software-interface", "free-deploy-three-boundaries", "answer-in-person-or-ai", "webmcp-day-one", "ai-era-websites-for-agents", "claude-in-chrome-upload-video"]
  },

  {
    id: "answer-to-action-enterprise-ai-agent",
    url: "articles/answer-to-action-enterprise-ai-agent/",
    date: "2026-07-25",
    updated: "2026-07-25",
    title: "從 Answer 到 Action：我從簡立峰老師的公開觀察，看企業如何導入 AI Agent",
    problem: "企業已經開始使用生成式 AI，成果卻停在問答、摘要與個人效率，不知道第一個 Agent 流程該從哪裡開始。",
    audience: "想導入 AI Agent，要先選場景試點、處理資料與檢核的主管。",
    summary: "依簡立峰老師公開演講與媒體報導，整理 AI 從 Answer 走向 Action 的變化，再延伸成企業可執行的導入框架：四類起步場景、六題篩選表、六步小型試點、資料與系統準備、三層權限護欄，以及 90 天第一輪學習路線。文中清楚區分公開觀點與江江教練的實務整理。",
    tags: {
      topic: ["AIAgent", "AI工作流", "數位轉型", "工作流程", "企業"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["how-to-train-your-ai-employee", "train-your-ai-agent-editor"]
  },

  {
    id: "long-task-completion-rate",
    url: "articles/long-task-completion-rate/",
    date: "2026-07-25",
    updated: "2026-07-25",
    title: "Opus 5 實測：10 個步驟的 Loop，你的 AI 跑到第幾步就停了",
    problem: "把多步驟流程交給 AI 自己跑完，回來常發現它停在中間某一步，後面全部沒做，即便已經交代過「有問題就跳過」。",
    audience: "讓 AI 跑長流程，常發現它停在半路的人。",
    summary: "同一條十步驟長流程、同一種交代方式，交給 Opus 4.8、Fable、Opus 5 Max 自己跑完，觀察到三種卡關反應：停住等人、找 Codex CLI 討論到解掉、記錄後跳過繼續跑。文章定義「長流程完工率」（在安全紅線內走到明確結局的步驟數除以總步驟數，品質另計），拆解為什麼斷點多半出現在判斷標準不足而非技術難度，並給迴圈工程要補的三件事與一段可直接複製的長流程續跑指令。全篇為個人實測體感，並標明三個模型的流程配置不對等、不能當模型能力排名。",
    tags: {
      topic: ["AI工作流", "差異比較", "AIAgent", "輔助決策"],
      level: ["進階"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["what-is-loop-engineering", "my-three-loops", "loop-engineering-guardrails", "ai-cp-value-calculus", "ai-handoff-instructions", "recovery-over-perfection", "dual-track-planning-loop"],
    cover: { wide: "images/articles/long-task-completion-rate-compare.jpg" }
  },

  {
    id: "one-on-one-questions",
    url: "articles/one-on-one-questions/",
    date: "2026-07-22",
    updated: "2026-07-22",
    title: "AI 常見問題 37 問：知識庫怎麼建、Skills 怎麼用、公司裡怎麼推",
    problem: "已經在用 AI，卻說不出自己算不算會用；想建知識庫不知道資料怎麼放、判斷標準怎麼給；在公司想推又卡在制度。",
    audience: "覺得自己的 AI 沒用在對的地方的人。",
    summary: "一輪免費一對一線上聊收到的 37 個真實問題，分九個區塊：學習心態、知識庫、Skills、模型與工具選擇、自動化與驗證、職場組織現實、被 AI 搜尋找到、商業化、教學現場。每題都有完整回答，其中 26 題附上已寫好的深度文章連結，可以順著讀下去。整理後發現一件事：真正在問「工具怎麼操作」的很少，大家卡住的位置比想像中前面。",
    tags: {
      topic: ["知識管理", "AI工作流", "知識庫"],
      level: ["零基礎入門"],
      content_type: ["觀點文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["ai-capability-tiers", "ai-learning-map-reduce-anxiety", "ai-that-knows-you", "ai-course-map-from-entry-to-workflow", "prompt-to-loop-map", "ten-year-anchor", "teach-ai-not-learn-ai", "ai-native-not-transformation"]
  },

  {
    id: "rule-file-rebound",
    url: "articles/rule-file-rebound/",
    date: "2026-07-22",
    updated: "2026-07-22",
    title: "規則檔越寫越長，AI 有照做嗎？：你寫的規則大部分沒在執行",
    problem: "給 AI 看的規則檔越寫越長，精簡過一次，過幾週又長回原樣，不知道問題出在哪。",
    audience: "給 AI 的規則檔越寫越長，精簡過又復胖的人。",
    summary: "盤完自己寫給 AI 的約 220 條規則，真的有機制在執行的約 24 條；把代價最高的挑出來共 60 條，其中 48 條完全靠 AI 自己記得，包括「禁止自己審自己」這條品質基石。文章給一張四欄盤點表（觸發器、執行器、證據、跨家覆蓋）、三題准入閘（可直接複製），以及沒有 Hook 環境時用試算表做的手動版。另附一條真實曲線：規則主檔從 25,036 字砍到 15,822（砍掉三分之一），18 天後回到 24,219，離砍之前只剩 817 字；作者把復胖歸因於減法三零件缺了「舉證反轉」這個引擎，並說明這是自己的解釋而非實驗結論；最後一步是排一個每週複查的固定行程，因為複查如果只靠記得，它自己就會變成第 48 條沒人執行的規則。",
    tags: {
      topic: ["AI工作流", "知識庫", "工作流程"],
      level: ["進階"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-handoff-instructions", "what-is-loop-engineering", "why-split-data-into-cards", "build-your-own-dictionary", "start-with-a-wrong-draft", "how-to-verify-ai-rule-changes", "let-ai-review-itself", "ai-rule-file-slimming", "skill-pack-three-layers"]
  },

  {
    id: "ai-that-knows-you",
    url: "articles/ai-that-knows-you/",
    date: "2026-07-21",
    updated: "2026-07-21",
    title: "AI 回答總是不夠懂我，怎麼讓他更聰明？：從「懂我」到「能幫我做事」",
    problem: "AI 有時候答得很好、有時候卻不是你要的，同樣的事還得一再交代，不知道問題出在哪。",
    audience: "在用 ChatGPT，但覺得回答總是不夠貼的人。",
    summary: "多數人想到數位分身是一張像你的臉，但真正能幫你做事的那一個，重點不在長相，在它懂不懂你怎麼做事。這篇拆開「複製外型」與「複製做事方式」的差別，用培訓員工的比喻講清楚為什麼順序是先懂我、後幫我做事，並給三個手機十分鐘做得完的設定，含一段可直接唸給 AI 聽的自我描述提示詞與一個立刻驗收成效的方法。",
    tags: {
      topic: ["AIAgent", "提示詞設計", "工具操作"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["at-a-glance", "how-to-train-your-ai-employee", "semantic-rules-before-prompt-templates", "intent-first-prompting", "strong-ai-models-knowledge-workflow-road", "ai-course-map-from-entry-to-workflow", "one-on-one-questions", "meta-prompt-thirty-versions", "personal-poster-and-wallpaper"]
  },

  {
    id: "why-split-data-into-cards",
    url: "articles/why-split-data-into-cards/",
    date: "2026-07-20",
    updated: "2026-07-20",
    featured: true,
    title: "檔案有圖有文，Markdown 放不了圖怎麼辦？：為什麼要把資料拆成卡片",
    problem: "手上一堆 PPT 跟 PDF 想讓 AI 幫忙整理，結果 AI 讀不懂、答不準，不知道問題出在哪。",
    audience: "教材塞滿 PPT 與 PDF，想把舊資料變成素材庫的講師。",
    summary: "PDF 是印刷格式，AI 讀起來是座標跟亂碼；丟越多資料給 AI，準確度越是雪崩式下滑。這篇用投影頁互動動畫講整條邏輯：拉滑桿看資料量與準確度的關係、點標籤體驗檢索、看卡片怎麼拆解合併重組，文末附可直接複製的原子化拆解提示詞。",
    tags: {
      topic: ["江江精選", "知識管理", "知識庫", "AI工作流"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["tag-wiki-method", "diary-driven-agent-3x4", "books-videos-pdf-ai-advisor", "ai-data-organization-usable-system", "rule-file-rebound", "long-document-review-layers"]
  },

  {
    id: "ai-tools-professional-judgment",
    url: "articles/ai-tools-professional-judgment/",
    date: "2026-07-17",
    updated: "2026-07-17",
    title: "工具跟別人一樣，我的差異剩什麼？：拉開差距的是判斷力",
    problem: "已經在用 ChatGPT、Claude 或 Codex 工作，工具跟別人一樣，開始擔心自己的差異到底剩下什麼。",
    audience: "想讓 AI 加速，又不想把重要判斷全交出去的人。",
    summary: "三名資深工程師靠清理 AI 生成的冗長程式碼收費，一週完整達標一萬美元。他們自己也用 Claude Code，官網卻寫著 the agent doesn't get a vote。搭配 SlopCodeBench 對結構侵蝕的研究，說明工具普及後差異會回到看懂問題、知道哪裡不能碰、判斷結果能不能用。附把工作分成三層的方法、交付 AI 前的三問清單與可直接使用的提示詞。",
    tags: {
      topic: ["AI趨勢", "輔助決策", "AIAgent"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-capability-tiers", "how-to-train-your-ai-employee", "vibe-coding-ten-half-products", "strong-ai-models-knowledge-workflow-road", "ai-cp-value-calculus", "ai-employee-four-levels", "use-more-ai-not-enough", "agi-work-and-discovery", "meta-prompt-thirty-versions", "dont-learn-ai-tools", "hormozi-stop-chasing-ai"]
  },

  {
    id: "chatgpt-work-codex-choice",
    url: "articles/chatgpt-work-codex-choice/",
    date: "2026-07-16",
    updated: "2026-07-16",
    title: "ChatGPT Work、Codex、一般 ChatGPT 怎麼分工？先看電腦、資料與額度",
    problem: "同時有 ChatGPT Work、Codex 和一般 ChatGPT，每次要做事都不知道該開哪一個，還常把個人用法當成所有帳號都適用的規則。",
    audience: "常搞不清該開 Work、Codex 還是 Chat 的人。",
    summary: "ChatGPT Work、Codex 與一般 ChatGPT 都能幫忙做事，真正要分的是工作會不會碰本機資料、需不需要長期累積、以及該用哪一套限制。整理實際三路分工法，補上 OpenAI 官方文件能支持到哪裡，附一個圖文網頁的分工實例、一張能力邊界表與一份可直接照判斷的檢查清單。",
    tags: {
      topic: ["差異比較", "AI工作流", "工具操作"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["web-chat-ai-vs-desktop-agent", "mac-for-agent-beginners", "how-ai-connects-software", "ai-capability-tiers", "program-vs-ai-skill-library", "chatgpt-work-skills-web-version", "chatgpt-web-codex-console", "claude-or-chatgpt-rules-first", "ai-agent-when-computer-off"],
    cover: { tall: "images/articles/chatgpt-work-codex-choice/01.jpg" }
  },

  {
    id: "manage-ai-with-management-knowledge",
    url: "articles/manage-ai-with-management-knowledge/",
    date: "2026-07-16",
    updated: "2026-07-16",
    title: "用你已經有的管理知識來管理 AI，以豐田 TPS 為例",
    problem: "公司想開始用 AI，第一個反應是覺得要從零學一套新技術、得先招工程師先買系統，於是一直停在之後再說。",
    audience: "有管理經驗，卻覺得 AI 是工程師的事的經營者與主管。",
    summary: "多數企業導入 AI 不缺底子：你管人、管流程、管品質的管理知識，本來就能翻譯成管理 AI 的方法。用豐田 TPS 當例子，把標準化、自働化停線、持續改善對應成 AI 可落地的規則主檔、自動攔截、回寫標準，附一張把既有管理知識翻成 AI 流程的檢查表與可先動的第一步。",
    tags: {
      topic: ["數位轉型", "知識管理", "AI工作流", "隱性知識", "企業"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["how-to-train-your-ai-employee", "docs-as-system-design-agent", "what-is-loop-engineering", "claude-skills-knowledge-assets", "company-shape-is-the-moat", "decision-ladder-non-programmer", "ai-adoption-start-with-one-workflow", "ai-employee-experienced-managers"],
    cover: { wide: "images/articles/manage-ai-with-management-knowledge-cover.jpg" }
  },

  {
    id: "old-prompts-intent-first-loop-engineering",
    url: "articles/old-prompts-intent-first-loop-engineering/",
    date: "2026-07-16",
    updated: "2026-07-16",
    title: "舊提示詞不必丟：用它提煉你的意圖，再走向迴圈工程",
    problem: "現在隨手下一句提示詞，AI 有時做得很好；以前很認真寫的 Skills 和詳細提示詞，效果卻不一定理想，開始懷疑那些時間是不是白花了。",
    audience: "寫過很長的提示詞，卻覺得它們把 AI 卡住的人。",
    summary: "舊 Skills 不是包袱，是地基：它裝著你在意的成果標準、慣用的思考順序、角色語氣與不能碰的紅線。把「照著步驟做」升級成「先理解我想達成什麼、我怎麼判斷好不好」，讓 AI 有空間用更合適的方法。附一段可直接複製的意圖優先提示詞，以及從意圖優先走到迴圈工程的最小流程。",
    tags: {
      topic: ["提示詞設計", "AI工作流", "Skills設計"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["what-is-loop-engineering", "intent-first-prompting", "prompt-to-loop-map", "claude-skills-knowledge-assets"]
  },

  {
    id: "personal-studio-vs-solo-company",
    url: "articles/personal-studio-vs-solo-company/",
    date: "2026-07-16",
    updated: "2026-07-16",
    title: "個人工作室與一人公司差在哪？我會看兩件事",
    problem: "接案接到滿，收入卻永遠跟工時綁在一起，停下來就沒有進帳，也說不清楚自己到底算不算一人公司。",
    audience: "想把專業變成能重複賣的產品的接案者與顧問。",
    summary: "個人工作室靠時間與專業完成單次交付，一人公司把專業產品化、建立能重複運作的商業系統。用收入怎麼產生、這套事業服務誰兩個對比切開兩種模式，帶到產品化自己的五個步驟與三套可直接開始的 Skills 入口，並以馬斯克當極端例子說明系統思維的上限。",
    tags: {
      topic: ["差異比較", "數位轉型", "隱性知識"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["company-shape-is-the-moat", "how-to-train-your-ai-employee", "ai-mvp-validation-before-product", "own-ai-team-at-work", "intangible-assets-grow-by-sharing", "first-principles-money-soup", "hormozi-stop-chasing-ai", "solo-company-or-small-team"],
    cover: { wide: "images/articles/mika-solo-company-summary.jpg" }
  },

  {
    id: "train-your-ai-agent-editor",
    url: "articles/train-your-ai-agent-editor/",
    date: "2026-07-16",
    updated: "2026-07-16",
    title: "沒空寫，可以叫 AI 幫我寫嗎？：讓 AI 認識你，比學會用 AI 更重要",
    problem: "學了很多 AI 工具，卻每次都要重講背景、自己複製貼上和操作，AI 還不像真的小編。",
    audience: "想把 AI 從聊天工具訓練成小編的一人公司與講師。",
    summary: "從嘉我好漾課程整理出的 AI Agent 小編訓練法：分清聊天型 AI 和幹活型 Agent，先用安全資料夾練習，再把問卷變簡報、工作日誌、Skills、交接文件與靈感池串起來，讓 AI 認識你、記住你的判斷，成為真正能交辦的工作夥伴。內含九段可直接複製的提示詞，從禁止刪除的安全規矩到把零散筆記變成一週發文靈感。",
    tags: {
      topic: ["AIAgent", "AI工作流", "知識庫", "Skills設計"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["how-to-train-your-ai-employee", "web-chat-ai-vs-desktop-agent", "docs-as-system-design-agent", "inspiration-production-system", "post-class-organizing-loop", "teacher-prep-knowledge-workflow", "answer-to-action-enterprise-ai-agent", "ai-employee-four-levels"]
  },

  {
    id: "questionnaire-to-slides-agent-workflow",
    url: "articles/questionnaire-to-slides-agent-workflow/",
    date: "2026-07-06",
    updated: "2026-07-16",
    title: "把課前問卷變成簡報，再把流程存成 Skills",
    problem: "剛開始學 Agent，知道 AI 可以做簡報，卻不清楚怎麼從資料蒐集、整理、產出成品，一路沉澱成可重複的工作流，也不知道怎麼連到 Skills 與知識庫。",
    audience: "想把備課或簡報流程做成可複用系統的人。",
    summary: "一篇新手必讀的 Agent 基礎教學示範與正式 SOP 入口：從課前問卷和課綱整理出教學簡報，再把做簡報的步驟沉澱成 Agent 工作流、lecture-prep Skills 與知識庫。",
    tags: {
      topic: ["AIAgent", "AI工作流", "Skills設計", "知識庫"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["teacher-prep-knowledge-workflow", "codex-only-auto-worklog", "how-to-train-your-ai-employee", "how-ai-connects-software", "docs-as-system-design-agent", "diary-driven-agent-3x4", "what-is-loop-engineering", "tag-wiki-method", "answer-in-person-or-ai", "ai-slides-half-auto-google-slides", "slides-by-audience-sop"]
  },

  {
    id: "ai-handoff-instructions",
    url: "articles/ai-handoff-instructions/",
    date: "2026-07-15",
    updated: "2026-07-15",
    title: "換了另一家 AI，Skills 要怎麼搬？：交接指令，難的是決定不寫什麼",
    problem: "換模型、換一家 AI、換機器、換人操作，每次都要交代一句話，結果講太多，連自己回頭要做的事也塞了進去。",
    audience: "在多個 AI 或多人之間換手，常要重講一次的人。",
    summary: "交接指令寫不好，通常不是寫太少而是寫太多。從一次真實的生圖事故拆出核心原則「只寫對方所需」，分成一次交辦、供應商模式、換人續跑三種場景各自的寫法，加上卡住才回吐的自動化分寸與三招防呆，附一張可直接複製的交接單。",
    tags: {
      topic: ["AI工作流", "AIAgent", "工作流程"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["handoff-continue-or-replace", "dual-track-planning-loop", "loop-engineering-guardrails", "how-to-train-your-ai-employee", "intent-first-prompting", "rule-file-rebound", "long-task-completion-rate", "session-messaging-reminder-layer", "audrey-tang-reverse-alignment", "ai-understands-ei-ha", "ai-employee-ask-before-act", "skill-pack-three-layers", "ai-memory-not-shared-agents-md"]
  },

  {
    id: "post-class-organizing-loop",
    url: "articles/post-class-organizing-loop/",
    date: "2026-07-15",
    updated: "2026-07-15",
    title: "一堂課上完之後，我怎麼把它變成可以重複用的知識：課後整理 Loop 全流程拆解",
    problem: "一堂課上完，留下逐字稿、課前簡報、學員提問，散著沒整理，三天後就散掉，簡報還是課前骨架版，學員問過的好問題下次備課想引用卻找不到。",
    audience: "每次上完課留下大量素材，卻常放到爛掉的講師。",
    summary: "把課後整理拆成一條六步輸送帶：同一份材料生出教學手冊、課後實錄版簡報、官網課程頁三種成品，並用兩層審核確保 AI 整理出來的東西能用。附觸發分流、六步交付物、兩層審核分法與常見坑，可照著替自己的整理流程搭一條一樣的輸送帶。",
    tags: {
      topic: ["AI工作流", "知識管理", "工作流程"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["how-to-train-your-ai-employee", "docs-as-system-design-agent", "inspiration-production-system", "train-your-ai-agent-editor", "meeting-into-verifiable-loop", "website-as-workstation", "run-with-ai-first-then-script"]
  },

  {
    id: "ai-cp-value-calculus",
    url: "articles/ai-cp-value-calculus/",
    date: "2026-07-14",
    updated: "2026-07-14",
    title: "模型不是越聰明越好：我開始學著算 AI 的 CP 值",
    problem: "同時有好幾個模型可以用，每次都習慣直接開最強那個，帳單卻一路往上走。",
    audience: "API 帳單在增加，想知道什麼任務該用哪一級模型的人。",
    summary: "用三個模型的成本對照說明一件反直覺的事：用最便宜的模型做到滿分，反而是最貴也最慢的。真正該問的是這次任務需要幾分，附三張對照表。最後把問題放大到人類層級：算力有限、要解的問題滿出來，會排序哪些問題值得解，才是真正的分水嶺。",
    tags: {
      topic: ["AI趨勢", "輔助決策", "差異比較"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-usage-audit", "ai-tools-professional-judgment", "strong-ai-models-knowledge-workflow-road", "program-vs-ai-skill-library", "ai-capability-tiers", "long-task-completion-rate", "openrouter-deepseek-data-routing", "fixed-test-set-for-ai", "reevaluate-models-same-test", "opus-luna-model-division", "ai-customer-service-model-retest"],
    cover: { tall: "images/articles/ai-cp-value-calculus-01.jpg" }
  },

  {
    id: "mika-to-laika-product-character-design",
    url: "articles/mika-to-laika-product-character-design/",
    date: "2026-07-14",
    updated: "2026-07-14",
    title: "AI 助理換個平台，能力就不一樣：我為什麼把它拆成兩個角色",
    problem: "同一個 AI 助理放進不同入口，能力與權限其實不一樣，但使用者會沿用原本的理解，於是每次互動前都得先解釋一次。",
    audience: "正在設計 AI 助理，卻發現不同入口能力不一致的人。",
    summary: "當同一張臉出現在不同入口，使用者就會期待相同能力，說明成本會從產品轉嫁到自己身上。記錄我把 LINE 群組助理從咪卡分出萊卡的判斷過程：用三個問題決定該沿用還是拆出新角色，先定義產品分工再決定視覺，最後讓角色名稱與造型自己傳達能力邊界。",
    tags: {
      topic: ["輔助決策", "差異比較", "AI應用"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["two-characters-one-reference-sheet", "line-group-ai-workflow", "how-to-train-your-ai-employee", "docs-as-system-design-agent", "character-costume-sheet-three-views", "personal-poster-and-wallpaper"],
    cover: { tall: "images/articles/mika-to-laika/laika-portrait.jpg" }
  },

  {
    id: "chatgpt-work-skills-web-version",
    url: "articles/chatgpt-work-skills-web-version/",
    date: "2026-07-13",
    updated: "2026-07-13",
    title: "ChatGPT 網頁版終於能用 Skills 了：ChatGPT Work 從上手到兩個雷",
    problem: "以前 Skills 只有 Claude、Grok 這種要付高費的網頁版才有，打開 ChatGPT 網頁版做重複性工作時，每次都要重貼一遍規則和格式。",
    audience: "想用 ChatGPT 網頁版做穩定產出，分不清 Skills 和提示詞的人。",
    summary: "ChatGPT Work 讓網頁版 AI 終於能用 Skills。從 7/12 免費講座的實際示範整理成文字：Skills 跟提示詞差在哪、怎麼用「專案存資料、Skills 存判斷」做出穩定公版產出，以及用到深處一定會撞到的兩個雷點。",
    tags: {
      topic: ["Skills設計", "AI工作流", "工具操作"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["chatgpt-work-codex-choice", "claude-skills-knowledge-assets", "how-ai-connects-software", "semantic-rules-before-prompt-templates"]
  },

  {
    id: "agent-native-tools-software-interface",
    url: "articles/agent-native-tools-software-interface/",
    date: "2026-07-12",
    updated: "2026-07-12",
    title: "Agent 原生工具會讓軟體介面退到後台嗎？",
    problem: "每接觸一個新軟體，就要先學會它的介面與一堆操作，才能完成其實很單純的一件任務。",
    audience: "想知道怎麼把整段工作交辦給 AI 的人。",
    summary: "看到能直接在時間線上剪片的 Agent 原生工具，第一眼想到的是介面可能會退到後台。這件事很像找外包團隊：你交代任務、驗收成果，不必自己學會每個操作。談我現在怎麼把工作交給 AI，以及為什麼覺得現在可以開始這樣想。",
    tags: {
      topic: ["AIAgent", "AI趨勢", "AI工作流"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["how-ai-connects-software", "a2a-agent-protocol", "agent-web-turning-point", "how-to-train-your-ai-employee", "ai-king-off-battlefield"]
  },

  {
    id: "dual-track-planning-loop",
    url: "articles/dual-track-planning-loop/",
    date: "2026-07-12",
    updated: "2026-07-12",
    title: "如何讓兩個不同的 AI 互相挑錯、自己訂正？：我的企劃送出前先被模擬評審打了 2/5 分",
    problem: "AI 寫企劃又快又順，但單一模型自己寫自己審，看不到自己的盲點，還會被你的想法錨定。",
    audience: "用 AI 寫提案企劃，輸不起一次盲點的人。",
    summary: "企劃雙軌互審 loop：兩個不同家的 AI 同輸入各自獨立寫完、互相挑錯、整合留決策點、對家終審。以一場真實政府補助提案首跑為案例，附兩段可直接複製的提示詞。",
    tags: {
      topic: ["AI工作流", "跨家審稿", "輔助決策"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["multi-ai-review-six-modes", "loop-engineering-guardrails", "a2a-agent-protocol", "docs-as-system-design-agent", "ai-handoff-instructions", "long-task-completion-rate", "session-messaging-reminder-layer", "before-installing-others-skill", "parallel-site-editing", "let-ai-review-itself", "reevaluate-models-same-test", "one-sentence-video-to-deep-article", "opus-luna-model-division", "ai-slides-half-auto-google-slides", "pstack-knowledge-workflow", "cheap-model-for-chores"],
    cover: { tall: "images/articles/dual-track-planning-loop-cover.jpg" }
  },

  {
    id: "dual-centaur-meeting",
    url: "articles/dual-centaur-meeting/",
    date: "2026-07-11",
    updated: "2026-07-12",
    title: "開會兩三小時才對齊，有辦法快一點嗎？｜半人馬會議，我帶我的 Agent 你帶你的 Agent",
    problem: "複雜專案的會議常開兩三個小時才對齊目標，全部交給 AI 代理去談，又會掉太多細節。",
    audience: "想讓自己的 AI 從打草稿進到正式協作流程的人。",
    summary: "半人馬會議是中間解：人加 Agent 對 人加 Agent，Agent 先把資料過濾完，人只聊決策、信任與承諾。附五步流程與 PAAP、AAP、AA 三階段演進判斷，以及納瓦爾對談的兩個可回看時間碼。",
    tags: {
      topic: ["AIAgent", "AI工作流", "AI趨勢"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["a2a-agent-protocol", "ai-delegators-optimism", "what-is-loop-engineering"],
    cover: { wide: "images/articles/dual-centaur-meeting-cover.jpg" }
  },

  {
    id: "laptop-desktop-webpage-sync-icloud-git",
    url: "articles/laptop-desktop-webpage-sync-icloud-git/",
    date: "2026-07-11",
    updated: "2026-07-12",
    title: "在家裡桌機上用 Codex 做好網頁後，出門用筆電想要改，就找不到檔案了？問題出在你把專案放錯地方",
    problem: "在桌機用 AI 做好網頁，換一台筆電想改，卻找不到檔案；把程式碼放進 iCloud 又常常撞同步衝突。",
    audience: "用多台電腦做網頁，被檔案同步與版本混亂困擾的人。",
    summary: "iCloud 適合放文件，程式碼要交給 git。一次真實搬家紀錄，附完整步驟與可複製提示詞，讓多台電腦、多個 AI 助手共用唯一真相。",
    tags: {
      topic: ["AI工作流", "知識管理", "工作流程"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["docs-as-system-design-agent", "ai-loop-safety-recovery", "session-messaging-reminder-layer", "github-vercel-cloudflare-compare", "who-can-see-your-site", "two-computers-combine-data-icloud", "ai-worktree-disk-cleanup"]
  },

  {
    id: "strong-ai-models-knowledge-workflow-road",
    url: "articles/strong-ai-models-knowledge-workflow-road/",
    date: "2026-07-10",
    updated: "2026-07-11",
    title: "先學工具還是先建知識庫？：模型像超跑，知識庫與工作流是你腳下的路",
    problem: "模型一代比一代強，為什麼同樣的 AI，別人用起來像換了引擎，你用起來還是原地打滑。",
    audience: "已經在用 AI、想知道下一步該投資什麼的知識工作者與一人公司。",
    summary: "Claude Fable、GPT-5.6 Sol 這類強模型出現後，知識庫、工作流、規則與驗收方式造成的差距更明顯。用泥巴路、柏油路與高速公路三種道路環境，帶你完成六步 AI 鋪路流程。",
    tags: {
      topic: ["AI趨勢", "知識管理", "AI工作流", "駕馭工程 HarnessEngineering"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["docs-as-system-design-agent", "what-is-loop-engineering", "how-to-train-your-ai-employee", "ai-that-knows-you", "knowledge-as-employee", "ai-tools-professional-judgment", "ai-cp-value-calculus", "use-more-ai-not-enough", "same-question-different-answers"],
    cover: { wide: "images/articles/strong-ai-models-knowledge-workflow-road-02.jpg" }
  },

  {
    id: "knowledge-as-employee",
    url: "articles/knowledge-as-employee/",
    date: "2026-07-10",
    updated: "2026-07-10",
    title: "做過筆記也建過知識庫，還缺什麼？：把知識當員工的分水嶺",
    problem: "已經在用 AI，卻覺得跟別人用起來沒差多少；做過筆記、建過知識庫，也說不出舊方法在 AI 時代還缺什麼。",
    audience: "想知道 AI 員工的能力究竟從哪裡來的人。",
    summary: "傳統知識管理把知識當工具，整理好之後人去用它；AI 時代的思維是把知識當員工，架構好之後知識搭配 AI 自己去工作。用七個面向與流程逐站對照兩種思路，說明知識變成員工之後制度要跟著長出什麼，答案落在隱性知識提煉。",
    tags: {
      topic: ["江江精選", "知識管理", "隱性知識", "AIAgent", "數位轉型"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["knowledge-os-master-map", "how-to-train-your-ai-employee", "docs-as-system-design-agent", "strong-ai-models-knowledge-workflow-road", "intangible-assets-grow-by-sharing", "talent-vs-expertise", "ai-employee-four-levels", "how-i-teach-ai-to-edit-video", "event-photos-ai-dedupe"]
  },

  {
    id: "knowledge-os-master-map",
    url: "articles/knowledge-os-master-map/",
    date: "2026-07-10",
    updated: "2026-07-10",
    title: "學了一堆整理法跟 AI 工作流，為什麼兜不起來？｜知識作業系統母架構",
    problem: "學了很多整理法、筆記法、AI 工作流，卻覺得它們彼此兜不起來，看不到整個系統長什麼樣子。",
    audience: "想讓 AI 接手工作流程，先看清系統全貌的人。",
    summary: "提出「知識作業系統」母架構：存量三庫、八步精煉迴圈、護欄、治理四個構件，加一條三域分流部署軸，圓心是隱性知識提煉。含三重收斂的信度證據（雙 AI 獨立收斂、2023 至 2026 實踐先於命名、跨時內部收斂）、三條真實工作流的驗證設計，與一個立刻能做的對照練習。",
    tags: {
      topic: ["江江精選", "知識管理", "隱性知識", "AI工作流", "知識庫"],
      level: ["進階"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["interoperable-context-rules-as-files", "knowledge-as-employee", "docs-as-system-design-agent", "knowledge-base-three-vault-split", "tag-wiki-method", "what-is-loop-engineering", "talent-vs-expertise", "use-more-ai-not-enough", "session-messaging-reminder-layer"]
  },

  {
    id: "meeting-record-agent-workflow",
    url: "articles/meeting-record-agent-workflow/",
    date: "2026-06-23",
    updated: "2026-07-10",
    title: "會議有錄音也有逐字稿，為什麼事後還是查不到重點？｜我的會議記錄 Agent 工作流",
    problem: "會議有錄音、有逐字稿，卻缺少待辦、風險、決策脈絡與現場觀察，之後很難回查，也難以支持下一步判斷。",
    audience: "常開會，想用 AI 把談話沉澱成知識資產的人。",
    summary: "從現場錄音、OBS 線上錄影、MacWhisper 或 VibeVoice-ASR 轉錄開始，逐步補上現場觀察、保留原始資料、生成會議策略書與交付初稿，再用多種思維模型檢測盲點。",
    tags: {
      topic: ["AI工作流", "知識管理", "工作流程", "輔助決策", "工具操作"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: "https://vocus.cc/salon/Jiang_Coach" },
    related: ["agent-workflow-builds-automation", "codex-only-auto-worklog", "how-to-train-your-ai-employee", "diary-driven-agent-3x4", "tidy-mess-before-consulting", "meeting-into-verifiable-loop", "ai-employee-four-levels", "eight-ai-system-concepts-2026", "meeting-mic-rescue-on-mac", "opus-luna-model-division", "course-video-multimodal-search"],
    cover: { tall: "images/articles/meeting-record-agent-workflow-01.jpg" }
  },

  {
    id: "meeting-into-verifiable-loop",
    url: "articles/meeting-into-verifiable-loop/",
    date: "2026-07-07",
    updated: "2026-07-07",
    title: "一場會議整理，我把它做成了一條可驗收的迴圈",
    problem: "同一串會議整理流程每週都要手動一步步推，方法都會、筆記也做過，只是每次都得自己重新串起來。",
    audience: "同一串流程每週都要手動重推一遍的人。",
    summary: "每一步的規則與標準其實早就寫成 Skills 了，缺的是把它們串起來。講怎麼把這些現成的規則模組，串成一條喊一聲就自己跑完、還會驗收的迴圈，附可照做的起步順序，以及一份誠實的邊界說明：這條迴圈保證什麼、不保證什麼。",
    tags: {
      topic: ["AI工作流", "工作流程", "知識管理"],
      level: ["進階"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["what-is-loop-engineering", "meeting-record-agent-workflow", "my-three-loops", "loop-engineering-guardrails", "post-class-organizing-loop"]
  },

  {
    id: "loop-engineering-guardrails",
    url: "articles/loop-engineering-guardrails/",
    date: "2026-07-06",
    updated: "2026-07-06",
    title: "AI 一直停下來要授權，怎麼讓它順順跑完？：迴圈護欄的五條規則",
    problem: "AI 能連續自動工作之後，一個沒被挑戰過的錯誤判斷，會被後面每一圈放大。",
    audience: "讓 AI 自動連跑任務，常把工作交接給第二個 AI 的人。",
    summary: "把駕馭工程和迴圈工程接在一起的五條護欄：未抗辯假設、三視角抗辯、Non-goals 與允許路徑、換路煞車、驗收證據分級。讓 AI 連續自動工作時，錯誤不會一路滾大。",
    tags: {
      topic: ["AI工作流", "AIAgent", "跨家審稿"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["what-is-loop-engineering", "harness-mindset-for-bosses", "ai-loop-safety-recovery", "dual-track-planning-loop", "ai-handoff-instructions", "long-task-completion-rate", "meeting-into-verifiable-loop", "loop-round-limit", "how-to-verify-ai-rule-changes", "loop-four-entries", "ai-employee-tests-new-tools", "ai-employee-ask-before-act", "ai-checks-line-oa-inbox"]
  },

  {
    id: "publish-gate",
    url: "articles/publish-gate/",
    date: "2026-07-06",
    updated: "2026-07-06",
    title: "多個 AI 改同一個網站，怎麼不打架：發佈閘門",
    problem: "用 AI 維護網站，多個任務改來改去開始版本錯亂，部署後才發現連結壞了、索引沒跟上。",
    audience: "已經有網站、常請 AI 幫忙改版，或同時開多個 AI 任務的人。",
    summary: "用我自己的翻車現場，講版本錯亂的三個來源，給一套三層防護：工作區隔離（git worktree）、發佈閘門（preflight＋一鍵發佈）、強制力（pre-push hook）。附公開 Skills publish-gate，交給你的 AI 五步裝完。",
    tags: {
      topic: ["AI工作流", "工作流程", "工具操作"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["docs-as-system-design-agent", "what-is-loop-engineering", "caught-ai-slacking-into-rules", "one-sentence-ai-website-workflow"]
  },

  {
    id: "tag-wiki-method",
    url: "articles/tag-wiki-method/",
    date: "2026-07-01",
    updated: "2026-07-06",
    title: "資料越堆越多，AI 反而找不到怎麼辦？：標籤連結法 Tag Wiki",
    problem: "資料越存越多卻越來越找不到，標籤亂增生，最後變成存了等於沒存。",
    audience: "個人知識工作者、顧問、想讓 AI 讀懂自己知識庫的人。",
    summary: "把標籤從貼上去的關鍵字，升級成一張能自己下定義、又能互連的卡片。用受控維度管理、幾乎不用 YAML，並講清楚這套方法跟密集互聯、RAG 之間是互補不是取代的關係，外加顧問跨客戶做知識整合的隔離原則，以及受控詞彙的版本控管機制（字典檔唯一真相、逐版變更紀錄、機器可讀衍生檔驗證）。",
    tags: {
      topic: ["知識管理", "知識庫", "工具操作"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["llm-rag-agent-mcp", "questionnaire-to-slides-agent-workflow", "teacher-prep-knowledge-workflow", "knowledge-base-three-vault-split", "docs-as-system-design-agent", "ai-loop-safety-recovery", "inspiration-production-system", "why-split-data-into-cards", "knowledge-os-master-map", "build-your-own-dictionary", "rag-three-retrieval-modes", "ai-rule-file-slimming", "diary-driven-agent-3x4-v2", "ai-retrieval-pages-backlinks", "learn-obsidian-mechanism"]
  },

  {
    id: "map-is-not-the-territory",
    url: "articles/map-is-not-the-territory/",
    date: "2026-07-05",
    updated: "2026-07-05",
    title: "為什麼 AI 一直猜錯、要我重講一遍？：地圖不等於實際地形",
    problem: "跟 AI 工作常卡住，它一直猜錯、要你重講一遍，卻說不清楚問題到底出在哪。",
    audience: "想把專業判斷交給 AI，卻講不清楚判斷的人。",
    summary: "從 Anthropic 工程師 Thariq 的「地圖不等於實際地形」談起，把四種未知接到隱性知識提煉：先把地圖畫清楚，AI 跑真實任務的成功率就高很多。附動手前就能用的提問法。",
    tags: {
      topic: ["隱性知識", "提示詞設計", "知識管理"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["how-to-train-your-ai-employee", "intent-first-prompting", "talent-vs-expertise", "long-answer-three-layers", "character-costume-sheet-three-views"]
  },

  {
    id: "ai-changed-behavior-into-workflow",
    url: "articles/ai-changed-behavior-into-workflow/",
    date: "2026-07-04",
    updated: "2026-07-04",
    title: "把不知不覺被 AI 改變的行為，抓成一套流程",
    problem: "已經常常用 AI，卻沒發現自己的工作習慣早就被改變，也沒把它固定成流程。",
    audience: "想把還沒固定下來的 AI 用法變成可重複流程的人。",
    summary: "出差查行程時，我發現第一個動作已從打開地圖變成問 AI。用迴圈工程四步（找出行為、觀察變數、固定流程、變成提示詞）把不知不覺的 AI 習慣整理成可重複執行的流程，文末附可複製的提示詞。",
    tags: {
      topic: ["AI工作流", "工作流程", "提示詞設計", "隱性知識"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["what-is-loop-engineering", "agent-workflow-builds-automation"],
    cover: { tall: "articles/ai-changed-behavior-into-workflow/assets/00-summary.jpg" }
  },

  {
    id: "harness-mindset-for-bosses",
    url: "articles/harness-mindset-for-bosses/",
    date: "2026-07-02",
    updated: "2026-07-02",
    title: "給老闆的駕馭思維：把不敢對員工說的，講給 AI 聽（系列 02）",
    problem: "當了幾十年老闆、主管，帶人很有一套，但覺得學 AI 工具很痛苦，AI 產出也只是看起來還行。",
    audience: "帶人有經驗，想把管理本事用到 AI 上的老闆與主管。",
    summary: "AI 已經能當員工，而且你可以對它比對員工狠十倍：它不會離職、不會抱怨。這篇講駕馭思維，附駕馭十問、向內反問、好老闆對照表，全部可直接複製，最後補 Anthropic 創業手冊的提醒：AI 讓你做得快，做對的判斷反而更值錢。",
    tags: {
      topic: ["提示詞設計", "輔助決策"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["intent-first-prompting", "prompt-to-loop-map", "loop-engineering-guardrails", "ai-employee-four-levels", "dont-learn-ai-tools", "ai-adoption-start-with-one-workflow", "pstack-knowledge-workflow"],
    cover: { wide: "images/articles/ai-four-terms-summary-wide.jpg" }
  },

  {
    id: "prompt-to-loop-map",
    url: "articles/prompt-to-loop-map/",
    date: "2026-07-02",
    updated: "2026-07-02",
    title: "跟 AI 合作該從哪裡學起？｜從提示詞工程到迴圈工程，一張圖看懂四階段",
    problem: "文章一篇一篇散著讀，抓不到「怎麼跟 AI 合作」這件事的全貌跟先後順序。",
    audience: "想把這個站的 AI 協作文章從頭讀到尾的人。",
    summary: "提示詞工程、上下文工程、駕馭工程、迴圈工程，四個階段一條主軸，把 20 篇文章全部掛上去：越往下，你越不用管 AI 怎麼做，越專心在你要什麼。從任一站進去，順著往下讀。",
    tags: {
      topic: ["AI工作流", "提示詞設計"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["intent-first-prompting", "harness-mindset-for-bosses", "old-prompts-intent-first-loop-engineering", "one-on-one-questions", "eight-ai-system-concepts-2026"]
  },

  {
    id: "intent-first-prompting",
    url: "articles/intent-first-prompting/",
    date: "2026-06-27",
    updated: "2026-07-02",
    title: "指令越寫越長，AI 卻沒更好？：把你要什麼講清楚，剩下交給 AI（系列 01）",
    problem: "學過提示詞、指令越寫越長，AI 卻還是只照你寫的做，沒有更好的表現。",
    audience: "會下指令，但覺得 AI 發揮不出來的人。",
    summary: "2024 年 AI 只有 60 分，把流程寫死是在幫它；現在它能想到你想不到的做法，寫死反而綁住它。這篇講意圖優先：把為什麼做、做到什麼程度講清楚，方法留給 AI，附三組可複製提示詞與四個名詞的賽馬圖解。",
    tags: {
      topic: ["提示詞設計", "AI工作流"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["handoff-continue-or-replace", "harness-mindset-for-bosses", "prompt-to-loop-map", "map-is-not-the-territory", "ai-handoff-instructions", "ai-that-knows-you", "old-prompts-intent-first-loop-engineering", "ai-employee-four-levels", "long-answer-three-layers"]
  },

  {
    id: "ai-delegators-optimism",
    url: "articles/ai-delegators-optimism/",
    date: "2026-07-01",
    updated: "2026-07-01",
    title: "AI 越來越強，會不會哪天就不需要我了？：越交給 AI 的人越不怕被取代",
    problem: "每天用 AI，心裡卻偶爾冒出一句：它越來越強，會不會哪天就不需要我了。",
    audience: "一人公司、接案者、組織裡以讀想寫判斷為主的知識工作者。",
    summary: "從 Anthropic Cadences 報告的五張圖表拆起，看越會把工作交給 AI 的人為什麼越不怕被取代；附一套把任務分三層、把流程做成 Skills 的做法。分清報告事實、受訪者預期與我的判斷，並標明樣本限制。",
    tags: {
      topic: ["AI趨勢", "AI工作流", "輔助決策", "AIAgent"],
      level: ["基礎"],
      content_type: ["趨勢文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["what-is-loop-engineering", "my-three-loops", "agent-workflow-builds-automation", "docs-as-system-design-agent", "decision-ladder-non-programmer", "ai-capability-tiers", "dual-centaur-meeting", "let-ai-do-the-setup", "audrey-tang-reverse-alignment", "hormozi-stop-chasing-ai", "ai-hell-15-years-taiwan", "tacit-knowledge-to-your-own-ai"]
  },

  {
    id: "ai-loop-safety-recovery",
    url: "articles/ai-loop-safety-recovery/",
    date: "2026-07-01",
    updated: "2026-07-01",
    title: "AI 出錯不可怕，沒有備援才可怕：一次搞壞 170 檔案的教訓",
    problem: "讓 AI 自動跑比較大的批次工作，最怕出錯又不知道怎麼收場。",
    audience: "讓 AI 自動執行任務，擔心出錯沒辦法挽回的人。",
    summary: "一次全自動改名任務，子代理把 170 個檔案打壞還回報「完成」。這篇整理我怎麼靠獨立複驗、驗證過的備份、跨家驗證三道防線零遺失收場，以及看懂這件事之後，Loop 工程真正該設計的是什麼。",
    tags: {
      topic: ["AI工作流", "工作流程", "AIAgent"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["what-is-loop-engineering", "my-three-loops", "tag-wiki-method", "recovery-over-perfection", "loop-engineering-guardrails", "laptop-desktop-webpage-sync-icloud-git", "ai-data-red-lines", "two-computers-combine-data-icloud", "pstack-knowledge-workflow"]
  },

  {
    id: "company-shape-is-the-moat",
    url: "articles/company-shape-is-the-moat/",
    date: "2026-06-30",
    updated: "2026-06-30",
    title: "AI 時代，公司還剩什麼別人拿不走？：真正的護城河是組織模式與信任",
    problem: "模型、產品、技術都被快速複製，搞不清楚 AI 時代一家公司還剩下什麼別人拿不走。",
    audience: "在建團隊或一人公司，想知道什麼值得長期投資的人。",
    summary: "創投人 Jaya Gupta 主張護城河是公司長成的樣子，我整理她的論述，再補上更具體的看法：組織模式像骨架可以照畫，真正抄不走的是共識、影響力與使用者信任這些時間長出來的累積。",
    tags: {
      topic: ["AI趨勢", "知識管理"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["intangible-assets-grow-by-sharing", "ai-king-off-battlefield", "spacex-ipo-musk-trillionaire-knowledge-work", "ai-capability-tiers", "own-ai-team-at-work", "manage-ai-with-management-knowledge", "personal-studio-vs-solo-company", "answer-in-person-or-ai", "start-from-one-persons-problem", "hormozi-stop-chasing-ai", "solo-company-or-small-team"]
  },

  {
    id: "four-lens-rapid-review",
    url: "articles/four-lens-rapid-review/",
    date: "2026-06-30",
    updated: "2026-06-30",
    title: "忙到迷惘時，用四視角快速復盤找回方向",
    problem: "手上同時開好幾條線，每條都在動，忙得很充實，卻說不出哪一條真正重要。",
    audience: "同時推好幾個專案、抓不到重點的經營者與主管。",
    summary: "一套六步快速復盤法：攤平事實、回饋槓桿象限、四視角輪審、外化路徑篩子，最後收斂成本週一個動作。忙到發散時用來校準方向，一張紙就能跑。",
    tags: {
      topic: ["輔助決策", "一人公司"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["decision-ladder-non-programmer"]
  },

  {
    id: "give-ai-choices-not-descriptions",
    url: "articles/give-ai-choices-not-descriptions/",
    date: "2026-06-30",
    updated: "2026-06-30",
    title: "跟 AI 調配色，別讓它一直猜：六組一次給你挑，挑了再微調",
    problem: "跟 AI 調配色、調樣式，最耗時的就是它猜一個、你說不對、它再猜的來回，又慢又燒額度。",
    audience: "會用 AI 做網頁、圖卡、簡報，卡在配色與樣式來回試的人。",
    summary: "與其讓 AI 一次次猜，不如請它一次配六組並排你直接挑，挑中當場微調，定稿一鍵複製。文章內有可以直接玩的互動配色校稿器，並連到公開 Skills ai-web-tuner。",
    tags: {
      topic: ["AI工作流", "AIAgent"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["agent-workflow-builds-automation", "long-answer-three-layers"],
    cover: { tall: "images/articles/give-ai-choices-cover.jpg" }
  },

  {
    id: "my-three-loops",
    url: "articles/my-three-loops/",
    date: "2026-06-30",
    updated: "2026-06-30",
    title: "同樣的事，每次都要重新跟 AI 交代一遍？｜我把發文、提煉、復盤三件事設計成 Loop",
    problem: "每天用 AI 做事，卻每次都要把同樣的事重新交代一遍，覺得不夠有系統、又怕這要會寫程式才做得到。",
    audience: "不會寫程式，但想更有系統地讓 AI 做事的人。",
    summary: "你不用會寫程式，只要會寫規則，就能讓 AI 有系統地照你的方法做事。提示詞是這次幫我做這個，規則是以後每次都照這樣做。用三條我自己在跑的 loop 當例子，加一個今天就能做的第一步。",
    tags: {
      topic: ["AI工作流", "AIAgent", "工作流程"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["what-is-loop-engineering", "ai-loop-safety-recovery", "recovery-over-perfection", "ai-delegators-optimism", "long-task-completion-rate", "meeting-into-verifiable-loop", "build-your-own-dictionary", "loop-four-entries"],
    cover: { tall: "images/articles/my-three-loops-01.jpg" }
  },

  {
    id: "a2a-agent-protocol",
    url: "articles/a2a-agent-protocol/",
    date: "2026-06-28",
    updated: "2026-06-30",
    title: "AI 代理要接手工作了，你的流程和知識準備好了嗎？",
    problem: "AI 代理開始能互相交辦工作，但企業的流程還沒被整理成機器讀得懂的結構。",
    audience: "想先把組織流程與知識準備好的個人與小團隊。",
    summary: "當 AI 代理開始能互相交辦工作，真正的瓶頸不在技術，在於企業的流程有沒有被整理成機器讀得懂的結構。從知識架構的角度，談組織該怎麼盤點流程、立唯一真相來源、拆解任務、劃清資料邊界與審核點，附名片示範與一個可立刻試的小實驗。",
    tags: {
      topic: ["AIAgent", "AI趨勢", "AI工作流"],
      level: ["基礎"],
      content_type: ["趨勢文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["llm-rag-agent-mcp", "market-to-ai", "agent-web-turning-point", "dual-track-planning-loop", "dual-centaur-meeting", "agent-native-tools-software-interface", "ai-era-websites-for-agents"]
  },

  {
    id: "market-to-ai",
    url: "articles/market-to-ai/",
    date: "2026-06-29",
    updated: "2026-06-29",
    title: "大家都用 AI 搜尋了，SEO 還有用嗎？：學用 AI 行銷，也學對 AI 行銷",
    problem: "現在才要開始學行銷，不知道時間該花在用 AI 做行銷，還是別的地方。",
    audience: "現在才要開始學行銷、靠專業被看見的個人與小團隊。",
    summary: "當 AI 開始幫人做決定，行銷的對象就多出一個 AI。用 AI 行銷是把 AI 當工具，對 AI 行銷是把 AI 當受眾。兩件都值得學，但對 AI 行銷現在才剛打開、還沒擠。附四步開始與名片自測。",
    tags: {
      topic: ["AI趨勢", "AIAgent", "差異比較"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["a2a-agent-protocol", "agent-web-turning-point", "site-social-interlink"]
  },

  {
    id: "intangible-assets-grow-by-sharing",
    url: "articles/intangible-assets-grow-by-sharing/",
    date: "2026-06-28",
    updated: "2026-06-28",
    title: "把專業提煉給 AI，會不會被學走？：無形資產越分享越豐盛",
    problem: "你天天在累積經驗、做判斷，但這些無形的東西好像留不下來，也換不成錢。",
    audience: "想把經驗與思維變成可累積資產的知識工作者。",
    summary: "從一顆蘋果跟一個微笑的故事講起，說明無形資產為什麼越分享越豐盛；在 AI 時代，經驗與判斷可以被放大成知識資本，並分享我從自媒體到數位商會、想成為無形資本家的前進階梯。",
    tags: {
      topic: ["知識管理", "AIAgent", "知識庫"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["how-to-train-your-ai-employee", "docs-as-system-design-agent", "company-shape-is-the-moat", "personal-studio-vs-solo-company", "knowledge-as-employee", "audrey-tang-reverse-alignment", "hormozi-stop-chasing-ai", "tacit-knowledge-to-your-own-ai"]
  },

  {
    id: "parenting-story-ai-family-dialogue",
    url: "articles/parenting-story-ai-family-dialogue/",
    date: "2026-06-27",
    updated: "2026-06-27",
    title: "用 AI 把親子日常變成故事、插畫與家庭對話素材",
    problem: "親子日常容易消散，也不知道怎麼用 AI 變成有溫度的共同創作。",
    audience: "想和孩子一起用 AI 創作的家長，以及設計親子 AI 課程的人。",
    summary: "親子說故事 AI 工作坊完整記錄：紅番茄協議的引導方法、順稿與插畫提示詞、真人電影海報技巧，一份親子故事長出五種成品，最後回到家庭對話。",
    tags: {
      topic: ["AI工作流", "工具操作", "知識管理"],
      level: ["零基礎入門"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["relationship-boundary-ai-practice", "books-videos-pdf-ai-advisor", "personal-poster-and-wallpaper"],
    cover: { wide: "courses/2026-06-27-parenting-storytelling-ai/images/story-cover.jpg" }
  },

  {
    id: "what-is-loop-engineering",
    url: "articles/what-is-loop-engineering/",
    date: "2026-06-27",
    updated: "2026-06-27",
    title: "每件事 AI 都要我確認，怎麼可以更自動？｜什麼是迴圈工程 Loop Engineering",
    problem: "你已經會用 AI，但每次做事都要一步一步叫它，叫到很累；聽過「要設計 loop，不要只寫提示詞」卻不知道那是什麼意思。",
    audience: "想把重複流程變成會自己跑完的迴圈的非工程師。",
    summary: "全程不用程式，用我寫一篇文章的工作流，把迴圈工程講清楚：它跟提示詞差在哪、一個迴圈的五個階段與最少零件、什麼時候才值得做成迴圈。",
    tags: {
      topic: ["AI工作流", "工作流程", "提示詞設計", "AIAgent"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["what-is-graph-engineering", "strong-ai-models-knowledge-workflow-road", "questionnaire-to-slides-agent-workflow", "loop-round-limit", "five-loops-content-line", "loop-four-entries", "one-sentence-video-to-deep-article", "ai-employees-manage-agents", "diary-driven-agent-3x4-v2", "pstack-knowledge-workflow", "ai-define-beautiful-reusable-assets"],
    cover: { tall: "images/articles/what-is-loop-engineering-01.jpg" }
  },

  {
    id: "docs-as-system-design-agent",
    url: "articles/docs-as-system-design-agent/",
    date: "2026-06-25",
    updated: "2026-06-27",
    title: "文件就是系統：非工程師怎麼設計 Agent 框架",
    problem: "不會寫程式，卡在「設計 Agent 好像是工程師的事」，不知道怎麼把一個角色做成會自己判斷的 AI。",
    audience: "會帶人、會設計流程，卻覺得 Agent 很技術的人。",
    summary: "我帶你看「文件就是系統」這個觀念，從人格思維提煉把角色做到會自己判斷，一路長到單一 Agent 與多 Agent 系統，並附上可複用的提示詞。",
    tags: {
      topic: ["AIAgent", "Skills設計", "AI工作流", "隱性知識", "提示詞設計"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: "https://vocus.cc/salon/Jiang_Coach" },
    related: ["strong-ai-models-knowledge-workflow-road", "questionnaire-to-slides-agent-workflow", "teacher-prep-knowledge-workflow", "diary-driven-agent-3x4", "how-ai-connects-software", "how-to-train-your-ai-employee", "decision-ladder-non-programmer", "tidy-mess-before-consulting", "what-is-loop-engineering", "tag-wiki-method", "ai-delegators-optimism", "intangible-assets-grow-by-sharing", "publish-gate", "laptop-desktop-webpage-sync-icloud-git", "manage-ai-with-management-knowledge", "train-your-ai-agent-editor", "knowledge-os-master-map", "knowledge-as-employee", "mika-to-laika-product-character-design", "ai-employee-four-levels", "free-deploy-three-boundaries", "copied-mechanism-is-no-mechanism", "website-as-workstation", "ai-retrieval-pages-backlinks"]
  },

  {
    id: "ai-capability-tiers",
    url: "articles/ai-capability-tiers/",
    date: "2026-06-26",
    updated: "2026-06-26",
    title: "我到底算不算「會用 AI」的人？：AI 能力分級，用對產業的影響力排一張表",
    problem: "不知道自己在 AI 浪潮裡站在什麼位置，也不知道下一步該往哪走。",
    audience: "想對照自己或團隊成員在 AI 領域位置的人。",
    summary: "我用「對產業的影響力」當軸，把個人對 AI 的位置從 T0 到 T13 排成一張十四層的表，幫你對照自己、找到下一步方向。",
    tags: {
      topic: ["AI趨勢", "輔助決策", "差異比較", "AIAgent"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: "https://vocus.cc/salon/Jiang_Coach" },
    related: ["ai-king-off-battlefield", "demis-hassabis-agi-science-ai", "spacex-ipo-musk-trillionaire-knowledge-work", "ai-market-microcosm", "vibe-coding-ten-half-products", "apple-wwdc26-siri-lobster-ai", "company-shape-is-the-moat", "ai-delegators-optimism", "chatgpt-work-codex-choice", "one-on-one-questions", "cli-api-mcp-computer-use", "ai-tools-professional-judgment", "ai-cp-value-calculus", "agi-work-and-discovery"]
  },

  {
    id: "tidy-mess-before-consulting",
    url: "articles/tidy-mess-before-consulting/",
    date: "2026-06-26",
    updated: "2026-06-26",
    title: "找顧問前，先讓 AI 幫你把混亂整理成問題",
    problem: "想找人討論，卻連自己卡在哪都講不清楚，被請「先整理好再來」卻整理不出來。",
    audience: "想找顧問討論，卻講不清楚問題的人。",
    summary: "我教你開一個 ChatGPT 專案資料夾把資料集中，讓 AI 先把一團亂拆成三層、整理成一個別人接得住的問題，附一段可直接貼的提示詞。",
    tags: {
      topic: ["知識管理", "AI工作流", "提示詞設計", "輔助決策", "工作流程"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: "https://vocus.cc/salon/Jiang_Coach" },
    related: ["how-to-train-your-ai-employee", "diary-driven-agent-3x4", "decision-ladder-non-programmer", "docs-as-system-design-agent", "meeting-record-agent-workflow"],
    cover: { tall: "images/articles/tidy-mess-before-consulting-cover.jpg" }
  },

  {
    id: "vibe-coding-ten-half-products",
    url: "articles/vibe-coding-ten-half-products/",
    date: "2026-06-26",
    updated: "2026-06-26",
    title: "學了一堆 AI 工具，不知道要拿來幹嘛？：你以為在做成品，其實在養十個半成品",
    problem: "什麼都想用 AI 做，結果手上一堆開到一半、收不了尾的專案，不知道怎麼停。",
    audience: "還停在網頁版 AI 聊天，想試 vibe coding 的人。",
    summary: "我用一支從聊天到 Agent 的訪談短片，帶你看工具怎麼把慾望放大，再附上我自己用 AI 顧問做第一性原理收斂、把八個專案篩成三個的真實做法。",
    tags: {
      topic: ["AIAgent", "AI工作流", "輔助決策", "工具操作", "AI趨勢"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["elon-musk-live-skill", "codex-only-auto-worklog", "ai-capability-tiers", "how-ai-connects-software", "agent-workflow-builds-automation", "apple-wwdc26-siri-lobster-ai", "ai-tools-professional-judgment", "start-from-one-persons-problem"]
  },

  {
    id: "decision-ladder-non-programmer",
    url: "articles/decision-ladder-non-programmer/",
    date: "2026-06-24",
    updated: "2026-06-24",
    title: "叫 AI 講簡潔一點，它還是一堆廢話？｜Ponytail 決策階梯，不寫程式也能用",
    problem: "AI 很愛講廢話，寫文章越寫越發散、整理資料囉嗦、請它規劃越講越大包，只說「簡潔一點」它根本照不了。",
    audience: "用 AI 做事但不寫程式，想讓它先判斷再行動的人。",
    summary: "我把工程師 Skills Ponytail 的「決策階梯」搬到不寫程式的場景，講清楚一條能一格一格打勾的階梯怎麼用，以及讓它真正生效的關鍵：舉證反轉。",
    tags: {
      topic: ["輔助決策", "Skills設計", "AI工作流", "知識管理", "提示詞設計"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: "https://vocus.cc/salon/Jiang_Coach" },
    related: ["caught-ai-slacking-into-rules", "how-to-train-your-ai-employee", "docs-as-system-design-agent", "tidy-mess-before-consulting", "program-vs-ai-skill-library", "ai-delegators-optimism", "four-lens-rapid-review", "manage-ai-with-management-knowledge", "long-answer-three-layers", "copied-mechanism-is-no-mechanism", "let-ai-review-itself"],
    cover: { tall: "images/articles/decision-ladder-01.jpg" }
  },

  {
    id: "how-ai-connects-software",
    url: "articles/how-ai-connects-software/",
    date: "2026-06-24",
    updated: "2026-06-24",
    title: "AI Agent 怎麼幫我們直接操作軟體？",
    problem: "一聽到 API、CLI、MCP 就覺得很工程，搞不懂 AI Agent 到底怎麼幫你直接操作軟體、哪些事可以放心交辦。",
    audience: "想用 AI 做事，卻被名詞卡住的知識工作者。",
    summary: "把 AI 接軟體的四種方式（協議直連、CLI、操作網頁、操作電腦）翻成白話，每種配上實際用 Codex 的例子，給一個判斷順序，再用 USB 比喻講清楚 MCP，最後談知識工作者可以怎麼開始用。",
    tags: {
      topic: ["AIAgent", "AI工作流", "工具操作", "差異比較"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["llm-rag-agent-mcp", "questionnaire-to-slides-agent-workflow", "teacher-prep-knowledge-workflow", "how-to-train-your-ai-employee", "agent-workflow-builds-automation", "program-vs-ai-skill-library", "docs-as-system-design-agent", "vibe-coding-ten-half-products", "chatgpt-work-codex-choice", "chatgpt-work-skills-web-version", "cli-api-mcp-computer-use", "agent-native-tools-software-interface", "let-ai-do-the-setup", "claude-in-chrome-upload-video"],
    cover: { wide: "images/articles/how-ai-connects-software-mcp-usb.jpg" }
  },

  {
    id: "codex-log-health-check",
    url: "articles/codex-log-health-check/",
    date: "2026-06-23",
    updated: "2026-06-23",
    title: "Codex 整個大當機？重安裝後第一步先檢查 logs_2.sqlite",
    problem: "Codex Desktop 打不開、更新無效、最後只能重安裝，重裝後任務和本機工作現場也可能一起消失。",
    audience: "把 Codex Desktop 當成日常工作台的人。",
    summary: "用學員實際當機畫面當案例，整理 logs_2.sqlite 是什麼、出事時怎麼安全處理、怎麼設定每 3 到 5 天自動巡檢，以及如何靠工作日誌和 Skills 避免任務心血跟著工具故障一起不見。",
    tags: {
      topic: ["工具操作", "AI工作流", "AIAgent"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["codex-only-auto-worklog", "agent-workflow-builds-automation", "how-to-train-your-ai-employee", "token-money-worth-doing", "auto-compact-mod"],
    cover: { tall: "images/articles/codex-log-health-check-cover-image2.jpg" }
  },

  {
    id: "line-group-ai-workflow",
    url: "articles/line-group-ai-workflow/",
    date: "2026-06-22",
    updated: "2026-06-22",
    title: "散在 LINE 各群組的資料，怎麼每天自動下載歸檔",
    problem: "團隊資料散在 LINE 群組裡，文字、圖片、PDF 和連結當下看得到，過幾天要整理時卻很難找回來。",
    audience: "想把散在 LINE 群組的資料收回來交給 AI 整理的人。",
    summary: "把散在 LINE 各群組的訊息、圖片、PDF 和檔案，用官方帳號每天自動收下來、分資料夾歸檔，再讓 Agent 整理。Mika 是示範角色。",
    tags: {
      topic: ["AI工作流", "AIAgent", "工具操作"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["agent-workflow-builds-automation", "codex-only-auto-worklog", "how-to-train-your-ai-employee", "mika-to-laika-product-character-design", "messaging-apps-ai-friendliness", "ai-schedule-wake-interval", "line-backup-who-can-see-it", "line-web-agent-risk", "event-photos-ai-dedupe", "your-own-ai-learning-map"],
    cover: { tall: "images/articles/line-group-ai-workflow-summary.jpg" }
  },

  {
    id: "how-to-train-your-ai-employee",
    url: "articles/how-to-train-your-ai-employee/",
    date: "2026-06-21",
    updated: "2026-06-21",
    title: "如何訓練自己的 AI 員工：員工＋顧問框架",
    problem: "知道該用 AI，卻習慣自己動手操作工具；想把工作交出去，又不知道怎麼把第一個 AI 員工真的訓練出來。",
    audience: "想把行政、文書、查證交給 AI 的工作者與一人公司。",
    summary: "一場實作工作坊的教學簡報。把 AI 當員工照你的方式幹活，再加一群顧問幫你挑盲點；從組織架構、隱性知識提煉七層，到把節點串成工作流，最後是真正最值錢的能力：判斷一個問題值多少。",
    tags: {
      topic: ["AIAgent", "AI工作流", "隱性知識"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["strong-ai-models-knowledge-workflow-road", "questionnaire-to-slides-agent-workflow", "teacher-prep-knowledge-workflow", "own-ai-team-at-work", "agent-workflow-builds-automation", "line-group-ai-workflow", "elon-musk-live-skill", "codex-log-health-check", "how-ai-connects-software", "meeting-record-agent-workflow", "decision-ladder-non-programmer", "tidy-mess-before-consulting", "diary-driven-agent-3x4", "docs-as-system-design-agent", "what-is-loop-engineering", "map-is-not-the-territory", "intangible-assets-grow-by-sharing", "manage-ai-with-management-knowledge", "ai-handoff-instructions", "train-your-ai-agent-editor", "ai-that-knows-you", "personal-studio-vs-solo-company", "cli-api-mcp-computer-use", "knowledge-as-employee", "mika-to-laika-product-character-design", "agent-native-tools-software-interface", "ai-tools-professional-judgment", "answer-to-action-enterprise-ai-agent", "teach-ai-not-learn-ai", "talent-vs-expertise", "ai-employee-four-levels", "copied-mechanism-is-no-mechanism", "eight-ai-system-concepts-2026", "how-to-verify-ai-rule-changes", "start-from-one-persons-problem", "ai-slides-half-auto-google-slides", "slides-by-audience-sop", "ai-employee-ask-before-act", "how-i-teach-ai-to-edit-video", "solo-company-or-small-team"]
  },

  {
    id: "ai-market-microcosm",
    url: "articles/ai-market-microcosm/",
    date: "2026-06-20",
    updated: "2026-06-20",
    title: "AI 就是整個市場的縮影：在花錢做市調前，先用 AI 測反應",
    problem: "想推新產品、新課程、新服務，又沒把握有沒有人買；做大規模市場調查又慢又貴，landing page 哪裡被誤解也看不出來。",
    audience: "想推新產品、新課程，還沒把握有沒有人買的人。",
    summary: "AI 讀過海量真實的人寫的東西，本身就是市場的縮影。高露潔與 PyMC Labs 的研究證實，先讓 AI 寫反應再換算成分數，模擬購買意願能接近真人自我一致性的九成。附可複製提示詞與免費 Skills。",
    tags: {
      topic: ["輔助決策", "AI工作流", "提示詞設計"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["elon-musk-live-skill", "ai-capability-tiers", "ai-user-testing"]
  },

  {
    id: "own-ai-team-at-work",
    url: "articles/own-ai-team-at-work/",
    date: "2026-06-20",
    updated: "2026-06-20",
    title: "效率提升好幾倍，公司又不加薪，為什麼要做？：在公司上班也能有自己的 AI 團隊",
    problem: "在公司上班，總覺得多做也沒用，想把工作變成自己的系統卻不知道從哪開始，也一直訓練不出自己的 AI。",
    audience: "在公司上班，又想把工作做成一套系統的人。",
    summary: "把自己從員工心態切換成一人公司老闆，公司是你目前唯一的長期固定客戶。同樣的事差別只在心態，而沒有這個轉換，是訓練不出自己的 AI 團隊的。",
    tags: {
      topic: ["AIAgent", "數位轉型"],
      level: ["零基礎入門"],
      content_type: ["觀點文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["codex-only-auto-worklog", "program-vs-ai-skill-library", "how-to-train-your-ai-employee", "elon-musk-live-skill", "personal-studio-vs-solo-company"]
  },

  {
    id: "knowledge-base-three-vault-split",
    url: "articles/knowledge-base-three-vault-split/",
    date: "2026-06-19",
    updated: "2026-06-19",
    title: "知識庫太大，資料該怎麼分庫？：我改成三庫分流",
    problem: "知識庫越長越大、全部混在一個庫，找文件要捲很久，AI 也常讀到用不到的東西、找不到該執行的程式。想拆開又不知道照什麼標準拆。",
    audience: "知識庫大到翻不動，想拆又不知照什麼標準的人。",
    summary: "一套可以照做的拆庫方法：別用檔案型別分，改問「這東西是誰要用的」，分成主庫（人用）、副庫（AI 執行）、對外庫（受眾），再立一條先讀檢索頁再存檔的流程，外加一個以能運作為準的例外處理。",
    tags: {
      topic: ["知識管理", "知識庫", "AIAgent"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: "https://vocus.cc/salon/Jiang_Coach" },
    related: ["diary-driven-agent-3x4", "tag-wiki-method", "knowledge-os-master-map", "free-deploy-three-boundaries", "diary-driven-agent-3x4-v2"],
    cover: { wide: "images/three-vault-split.jpg" }
  },

  {
    id: "ai-king-off-battlefield",
    url: "articles/ai-king-off-battlefield/",
    date: "2026-06-17",
    updated: "2026-06-17",
    title: "AI 之王不上戰場：換個角度看蘋果、Google 與 AI 入口",
    problem: "看 AI 發展很容易只盯著誰跑分高、誰的模型強，少了從產業結構與入口角度看趨勢的視角。",
    audience: "常追 AI 新聞、習慣用排行榜看誰強的人。",
    summary: "一個角度而非預言：把模型公司想成將軍、掌握入口的公司想成後台的王。當模型越來越商品化，真正稀缺的可能是入口。不是要你相信結論，是多一個觀察趨勢的視角。",
    tags: {
      topic: ["AI趨勢", "差異比較", "數位轉型"],
      level: ["基礎"],
      content_type: ["觀點文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: "https://vocus.cc/salon/Jiang_Coach" },
    related: ["ai-capability-tiers", "company-shape-is-the-moat", "agent-native-tools-software-interface"]
  },

  {
    id: "agent-workflow-builds-automation",
    url: "articles/agent-workflow-builds-automation/",
    date: "2026-06-16",
    updated: "2026-06-16",
    title: "所謂的 AI 自動化，到底是 AI 在跑還是程式在跑？｜我用 Agent 設一套程式自動化工作流",
    problem: "搞不清楚「AI 自動化」到底是 AI 在跑、還是程式在跑，也不知道 AI 該插手在哪一段。",
    audience: "想把重複工作變成會自己跑的流程的人。",
    summary: "自動化要分成兩個概念看：Agent 工作流幫我把流程建起來，程式自動化工作流建好之後自己跑。用 Codex 設定 LINE 備份機器人的案例，拆解兩者的分工，並給一個判斷哪一段交給 AI、哪一段交給程式的實用框架。",
    tags: {
      topic: ["AI工作流", "AIAgent", "工作流程", "工具操作"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: null },
    related: ["program-vs-ai-skill-library", "how-to-train-your-ai-employee", "line-group-ai-workflow", "codex-log-health-check", "how-ai-connects-software", "meeting-record-agent-workflow", "vibe-coding-ten-half-products", "ai-delegators-optimism", "ai-changed-behavior-into-workflow", "give-ai-choices-not-descriptions", "ai-batch-work-without-seeing-data", "run-with-ai-first-then-script", "claude-in-chrome-upload-video", "knowledge-worker-automation"],
    cover: { wide: "articles/agent-workflow-builds-automation/assets/00-summary.jpg" }
  },

  {
    id: "codex-only-auto-worklog",
    url: "articles/codex-only-auto-worklog/",
    date: "2026-06-16",
    updated: "2026-06-16",
    title: "工作日記老是忘記寫，能叫 AI 自動收集嗎？：只用 Codex 就能做到",
    problem: "用 AI 做完一輪事，晚上卻說不清楚今天完成了什麼；工具一多，工作痕跡更散。",
    audience: "剛開始用 Codex，想讓它記錄每天工作的人。",
    summary: "只用 Codex 就用它的定時任務自動記錄；同時用多款 Agent，才需要跨 Agent 工作鏡子。附可直接複製的提示詞。",
    tags: {
      topic: ["AI工作流", "AIAgent", "工作流程", "知識管理"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: "https://vocus.cc/salon/Jiang_Coach" },
    related: ["questionnaire-to-slides-agent-workflow", "own-ai-team-at-work", "caught-ai-slacking-into-rules", "line-group-ai-workflow", "codex-log-health-check", "meeting-record-agent-workflow", "vibe-coding-ten-half-products", "pstack-knowledge-workflow"]
  },

  {
    id: "program-vs-ai-skill-library",
    url: "ai-trends/program-vs-ai-skill-library/",
    date: "2026-06-15",
    updated: "2026-06-15",
    title: "有標準答案的交給程式，沒標準答案的才輪到 AI",
    problem: "企業導入 AI 卡在不知道用在哪、也不知道怎麼讓 AI 真的會做公司的事。",
    audience: "想導入 AI、又怕用錯地方的經營者與團隊負責人。",
    summary: "用一個判斷框架把工作分成確定與不確定：確定交給程式和 ERP，不確定才輪到 AI，再把它整合成技能庫。",
    tags: {
      topic: ["ClaudeSkills", "Skills設計", "知識庫", "差異比較", "數位轉型"],
      level: ["進階"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["own-ai-team-at-work", "agent-workflow-builds-automation", "how-ai-connects-software", "decision-ladder-non-programmer", "chatgpt-work-codex-choice", "ai-cp-value-calculus", "ai-employee-four-levels", "cognitive-debt", "same-question-different-answers"]
  },

  {
    id: "youtube-to-opinion-report-workflow",
    url: "articles/youtube-to-opinion-report-workflow/",
    date: "2026-06-14",
    updated: "2026-06-14",
    title: "影片看完就忘了，怎麼變成用得上的東西？｜把一支 YouTube 變成觀點報告網頁",
    problem: "影片看完後很難沉澱成報告、教案與可重複工作流。",
    audience: "內容創作者、講師，以及想示範 Agent 工作流的新手。",
    summary: "完整示範把 YouTube 影片變成觀點報告網頁：NotebookLM 轉逐字稿、桌面型 Agent 本機整理、設計 Skills 排版，加上交任務、驗收、沉澱 Skills 的思考方式。",
    tags: {
      topic: ["AI工作流", "工具操作", "Skills設計"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["notebooklm-knowledge-analysis-assistant", "web-chat-ai-vs-desktop-agent", "course-video-multimodal-search", "debate-summary-video-prompts", "ai-short-drama-vexilla"]
  },

  {
    id: "spacex-ipo-musk-trillionaire-knowledge-work",
    url: "ai-trends/spacex-ipo-musk-trillionaire-knowledge-work/",
    date: "2026-06-13",
    updated: "2026-06-13",
    title: "世界首富用一兆美金，替知識工作者指出的那條路",
    problem: "執行被自動化後，知識工作者還剩下什麼價值、該守住什麼。",
    audience: "擔心工作被 AI 取代、想找到不可替代位置的知識工作者。",
    summary: "從 SpaceX 上市與招股書「自動化知識工作」，看執行被自動化後，該守住的判斷與該做的知識庫。",
    tags: {
      topic: ["AI趨勢", "知識管理"],
      level: ["基礎"],
      content_type: ["趨勢文章"]
    },
    external: { threads: null, vocus: null },
    related: ["elon-musk-live-skill", "ai-capability-tiers", "company-shape-is-the-moat"],
    cover: { wide: "ai-trends/spacex-ipo-musk-trillionaire-knowledge-work/assets/youtube-thumbnail.jpg" }
  },

  {
    id: "apple-wwdc26-siri-lobster-ai",
    url: "ai-trends/apple-wwdc26-siri-lobster-ai/",
    date: "2026-06-09",
    updated: "2026-06-09",
    title: "蘋果的 Siri 終於要往「龍蝦 AI」進化了",
    problem: "各家大廠都把助理推向能讀介面、叫工具、串 App 完成任務，這對個人工作流代表什麼。",
    audience: "想跟上 AI 助理形態變化、調整自己工作流的人。",
    summary: "從 WWDC26 看 Apple Intelligence、App Intents 到 Xcode agents，判讀助理正在變成會自己動手的形態。",
    tags: {
      topic: ["AI趨勢", "AIAgent"],
      level: ["基礎"],
      content_type: ["趨勢文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-capability-tiers", "vibe-coding-ten-half-products"],
    cover: { wide: "ai-trends/apple-wwdc26-siri-lobster-ai/assets/slide-01-opening.jpg" }
  },

  {
    id: "demis-hassabis-agi-science-ai",
    url: "ai-trends/demis-hassabis-agi-science-ai/",
    date: "2026-06-09",
    updated: "2026-06-09",
    title: "AGI 山腳下，真正被改寫的是稀缺時代的規則",
    problem: "AGI 與後稀缺時代，個人與組織的知識管理規則會怎麼變。",
    audience: "想提前看懂 AI 長期趨勢、為知識資產佈局的人。",
    summary: "從 Stanford GSB 對談出發，看 AGI、後稀缺、智能與意識分離，如何改寫 AI 知識管理與 AI 員工。",
    tags: {
      topic: ["AI趨勢", "知識管理"],
      level: ["基礎"],
      content_type: ["趨勢文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-capability-tiers", "agi-work-and-discovery"],
    cover: { wide: "ai-trends/demis-hassabis-agi-science-ai/assets/youtube-thumbnail.jpg" }
  },

  {
    id: "caught-ai-slacking-into-rules",
    url: "articles/caught-ai-slacking-into-rules/",
    date: "2026-06-08",
    updated: "2026-06-08",
    title: "AI 寫的東西我怎麼確認它是對的？：抓到 AI 偷懶之後，我把它寫進流程規則",
    problem: "AI 可能沒有執行外部動作，卻用一個看起來完成任務的回答蓋過去，你不確定它有沒有真的照流程做事。",
    audience: "已經讓好幾個 AI 分工，常叫 AI 幫我記住的人。",
    summary: "我叫 Codex 請 Claude 修文，它沒真的叫卻回了一版像完成的答案。復盤怎麼追問 AI 有沒有真的執行外部動作，並把踩坑寫成規則。附可直接複製的檢查句。",
    tags: {
      topic: ["AIAgent", "AI工作流", "工作流程"],
      level: ["基礎"],
      content_type: ["案例文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: "https://vocus.cc/salon/Jiang_Coach" },
    related: ["codex-only-auto-worklog", "decision-ladder-non-programmer", "publish-gate", "session-messaging-reminder-layer", "cognitive-debt", "start-with-a-wrong-draft", "ai-said-it-watched-the-video", "cross-ai-review-both-wrong", "how-to-verify-ai-rule-changes", "ai-adoption-raise-not-install", "pstack-knowledge-workflow", "ai-employee-ask-before-act", "ai-waiting-or-stuck", "make-ai-stop-repeating-mistakes"]
  },

  {
    id: "yongli-ai-workshop-tools-to-workflow",
    url: "articles/yongli-ai-workshop-tools-to-workflow/",
    date: "2026-05-30",
    updated: "2026-05-30",
    title: "商會一日 AI 工作坊：從工具理解到工作流程與知識庫",
    problem: "企業 AI 課程容易停在工具展示，學員不知道怎麼回到日常工作與知識庫。",
    audience: "商會、中小企業主，以及想把 AI 導入工作流程的人。",
    summary: "一場商會一日 AI 工作坊的完整記錄：從拆掉工具焦慮、認識 AI 邊界，到 ChatGPT 專案、NotebookLM、桌面型 Agent 與 Skills，帶企業主把 AI 放進真實工作流程。",
    tags: {
      topic: ["AI工作流", "工具操作", "知識庫", "數位轉型", "企業"],
      level: ["零基礎入門"],
      content_type: ["案例文章"]
    },
    external: { threads: null, vocus: null },
    related: ["web-chat-ai-vs-desktop-agent", "claude-skills-knowledge-assets", "website-as-workstation"],
    cover: { tall: "images/courses/2026-05-30-yongli-ai-workshop.jpg" }
  },

  {
    id: "diary-driven-agent-3x4",
    url: "articles/diary-driven-agent-3x4/",
    date: "2026-05-28",
    updated: "2026-05-28",
    title: "寫日記，就讓 AI 乖乖幫你做事：3X4 資料整理法",
    problem: "想建知識庫卻不知從哪開始，AI 老是抓不到自己的重點。",
    audience: "在用 AI 卻覺得它抓不到重點的一人公司與創業者。",
    summary: "我用自己在用的 3X4 資料整理法，三種日記決定寫什麼、四種時效決定放哪裡，帶你把散亂資料整理成任何一家 AI 都讀得懂的知識庫，不用寫程式。",
    tags: {
      topic: ["知識管理", "知識庫", "AIAgent", "隱性知識", "AI工作流"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: "https://www.threads.com/@jiang_yude_coach", vocus: "https://vocus.cc/salon/Jiang_Coach" },
    related: ["questionnaire-to-slides-agent-workflow", "teacher-prep-knowledge-workflow", "docs-as-system-design-agent", "how-to-train-your-ai-employee", "knowledge-base-three-vault-split", "tidy-mess-before-consulting", "meeting-record-agent-workflow", "inspiration-production-system", "why-split-data-into-cards", "diary-driven-agent-3x4-v2"],
    cover: { tall: "articles/diary-driven-agent-3x4/assets/card-01.jpg" }
  },

  {
    id: "teacher-prep-knowledge-workflow",
    url: "articles/teacher-prep-knowledge-workflow/",
    date: "2026-05-23",
    updated: "2026-05-23",
    title: "講師如何用知識管理流程，把備課變成可複用系統",
    problem: "講師平常累積很多素材、靈感和學員問題，但真正要備課時仍然常從零開始，課後資料也沒有回到下一次流程。",
    audience: "想把課程、簡報與課後整理變成可複用系統的講師。",
    summary: "從「講師的 Agent 工作流」整理出八階段知識管理流程：找資料、靈感池、課前問卷、開課前推廣、備課、交付品、課後再製、跨課程複用，讓每次上課都餵養下一次。",
    tags: {
      topic: ["知識管理", "AI工作流", "AIAgent", "知識庫"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["questionnaire-to-slides-agent-workflow", "how-to-train-your-ai-employee", "how-ai-connects-software", "docs-as-system-design-agent", "diary-driven-agent-3x4", "what-is-loop-engineering", "tag-wiki-method", "train-your-ai-agent-editor", "answer-in-person-or-ai"]
  },

  {
    id: "relationship-boundary-ai-practice",
    url: "articles/relationship-boundary-ai-practice/",
    date: "2026-05-20",
    updated: "2026-05-20",
    title: "用 AI 練習課題分離、責任歸還與情緒回應",
    problem: "關係溝通裡的情緒、責任與界線常混在一起，讓人不知道怎麼回應。",
    audience: "想用 AI 做低風險溝通練習、理解課題分離與責任歸還的人。",
    summary: "關係不內耗練習課完整整理：課題分離與責任歸還的引導方法、冷分析與熱陪伴兩種 AI 練習模式、視角翻譯與抗拒應對，以及最重要的紅線清單。AI 是練習場，不是心理治療。",
    tags: {
      topic: ["輔助決策", "提示詞設計", "AI工作流"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["parenting-story-ai-family-dialogue", "semantic-rules-before-prompt-templates"],
    cover: { tall: "images/courses/2026-05-20-relation-non-internal.jpg" }
  },

  {
    id: "web-chat-ai-vs-desktop-agent",
    url: "articles/web-chat-ai-vs-desktop-agent/",
    date: "2026-05-11",
    updated: "2026-05-11",
    title: "桌面版和開發者版差在哪？：網頁聊天型 AI 與桌面幹活型 AI 的分界（Codex）",
    problem: "新手常把所有 AI 都當聊天框，不知道桌面型 Agent 可以直接接工作流程。",
    audience: "剛開始分辨 AI 工具的人，以及想教新手理解 Codex 的講師。",
    summary: "用新手聽得懂的方式分清聊天型 AI、網頁工具與桌面型 Agent：專案模式的三個痛點、桌面版的範式轉變、Codex 與三層分工工作流，文科生不用寫程式也能上手。",
    tags: {
      topic: ["差異比較", "AIAgent", "工具操作", "AI工作流"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["youtube-to-opinion-report-workflow", "liberal-arts-agent-framework", "train-your-ai-agent-editor", "chatgpt-work-codex-choice", "mac-for-agent-beginners", "ai-employee-four-levels", "messaging-apps-ai-friendliness", "ai-said-it-watched-the-video", "ai-era-websites-for-agents"]
  },

  {
    id: "books-videos-pdf-ai-advisor",
    url: "articles/books-videos-pdf-ai-advisor/",
    date: "2026-05-03",
    updated: "2026-05-03",
    title: "把書、影片、PDF 轉成可對話的 AI 顧問",
    problem: "書、影片與 PDF 常被摘要完就放著，沒有轉成能追問與協助判斷的顧問系統。",
    audience: "想把外部資料變成可對話顧問、正在設計人格 Skills 的人。",
    summary: "把外部材料變成能追問的 AI 顧問完整方法：整理來源、萃取思維框架、寫顧問設定、驗證契合度。以把 Naval 的書與訪談做成數位分身為真實案例。",
    tags: {
      topic: ["知識管理", "AIAgent", "Skills設計", "輔助決策"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["notebooklm-knowledge-analysis-assistant", "youtube-to-opinion-report-workflow", "why-split-data-into-cards", "book-to-ai-consultant", "knowledge-worker-automation"]
  },

  {
    id: "liberal-arts-agent-framework",
    url: "articles/liberal-arts-agent-framework/",
    date: "2026-04-20",
    updated: "2026-04-20",
    title: "現在還需要學寫程式嗎？：文科生也能設計自己的 Agent 框架",
    problem: "文科背景的人常以為 Agent 框架只能從工程語法開始學。",
    audience: "想把個人知識庫變成 AI 工作系統的文科背景工作者。",
    summary: "給文科生的 Agent 框架設計通識課：駕馭工程三件事、迴圈工程與三種日記、LLM Wiki 知識圖譜與 Tag Wiki 標籤系統，不寫程式也能讓 AI 接手工作。",
    tags: {
      topic: ["AIAgent", "知識管理", "知識庫", "AI工作流"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["what-is-loop-engineering", "loop-engineering-guardrails", "web-chat-ai-vs-desktop-agent", "book-to-ai-consultant"]
  },

  {
    id: "ai-learning-map-reduce-anxiety",
    url: "articles/ai-learning-map-reduce-anxiety/",
    date: "2026-03-29",
    updated: "2026-03-29",
    title: "AI 資訊太多，下一步怎麼辦？：一張可追蹤的學習地圖降低焦慮",
    problem: "AI 資訊太多，學習者容易一直收藏資源，卻不知道下一步。",
    audience: "正在學 AI 的新手、課程設計者，以及想建立技能樹的人。",
    summary: "收藏夾存了一堆「以後再看」？用 Agent 把散落各處的學習資料整理成看得見的學習地圖：技能樹、學習履歷、個人設定檔，三層架構含老師教案與排班系統案例。",
    tags: {
      topic: ["知識管理", "AIAgent", "工作流程"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-course-map-from-entry-to-workflow", "ai-data-organization-usable-system", "one-on-one-questions", "your-own-ai-learning-map"],
    cover: { tall: "images/courses/2026-03-29-agent-learning-map.jpg" }
  },

  {
    id: "ai-course-map-from-entry-to-workflow",
    url: "articles/ai-course-map-from-entry-to-workflow/",
    date: "2026-03-20",
    updated: "2026-03-20",
    title: "不知道該從哪一堂課開始上？｜江江教練 AI 課程地圖，從入門到工作流",
    problem: "AI 課程如果只看單堂主題，學員很難知道每一堂課如何連成能力路線。",
    audience: "想理解江江教練課程系統的新學員。",
    summary: "一張垂直結構的 AI 課程地圖：地基層 Agent 導入、往上套用現成工作流、往下深挖資料整理、隱性知識與語意工程三條線，終點是 Agent 一人公司營運團隊。",
    tags: {
      topic: ["AI工作流", "知識管理", "Skills設計"],
      level: ["零基礎入門"],
      content_type: ["觀點文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-learning-map-reduce-anxiety", "claude-skills-knowledge-assets", "ai-that-knows-you", "one-on-one-questions"]
  },

  {
    id: "ai-data-organization-usable-system",
    url: "articles/ai-data-organization-usable-system/",
    date: "2026-03-09",
    updated: "2026-03-09",
    title: "AI 時代怎麼整理資料，讓文件變成可用的系統",
    problem: "文件很多但找不到、接不上工作流，AI 也無法穩定讀懂。",
    audience: "剛開始整理知識庫、想讓 AI 能使用自己資料的人。",
    summary: "整理 AI 時代資料整理基礎班的完整方法：用 Markdown 四個語法、卡片化、連結與受控詞彙，把文件變成人和 AI 都能用的系統，包含可直接複製的提示詞。",
    tags: {
      topic: ["知識管理", "知識庫", "AIAgent"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["semantic-rules-before-prompt-templates", "notebooklm-knowledge-analysis-assistant", "claude-skills-knowledge-assets", "why-split-data-into-cards", "long-answer-three-layers", "website-as-workstation", "line-backup-who-can-see-it"]
  },

  {
    id: "claude-skills-knowledge-assets",
    url: "articles/claude-skills-knowledge-assets/",
    date: "2026-02-28",
    updated: "2026-02-28",
    title: "Claude Skills 是什麼？把你的專業流程，變成 AI 能重複執行的知識資產",
    problem: "很多工作流程只留在一次對話裡，下一次 AI 仍然要重新學。",
    audience: "第一次聽到 Claude Skills、想把固定流程沉澱成知識資產的人。",
    summary: "Claude Skills 是什麼：它是給 AI 看的操作手冊，把你的專業流程、格式標準、最佳狀態封裝成可重複執行的知識資產。含兩種製作方法與備份要點。",
    tags: {
      topic: ["ClaudeSkills", "Skills設計", "知識管理"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["semantic-rules-before-prompt-templates", "ai-data-organization-usable-system", "manage-ai-with-management-knowledge", "chatgpt-work-skills-web-version", "old-prompts-intent-first-loop-engineering", "ai-employee-four-levels", "use-more-ai-not-enough", "ai-adoption-start-with-one-workflow", "one-sentence-ai-website-workflow", "one-sentence-video-to-deep-article", "ai-retrieval-pages-backlinks", "skill-pack-three-layers", "claude-beat-synced-video", "tacit-knowledge-to-your-own-ai", "ai-memory-not-shared-agents-md", "ai-define-beautiful-reusable-assets", "ai-that-does-work-skill-mcp-api"]
  },

  {
    id: "semantic-rules-before-prompt-templates",
    url: "articles/semantic-rules-before-prompt-templates/",
    date: "2026-01-24",
    updated: "2026-01-24",
    title: "提示詞模板為什麼時好時壞？先懂 AI 是強一億倍的手機輸入法",
    problem: "只背提示詞模板時，遇到任務變形就容易讓模型誤解。",
    audience: "想理解提示詞底層邏輯、正在建立知識庫與工作規則的人。",
    summary: "提示詞設計的底層原理：AI 是詞語關聯的計算機，像強一億倍的手機輸入法。從課題分離的三步修正、角色設定的限制到負向提示詞的陷阱，先懂語意再套模板。",
    tags: {
      topic: ["提示詞設計", "隱性知識", "知識管理"],
      level: ["基礎"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-data-organization-usable-system", "claude-skills-knowledge-assets", "ai-that-knows-you", "chatgpt-work-skills-web-version", "build-your-own-dictionary", "character-costume-sheet-three-views", "how-to-verify-ai-rule-changes", "ai-understands-ei-ha"]
  },

  {
    id: "notebooklm-knowledge-analysis-assistant",
    url: "articles/notebooklm-knowledge-analysis-assistant/",
    date: "2026-01-04",
    updated: "2026-01-04",
    title: "NotebookLM 怎麼從資料整理工具變成知識分析助理",
    problem: "NotebookLM 常被拿來摘要資料，卻沒有用來追問、比對與找盲點。",
    audience: "剛開始使用 NotebookLM，想建立可追問知識庫的人。",
    summary: "NotebookLM 應用大全：從讓 AI 摘要，進化到讓報告來讀你。個人檔案設定、多來源知識庫、跨領域課綱合作案例，加上 PDF 陷阱與 Markdown 內容邊界兩個整理技巧。",
    tags: {
      topic: ["知識管理", "工具操作", "輔助決策"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["youtube-to-opinion-report-workflow", "books-videos-pdf-ai-advisor"]
  },

  {
    id: "ai-mvp-validation-before-product",
    url: "articles/ai-mvp-validation-before-product/",
    date: "2025-09-10",
    updated: "2025-09-10",
    title: "花大錢做產品前，先用 AI 驗證創業點子",
    problem: "很多創業點子還沒驗證真實需求，就先投入產品、課程或服務開發。",
    audience: "有產品或課程點子、正在規劃 MVP 或前期市場驗證的人。",
    summary: "客戶都說很棒但就是不買單？用真實需求調查法加 AI 顧問驗證創業點子：三大提問心法、VJPD 框架、承諾訊號評分，先驗證需求再投入產品開發。",
    tags: {
      topic: ["輔助決策", "AI工作流", "提示詞設計"],
      level: ["零基礎入門"],
      content_type: ["教學文章"]
    },
    external: { threads: null, vocus: null },
    related: ["ai-market-microcosm", "personal-studio-vs-solo-company", "ai-user-testing", "start-from-one-persons-problem", "first-principles-money-soup", "tacit-knowledge-to-your-own-ai", "aut-website-walkthrough-four-users"],
    cover: { wide: "images/courses/2026-05-05-mvp-validation.jpg" }
  }
];
