#!/usr/bin/env python3
"""免費講座回放：把一份簡報切成「完整版」與「免費前幾頁」兩個單檔 HTML，圖片都包進檔案裡。
用法：lecture-slides-split.py <簡報資料夾> <輸出資料夾> --free 5 --page /members/videos/<slug>/
輸出 slides.html、slides-free.html，只能上傳到 R2 的 members/videos/<slug>/，不准放進這個公開 repo。"""
import argparse, base64, pathlib, re, subprocess, tempfile  # 縮圖用 macOS 內建 sips
a = argparse.ArgumentParser(); a.add_argument('src'); a.add_argument('out'); a.add_argument('--free', type=int, required=True); a.add_argument('--page', required=True); a = a.parse_args()
src, out = pathlib.Path(a.src), pathlib.Path(a.out); out.mkdir(parents=True, exist_ok=True)
html = re.sub(r'<meta property="og:[^>]*>', '', (src / 'index.html').read_text())
html = html.replace('<head>', '<head><base target="_blank">', 1)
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
lock = (f'<section class="slide dark" id="lock"><h2>後面還有 {total - a.free} 頁</h2><p class="lead">完整簡報和課後資料，登入會員專區看。</p>'
        f'<a class="ribbon" style="background:#F5EDE0;color:#3E2723" target="_top" href="{a.page}#videos">回影片頁登入</a></section>')
free = html[:secs[a.free - 1].end()] + lock + html[end:]
for m in secs[a.free:]:
    if m[0] in free: raise SystemExit('免費版混進了付費頁')
(out / 'slides.html').write_text(inline(html)); (out / 'slides-free.html').write_text(inline(free))
print(f'共 {total} 頁，免費 {a.free} 頁', {p.name: p.stat().st_size for p in out.glob('slides*.html')})
