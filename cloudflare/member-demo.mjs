// 會員區「不同身分預覽」的模擬人物與頁面（2026-12-21 江江：「真的要做出來登入之後的樣子…取一個人名，用一個樣子，他是上過哪些課就很清楚」）
// 四個模擬角色全部虛構：人名、店名、日期、進度都不是真的客戶，不要拿真實客戶的內容改寫放進來。頭像是插圖（images/members-demo/）
// 合作夥伴用旅學堂 Vicky 本人（江江 2026-12-21：「呂學堂可以用真名，可以用 Vicky 的頭像…過去的完成的實際可以點開來給大家看」）：
//   只放官網已公開的課程與連結；正在談的一律只放示意，不寫內容；不替她編閱讀紀錄
// 還沒開放的功能一律標「準備中」；數量與權益照會員總表，不在這裡另外承諾
const SOON = '<span class="tag">準備中</span>';
const li = (b, s = '', tag = '') => `<li><b>${b}</b>${tag}${s ? `<small>${s}</small>` : ''}</li>`;
const list = rows => `<ul class="plist">${rows.join('')}</ul>`;
const sec = (h, inner, sub = '', id = '') => `<section class="sec"${id ? ` id="${id}"` : ''}><h2>${h}</h2>${sub ? `<p class="sub">${sub}</p>` : ''}${inner}</section>`;
const art = (slug, title, more = {}) => ({ page: `/articles/${slug}/`, title, ...more });
const item = (prefix, title, tag, more = {}) => ({ id: 'demo', kind: 'doc', title, prefix, allow: [tag], purpose: [], status: '進行中', ...more });
const A = {
  pick: ['claude-or-chatgpt-rules-first', 'ChatGPT 和 Claude 該選哪個？'],
  intent: ['intent-first-prompting', '指令越寫越長，AI 卻沒更好？'],
  secretary: ['make-your-ai-secretary', '怎麼做一個 AI 小秘書'],
  edit: ['how-i-teach-ai-to-edit-video', '怎麼教 AI 剪影片？'],
  meeting: ['meeting-record-agent-workflow', '會議有錄音也有逐字稿，為什麼事後還是查不到重點？'],
  line: ['line-group-ai-workflow', '散在 LINE 各群組的資料，怎麼每天自動下載歸檔'],
  story: ['storybook-storyboard-station', '同一個主角，畫成一整本連續故事繪本'],
};
const reco = ({ done = [], half = [], saved = [], liked = [], recs = [] }) => ({
  doneCount: done.length, savedCount: saved.length, likedCount: liked.length, lastSeen: [],
  done: done.map(k => art(...A[k])), saved: saved.map(k => art(...A[k])), liked: liked.map(k => art(...A[k])),
  half: half.map(([k, pos]) => art(...A[k], { pos })), recs: recs.map(([k, reason]) => art(...A[k], { reason })) });
const link = k => `<a href="/articles/${A[k][0]}/">${A[k][1]}</a>`;

const done = (href, title) => ({ id: 'demo', kind: 'doc', title, href, allow: ['org:demo'], purpose: [], status: '已完成' });
const PEOPLE = [['wen', '張惠雯', '老闆', '早上用一頁看完三家店昨天的重點', '初稿看過，還在改'], ['han', '李承翰', '門市主管', '把 LINE 群組的訂單整理成一張表', '已經在用'],
  ['shan', '吳佩珊', '生產主管', '照訂單和前一天的銷量，排出每日生產表', '已經在用'], ['qi', '許家齊', '行銷主管', '用新品照片寫貼文草稿', '第 3 次上課一起做']];
const TEAM = kind => `<div class="team">${PEOPLE.map(([f, n, role, job, st]) => `<div class="card"><img src="/images/members-demo/${f}.jpg" alt="" width="72" height="72" loading="lazy"><div><b>${n}</b><small>${role}</small>${kind === 'small' ? '' : `<p>${job}</p><span class="tag" style="margin:6px 0 0">${st}</span>`}</div></div>`).join('')}</div>`;
const paidBlocks = sec('這週為你挑三篇', list([
  `<li>${link('secretary')}<small>你最近在看 LINE 和行事曆的文章</small></li>`,
  `<li>${link('meeting')}<small>你收藏過會議記錄的文章</small></li>`,
  `<li>${link('line')}<small>接著上一篇，把群組資料也收進來</small></li>`]), `每週換一次，登入就看得到，不寄信。${SOON}`)
  + sec('這個月的線上讀書會', list([li('示範主題：AI 員工怎麼分工', '示範時間：2027 年 3 月 18 日（四）晚上 8 點，線上')]), `每月一場，可以帶問題來問。${SOON}`)
  + sec('技能包更新、講座回放', list([li('示範技能包：會議記錄整理', '示範更新：2027 年 3 月 5 日，多了待辦清單'), li('示範回放：2 月免費講座', '會員期間的免費講座，都可以回看')]), `有更新就放上來。${SOON}`);

