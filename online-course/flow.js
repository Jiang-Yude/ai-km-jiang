/* 首屏情境動畫｜2026-12-06 立，2026-12-07 改四情境可點選，同日加咪卡解說與逐步播放
   江江 12-06：「直接看萊卡點 Work 裡面的那一個動畫…照抄過來」「重點不是萊卡，重點是整個動畫跟流程」。
   江江 12-07：「可以多幾個情境，一隻手機，旁邊有一個情境可以讓大家按、讓大家選」。
   江江 12-07：「這些問題就是要連到我們底下課程」→ 每個情境標出要學哪幾堂，點了跳到課程卡。
   江江 12-07：「AI 不會回報，AI 就會直接自動收集整理而已」→ 群組裡沒有 AI 講話的泡泡，只有右邊整理畫面在動。
   江江 12-07：「提醒跟改期，手機就要切換畫面…我今天沒有用的時候，Gemini 或 GPT 它會怎麼提醒我？」→ 早報那步手機切到鎖定畫面跳通知。
   江江 12-07 更正：「Gemini 不會跳通知哦，只有 GPT 的 Dots 會跳通知」→ 通知只寫 ChatGPT；Gemini 版照影片到「已排定」看報告。
   江江 12-07：「會計的那個也補上去…有人打文字報，有人傳發票…辨識好之後，自動做一個簡單的圖片」→ 報帳情境；課還沒錄，放「之後會有的課」。
   江江 12-07：「專案進度就先拿掉…版型你可以先記住，但是先隱藏…之後如果開發好就可以立刻上了」→ hide:1，上線時刪掉 hide 即可。
   江江 12-07 解說：「按了一下之後，小助理會出來做說明」「我都要米卡」「不用中間走來走去，直接到定點，然後手去指那個功能，然後嘴巴動」
   「不要忽大忽小」「不要擋到你自己正在講的這個功能」「功能在畫面的最左下角，米卡就要站在它右上方，然後往左下指」
   「整個動畫播放的節奏都要符合講解的節奏」「預設是點了就自動播放…底下有暫停播放、上一步下一步」。
   → 固定大小、每步瞬間跳到不擋目標的定點，往目標方向指；開解說時每步等講完才走下一步；上一步、暫停、下一步。
   江江 12-07 再改：「咪卡圖好醜」「算了 換朵拉」→ 用課程影片同一套朵拉「說話前方指引」動作（手往左指、嘴巴在講），往右指用鏡像；朵拉站目標左右兩側，手的高度對齊目標。
   「自動會跳出來 重複播放」「預設重複播放」→ 解說預設開著，播完重播。
   「播放列…放到手機上」「手下面切一點沒關係」→ 播放列放手機正上方，手的圖片底下裁掉一截。 */
