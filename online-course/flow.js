/* 首屏情境動畫｜2026-12-06 立，2026-12-07 改四情境可點選
   江江 12-06：「直接看萊卡點 Work 裡面的那一個動畫…照抄過來」「重點不是萊卡，重點是整個動畫跟流程」。
   江江 12-07：「可以多幾個情境，一隻手機，旁邊有一個情境可以讓大家按、讓大家選」；
   情境＝工作群組檔案自動存、查大家說過什麼與整理進度、小秘書提醒與改期（行事曆聯動）、團隊活動與公司旅遊照片。
   江江 12-07：「這些問題就是要連到我們底下課程」→ 每個情境標出要學哪幾堂，點了跳到課程卡。
   沒人點時自己輪播；有人點了就停在那個情境重播。AI 不掛萊卡名字。 */
(() => {
  const root = document.getElementById('flow');
  if (!root) return;
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let paused = false, vis = false;
  new IntersectionObserver(es => { vis = es[0].isIntersecting; }, { threshold: .2 }).observe(root);
  const btn = $('.lyh-pause');
  btn.onclick = () => { paused = !paused; btn.textContent = paused ? '繼續' : '暫停'; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  let gen = 0;
  const wait = async (ms, g) => { if (RM) ms = Math.min(ms, 150); let t = 0; while (t < ms) { if (g !== gen) throw 0; await sleep(50); if (!paused && vis && !document.hidden) t += 50; } };
  const chat = $('.lyh-chat'), rows = $('.lyh-rows'), wall = $('.lyh-wall'), wc = $('.lyh-wc'), live = $('.lyh-live');
  const sums = $$('.lyh-sum b'), groupName = $('.lyh-lhead b'), dashTitle = $('.lyh-top h4'), uses = $('.lyh-uses');
  const A = 'img/flow/';
  const SEA = [A + 'sea-01.jpg', A + 'sea-02.jpg', A + 'sea-03.jpg', A + 'sea-04.jpg'], YOUTH = [A + 'youth-01.jpg', A + 'youth-02.jpg', A + 'youth-03.jpg'];
  const TINT = { 晴: '#ffd9a8', 岑: '#cfe6ff' };
  // 每一步：[等多久, 群組訊息, 右邊更新]。s＝三個數字（試算表、行事曆、雲端硬碟）；ph 裡 'pdf' 是檔案
  const SCENES = [
    { label: '工作檔案自動存', uses: '01 LINE 基礎串接＋04 雲端硬碟', group: '工作群組 (12)', title: '工作群組・檔案自動存', steps: [
      [700, { n: '晴', f: '報價單_12月.pdf' }],
      [1100, { ai: 1, t: '已存到雲端硬碟<br>「報價單」資料夾，不會過期。' }, { s: [0, 0, 1], row: ['10:12', '晴：報價單_12月.pdf', '雲端'], ph: ['pdf'], tag: '報價單' }],
      [1400, { n: '岑', f: '會議資料_週六.pdf' }],
      [1100, { ai: 1, t: '已存到「會議資料」資料夾。' }, { s: [0, 0, 2], row: ['10:30', '岑：會議資料_週六.pdf', '雲端'], ph: ['pdf'], tag: '會議' }],
      [1500, { n: '晴', t: '上次那份報價單在哪？' }, { s: [1, 0, 2], row: ['16:05', '晴：報價單在哪？', '試算表'] }],
      [1100, { ai: 1, t: '在雲端硬碟「報價單」資料夾：<br>報價單_12月.pdf' }],
    ] },
    { label: '查大家說過什麼', uses: '01 LINE 基礎串接＋02 或 03 AI 小秘書', group: '專案群組 (8)', title: '專案群組・對話整理', steps: [
      [700, { n: '晴', t: '官網首頁改好了，等阿岑確認' }, { s: [1, 0, 0], row: ['週一', '晴：官網首頁改好了', '試算表'] }],
      [1300, { n: '岑', t: '文案我週三前給' }, { s: [2, 0, 0], row: ['週二', '岑：文案週三前給', '試算表'] }],
      [1300, { n: '晴', t: '活動照片我週五補' }, { s: [3, 0, 0], row: ['週二', '晴：照片週五補', '試算表'] }],
      [1500, { self: 1, t: 'AI，這週大家講的進度整理一下' }],
      [1300, { ai: 1, t: '這週進度：<br>・官網首頁：改好，等阿岑確認<br>・文案：阿岑週三前給<br>・照片：晴週五補' }],
    ] },
    { label: '提醒和改期', uses: '01 LINE 基礎串接＋02 或 03 AI 小秘書', group: '活動籌備群 (10)', title: '活動籌備群・小秘書', steps: [
      [700, { self: 1, t: '週六 9 點活動中心開會，阿岑帶投影機' }, { s: [1, 0, 0], row: ['10:20', '我：週六 9 點開會', '試算表'] }],
      [1100, { ai: 1, t: '已排進行事曆：週六 09:00 開會。<br>待辦：阿岑帶投影機。' }, { s: [1, 1, 0], row: ['週六', '09:00 活動中心開會', '行事曆'] }],
      [1500, { n: '岑', t: '週六我不行，改週日 10 點可以嗎？' }, { s: [2, 1, 0], row: ['11:02', '岑：改週日 10 點', '試算表'] }],
      [1200, { ai: 1, t: '已改期：週日 10:00 開會。<br>行事曆一起改好了。' }, { s: [2, 1, 0], row: ['週日', '10:00 開會（已改期）', '行事曆'] }],
      [1500, { ai: 1, t: '早安，今天 10:00 開會。<br>待辦：阿岑帶投影機。' }],
    ] },
    { label: '團體活動照片', uses: '01 LINE 基礎串接＋04 雲端硬碟', group: '公司旅遊群 (20)', title: '公司旅遊群・照片自動存', steps: [
      [700, { n: '晴', p: SEA }],
      [1100, { ai: 1, t: '已存 4 張照片到<br>「公司旅遊」資料夾。' }, { s: [0, 0, 4], row: ['10:12', '晴傳 4 張照片', '雲端 4 張'], ph: SEA, tag: '旅遊' }],
      [1500, { n: '岑', p: YOUTH }],
      [1100, { ai: 1, t: '再存 3 張，<br>放在同一個資料夾。' }, { s: [0, 0, 7], row: ['13:30', '岑傳 3 張照片', '雲端 3 張'], ph: YOUTH, tag: '旅遊' }],
      [1500, { self: 1, t: '大家照片都丟群組就好，不用另外傳' }, { s: [1, 0, 7], row: ['18:00', '我：照片都丟群組', '試算表'] }],
      [1100, { ai: 1, t: '今天共存 7 張，<br>都在「公司旅遊」資料夾。' }],
    ] },
  ];
  const DOC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 2h8l5 5v15H6z"/><path d="M14 2v5h5"/></svg>';
  function bubble(m) {
    const d = document.createElement('div');
    d.className = 'lyh-m' + (m.self ? ' lyh-self' : '');
    const body = m.p ? '<span class="lyh-ps">' + m.p.map(f => '<img src="' + f + '" alt="">').join('') + '</span>'
      : m.f ? '<div class="lyh-b lyh-file">' + DOC + '<span>' + m.f + '</span></div>' : '<div class="lyh-b">' + m.t + '</div>';
    const av = m.ai ? '<span class="lyh-av" style="background:#1f2529;color:#fff">AI</span>' : m.self ? '' : '<span class="lyh-av" style="background:' + TINT[m.n] + '">' + m.n + '</span>';
    d.innerHTML = av + body;
    chat.appendChild(d);
    while (chat.children.length > 6) chat.firstChild.remove();
  }
  function tween(el, to) {
    const from = +el.textContent;
    if (from === to) return;
    el.parentNode.classList.add('lyh-hit');
    setTimeout(() => el.parentNode.classList.remove('lyh-hit'), 900);
    if (RM) { el.textContent = to; return; }
    const st = performance.now();
    (function f(now) { const k = Math.min(1, (now - st) / 520); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); })(st);
  }
  function addRow(r) {
    const e = rows.querySelector('.lyh-empty'); if (e) e.remove();
    const d = document.createElement('div');
    d.className = 'lyh-row';
    d.innerHTML = '<s>' + r[0] + '</s><span>' + r[1] + '</span><b>' + r[2] + '</b>';
    rows.appendChild(d);
    while (rows.children.length > 3) rows.firstChild.remove();
  }
  let wn = 0;
  async function addPhotos(list, tag, g) {
    for (const f of list) {
      const fig = document.createElement('figure');
      fig.innerHTML = (f === 'pdf' ? '<div class="lyh-doc">PDF</div>' : '<img src="' + f + '" alt="">') + '<figcaption>' + tag + '</figcaption>';
      wall.appendChild(fig);
      while (wall.children.length > 7) wall.firstChild.remove();
      wn++; wc.textContent = wn + ' 個';
      await wait(170, g);
    }
  }
  const tabs = $('.lyh-tabs');
  let cur = 0, picked = false;
  function reset(sc) {
    chat.innerHTML = ''; wall.innerHTML = ''; wn = 0; wc.textContent = '0 個';
    rows.innerHTML = '<p class="lyh-empty">還沒有新的紀錄</p>';
    sums.forEach(b => { b.textContent = '0'; });
    groupName.textContent = sc.group; dashTitle.textContent = sc.title;
    uses.innerHTML = '這個情境要學：<b>' + sc.uses + '</b>　<a href="#cards">看這幾堂課</a>';
    $$('.lyh-tabs button').forEach((b, i) => b.setAttribute('aria-pressed', SCENES[i] === sc ? 'true' : 'false'));
  }
  SCENES.forEach((sc, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = sc.label;
    b.onclick = () => { picked = true; cur = i; run(); };
    tabs.appendChild(b);
  });
  async function play(g) {
    const sc = SCENES[cur];
    reset(sc); root.classList.remove('lyh-fade');
    for (const [d, m, set] of sc.steps) {
      await wait(d, g);
      bubble(m);
      if (!set) continue;
      live.classList.add('lyh-sync');
      await wait(350, g);
      set.s.forEach((v, i) => tween(sums[i], v));
      addRow(set.row);
      if (set.ph) await addPhotos(set.ph, set.tag, g);
      setTimeout(() => live.classList.remove('lyh-sync'), 500);
    }
    await wait(3200, g);
    root.classList.add('lyh-fade');
    await wait(600, g);
  }
  async function run() {
    const g = ++gen;
    try {
      for (;;) {
        await play(g);
        if (!picked) cur = (cur + 1) % SCENES.length;
      }
    } catch (e) { /* 換情境時舊的那輪停掉 */ }
  }
  run();
})();
