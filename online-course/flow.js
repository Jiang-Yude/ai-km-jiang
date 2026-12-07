/* 首屏情境動畫｜2026-12-06 立，2026-12-07 改四情境可點選
   江江 12-06：「直接看萊卡點 Work 裡面的那一個動畫…照抄過來」「重點不是萊卡，重點是整個動畫跟流程」。
   江江 12-07：「可以多幾個情境，一隻手機，旁邊有一個情境可以讓大家按、讓大家選」；
   情境＝工作群組檔案自動存、查大家說過什麼與整理進度、小秘書提醒與改期（行事曆聯動）、團隊活動與公司旅遊照片。
   江江 12-07：「AI 的這個專案進度回報，正在開發中」「工作自動存檔、提醒跟改期，這個可以做到了」，進度回報排最後。
   江江 12-07 再改：「專案進度回報…其實我已經做得出來…可以寫上去了」（永力智庫在用），課還沒錄，放「之後會有的課」；進度圖不用 LINE 官方帳號發訊額度。
   江江 12-07：「這些問題就是要連到我們底下課程」→ 每個情境標出要學哪幾堂，點了跳到課程卡。
   江江 12-07：「AI 不會回報，AI 就會直接自動收集整理而已」→ 群組裡沒有 AI 講話的泡泡，只有右邊整理畫面在動；
   「改期跟提醒…是要聯動行事曆，然後是我們的 ChatGPT 會跟我們回報，或我們的 Gemini 會跟我們回報」→ 提醒寫成你的 Gemini／ChatGPT 提醒你本人。
   江江 12-07：「提醒跟改期，手機就要切換畫面…我今天沒有用的時候，Gemini 或 GPT 它會怎麼提醒我？」→ 早報那步手機切到鎖定畫面跳通知。
   江江 12-07 更正：「Gemini 不會跳通知哦，只有 GPT 的 Dots 會跳通知」→ 通知只寫 ChatGPT；Gemini 版照影片到「已排定」看報告。
   江江 12-07：「會計的那個也補上去…有人打文字報，有人傳發票…辨識好之後，自動做一個簡單的圖片…這也是可以做到的」→ 加報帳情境；課還沒錄，放「之後會有的課」。
   江江 12-07 三改：「專案進度就先拿掉…版型你可以先記住，但是先隱藏…之後如果開發好就可以立刻上了」→ 加 hide:1，畫面不出現；上線時刪掉 hide 即可。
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
      [700, { n: '晴', f: '報價單_12月.pdf' }, { s: [1, 0, 1], row: ['10:12', '報價單_12月.pdf（連結寫回試算表）', '雲端'], ph: ['pdf'], tag: '工作群組' }],
      [1800, { n: '岑', f: '會議資料_週六.pdf' }, { s: [2, 0, 2], row: ['10:30', '會議資料_週六.pdf（連結寫回試算表）', '雲端'], ph: ['pdf'], tag: '工作群組' }],
      [1800, { n: '晴', t: '週六開會的資料都傳在群組了' }, { s: [3, 0, 2], row: ['10:31', '晴：開會資料都傳了', '試算表'] }],
      [1800, null, { s: [3, 0, 2], row: ['要找時', '問你的 AI，從試算表找到檔案連結', '找檔案'] }],
    ] },
    { label: '提醒和改期', uses: '01 LINE 基礎串接＋02（Gemini 版）或 03（ChatGPT 版）AI 小秘書', group: '活動籌備群 (10)', title: '活動籌備群・小秘書', steps: [
      [700, { self: 1, t: '週六 9 點活動中心開會，阿岑帶投影機' }, { s: [1, 0, 0], row: ['10:20', '我：週六 9 點開會', '試算表'] }],
      [1800, null, { s: [1, 1, 0], row: ['17:00', '建進行事曆「AI 待確認：週六 09:00 開會」', '行事曆'] }],
      [1800, { n: '岑', t: '週六我不行，改週日 10 點可以嗎？' }, { s: [2, 1, 0], row: ['11:02', '岑：想改週日 10 點', '試算表'] }],
      [1800, null, { s: [2, 1, 0], row: ['隔天 07:00', '早報：有人要改期，先查撞期，提醒你跟對方確認', '早晚報'], lock: ['07:00', '週日', 'ChatGPT', '早報：阿岑想把週六 9 點開會改到週日 10 點。查過行事曆，週日 10 點沒撞，記得回覆阿岑。'] }],
    ] },
    { label: '報帳和發票', uses: '這堂課還在錄製', dev: 1, group: '社團幹部群 (9)', title: '社團幹部群・報帳整理', steps: [
      [700, { n: '晴', t: '昨天計程車 280，收據我晚點補' }, { s: [1, 0, 0], row: ['18:05', '晴：計程車 280 元', '試算表'] }],
      [1800, { n: '岑', f: '發票_文具.jpg' }, { s: [2, 0, 1], row: ['18:20', '辨識發票：文具 1,250 元', '試算表'], ph: ['inv'], tag: '幹部群發票' }],
      [1800, null, { s: [2, 0, 2], row: ['月底', '合計 1,530 元，做成一張報帳圖', '報帳圖'], ph: ['sum'], tag: '12 月報帳' }],
    ] },
    { label: '團體活動照片', uses: '01 LINE 基礎串接＋04 雲端硬碟', group: '公司旅遊群 (20)', title: '公司旅遊群・照片自動存', steps: [
      [700, { n: '晴', p: SEA }, { s: [1, 0, 4], row: ['10:12', '晴傳 4 張照片', '雲端'], ph: SEA, tag: '公司旅遊群' }],
      [2000, { n: '岑', p: YOUTH }, { s: [2, 0, 7], row: ['13:30', '岑傳 3 張照片', '雲端'], ph: YOUTH, tag: '公司旅遊群' }],
    ] },
    { label: '專案進度回報', hide: 1, uses: '這堂課還在錄製', dev: 1, group: '專案群組 (8)', title: '專案群組・對話整理', steps: [
      [700, { n: '晴', t: '官網首頁改好了，等阿岑確認' }, { s: [1, 0, 0], row: ['週一', '晴：官網首頁改好了', '試算表'] }],
      [1500, { n: '岑', t: '文案我週三前給' }, { s: [2, 0, 0], row: ['週二', '岑：文案週三前給', '試算表'] }],
      [1500, { n: '晴', t: '活動照片我週五補' }, { s: [3, 0, 0], row: ['週二', '晴：照片週五補', '試算表'] }],
      [1800, null, { s: [3, 0, 0], row: ['每 3 天', '進度整理成一張圖給大家看，不用官方帳號的訊息額度', '進度圖'] }],
    ] },
  ].filter(sc => !sc.hide);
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
      fig.innerHTML = (f === 'pdf' ? '<div class="lyh-doc">PDF</div>' : f === 'inv' ? '<div class="lyh-doc">發票</div>' : f === 'sum' ? '<div class="lyh-doc">報帳<br>1,530</div>' : '<img src="' + f + '" alt="">') + '<figcaption>' + tag + '</figcaption>';
      wall.appendChild(fig);
      while (wall.children.length > 7) wall.firstChild.remove();
      wn++; wc.textContent = wn + ' 個';
      await wait(170, g);
    }
  }
  const lock = $('.lyh-lock');
  function showLock(l) {
    lock.querySelector('.lk-t').textContent = l[0]; lock.querySelector('.lk-d').textContent = l[1];
    lock.querySelector('.lk-a').textContent = l[2]; lock.querySelector('.lk-b').textContent = l[3];
    lock.classList.add('on');
  }
  const tabs = $('.lyh-tabs');
  let cur = 0, picked = false;
  function reset(sc) {
    lock.classList.remove('on');
    chat.innerHTML = ''; wall.innerHTML = ''; wn = 0; wc.textContent = '0 個';
    rows.innerHTML = '<p class="lyh-empty">還沒有新的紀錄</p>';
    sums.forEach(b => { b.textContent = '0'; });
    groupName.textContent = sc.group; dashTitle.textContent = sc.title;
    uses.innerHTML = sc.dev ? '<b>' + sc.uses + '</b>，做好會放進「之後會有的課」。' : '這個情境要學：<b>' + sc.uses + '</b>　<a href="#cards">看這幾堂課</a>';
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
      if (m) bubble(m);
      if (!set) continue;
      live.classList.add('lyh-sync');
      await wait(350, g);
      set.s.forEach((v, i) => tween(sums[i], v));
      addRow(set.row);
      if (set.ph) await addPhotos(set.ph, set.tag, g);
      if (set.lock) { await wait(700, g); showLock(set.lock); await wait(2600, g); }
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
