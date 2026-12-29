#!/usr/bin/env python3
"""免費講座回放：把一份簡報切成「完整版」與「免費前幾頁」兩個單檔 HTML，圖片都包進檔案裡。
用法：lecture-slides-split.py <簡報資料夾> <輸出資料夾> --free 5 --page /members/videos/<slug>/
輸出 slides.html、slides-free.html，只能上傳到 R2 的 members/videos/<slug>/，不准放進這個公開 repo。"""
import argparse, base64, pathlib, re, subprocess, tempfile  # 縮圖用 macOS 內建 sips
a = argparse.ArgumentParser(); a.add_argument('src'); a.add_argument('out'); a.add_argument('--free', type=int, required=True); a.add_argument('--page', required=True); a = a.parse_args()
src, out = pathlib.Path(a.src), pathlib.Path(a.out); out.mkdir(parents=True, exist_ok=True)
html = re.sub(r'<meta property="og:[^>]*>', '', (src / 'index.html').read_text())
html = re.sub(r'<a (?![^>]*target=)(?=[^>]*href="https?:)', '<a target="_blank" rel="noopener" ', html)
# 嵌在講座頁裡左右滑：每頁一個畫面寬，內容太長就在那一頁裡上下捲
SLIDE_CSS = """<style>html{overflow:hidden!important;height:100%;scroll-snap-type:none!important}
body{display:flex;width:100vw;height:100%;margin:0;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scroll-behavior:smooth;scrollbar-width:none}body::-webkit-scrollbar{display:none}
body>section{flex:none;width:100vw!important;height:100%;min-height:0!important;overflow-y:auto;scroll-snap-align:start!important;scroll-snap-stop:always}body>.slide{justify-content:safe center!important}
@media(min-width:821px){html{font-size:min(20px,1.5vw,2.67vh)!important}body>.slide{padding:5vh 6vw 9vh}.slide.cover{padding:0!important}.g5 img{height:16vh}.g2 img{height:20vh}.g{margin-top:1.4rem}}
@media(max-width:820px){html{font-size:15px!important}body>.slide{padding:26px 18px 70px!important}#pg{right:10px;bottom:8px}}</style></head>"""
html = html.replace('</head>', SLIDE_CSS, 1)
OLD = 's.getBoundingClientRect().top<=innerHeight*.4'
if html.count(OLD) != 1: raise SystemExit('簡報的翻頁程式跟預期不同，先改 OLD 這行再跑')
html = html.replace(OLD, 's.getBoundingClientRect().left<=innerWidth*.4')
OLD2 = "addEventListener('scroll',upd,{passive:true})"
if html.count(OLD2) != 1: raise SystemExit('簡報的捲動監聽跟預期不同，先改 OLD2 這行再跑')
html = html.replace(OLD2, "addEventListener('scroll',upd,{passive:true,capture:true})")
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
lock = (f'<section class="slide dark" id="lock"><h2>以下是付費會員內容</h2><p class="lead">後面還有 {total - a.free} 頁，加上課後資料。</p>'
        f'<a class="ribbon" style="background:#F5EDE0;color:#3E2723;text-decoration:none" target="_top" href="{a.page}#videos">看怎麼打開</a></section>')
free = html[:secs[a.free - 1].end()] + lock + html[end:]
for m in secs[a.free:]:
    if m[0] in free: raise SystemExit('免費版混進了付費頁')
(out / 'slides.html').write_text(inline(html)); (out / 'slides-free.html').write_text(inline(free))
print(f'共 {total} 頁，免費 {a.free} 頁', {p.name: p.stat().st_size for p in out.glob('slides*.html')})
