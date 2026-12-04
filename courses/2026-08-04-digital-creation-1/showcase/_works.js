/* 學員作品集：投票 + 瀏覽量 + 留言
   江江 2026-08-25 定的規則：
     - 每人 2 票，用瀏覽器記錄辨識
     - 按下去要先確認，確認後就不能取消
     - 留言不限次數，留暱稱與感想即可

   資料存在 Cloudflare D1，大家看到的是同一份。
   voter 是這台瀏覽器的隨機識別碼，換裝置就是新的一份票，這是刻意的
   （江江：「有人刷就算了，這沒那麼硬」）。主辦方要統計走 /api/export。
*/

const MAX_VOTES = 2;
const API_BASE  = '/api';

/* 這台瀏覽器的識別碼：第一次進來產生，之後一直用同一組 */
function myVoterId(){
  let v = localStorage.getItem('dcs.voter');
  if (!v) {
    v = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2))
          .replace(/[^A-Za-z0-9_-]/g, '');
    localStorage.setItem('dcs.voter', v);
  }
  return v;
}

/* 2026-12-04 併進知識官網：改成封存快照，投票與留言關閉，只讀 snapshot.json */
let _SNAP=null;
async function snap(){ if(!_SNAP){ _SNAP = await (await fetch(SNAP_URL)).json(); } return _SNAP; }
const SNAP_URL = new URL('snapshot.json', (document.currentScript && document.currentScript.src) || location.href).href;
async function api(path, opts){
  const s = await snap();
  if (opts && opts.method && opts.method !== 'GET') return { ok:false, reason:'closed', comments:[] };
  if (path === '/stats') return s.stats;
  if (path.startsWith('/comments?id=')) return s.comments[decodeURIComponent(path.split('=')[1])] || { comments:[] };
  if (path.startsWith('/mine')) return { voted:[] };
  return {};
}

const Backend = {
  async getStats(){
    return api('/stats');
  },
  async vote(id){
    return api('/vote', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ id, voter: myVoterId() })
    });
  },
  async myVotes(){
    return api('/mine?voter=' + encodeURIComponent(myVoterId()));
  },
  async addView(page){
    return api('/view', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ page })
    });
  },
  async getComments(id){
    return api('/comments?id=' + encodeURIComponent(id));
  },
  async addComment(id, nick, text){
    return api('/comments', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ id, nick, text })
    });
  }
};

/* 我投過誰：以伺服器為準（換裝置會重新算，這是刻意的） */
const Mine = {
  _list: null,
  async load(){
    try {
      const r = await Backend.myVotes();
      this._list = Array.isArray(r.voted) ? r.voted : [];
      localStorage.setItem('dcs.myvotes', JSON.stringify(this._list));
    } catch {
      this._list = JSON.parse(localStorage.getItem('dcs.myvotes') || '[]');
    }
    return this._list;
  },
  get(){ return this._list || JSON.parse(localStorage.getItem('dcs.myvotes') || '[]'); },
  has(id){ return this.get().includes(id); },
  left(){ return Math.max(0, MAX_VOTES - this.get().length); },
  add(id){
    const a = this.get();
    if (!a.includes(id)) { a.push(id); this._list = a; localStorage.setItem('dcs.myvotes', JSON.stringify(a)); }
  }
};

/* ---------- 確認視窗 ---------- */
function confirmVote(name){
  return new Promise(resolve => {
    const m = document.createElement('div');
    m.style.cssText = 'position:fixed;inset:0;z-index:200;background:rgba(62,39,35,.55);' +
      'display:flex;align-items:center;justify-content:center;padding:1.4rem;';
    m.innerHTML = `
      <div style="background:#EFEBE9;border-radius:18px;max-width:24rem;width:100%;
                  padding:1.8rem 1.6rem;box-shadow:0 20px 60px rgba(0,0,0,.3);text-align:center;">
        <div style="font-size:1.3rem;font-weight:800;color:#4E342E;line-height:1.5;">
          確定要投給<br>${name} 嗎
        </div>
        <div style="margin-top:.9rem;color:#5D4037;font-size:.95rem;line-height:1.7;">
          投出去就不能收回，<br>請確認之後再按。
        </div>
        <div style="display:flex;gap:.7rem;margin-top:1.6rem;">
          <button data-no  style="flex:1;appearance:none;border:1.5px solid #BCAAA4;background:transparent;
                  color:#4E342E;font-family:inherit;font-size:1rem;font-weight:700;
                  border-radius:999px;padding:.85rem;cursor:pointer;">再想一下</button>
          <button data-yes style="flex:1;appearance:none;border:none;background:#D88C3A;color:#fff;
                  font-family:inherit;font-size:1rem;font-weight:700;
                  border-radius:999px;padding:.85rem;cursor:pointer;">確定投他</button>
        </div>
      </div>`;
    document.body.appendChild(m);
    m.querySelector('[data-yes]').onclick = () => { m.remove(); resolve(true); };
    m.querySelector('[data-no]').onclick  = () => { m.remove(); resolve(false); };
    m.onclick = e => { if (e.target === m) { m.remove(); resolve(false); } };
  });
}