export const DEMOS = {
  free: { name: '免費會員', user: { name: '林小晴', nick: '小晴', picture: '/images/members-demo/qing.jpg' }, who: '在公司做行政，剛開始學 AI。沒有買過課。',
    reco: reco({ done: ['pick'], half: [['intent', 62]], saved: ['secretary'], liked: ['pick'], recs: [['secretary', '你收藏過同主題的文章'], ['meeting', '你按過讚的文章，也在講工作流程']] }) },
  course: { name: '系列課程會員', user: { name: '陳志豪', nick: '阿豪', picture: '/images/members-demo/hao.jpg' }, who: '開工作室接影片案。以前上過兩堂課，最近買了剪輯課。', label: '系列課程會員',
    tags: ['course:demo'], items: [item('courses/demo/', '打造你的 AI 剪輯台', 'course:demo')],
    legacy: [{ t: 'LINE AI 應用：基礎課程二合一', d: '2026-11-08' }, { t: 'AI 圖文設計工作坊', d: '2026-03-14' }],
    blocks: sec('打造你的 AI 剪輯台：你拿到的內容', list([
      li('課程教材', '簡報、步驟、上課用的範例檔'),
      li('這個系列的技能包更新', '示範更新：2027 年 2 月 20 日，字幕不會再壓到臉。買課後一年內，這一版的更新都會給你'),
      li('這堂課的專屬討論群', '只討論這堂課，上完課有問題在這裡問', SOON),
      `<li>${link('story')}<small>剪輯課附的進階文章</small></li>`]), '示範購買日：2027 年 1 月 10 日。課程內容可以一直看。', 'demo-course'),
    reco: reco({ done: ['edit', 'pick'], half: [['line', 55]], saved: ['edit'], liked: ['edit'], recs: [['story', '你買的剪輯課附這篇'], ['secretary', '你上過 LINE 的課']] }) },
  paid: { name: '付費訂閱會員', user: { name: '王雅婷', nick: '雅婷', picture: '/images/members-demo/ting.jpg' }, who: '一個人經營品牌，想每個月跟上 AI 的變化。沒有買系列課。', label: '付費訂閱',
    note: '付費會員還在規劃中，正式開放時內容可能會調整。', tags: ['PAID'], blocks: paidBlocks,
    reco: reco({ done: ['pick', 'intent', 'secretary'], half: [['meeting', 70]], saved: ['meeting', 'line'], liked: ['secretary', 'intent'], recs: [['line', '你收藏過會議記錄的文章'], ['edit', '跟你按讚的文章同類']] }) },
  partner: { name: '合作夥伴', real: true, user: { name: '李琪 Vicky', nick: 'Vicky', picture: '/images/cases/digital-chamber/vicky.jpg' }, who: '旅學堂的 Vicky，跟江江一起在淡水開課。', label: '合作夥伴｜旅學堂',
    note: '這是真實的合作案例。已經完成的都可以點開來看；正在談的只放示意，不公開內容。', tags: ['org:demo'],
    items: [item('partners/demo/', '旅學堂 × 江江教練', 'org:demo'),
      done('/courses/2026-11-28-yongli-anniversary/', '從記錄故事，到創造故事：永力扶輪社二週年社慶合講'),
      done('/courses/2026-11-21-wear-tamsui/', '把淡水穿在身上：AI 生圖工作坊'),
      done('/courses/2026-09-12-danhai-public-art/', '如果公共藝術會說話：淡海輕軌走讀 × AI 故事共創'),
      done('/courses/2026-08-danhai-public-art/', '淡水公共藝術 AI 創作課'),
      done('https://www.tamsuitraveler.com/peili-system', '旅學堂陪力系統 V2')], reco: null },
  coach: { name: '企業陪跑', user: { name: '張惠雯', nick: '惠雯', picture: '/images/members-demo/wen.jpg' }, who: '小麥日記烘焙的老闆，帶三個主管一起參加陪跑。四個人用自己的帳號登入，都看得到同一個陪跑站。', label: '陪跑客戶｜小麥日記烘焙',
    tags: ['org:demo', 'PAID'], items: [item('companion/demo/', '小麥日記烘焙 AI 陪跑', 'org:demo', { status: '陪跑中', progress: { done: 2, total: 4, next: '第 3 次上課前，三個主管各交一個自己的流程' } })],
    note: '付費會員的內容還在規劃中，正式開放時可能會調整。',
    blocks: sec('一起參加陪跑的人', TEAM('small'), '老闆和三個主管都看得到陪跑站，請假的人可以自己補看。')
      + sec('陪跑專屬技能包', list([li('LINE 訂單整理', '門市在用，示範更新：2027 年 1 月 20 日'), li('每日生產表', '廚房在用，示範更新：2027 年 1 月 20 日')]), '照你們公司的做法寫的，只有你們四個人看得到。')
      + sec('陪跑期間可以看的系列課', list([li('LINE AI 應用', '跟門市現在做的訂單整理有關，建議先看'), li('打造你的 AI 剪輯台', '行銷想拍新品短片時再看')]), '陪跑期間都可以看，不用另外買。')
      + sec('一年付費會員', '<p>從正式開課第一天算起，示範期間：2027 年 1 月 6 日到 2028 年 1 月 5 日。到期前會提醒，不會自動扣款。</p>'),
    reco: reco({ done: ['secretary'], half: [['line', 80]], saved: ['line'], liked: ['secretary'], recs: [['meeting', '你按過讚的文章，也在講工作流程']] }) },
};

