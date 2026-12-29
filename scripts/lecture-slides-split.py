#!/usr/bin/env python3
"""免費講座回放：把一份簡報切成「完整版」與「免費前幾頁」兩個單檔 HTML，圖片都包進檔案裡。
用法：lecture-slides-split.py <簡報資料夾> <輸出資料夾> --free 5 --page /members/videos/<slug>/
輸出 slides.html、slides-free.html，只能上傳到 R2 的 members/videos/<slug>/，不准放進這個公開 repo。"""
import argparse, base64, pathlib, re, subprocess, tempfile  # 縮圖用 macOS 內建 sips
a = argparse.ArgumentParser(); a.add_argument('src'); a.add_argument('out'); a.add_argument('--free', type=int, required=True); a.add_argument('--page', required=True); a = a.parse_args()
src, out = pathlib.Path(a.src), pathlib.Path(a.out); out.mkdir(parents=True, exist_ok=True)
html = re.sub(r'<meta property="og:[^>]*>', '', (src / 'index.html').read_text())
html = re.sub(r'<a (?![^>]*target=)(?=[^>]*href="https?:)', '<a target="_blank" rel="noopener" ', html)
# 直接在講座頁底下往下展開（江江 2026-12-29：「應該是要往下展開」「我要下滑」）：外框高度＝整份內容高，由下面的程式回報給頁面
# 外框很高，原本的 vh 會算錯，全部換成固定比例：每頁跟螢幕一樣高，由頁面告訴簡報；還沒收到前先用 16:9
html = re.sub(r'(?<![\w.])(\d*\.?\d+)d?vh\b', r'calc(var(--vh)*\1)', html)
SLIDE_CSS = """<style>:root{--vh:.5625vw}html{overflow:hidden!important;scroll-snap-type:none!important;font-size:min(20px,1.5vw)!important}body{counter-reset:pg}#pg{display:none!important}
body>.slide{position:relative;counter-increment:pg;border-bottom:1px solid rgba(62,39,35,.18)}body>.slide:not(#lock)::after{content:counter(pg) " / TOTAL";position:absolute;right:16px;bottom:10px;font-size:14px;opacity:.7}
#big,#lb{position:absolute!important;inset:auto!important;left:0!important;top:var(--dy,0px)!important}
@media(min-width:821px){body>.slide{padding:calc(var(--vh)*5) 6vw calc(var(--vh)*7)}.slide.cover{padding:0!important}.g5 img{height:calc(var(--vh)*16)}.g2 img{height:calc(var(--vh)*20)}.g{margin-top:1.4rem}}
@media(max-width:820px){:root{--vh:6px}html{font-size:15px!important}body>.slide{padding:32px 18px 44px!important}}</style></head>"""
FRAME_JS = """<script>{const s=HTMLDialogElement.prototype.showModal;let y=0;addEventListener('pointerdown',e=>y=e.pageY,true);addEventListener('click',e=>{if(e.pageY)y=e.pageY},true);
HTMLDialogElement.prototype.showModal=function(){const H=document.body.scrollHeight,h=parseFloat(getComputedStyle(this).height)||600;this.style.setProperty('--dy',Math.max(0,Math.min(H-h,y-h/2))+'px');s.call(this)};
addEventListener('message',e=>{const h=e.data&&e.data.pageHeight;if(e.source===parent&&Number.isFinite(h)&&h>300&&h<3000)document.documentElement.style.setProperty('--vh',h/100+'px');const o=document.getElementById('openNote');if(o&&e.source===parent)o.hidden=e.data.open!==true});
const send=()=>parent.postMessage({deckHeight:Math.ceil(document.body.getBoundingClientRect().height)},'*');addEventListener('DOMContentLoaded',()=>new ResizeObserver(send).observe(document.body));addEventListener('load',send)}</script>"""
def inline(h):
    def one(m):
        f, png = src / m[1], m[1].lower().endswith('.png')
        with tempfile.TemporaryDirectory() as t:
            o = pathlib.Path(t) / f.name
            subprocess.run(['sips', '-Z', '640' if png else '1600', str(f), '--out', str(o)], check=True, capture_output=True)
            b = min(o.read_bytes(), f.read_bytes(), key=len)
        return f'src="data:image/{"png" if png else "jpeg"};base64,' + base64.b64encode(b).decode() + '"'
    h = re.sub(r'src="([\w.-]+\.(?:png|jpg|jpeg))"', one, h)
    left = re.findall(r'(?:src|poster)="(?!data:|https?:)[^"]+"', h)
    if left: raise SystemExit(f'還有沒包進來的素材：{left}')
    return h
secs = list(re.finditer(r'<section class="slide\b.*?</section>', html, re.S)); total = len(secs)
if not 0 < a.free < total: raise SystemExit(f'--free 要在 1 到 {total - 1} 之間')
end = max(m.end() for m in re.finditer(r'</section>', html))
lock = (f'<section class="slide dark" id="lock"><h2>以下是付費會員內容</h2><p class="lead">後面還有 {total - a.free} 頁，加上課後資料。</p><p class="lead" id="openNote" hidden>現在限時開放，不用付費，<br>用 Google 登入就能看。</p>'
        f'<a class="ribbon" style="background:#F5EDE0;color:#3E2723;text-decoration:none" target="_top" href="{a.page}#videos">看怎麼打開</a></section>')
html = html.replace('</head>', SLIDE_CSS.replace('TOTAL', str(total)) + FRAME_JS, 1).replace('</style></head>' + FRAME_JS, '</style>' + FRAME_JS + '</head>', 1)
secs = list(re.finditer(r'<section class="slide\b.*?</section>', html, re.S)); end = max(m.end() for m in re.finditer(r'</section>', html))
free = html[:secs[a.free - 1].end()] + lock + html[end:]
for m in secs[a.free:]:
    if m[0] in free: raise SystemExit('免費版混進了付費頁')
(out / 'slides.html').write_text(inline(html)); (out / 'slides-free.html').write_text(inline(free))
print(f'共 {total} 頁，免費 {a.free} 頁', {p.name: p.stat().st_size for p in out.glob('slides*.html')})
