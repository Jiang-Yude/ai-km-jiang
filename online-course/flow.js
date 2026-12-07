/* 「為什麼從 LINE 開始」流程動畫｜2026-12-06
   江江：「直接看萊卡點 Work 裡面的那一個動畫…照抄過來」「重點不是萊卡，重點是整個動畫跟流程」。
   照 lyca.work 首屏動畫的寫法：左邊手拿手機的 LINE 群一直進訊息，右邊整理頁的數字、紀錄、照片跟著長；
   12-07 江江：照片情境跟大家不夠近，改成報價單 PDF 存檔、之後問得到。
   內容換成這門課四堂課做到的事（01 試算表、02／03 行事曆、04 雲端硬碟），AI 不掛萊卡名字。 */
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
  const wait = async ms => { if (RM) ms = Math.min(ms, 150); let t = 0; while (t < ms) { await sleep(50); if (!paused && vis && !document.hidden) t += 50; } };
  const chat = $('.lyh-chat'), rows = $('.lyh-rows'), wall = $('.lyh-wall'), wc = $('.lyh-wc'), live = $('.lyh-live');
  const sums = $$('.lyh-sum b');
  const A = 'img/flow/';
  const YOUTH = [A + 'youth-01.jpg', A + 'youth-02.jpg', A + 'youth-03.jpg'];
  const TINT = { 晴: '#ffd9a8', 岑: '#cfe6ff' };
  // 每一步：[等多久, 群組訊息, 右邊更新]。s＝三個數字（試算表、行事曆、雲端硬碟）
  const PDF = 'pdf:報價單_12月.pdf';
  const STEPS = [
    [700, { n: '晴', f: '報價單_12月.pdf' }],
    [1100, { ai: 1, t: '已存到雲端硬碟<br>「報價單」資料夾，不會過期。' }, { s: [0, 0, 1], row: ['10:12', '晴：報價單_12月.pdf', '雲端'], ph: [PDF], tag: '報價單' }],
    [1500, { self: 1, t: '下週六 9 點活動中心開會，阿岑帶投影機' }, { s: [1, 0, 1], row: ['10:20', '我：下週六 9 點開會', '試算表'] }],
    [1100, { ai: 1, t: '已排進行事曆：週六 09:00 開會。<br>待辦：阿岑帶投影機。' }, { s: [1, 2, 1], row: ['週六', '09:00 活動中心開會', '行事曆'] }],
    [1500, { n: '岑', p: YOUTH }],
    [1100, { ai: 1, t: '再存 3 張照片，<br>放進「活動」資料夾。' }, { s: [1, 2, 4], row: ['13:30', '活動照片', '雲端 3 張'], ph: YOUTH, tag: '活動' }],
    [1500, { n: '晴', t: '上次那份報價單在哪？' }, { s: [2, 2, 4], row: ['16:05', '晴：報價單在哪？', '試算表'] }],
    [1100, { ai: 1, t: '在雲端硬碟「報價單」資料夾：<br>報價單_12月.pdf' }],
    [1500, { ai: 1, t: '晚安，明天沒有約。<br>還沒完成的待辦：阿岑帶投影機。' }],
  ];
  function bubble(m) {
    const d = document.createElement('div');
    d.className = 'lyh-m' + (m.self ? ' lyh-self' : '');
    const DOC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 2h8l5 5v15H6z"/><path d="M14 2v5h5"/></svg>';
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
  async function addPhotos(list, tag) {
    for (const f of list) {
      const fig = document.createElement('figure');
      fig.innerHTML = (f.startsWith('pdf:') ? '<div class="lyh-doc">PDF</div>' : '<img src="' + f + '" alt="">') + '<figcaption>' + tag + '</figcaption>';
      wall.appendChild(fig);
      while (wall.children.length > 7) wall.firstChild.remove();
      wn++; wc.textContent = wn + ' 個';
      await wait(170);
    }
  }
  function reset() {
    chat.innerHTML = ''; wall.innerHTML = ''; wn = 0; wc.textContent = '0 個';
    rows.innerHTML = '<p class="lyh-empty">還沒有新的紀錄</p>';
    sums.forEach(b => { b.textContent = '0'; });
  }
  (async () => {
    for (;;) {
      reset(); root.classList.remove('lyh-fade');
      for (const [d, m, set] of STEPS) {
        await wait(d);
        bubble(m);
        if (!set) continue;
        live.classList.add('lyh-sync');
        await wait(350);
        set.s.forEach((v, i) => tween(sums[i], v));
        addRow(set.row);
        if (set.ph) await addPhotos(set.ph, set.tag);
        setTimeout(() => live.classList.remove('lyh-sync'), 500);
      }
      await wait(3200);
      root.classList.add('lyh-fade');
      await wait(600);
    }
  })();
})();
