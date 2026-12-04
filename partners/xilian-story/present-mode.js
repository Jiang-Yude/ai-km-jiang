/* present-mode.js：投影模式元件（webpage-builder Mode 30）
   規格正本：_agent/skills/webpage-builder/references/30-mode-present-mode.md
   首例：~/Developer/my-proposals/xilian-plan-tath94/index.html（2026-09-26 西蓮淨苑方案頁）

   頁面要做的事：
   1. 引入 present-mode.css 與本檔（本檔放在 </body> 前，或 <script defer>）。
   2. 內容放在同一個外層容器（預設 .wrap；別的容器用 <script src="present-mode.js" data-root="main">）。
      容器的直接子區塊各成一頁；<section> 內用 <div class="sb"></div> 手動再切，續頁自動帶回 .num 與 h2。
   3. 一排卡片要一張一頁：在那個容器加 data-split-slide（可給寬度，例如 data-split-slide="36em"，預設 40em）。
   4. 合約等不上投影的區塊：class="contract" 或加 data-present-skip。
   5. 投影時要藏起來的浮動元件（站內小助理等）：加 data-present-hide，或在元件自己的 CSS 寫 html.presenting 選擇器藏起來。
   6. 頁面字級用 rem 或 em，寬度類尺寸要跟著放大也用 em；寫死 px 的不會放大。
   按鈕：頁面有 .present-btn 或 [data-present-btn] 就用它，沒有就自動在左下角加一顆「投影模式」。 */