const table = (head, rows) => `<div class="tw"><table><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const tabs = rows => `<nav class="tabs" aria-label="這一站的內容">${rows.map(([id, n]) => `<a href="#${id}">${n}</a>`).join('')}</nav>`;
const check = rows => `<ul class="plist">${rows.map(([ok, b, s]) => `<li><b>${ok ? '✅' : '⬜'} ${b}</b><small>${s}</small></li>`).join('')}</ul>`;
const flow = cols => `<div class="flow">${cols.map(([h, rows], i) => `<div class="fc${i === 1 ? ' mid' : ''}"><b>${h}</b><ul>${rows.map(r => `<li>${r}</li>`).join('')}</ul></div>`).join('<span class="ar" aria-hidden="true">→</span>')}</div>`;

const past = ([img, date, title, what, links]) => `<article class="card past"><img src="/images/courses/${img}.jpg" alt="" loading="lazy"><div><span class="eyebrow">${date}・✅ 已完成</span><h3>${title}</h3><p>${what}</p><ul>${links.map(([u, n]) => `<li><a href="${u}">${n}</a></li>`).join('')}</ul></div></article>`;
export const DEMO_SITES = {
  'coach-site': { back: 'coach', title: '模擬企業陪跑頁', body: `<section class="hero" style="display:block"><span class="eyebrow">小麥日記烘焙 AI 陪跑</span>
