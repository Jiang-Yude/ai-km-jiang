// 站內搜尋：整句問題要找得到，單詞維持準，價錢時間聯絡類要跳固定答案
import fs from 'node:fs'; import vm from 'node:vm'; import '../site-find.js';
const { rank, card } = globalThis.jyFind, items = JSON.parse(fs.readFileSync(new URL('../site-index.json', import.meta.url))).items;
const c = { window: {} }; vm.runInNewContext(fs.readFileSync(new URL('../search-aliases.js', import.meta.url), 'utf8'), c); const A = c.window.SEARCH_ALIASES;
const docs = items.map(x => ({ title: x.title, tags: [...Object.values(x.tags || {}).flat(), ...(A[x.id.replace(/^article-/, '')] || [])].join(' '), text: [x.summary, x.problem, x.audience, x.id].join(' ') }));
let bad = 0; const ok = (n, v) => { console.log(v ? '✅' : '❌', n); if (!v) bad++; };
const top = (q, n = 3) => rank(docs, q).hits.slice(0, n).map(i => items[i].title);
for (const [q, want] of [['AI 一直忘記我說過的話怎麼辦', '忘記'], ['怎麼用 AI 整理會議記錄', '會議'], ['Muse AI 安全嗎', 'Muse'], ['ChatGPT 跟 Claude 哪個好', 'ChatGPT 和 Claude'], ['怎麼用 AI 剪影片', '剪影片'], ['公司想導入 AI 要從哪裡開始', '導入'], ['知識庫是什麼', '知識庫'], ['AI 會不會偷看我的資料', '資料'], ['會議記錄', '會議'], ['報價', '']]) ok(`「${q}」前三筆對題：${top(q)[0].slice(0, 24)}`, top(q).some(t => t.includes(want)));
for (const [q, url] of [['要怎麼跟江江聯絡', 'line.me'], ['付費會員多少錢', '/members/about/'], ['請你來公司上課多少錢', '/teach/'], ['一個月陪跑多少錢', '/offers'], ['下一場講座是什麼時候', '/courses'], ['有沒有免費的課', '/courses'], ['什麼時候有課程', '/courses'], ['何時可以上課', '/courses'], ['課程什麼時候開始', '/courses'], ['我完全不會電腦可以學 AI 嗎', '/learn'], ['Muse 講座的回放在哪', 'how-to-watch']]) ok(`「${q}」跳固定答案 ${url}`, (card(q) || {}).u?.includes(url));
for (const q of ['知識庫', '怎麼用 AI 剪影片', 'Muse AI 安全嗎', '會議記錄', 'ChatGPT 跟 Claude 哪個好', '怎麼做 LINE 客服機器人']) ok(`「${q}」${/客服/.test(q) ? '' : '不'}跳固定答案（現況）`, !!card(q) === /客服/.test(q));
ok('空白不搜尋', rank(docs, '  ') === null); ok('亂打不硬湊', rank(docs, '㊣㊣㊣').hits.length === 0);
const gates = fs.readdirSync(new URL('../functions/articles/', import.meta.url)).filter(x => !x.startsWith('[')), paid = items.filter(x => x.paid).map(x => x.id.replace(/^article-/, ''));
ok(`付費文章都有標：${paid.length} 篇`, gates.length > 0 && gates.every(g => paid.includes(g)) && paid.length === gates.length);
process.exit(bad ? 1 : 0);