(function(){
  var html=document.documentElement;
  var me=document.currentScript;
  var ROOT_SEL=(me&&me.getAttribute('data-root'))||'.wrap';
  var SKIP='header.top,footer,script,style,template,.present-btn,[data-present-btn],#pm-deck,.contract,[data-present-skip]';
  var HEAD='.num,h2';
  var deck, root, slides=[], cur=0, built=false;

  function isSection(el){return el.tagName==='SECTION'||(el.hasAttribute&&el.hasAttribute('data-present-section'))}

  function clone(n){
    var c=n.cloneNode(true);
    if(c.removeAttribute){c.removeAttribute('id');c.querySelectorAll('[id]').forEach(function(x){x.removeAttribute('id')})}
    if(c.querySelectorAll){c.querySelectorAll('.contract,[data-present-skip]').forEach(function(x){x.remove()})}
    return c;
  }

  function addSlide(nodes){
    var s=document.createElement('div');s.className='pm-slide';
    var i=document.createElement('div');i.className='pm-inner';
    nodes.forEach(function(n){i.appendChild(n)});
    s.appendChild(i);deck.appendChild(s);slides.push(s);
  }

  function build(){
    if(built)return; built=true;
    [].forEach.call(root.children,function(b){
      if(b.matches(SKIP))return;
      if(!isSection(b)){addSlide([clone(b)]);return}
      var head=[].filter.call(b.children,function(c){return c.matches(HEAD)});
      var chunk=[], first=true;
      function flush(){
        if(!chunk.length)return;
        var sec=document.createElement('section');
        if(b.className)sec.className=b.className;
        if(!first)head.forEach(function(h){sec.appendChild(clone(h))});
        chunk.forEach(function(c){sec.appendChild(c)});
        addSlide([sec]);chunk=[];first=false;
      }
      [].forEach.call(b.children,function(c){
        if(c.classList.contains('sb')){flush();return}
        if(c.matches('.contract,[data-present-skip]'))return;
        if(c.hasAttribute('data-split-slide')){
          var wd=c.getAttribute('data-split-slide')||'40em';
          [].forEach.call(c.children,function(item){
            var w=c.cloneNode(false);w.removeAttribute('data-split-slide');w.removeAttribute('id');
            w.style.gridTemplateColumns='1fr';w.style.maxWidth=wd;w.style.margin='0 auto';
            w.appendChild(clone(item));chunk.push(w);flush();
          });
          return;
        }
        chunk.push(clone(c));
      });
      flush();
    });
    var bar=document.createElement('div');bar.className='pm-bar';
    bar.innerHTML='<span class="pm-hint">左右鍵或點畫面換頁，Esc 離開</span><button type="button" data-a="prev">上一頁</button><span class="pm-num"></span><button type="button" data-a="next">下一頁</button><button type="button" data-a="exit">離開投影</button>';
    deck.appendChild(bar);
    bar.addEventListener('click',function(e){
      var a=e.target.getAttribute('data-a');e.stopPropagation();
      if(a==='prev')go(cur-1);if(a==='next')go(cur+1);if(a==='exit')stop();
    });
    deck.addEventListener('click',function(e){
      if(e.target.closest('a,button,input,textarea,select,summary'))return;
      go(e.clientX<window.innerWidth/3?cur-1:cur+1);
    });
  }

  /* 每頁找「放得下的最大字級」：上限＝視窗寬 3.4%（至少 24、最多 64px），下限 15px，二分搜尋 14 次 */
  function fit(){
    var s=slides[cur]; if(!s)return;
    var hi=Math.max(24,Math.min(64,window.innerWidth*0.034)), lo=15, best=lo;
    for(var k=0;k<14;k++){
      var mid=(lo+hi)/2; html.style.fontSize=mid+'px';
      if(s.scrollHeight<=s.clientHeight+2){best=mid;lo=mid}else{hi=mid}
    }
    html.style.fontSize=best+'px';
  }

  function go(i){
    if(i<0||i>=slides.length)return;
    slides[cur].classList.remove('on');cur=i;slides[cur].classList.add('on');slides[cur].scrollTop=0;
    fit();
    var n=deck.querySelector('.pm-num');if(n)n.textContent=(cur+1)+' / '+slides.length;
  }

  function start(){
    build();
    if(!slides.length)return;
    html.classList.add('presenting');
    slides.forEach(function(s){s.classList.remove('on')});cur=0;go(0);
    if(document.fullscreenEnabled&&!document.fullscreenElement){try{html.requestFullscreen().catch(function(){})}catch(e){}}
  }

  function stop(){
    html.classList.remove('presenting');html.style.fontSize='';
    if(document.fullscreenElement){document.exitFullscreen().catch(function(){})}
  }

  function init(){
    root=document.querySelector(ROOT_SEL)||document.querySelector('main')||document.body;
    if(root!==document.body)root.classList.add('pm-root');
    deck=document.createElement('div');deck.id='pm-deck';deck.setAttribute('aria-live','polite');
    document.body.appendChild(deck);
    var btns=document.querySelectorAll('.present-btn,[data-present-btn]');
    if(!btns.length){
      var b=document.createElement('button');b.type='button';b.className='present-btn';
      b.title='開會投影用：一頁一段，左右鍵換頁，Esc 離開';b.textContent='投影模式';
      document.body.appendChild(b);btns=[b];
    }
    [].forEach.call(btns,function(b){b.addEventListener('click',start)});
    document.addEventListener('keydown',function(e){
      if(!html.classList.contains('presenting'))return;
      if(['ArrowRight','PageDown',' ','Enter'].indexOf(e.key)>-1){e.preventDefault();go(cur+1)}
      else if(['ArrowLeft','PageUp','Backspace'].indexOf(e.key)>-1){e.preventDefault();go(cur-1)}
      else if(e.key==='Escape'){stop()}
      else if(e.key==='Home'){go(0)}else if(e.key==='End'){go(slides.length-1)}
    });
    document.addEventListener('fullscreenchange',function(){
      if(!document.fullscreenElement&&html.classList.contains('presenting')){html.classList.remove('presenting');html.style.fontSize=''}
      else if(html.classList.contains('presenting')){fit()}
    });
    window.addEventListener('resize',function(){if(html.classList.contains('presenting'))fit()});
    window.PresentMode={start:start,stop:stop,go:go,count:function(){return slides.length},cur:function(){return cur}};
    var mh=location.hash.match(/^#present(?:-(\d+))?$/);
    if(mh){start();if(mh[1])go(parseInt(mh[1],10)-1)}
  }

  if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',init)}else{init()}
})();