<h1 style="margin:6px 0 10px">三家店的訂單不漏，每天早上知道要做多少</h1>
<p>這是陪跑開始前，老闆和三個主管一起定的目標。每次上課的重點、作業、教材都放在這一站，大家只要記這個網址。</p>
<p><b>進度：第 2 次，共 4 次</b></p><div class="bar"><i style="width:50%"></i></div>
<p style="margin-bottom:0"><b>下一次：</b>2027 年 2 月 3 日（三）下午 2 點，在總店上實體課</p></section>
${tabs([['c2', '第 2 次上課（最新）'], ['todo', '這兩週的作業'], ['team', '每個人的流程'], ['c1', '第 1 次上課'], ['plan', '四次安排'], ['files', '教材與技能包'], ['qa', '課間問答']])}
${sec('第 2 次上課：兩個流程用了兩週，一起修', `<p><b>這次做到了：</b>門市的訂單表和廚房的生產表接在一起。客人在 LINE 訂的麵包，隔天早上會直接算進要做的數量。</p>
${flow([['原本', ['三家店各有一個 LINE 訂購群', '門市晚上抄單，再打電話給廚房', '改單、加單容易漏']], ['陪跑建好的', ['AI 讀三個群組的訊息', '整理成同一張訂單表', '看不懂的標出來，請門市確認']], ['每天拿到', ['門市：今天要取貨的名單', '廚房：每種麵包要做幾個', '老闆：三家店的重點一頁看完']]])}
<h3 class="h3s">這次一起決定的規則</h3><ol><li>客人只寫「老樣子」，AI 不猜，標出來請門市確認。</li><li>晚上 8 點後的訂單，算隔天的單。</li><li>數量比平常多一倍以上，要主管看過才排進生產表。</li></ol>
<p>許家齊這次請假，看上課回放補課。</p>`, '2027 年 1 月 20 日（三），線上復盤', 'c2')}
${sec('這兩週的作業', check([[true, '張惠雯：寫下「什麼情況一定要問我」', '老闆的判斷標準，1 月 22 日完成'], [true, '李承翰：第三家店的群組也接進訂單表', '1 月 25 日完成'], [false, '吳佩珊：每天記下生產表跟實際差多少', '記到 2 月 2 日'], [false, '許家齊：看完回放，挑三張新品照片', '2 月 2 日前']]), '做不出來沒關係，卡住就在 LINE 陪跑群組問。', 'todo')}
${sec('每個人的流程', TEAM('full'), '每個主管從自己每天在做的一件事開始。', 'team')}
${sec('第 1 次上課：先挑一件每天都在做的事', `<p><b>這次做到了：</b>四個人各寫下每天最花時間的事，先挑兩件來做：LINE 訂單整理、每日生產表。</p>
<h3 class="h3s">我們發現的問題</h3><ol><li>要做多少，只有老闆和佩珊知道，兩個人都休假就沒人敢決定。</li><li>門市和廚房各記各的，同一筆訂單會抄兩次。</li></ol>`, '2027 年 1 月 6 日（三），總店，實體 3 小時', 'c1')}
${sec('四次安排', table(['第幾次', '日期', '怎麼上', '做什麼', '狀態'], [['第 1 次', '1 月 6 日', '實體', '挑出每天在做的事，做第一版', '✅ 完成'], ['第 2 次', '1 月 20 日', '線上', '用了兩週，一起修', '✅ 完成'], ['第 3 次', '2 月 3 日', '實體', '主管自己做流程，江江在旁邊看', '下一次'], ['第 4 次', '2 月 17 日', '線上', '確認公司自己改得動，決定下一步', '還沒開始']]), '兩次上課中間，有問題就在 LINE 陪跑群組問。', 'plan')}
${sec('怎麼算完成', check([[false, '每個主管都有一個自己在用的流程', '現在 2 個在用，共 4 個'], [false, '連續用四週', '現在用到第 2 週'], [false, '公司自己改得動規則', '例如加新品項，門市自己請 AI 改']]), '開始前一起定好的，照實際紀錄打勾。')}
${sec('教材與專屬技能包', list([li('LINE 訂單整理技能包', '示範更新：1 月 20 日。貼給 AI，它就照公司的規則做'), li('每日生產表技能包', '示範更新：1 月 20 日'), li('第 2 次上課：回放、重點', '線上復盤'), li('第 1 次上課：簡報、重點', '實體課')]), '', 'files')}
${sec('課間問答', '<details class="fold"><summary>客人傳語音訂貨怎麼辦？（李承翰問）</summary><p>先請客人補一句文字。之後要讓 AI 聽語音，第 3 次上課再一起試。</p></details><details class="fold"><summary>AI 把「吐司兩條」看成兩片怎麼辦？（吳佩珊問）</summary><p>在規則裡寫清楚：吐司都用「條」算。改完把錯的那則再丟一次，確認它看對了。</p></details>', '從 LINE 陪跑群組整理過來的。', 'qa')}` },
  'partner-site': { back: 'partner', title: '旅學堂合作專案頁', body: `<section class="hero" style="display:block"><span class="eyebrow">合作夥伴</span>