(() => {
  const root = document.getElementById('flow');
  if (!root) return;
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let paused = false, vis = false, stepping = false, stepReq = false;
  new IntersectionObserver(es => { vis = es[0].isIntersecting; }, { threshold: .2 }).observe(root);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  let gen = 0;
  const running = () => (!paused || stepping) && vis && !document.hidden;
  const wait = async (ms, g) => { if (RM) ms = Math.min(ms, 150); let t = 0; while (t < ms) { if (g !== gen) throw 0; await sleep(50); if (running()) t += 50; } };
  const chat = $('.lyh-chat'), rows = $('.lyh-rows'), wall = $('.lyh-wall'), wc = $('.lyh-wc'), live = $('.lyh-live');
  const sums = $$('.lyh-sum b'), groupName = $('.lyh-lhead b'), dashTitle = $('.lyh-top h4'), uses = $('.lyh-uses');
  const A = 'img/flow/';
  const SEA = [A + 'sea-01.jpg', A + 'sea-02.jpg', A + 'sea-03.jpg', A + 'sea-04.jpg'], YOUTH = [A + 'youth-01.jpg', A + 'youth-02.jpg', A + 'youth-03.jpg'];
  const TINT = { 晴: '#ffd9a8', 岑: '#cfe6ff' };
  // 每一步：[等多久, 群組訊息, 右邊更新, 咪卡解說]。s＝三個數字（試算表、行事曆、雲端硬碟）；ph 裡 'pdf' 是檔案。
  // 咪卡解說＝[訊息出現後講的, 右邊更新後講的]，每句 [指哪裡, 說什麼]；指哪裡：chat 手機最新訊息、lock 鎖定畫面通知、sum 三個數字、row 最新一列紀錄、wall 雲端硬碟格子
  const SCENES = [
    { label: '工作檔案自動存', uses: '01 LINE 基礎串接＋04 雲端硬碟', group: '工作群組 (12)', title: '工作群組・檔案自動存', steps: [
      [700, { n: '晴', f: '報價單_12月.pdf' }, { s: [1, 0, 1], row: ['10:12', '報價單_12月.pdf（連結寫回試算表）', '雲端'], ph: ['pdf'], tag: '工作群組' },
        [['chat', '你看手機這裡，晴在工作群組傳了一份報價單。大家照常聊天就好。'], ['wall', '這邊馬上存進你自己的雲端硬碟，每個群組有自己的資料夾。']]],
      [1800, { n: '岑', f: '會議資料_週六.pdf' }, { s: [2, 0, 2], row: ['10:30', '會議資料_週六.pdf（連結寫回試算表）', '雲端'], ph: ['pdf'], tag: '工作群組' },
        [['chat', '岑也傳了一份 PDF。'], ['row', '一樣自動存好，檔案連結寫回試算表這一列。']]],
      [1800, { n: '晴', t: '週六開會的資料都傳在群組了' }, { s: [3, 0, 2], row: ['10:31', '晴：開會資料都傳了', '試算表'] },
        [['chat', '一般聊天的訊息也會收。'], ['sum', '誰、幾點、說了什麼，都記進試算表。AI 不在群組講話，只在背後整理。']]],
      [1800, null, { s: [3, 0, 2], row: ['要找時', '問你的 AI，從試算表找到檔案連結', '找檔案'] },
        [null, ['row', '要找檔案的時候，問你自己的 AI，它從試算表找到連結給你。']]],
    ] },
    { label: '提醒和改期', uses: '01 LINE 基礎串接＋02（Gemini 版）或 03（ChatGPT 版）AI 小秘書', group: '活動籌備群 (10)', title: '活動籌備群・小秘書', steps: [
      [700, { self: 1, t: '週六 9 點活動中心開會，阿岑帶投影機' }, { s: [1, 0, 0], row: ['10:20', '我：週六 9 點開會', '試算表'] },
        [['chat', '你在群組約了週六 9 點開會。'], ['row', '這句話先存進試算表。']]],
      [1800, null, { s: [1, 1, 0], row: ['17:00', '建進行事曆「AI 待確認：週六 09:00 開會」', '行事曆'] },
        [null, ['row', '下午 5 點，你的 AI 讀到這個約，先放進行事曆，標「AI 待確認」，等你確認。']]],
      [1800, { n: '岑', t: '週六我不行，改週日 10 點可以嗎？' }, { s: [2, 1, 0], row: ['11:02', '岑：想改週日 10 點', '試算表'] },
        [['chat', '隔天，岑說想改到週日。'], ['row', '這句也記下來。']]],
      [1800, null, { s: [2, 1, 0], row: ['隔天 07:00', '早報：有人要改期，先查撞期，提醒你跟對方確認', '早晚報'], lock: ['07:00', '週日', 'ChatGPT', '早報：阿岑想把週六 9 點開會改到週日 10 點。查過行事曆，週日 10 點沒撞，記得回覆阿岑。'] },
        [null, ['lock', '早上 7 點，AI 先查撞期再提醒你。ChatGPT 版會直接跳通知，手機關著也會跳；Gemini 版到「已排定」看報告。']]],
    ] },
    { label: '報帳和發票', uses: '這堂課還在錄製', dev: 1, group: '社團幹部群 (9)', title: '社團幹部群・報帳整理', steps: [
      [700, { n: '晴', t: '昨天計程車 280，收據我晚點補' }, { s: [1, 0, 0], row: ['18:05', '晴：計程車 280 元', '試算表'] },
        [['chat', '晴打字報帳：計程車 280 元。'], ['row', '金額記進試算表。']]],
      [1800, { n: '岑', f: '發票_文具.jpg' }, { s: [2, 0, 1], row: ['18:20', '辨識發票：文具 1,250 元', '試算表'], ph: ['inv'], tag: '幹部群發票' },
        [['chat', '岑直接傳發票照片。'], ['row', 'AI 辨識出品項和金額，發票也存進雲端硬碟。']]],
      [1800, null, { s: [2, 0, 2], row: ['月底', '合計 1,530 元，做成一張報帳圖', '報帳圖'], ph: ['sum'], tag: '12 月報帳' },
        [null, ['wall', '月底加總，做成一張報帳圖。這堂課還在錄製。']]],
    ] },
    { label: '團體活動照片', uses: '01 LINE 基礎串接＋04 雲端硬碟', group: '公司旅遊群 (20)', title: '公司旅遊群・照片自動存', steps: [
      [700, { n: '晴', p: SEA }, { s: [1, 0, 4], row: ['10:12', '晴傳 4 張照片', '雲端'], ph: SEA, tag: '公司旅遊群' },
        [['chat', '公司旅遊，大家把照片丟進群組。'], ['wall', '照片自動存進雲端硬碟，過一陣子也打得開。']]],
      [2000, { n: '岑', p: YOUTH }, { s: [2, 0, 7], row: ['13:30', '岑傳 3 張照片', '雲端'], ph: YOUTH, tag: '公司旅遊群' },
        [['chat', '岑也傳了 3 張。'], ['wall', '全部放在同一個群組資料夾，不用一張一張存。']]],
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
    const av = m.self ? '' : '<span class="lyh-av" style="background:' + TINT[m.n] + '">' + m.n + '</span>';
    d.innerHTML = av + body;
    chat.appendChild(d);
    while (chat.children.length > 6) chat.firstChild.remove();
  }
  function tween(el, to, fast) {
    const from = +el.textContent;
    if (from === to) return;
    if (fast || RM) { el.textContent = to; return; }
    el.parentNode.classList.add('lyh-hit');
    setTimeout(() => el.parentNode.classList.remove('lyh-hit'), 900);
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
  function tile(f, tag) {
    const fig = document.createElement('figure');
    fig.innerHTML = (f === 'pdf' ? '<div class="lyh-doc">PDF</div>' : f === 'inv' ? '<div class="lyh-doc">發票</div>' : f === 'sum' ? '<div class="lyh-doc">報帳<br>1,530</div>' : '<img src="' + f + '" alt="">') + '<figcaption>' + tag + '</figcaption>';
    wall.appendChild(fig);
    while (wall.children.length > 7) wall.firstChild.remove();
    wn++; wc.textContent = wn + ' 個';
  }
  async function addPhotos(list, tag, g) { for (const f of list) { tile(f, tag); await wait(170, g); } }
  const lock = $('.lyh-lock');
  function showLock(l) {
    lock.querySelector('.lk-t').textContent = l[0]; lock.querySelector('.lk-d').textContent = l[1];
    lock.querySelector('.lk-a').textContent = l[2]; lock.querySelector('.lk-b').textContent = l[3];
    lock.classList.add('on');
  }

  /* ── 朵拉：固定大小，瞬間跳到目標左右兩側的定點，手對齊目標指過去、嘴巴動 ── */
  const M = 'img/dora/';
  const VOICE = /*VOICE*/{"你看手機這裡，晴在工作群組傳了一份報價單。大家照常聊天就好。": "01.mp3", "這邊馬上存進你自己的雲端硬碟，每個群組有自己的資料夾。": "02.mp3", "岑也傳了一份 PDF。": "03.mp3", "一樣自動存好，檔案連結寫回試算表這一列。": "04.mp3", "一般聊天的訊息也會收。": "05.mp3", "誰、幾點、說了什麼，都記進試算表。AI 不在群組講話，只在背後整理。": "06.mp3", "要找檔案的時候，問你自己的 AI，它從試算表找到連結給你。": "07.mp3", "你在群組約了週六 9 點開會。": "08.mp3", "這句話先存進試算表。": "09.mp3", "下午 5 點，你的 AI 讀到這個約，先放進行事曆，標「AI 待確認」，等你確認。": "10.mp3", "隔天，岑說想改到週日。": "11.mp3", "這句也記下來。": "12.mp3", "早上 7 點，AI 先查撞期再提醒你。ChatGPT 版會直接跳通知，手機關著也會跳；Gemini 版到「已排定」看報告。": "13.mp3", "晴打字報帳：計程車 280 元。": "14.mp3", "金額記進試算表。": "15.mp3", "岑直接傳發票照片。": "16.mp3", "AI 辨識出品項和金額，發票也存進雲端硬碟。": "17.mp3", "月底加總，做成一張報帳圖。這堂課還在錄製。": "18.mp3", "公司旅遊，大家把照片丟進群組。": "19.mp3", "照片自動存進雲端硬碟，過一陣子也打得開。": "20.mp3", "岑也傳了 3 張。": "21.mp3", "全部放在同一個群組資料夾，不用一張一張存。": "22.mp3"}/*END*/;
  const mika = document.createElement('div'); mika.className = 'lyh-mika'; mika.hidden = true;
  mika.innerHTML = '<img alt="" width="100" height="170"><div class="lyh-say" role="status" aria-live="polite"><b>朵拉</b><span></span></div>';
  root.appendChild(mika);
  const mImg = mika.querySelector('img'), say = mika.querySelector('.lyh-say'), sayT = say.querySelector('span');
  ['talk', 'hold'].forEach(n => { const i = new Image(); i.src = M + n + '.webp'; });
  let guide = true, voice = false, talking = false, sp = null;
  const TTS = window.speechSynthesis || null;
  let zhVoice = null;
  function pickVoice() { if (!TTS) return; const vs = TTS.getVoices(); zhVoice = vs.find(v => /zh[-_]TW/i.test(v.lang)) || vs.find(v => /^zh/i.test(v.lang)) || null; }
  if (TTS) { pickVoice(); TTS.onvoiceschanged = pickVoice; }
  // 2026-12-13 江江：「朵拉声音要换…用 Lite 去换正常的朵拉的声音」→ 每句先播預錄的朵拉聲（Gemini Lite），沒有預錄檔的句子才退回瀏覽器語音。
  // VOICE 由 _agent/tmp/2026-12-13 線上課朵拉配音 的 script.json 順序產生，改了解說文字要重錄那一句。
  let au = null;
  function hush() { if (TTS) TTS.cancel(); if (au) { au.pause(); au = null; } }
  function speak(text) {
    const st = { on: false };
    hush();
    const f = VOICE[text];
    if (f) {
      const a = new Audio('voice/' + f); au = a; st.a = a;
      a.onended = a.onerror = () => { st.on = false; };
      st.on = true; a.play().catch(() => { st.on = false; });
      return st;
    }
    if (!TTS) return st;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'zh-TW'; if (zhVoice) u.voice = zhVoice; u.rate = 1.1;
    u.onend = u.onerror = () => { st.on = false; };
    st.on = true; TTS.speak(u); return st;
  }
  function setTalk(on) { const s = M + (on ? 'talk' : 'hold') + '.webp'; if (!mImg.src.endsWith(s)) mImg.src = s; }
  const TGT = {
    chat: () => chat.lastElementChild || $('.lyh-scr'), lock: () => lock.querySelector('.lk-n'),
    sum: () => $('.lyh-sum'), row: () => rows.lastElementChild || rows, wall: () => wall.lastElementChild || wall,
  };
  const MW = 100, MH = 170, GAP = 4, HY = 72; // HY＝手指尖離朵拉頂端的高度（原圖往左指）
  function rel(el) { const a = el.getBoundingClientRect(), b = root.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; }
  const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  function place(key) {
    const el = TGT[key] && TGT[key](); if (!el) return;
    const t = rel(el), W = root.clientWidth, H = root.clientHeight;
    const cx = t.x + t.w / 2, cy = t.y + t.h / 2;
    // 候選定點：目標右邊（往左指）、左邊（鏡像往右指），手的高度對齊目標中間；都放不下就站目標下方
    const yy = Math.max(2, Math.min(H - MH - 2, cy - HY));
    const C = [[t.x + t.w + GAP, yy, 0], [t.x - MW - GAP, yy, 1]];
    let best = null, flip = 0;
    for (const [x, y, fl] of C) {
      const r = { x, y, w: MW, h: MH };
      if (x < 2 || x + MW > W - 2 || hit(r, t)) continue;
      best = r; flip = fl; break;
    }
    if (!best) { best = { x: Math.max(2, Math.min(W - MW - 2, t.x + t.w - MW)), y: Math.max(2, Math.min(H - MH - 2, t.y + t.h + GAP)), w: MW, h: MH }; flip = 0; }
    mika.style.left = best.x + 'px'; mika.style.top = best.y + 'px';
    mImg.style.transform = flip ? 'scaleX(-1)' : '';
    // 對話框：朵拉的上、下、左、右挑一個在框內、不壓到正在講的目標的位置
    const sw = Math.min(250, W - 8);
    say.style.width = sw + 'px'; say.style.top = '0px'; say.style.left = '0px';
    const sh = say.offsetHeight || 70;
    const cx2 = Math.max(4 - best.x, Math.min(W - 4 - sw - best.x, MW / 2 - sw / 2));
    const cy2 = Math.max(4 - best.y, Math.min(H - 4 - sh - best.y, 10));
    const S = [[cx2, -sh - 8], [cx2, MH + 8], [-sw - 8, cy2], [MW + 8, cy2]];
    const inside = ([x, y]) => best.x + x >= 2 && best.y + y >= 2 && best.x + x + sw <= W - 2 && best.y + y + sh <= H - 2;
    const pick = S.find(p => inside(p) && !hit({ x: best.x + p[0], y: best.y + p[1], w: sw, h: sh }, t)) || S.find(inside) || S[0];
    say.style.left = pick[0] + 'px'; say.style.top = pick[1] + 'px';
    mika.classList.remove('lyh-jump'); void mika.offsetWidth; mika.classList.add('lyh-jump');
  }
  async function talk(line, g) {
    if (!guide || !line) return;
    mika.hidden = false;
    sayT.textContent = line[1];
    place(line[0]);
    const dur = Math.max(2200, Math.min(7500, line[1].length * 190));
    let t = 0; talking = true; sp = voice && running() ? speak(line[1]) : null;
    while (t < dur || (sp && sp.on && t < 20000)) {
      if (g !== gen) { talking = false; hush(); throw 0; }
      await sleep(160); const on = running(); setTalk(on); if (on) t += 160;
      if (sp && sp.a) { if (!on && !sp.a.paused) sp.a.pause(); else if (on && sp.a.paused && sp.on) sp.a.play().catch(() => { sp.on = false; }); }
      else if (sp && TTS) { if (!on && TTS.speaking && !TTS.paused) TTS.pause(); else if (on && TTS.paused) TTS.resume(); }
    }
    setTalk(false); talking = false; sp = null;
    await wait(450, g);
  }

  const tabs = $('.lyh-tabs');
  let cur = 0, picked = false, idx = 0, playing = false;
  function reset(sc) {
    chat.innerHTML = ''; wall.innerHTML = ''; wn = 0; wc.textContent = '0 個'; lock.classList.remove('on');
    rows.innerHTML = '<p class="lyh-empty">還沒有新的紀錄</p>';
    sums.forEach(b => { b.textContent = '0'; });
    groupName.textContent = sc.group; dashTitle.textContent = sc.title;
    uses.innerHTML = sc.dev ? '<b>' + sc.uses + '</b>，做好會放進「之後會有的課」。' : '這個情境要學：<b>' + sc.uses + '</b>　<a href="#cards">看這幾堂課</a>';
    $$('.lyh-tabs button').forEach((b, i) => b.setAttribute('aria-pressed', SCENES[i] === sc ? 'true' : 'false'));
    root.classList.remove('lyh-fade');
  }
  SCENES.forEach((sc, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = sc.label;
    b.onclick = () => { picked = true; cur = i; start(0); };
    tabs.appendChild(b);
  });
  // 跳到某一步：前面的步驟直接擺好，不播動畫
  function rebuild(n) {
    const sc = SCENES[cur]; reset(sc);
    sc.steps.slice(0, n).forEach(([, m, set]) => {
      if (m) bubble(m);
      if (!set) return;
      set.s.forEach((v, i) => tween(sums[i], v, true)); addRow(set.row);
      if (set.ph) set.ph.forEach(f => tile(f, set.tag));
    });
  }
  async function playStep(k, g) {
    const [d, m, set, gl] = SCENES[cur].steps[k];
    lock.classList.remove('on');
    await wait(guide ? 350 : d, g);
    if (m) { bubble(m); if (gl) await talk(gl[0], g); }
    if (!set) return;
    live.classList.add('lyh-sync');
    await wait(350, g);
    set.s.forEach((v, i) => tween(sums[i], v));
    addRow(set.row);
    if (set.ph) await addPhotos(set.ph, set.tag, g);
    setTimeout(() => live.classList.remove('lyh-sync'), 500);
    if (set.lock) { await wait(500, g); showLock(set.lock); await wait(guide ? 700 : 2600, g); }
    if (gl) await talk(gl[1], g);
  }
  async function start(k) {
    const g = ++gen;
    playing = false; stepping = false;
    idx = Math.max(0, k); rebuild(idx);
    if (paused) stepReq = true;
    try {
      for (;;) {
        const n = SCENES[cur].steps.length;
        if (idx >= n) {
          while (paused) { if (g !== gen) throw 0; await sleep(100); }
          await wait(guide ? 1800 : 3200, g);
          root.classList.add('lyh-fade');
          await wait(600, g);
          if (!picked) cur = (cur + 1) % SCENES.length;
          idx = 0; rebuild(0); continue;
        }
        while (paused && !stepReq) { if (g !== gen) throw 0; await sleep(100); }
        stepping = paused; stepReq = false; playing = true;
        await playStep(idx, g);
        playing = false; stepping = false; idx++;
      }
    } catch (e) { /* 換情境或跳步時舊的那輪停掉 */ }
  }

  /* ── 手機上方一排：上一步、暫停／播放、下一步；情境列右邊開關朵拉解說 ── */
  const bar = document.createElement('div'); bar.className = 'lyh-ctl';
  bar.innerHTML = '<button type="button" data-k="prev">上一步</button><button type="button" data-k="play">暫停</button><button type="button" data-k="next">下一步</button><span class="lyh-pos"></span>';
  const hand = $('.lyh-hand'), col = document.createElement('div'); col.className = 'lyh-phonecol';
  hand.before(col); col.appendChild(bar); col.appendChild(hand);
  const playBtn = bar.querySelector('[data-k="play"]'), pos = bar.querySelector('.lyh-pos');
  const oldPause = $('.lyh-pause'); if (oldPause) oldPause.remove();
  function setPaused(p) { paused = p; playBtn.textContent = p ? '播放' : '暫停'; }
  playBtn.onclick = () => setPaused(!paused);
  const shown = () => playing ? idx : idx - 1;
  bar.querySelector('[data-k="next"]').onclick = () => { const s = shown(); setPaused(true); start(Math.min(s + 1, SCENES[cur].steps.length - 1)); };
  bar.querySelector('[data-k="prev"]').onclick = () => { const s = shown(); setPaused(true); start(Math.max(s - 1, 0)); };
  setInterval(() => { const n = SCENES[cur].steps.length; pos.textContent = '第 ' + Math.min(n, Math.max(1, shown() + 1)) + '／' + n + ' 步'; }, 250);

  const gBtn = document.createElement('button'); gBtn.type = 'button'; gBtn.className = 'lyh-guide-btn'; gBtn.setAttribute('aria-pressed', 'false');
  gBtn.setAttribute('aria-pressed', 'true');
  gBtn.innerHTML = '<img src="' + M + 'face.webp" alt="" width="28" height="28"><span>朵拉解說中（關掉）</span>';
  $('.lyh-pick').appendChild(gBtn);
  gBtn.onclick = () => {
    guide = !guide;
    gBtn.querySelector('span').textContent = guide ? '朵拉解說中（關掉）' : '請朵拉解說';
    gBtn.setAttribute('aria-pressed', guide ? 'true' : 'false');
    if (!guide) { mika.hidden = true; hush(); }
    vBtn.hidden = !guide;
    setPaused(false); start(0);
  };
  const vBtn = document.createElement('button'); vBtn.type = 'button'; vBtn.className = 'lyh-voice-btn'; vBtn.setAttribute('aria-pressed', 'false');
  const vIcon = on => '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/>' + (on ? '<path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>' : '<path d="M17 9l5 6M22 9l-5 6"/>') + '</svg>';
  const vSet = () => { vBtn.innerHTML = vIcon(voice) + '<span>' + (voice ? '聲音開著' : '開聲音') + '</span>'; vBtn.setAttribute('aria-pressed', voice ? 'true' : 'false'); };
  vSet(); if (!TTS) vBtn.hidden = true;
  $('.lyh-pick').appendChild(vBtn);
  vBtn.onclick = () => { voice = !voice; vSet(); if (!voice) hush(); else if (talking) sp = speak(sayT.textContent); };
  start(0);
})();