function toast(msg){
  let t = document.querySelector('.toast');
  if(!t){
    t = document.createElement('div');
    t.className = 'toast';
    t.style.cssText = 'position:fixed;left:50%;bottom:6.5rem;transform:translateX(-50%);' +
      'background:#3E2723;color:#F5EDE0;padding:.85rem 1.5rem;border-radius:999px;' +
      'font-size:.95rem;font-weight:700;box-shadow:0 10px 30px rgba(0,0,0,.28);' +
      'z-index:210;opacity:0;transition:opacity .2s;pointer-events:none;max-width:88vw;text-align:center;';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  requestAnimationFrame(()=>{ t.style.opacity = '1'; });
  clearTimeout(t._timer);
  t._timer = setTimeout(()=>{ t.style.opacity = '0'; }, 2400);
}

/* ---------- 畫面 ---------- */
let STATS = { votes:{}, views:{}, talks:{}, closed:false, deadline:'' };

function paint(){
  const left = Mine.left();

  document.querySelectorAll('[data-ticker]').forEach(el=>{
    const dots = Array.from({length:MAX_VOTES},(_,i)=>
      `<span class="dot ${i < MAX_VOTES-left ? 'used':''}"></span>`).join('');
    el.innerHTML = STATS.closed ? `<span>投票已經結束了</span>`
      : left > 0
      ? `<span>你還有 ${left} 票</span><span class="dots">${dots}</span>`
      : `<span>兩票都投完了，謝謝你</span><span class="dots">${dots}</span>`;
    el.classList.toggle('done', left === 0);
  });

  document.querySelectorAll('[data-dock-left]').forEach(el=>{
    el.innerHTML = STATS.closed ? `<b>投票已結束</b>` : left > 0 ? `你還有 <b>${left}</b> 票` : `<b>兩票投完了</b>`;
  });

  document.querySelectorAll('[data-vote]').forEach(btn=>{
    const voted = Mine.has(btn.dataset.vote);
    btn.classList.toggle('on', voted);
    btn.disabled = STATS.closed || voted || left === 0;
    btn.textContent = STATS.closed ? '投票已結束' : voted ? '✓ 已投給他' : (left === 0 ? '票投完了' : '投他一票');
  });

  document.querySelectorAll('[data-votecount]').forEach(el=>{
    el.textContent = STATS.votes[el.dataset.votecount] || 0;
  });
  document.querySelectorAll('[data-viewcount]').forEach(el=>{
    el.textContent = STATS.views[el.dataset.viewcount] || 0;
  });
  document.querySelectorAll('[data-talkcount]').forEach(el=>{
    el.textContent = (STATS.talks || {})[el.dataset.talkcount] || 0;
  });
  paintBoard();

  const rows = document.querySelectorAll('.rank .row');
  if(rows.length){
    const nums = Array.from(rows).map(r => STATS.votes[r.dataset.id] || 0);
    const max = Math.max(1, ...nums);
    rows.forEach((r,i)=>{
      r.querySelector('.fill').style.width = (nums[i]/max*100) + '%';
      r.querySelector('.n').textContent = nums[i] + ' 票';
    });
  }
}

/* ---------- 數據統計表 ---------- */
let BOARD_SORT = 'votes';

/* 刻度取整：把最大值換算成好讀的間距（1、2、5、10、20、50…），刻度數量固定在 4 到 6 格 */
function niceScale(max){
  if(max <= 0) return { top: 1, step: 1 };
  const raw  = max / 5;
  const mag  = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * mag;
  return { top: Math.ceil(max / step) * step, step };
}

function paintAxis(max){
  const box = document.querySelector('.baxis .ticks');
  if(!box) return { top: Math.max(1, max) };
  const { top, step } = niceScale(max);
  let html = '';
  for(let v = 0; v <= top + 1e-9; v += step){
    const pct = v / top * 100;
    html += `<span class="tick" style="left:${pct}%">${Math.round(v)}</span>`;
  }
  box.innerHTML = html;
  // 長條底色畫上對齊刻度的淡格線
  const gap = step / top * 100;
  document.querySelectorAll('.bstack').forEach(el=>{
    el.style.setProperty('--grid',
      `repeating-linear-gradient(90deg, rgba(139,111,92,.16) 0 1px, transparent 1px ${gap}%)`);
  });
  return { top };
}

function paintBoard(){
  const board = document.querySelector('.board');
  if(!board) return;
  const rows = Array.from(board.querySelectorAll('.brow'));
  if(!rows.length) return;

  const KINDS = ['votes','talks','views'];
  const val = (id,k) => (k === 'votes' ? (STATS.votes[id] || 0)
                       : k === 'talks' ? ((STATS.talks || {})[id] || 0)
                       : (STATS.views['works/' + id] || 0));

  let tv = 0, tt = 0, tw = 0;
  rows.forEach(r=>{ tv += val(r.dataset.id,'votes');
                    tt += val(r.dataset.id,'talks');
                    tw += val(r.dataset.id,'views'); });
  const put = (sel,n)=>{ const e = document.querySelector(sel); if(e) e.textContent = n; };
  put('[data-total-votes]', tv); put('[data-total-talks]', tt); put('[data-total-views]', tw);

  const empty = (tv + tt + tw) === 0;
  const show = (sel, on, disp) => {
    const e = document.querySelector(sel);
    if(e) e.style.display = on ? (disp || 'block') : 'none';
  };
  show('.bempty', empty);
  show('.legend', !empty, 'flex');
  board.style.display = empty ? 'none' : 'grid';
  if(empty) return;

  // 基準＝三項加起來最多的那個人，這樣每條軸線的長度可以互相比較
  const sum = id => KINDS.reduce((a,k)=> a + val(id,k), 0);
  const raw = Math.max(1, ...rows.map(r => sum(r.dataset.id)));
  const max = paintAxis(raw).top;   // 用刻度上限當基準，長條才會對齊尺標

  rows.forEach(r=>{
    const id = r.dataset.id;
    KINDS.forEach(k=>{
      const n = val(id,k);
      const seg = r.querySelector('.seg.' + k);
      if(seg){
        seg.style.width = n ? (n / max * 100) + '%' : '0';
        seg.title = ({votes:'投票',talks:'留言',views:'瀏覽'})[k] + ' ' + n;
      }
      const num = r.querySelector('.n.' + k + ' b');
      if(num) num.textContent = n;
      const wrap = r.querySelector('.n.' + k);
      if(wrap) wrap.classList.toggle('off', n === 0);
    });
    r.classList.toggle('zero', sum(id) === 0);
  });

  const wrap = rows[0].parentElement;
  rows.slice().sort((a,b)=>{
    // 一個圖就一種排法：三項加起來多的排前面，同分照原名單順序
    const d = sum(b.dataset.id) - sum(a.dataset.id);
    if(d !== 0) return d;
    const d2 = val(b.dataset.id,'votes') - val(a.dataset.id,'votes');
    return d2 !== 0 ? d2 : a.dataset.order - b.dataset.order;
  }).forEach((r,i)=>{
    wrap.appendChild(r);
    const rk = r.querySelector('.brank');
    if(rk){
      const has = sum(r.dataset.id) > 0;
      rk.textContent = has ? (i + 1) : '';
      rk.className = 'brank' + (has && i < 3 ? ' top top' + (i + 1) : '');
    }
  });

}

function initBoard(){ /* 只有一個圖，沒有切換 */ }

/* ---------- 留言 ---------- */
function when(iso){
  const d = new Date(iso);
  const p = n => String(n).padStart(2,'0');
  return `${d.getMonth()+1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
function esc(s){
  return String(s).replace(/[&<>"']/g, c =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function paintComments(list){
  const box = document.querySelector('.msgs');
  if(!box) return;
  if(!list.length){
    box.innerHTML = '<div class="none">還沒有人留言，第一個留言的就是你</div>';
    return;
  }
  box.innerHTML = list.slice().reverse().map(c =>
    `<div class="msg">
       <div class="top"><span class="nick">${esc(c.nick)}</span><span class="when">${when(c.time)}</span></div>
       <div class="txt">${esc(c.text)}</div>
     </div>`).join('');
}

/* ---------- 啟動 ---------- */
async function boot(){
  try {
    STATS = await Backend.getStats();
  } catch {
    toast('連不上伺服器，數字可能不是最新的');
    STATS = { votes:{}, views:{}, talks:{} };
  }
  await Mine.load();

  const page = document.body.dataset.page;
  if(page){
    try {
      const r = await Backend.addView(page);
      if (typeof r.count === 'number') STATS.views[page] = r.count;
    } catch {}
  }
  initBoard();
  paint();

  document.querySelectorAll('[data-vote]').forEach(btn=>{
    btn.addEventListener('click', async ()=>{
      const id   = btn.dataset.vote;
      const name = btn.dataset.name || '這位學員';
      if(STATS.closed){ toast('投票已經結束了'); return; }
      if(Mine.has(id)){ toast('你已經投過他了'); return; }
      if(Mine.left() === 0){ toast('兩票都投完了'); return; }
      if(!await confirmVote(name)) return;
      btn.disabled = true;
      let r;
      try {
        r = await Backend.vote(id);
      } catch {
        btn.disabled = false;
        toast('連不上伺服器，這票沒有送出，請再試一次');
        return;
      }
      if(!r || r.ok !== true){
        await Mine.load();
        paint();
        if(r && r.reason === 'closed'){ STATS.closed = true; paint(); }
        toast(r && r.reason === 'closed'  ? '投票已經結束了'
            : r && r.reason === 'used_up' ? '兩票都投完了'
            : r && r.reason === 'already' ? '你已經投過他了'
            : '這票沒有送出，請再試一次');
        return;
      }
      Mine.add(id);
      if(typeof r.count === 'number') STATS.votes[id] = r.count;
      paint();
      toast(Mine.left() > 0 ? `投給${name}了，還有 ${Mine.left()} 票` : `投給${name}了，兩票用完`);
    });
  });

  // 留言
  const form = document.querySelector('.talk form');
  if(form){
    const id = form.dataset.id;
    form.style.display = 'none';
    form.insertAdjacentHTML('beforebegin', '<p style="margin:.6rem 0;color:#6D4C41;font-size:.95rem">這頁已封存（2026-12-04），投票與留言都關閉了，下面是當時大家留的話。</p>');
    paintComments((await Backend.getComments(id)).comments || []);
    form.addEventListener('submit', async e=>{
      e.preventDefault();
      const nick = form.nick.value.trim();
      const text = form.text.value.trim();
      if(!nick){ toast('請先留一個暱稱'); form.nick.focus(); return; }
      if(!text){ toast('還沒寫感想喔'); form.text.focus(); return; }
      const r = await Backend.addComment(id, nick, text);
      paintComments(r.comments || []);
      STATS.talks = STATS.talks || {};
      STATS.talks[id] = (r.comments || []).length;
      paint();
      form.text.value = '';
      toast('留言送出了，謝謝你');
    });
  }

  // 手機漢堡選單
  const tg = document.querySelector('.sh-toggle');
  const mu = document.querySelector('.sh-menu');
  if(tg && mu) tg.addEventListener('click', ()=>{
    tg.classList.toggle('open'); mu.classList.toggle('open');
  });
}
document.addEventListener('DOMContentLoaded', boot);

/* ---------- 配樂播放器 ---------- */
function fmtTime(s){
  if(!isFinite(s)) return '0:00';
  const m = Math.floor(s/60), r = Math.floor(s%60);
  return m + ':' + String(r).padStart(2,'0');
}
function initPlayers(){
  document.querySelectorAll('.player').forEach(box=>{
    const src  = box.dataset.src;
    const btn  = box.querySelector('.pbtn');
    const time = box.querySelector('.ptime');
    const vol  = box.querySelector('.pvol input');
    if(!src || !btn) return;

    const audio = new Audio();
    audio.preload = 'metadata';
    audio.src = src;
    audio.volume = vol ? Number(vol.value)/100 : .85;

    btn.addEventListener('click', ()=>{
      if(audio.paused){
        // 同一頁只讓一首在放
        document.querySelectorAll('.player').forEach(o=>{
          if(o !== box && o._audio && !o._audio.paused){
            o._audio.pause();
            o.querySelector('.pbtn').textContent = '▶ 播放';
          }
        });
        audio.play().then(()=>{ btn.textContent = '⏸ 暫停'; })
          .catch(()=>{
            let m = box.querySelector('.pmsg');
            if(!m){ m = document.createElement('span'); m.className='pmsg'; box.appendChild(m); }
            m.textContent = '這個瀏覽器擋住了自動播放，再按一次播放試試。';
          });
      } else {
        audio.pause();
        btn.textContent = '▶ 播放';
      }
    });
    audio.addEventListener('ended', ()=>{ btn.textContent = '▶ 播放'; });
    audio.addEventListener('timeupdate', ()=>{
      if(time) time.textContent = fmtTime(audio.currentTime) +
        (isFinite(audio.duration) ? ' / ' + fmtTime(audio.duration) : '');
    });
    audio.addEventListener('error', ()=>{
      let m = box.querySelector('.pmsg');
      if(!m){ m = document.createElement('span'); m.className='pmsg'; box.appendChild(m); }
      m.textContent = '音檔載入失敗，請確認檔案有跟著上傳。';
    });
    if(vol) vol.addEventListener('input', ()=>{ audio.volume = Number(vol.value)/100; });
    box._audio = audio;
  });
}

/* ---------- 電子書翻頁（有簡報的學員才會用到） ---------- */
function initFlips(){
  document.querySelectorAll('.flip').forEach(box=>{
    const bookEl = box.querySelector('.fbook');
    const solo   = box.querySelector('.fsolo');
    const imgs   = Array.from(solo ? solo.querySelectorAll('img') : []);
    const no     = box.querySelector('.fno');
    const prev   = box.querySelector('.fprev');
    const next   = box.querySelector('.fnext');
    const mode   = box.querySelector('.fmode');
    const total  = imgs.length;
    if(!total) return;

    let cur = 0, flip = null;

    function syncUI(){
      if(no)   no.textContent = (cur + 1) + ' / ' + total;
      if(prev) prev.disabled = cur === 0;
      if(next) next.disabled = cur === total - 1;
      imgs.forEach((im, k)=> im.classList.toggle('on', k === cur));
    }
    function go(n){
      cur = Math.max(0, Math.min(total - 1, n));
      if(flip && !box.classList.contains('solo')){
        try { flip.flip(cur); } catch(e){}
      }
      syncUI();
    }

    // 翻書模式要有 StPageFlip；載不到就只用單張瀏覽，不讓整頁壞掉
    const first = imgs[0];
    function mountBook(){
      if(typeof St === 'undefined' || !St.PageFlip || !bookEl) { box.classList.add('solo'); return; }
      const w = first.naturalWidth  || 1000;
      const h = first.naturalHeight || 1400;
      imgs.forEach((im, k)=>{
        const p = document.createElement('div');
        p.className = 'page';
        const c = im.cloneNode();
        c.className = '';
        p.appendChild(c);
        bookEl.appendChild(p);
      });
      try{
        flip = new St.PageFlip(bookEl, {
          width:w, height:h, size:'stretch',
          minWidth:200, maxWidth:w, minHeight:150, maxHeight:h,
          showCover:false, usePortrait:true, maxShadowOpacity:.5,
          flippingTime:700, mobileScrollSupport:false, autoSize:true,
          drawShadow:true, useMouseEvents:true, swipeDistance:24
        });
        flip.loadFromHTML(bookEl.querySelectorAll('.page'));
        flip.on('flip', e=>{ cur = e.data; syncUI(); });
      }catch(e){
        box.classList.add('solo');
      }
    }
    if(first.complete) mountBook();
    else first.addEventListener('load', mountBook, {once:true});

    if(prev) prev.addEventListener('click', ()=>go(cur - 1));
    if(next) next.addEventListener('click', ()=>go(cur + 1));
    if(mode) mode.addEventListener('click', ()=>{
      const nowSolo = box.classList.toggle('solo');
      mode.textContent = nowSolo ? '改成翻頁瀏覽' : '改成單張瀏覽';
      go(cur);
    });
    box.tabIndex = 0;
    box.addEventListener('keydown', e=>{
      if(e.key === 'ArrowLeft')  go(cur - 1);
      if(e.key === 'ArrowRight') go(cur + 1);
    });
    syncUI();
  });
}

document.addEventListener('DOMContentLoaded', ()=>{ initPlayers(); initFlips(); });