<h1 style="margin:6px 0 10px">旅學堂 × 江江教練</h1>
<p>旅學堂帶大家走讀淡水，江江帶大家用 AI 把故事做成自己的作品。一起辦過的課程、交付的東西，都放在這一頁。</p>
<p style="margin-bottom:0"><a href="https://www.tamsuitraveler.com/">旅學堂官網</a></p></section>
${tabs([['past', '已經完成的'], ['now', '正在談的'], ['files', '交付的東西']])}
${sec('已經完成的', `<div class="pasts">${[
  ['2026-11-28-yongli-anniversary', '2026 年 11 月 28 日', '從記錄故事，到創造故事', '永力扶輪社二週年社慶晚會，Vicky 和江江合講。', [['/courses/2026-11-28-yongli-anniversary/', '合講簡報與影片']]],
  ['2026-11-21-wear-tamsui', '2026 年 11 月 21 日', '把淡水穿在身上：AI 生圖工作坊', '上午跟著旅學堂走淡海輕軌綠山線，下午用手機把對淡水的感受畫成一張自己的圖。', [['/courses/2026-11-21-wear-tamsui/', '上課簡報']]],
  ['2026-09-12-danhai-public-art', '2026 年 9 月 12 日', '如果公共藝術會說話', '上午走讀淡海輕軌沿線的公共藝術，下午用 AI 做一張以自己為主角的電影海報。', [['/courses/2026-09-12-danhai-public-art/', '上課簡報'], ['/courses/2026-09-12-danhai-public-art/scenes/', '三站場景照片'], ['/courses/2026-09-12-danhai-public-art/showcase/', '成果發表頁']]],
  ['2026-08-danhai-public-art', '2026 年 8 月 21 日', '淡水公共藝術 AI 創作課', '上午走讀幾米公共藝術，下午用 AI 做出自己的淡水角色，全桌共創六格繪本。', [['/courses/2026-08-danhai-public-art/', '上課簡報'], ['/courses/2026-08-danhai-public-art/showcase/', '成果展示']]],
].map(past).join('')}</div>`, '點連結可以打開實際的頁面。', 'past')}
${sec('正在談的', `<div class="lock"><b>🔒 示意：下一個合作案</b><p>企劃、會議記錄和等你確認的事會放在這裡。</p><div class="blur" aria-hidden="true"><i style="width:78%"></i><i style="width:92%"></i><i style="width:54%"></i></div><small>內容只有合作夥伴和江江看得到，這裡不公開。</small></div>`, '', 'now')}
${sec('交付的東西', table(['做了什麼', '給誰用', '打開'], [['陪力系統 V2', '想做培力、陪伴的團隊', '<a href="https://www.tamsuitraveler.com/peili-system">陪力卡互動系統</a>'], ['三次課程、一場合講的簡報', '學員、旅學堂', '<a href="#past">看上面的清單</a>'], ['兩次課程的成果頁', '學員、旅學堂', '<a href="/courses/2026-09-12-danhai-public-art/showcase/">9 月</a>、<a href="/courses/2026-08-danhai-public-art/showcase/">8 月</a>']]), '', 'files')}` },
};
export const DEMO_CSS = `.pv .wh{font-size:20px;font-weight:700;margin:0 0 4px}.pvp{display:flex;gap:16px;align-items:center;margin-top:14px}.pvp img{width:84px;height:84px;border-radius:50%;object-fit:cover;flex:none;background:#f3ece2}.pvp p{margin:0}.pvb{display:inline-block;background:#f2b705;color:#2b2621;border-radius:99px;padding:0 12px;font-size:15px;font-weight:700;margin-left:8px}.team{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:12px}.team .card{display:flex;gap:14px;align-items:flex-start}.team img{border-radius:50%;object-fit:cover;flex:none}.team b,.team small{display:block}.team p{margin:6px 0 0}.pasts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,400px),1fr));gap:16px}.past{padding:0;overflow:hidden}.past img{width:100%;aspect-ratio:16/9;object-fit:cover;display:block}.past>div{padding:14px 18px 18px}.past h3{margin:4px 0 6px}.past ul{margin:10px 0 0;padding-left:20px}.lock{background:#fff;border:2px dashed #a08144;border-radius:16px;padding:18px 20px}.lock p{margin:6px 0 12px}.blur i{display:block;height:14px;border-radius:99px;background:#e8dfc9;margin:0 0 10px;filter:blur(3px)}.tabs{display:flex;flex-wrap:wrap;gap:8px;margin:20px 0 0}.tabs a{display:inline-flex;align-items:center;min-height:44px;padding:0 16px;background:#fff;border:1px solid #a08144;border-radius:999px;color:#1a1612;text-decoration:none;font-size:16px}.tabs a:hover{background:#fffaf3}.tw{overflow-x:auto}.tw table{width:100%;border-collapse:collapse;background:#fff;font-size:17px}.tw th,.tw td{border:1px solid #e8dfc9;padding:10px 12px;text-align:left;vertical-align:top}.tw thead th{background:#faf5ec}.tw tbody th{white-space:nowrap}.flow{display:flex;gap:10px;align-items:stretch;margin:14px 0}.fc{flex:1;min-width:0;background:#fff;border:1px solid #e8dfc9;border-radius:14px;padding:14px 16px}.fc.mid{border:2px solid #e85a4f}.fc ul{margin:8px 0 0;padding-left:20px}.ar{align-self:center;font-size:24px;color:#a08144}@media(max-width:720px){.flow{flex-direction:column}.ar{transform:rotate(90deg)}.tw table{font-size:16px}.tw th,.tw td{padding:8px}}`;
