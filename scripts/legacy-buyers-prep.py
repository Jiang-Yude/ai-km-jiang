#!/usr/bin/env python3
"""舊學員購課紀錄：把傳送門「商品管理 → 交易列表」匯出的 xlsx，整理成匯入用 CSV（2026-12-19）。

江江：「只要他們用那個 email 進來，是不是就可以直接自動登錄好？」「這些他們買過的 email 的名單可以直接列進去」
輸出欄位只有 email,course,date（不含姓名、電話、金額），寫到 --out；--out 必須放在不同步雲端的私密資料夾。
只收「交易狀態」是成功的筆數，略過「購買測試用」。接著用：
  node scripts/member-access.mjs legacy-import --env preview <輸出的 csv> [--dry-run]

用法：python3 -I scripts/legacy-buyers-prep.py <傳送門商品管理-*.xlsx> --out <私密資料夾>/legacy-buyers.csv
"""
import csv, html, os, re, sys, zipfile
from pathlib import Path

# 傳送門專案名 → 會員專區顯示的課名（只放課名，不含個資）
TITLES = {
    'LINE AI 應用課程｜線上工作坊二合一': 'LINE AI 應用課程（線上工作坊二合一）',
    'AI 到底能用到什麼程度｜六堂線上系列課 Google Me': 'AI 到底能用到什麼程度：六堂線上系列課',
    '4/5  桌面版 AI Agent 超新手實作場': '4/5 桌面版 AI Agent 超新手實作場',
    '打造你的 AI 員工（三小時實體）6/21 號（日）': '打造你的 AI 員工（6/21 三小時實體課）',
    '5/24  AI 辦公室 線上課程 ｜ 零基礎 超新手實作場': '5/24 AI 辦公室 零基礎實作場（線上）',
    'AI時代的資料整理與保存課程 0307場': 'AI 時代的資料整理與保存課程（3/7 場）',
    'AI 思維訓練第一階段：從詞語關聯性看提示詞設計': 'AI 思維訓練第一階段：從詞語關聯性看提示詞設計',
    '5/17 AI 辦公室 線下實作 ｜ 零基礎 超新手實作場': '5/17 AI 辦公室 零基礎實作場（線下）',
    'PDF 翻譯轉檔系統': 'PDF 翻譯轉檔系統',
    '打造你的 AI 總管，Agent 實作基礎班': '打造你的 AI 總管：Agent 實作基礎班',
    '第二梯 隱性知識提煉 基礎班｜03/01 日': '隱性知識提煉基礎班（第二梯 3/1）',
    '隱性知識提煉 基礎班｜2026-02-21場': '隱性知識提煉基礎班（2/21 場）',
}
SKIP = {'購買測試用'}
OK_STATUS = {'已入帳'}
# 傳送門匯出會吃掉 / 與 : 等符號，比對時只看字母、數字與中文
norm = lambda s: re.sub(r'[^0-9A-Za-z\u4e00-\u9fff]', '', s)
TITLES_N = {norm(k): v for k, v in TITLES.items()}
SKIP_N = {norm(k) for k in SKIP}
EMAIL_RE = re.compile(r'^[^@\s]+@[^@\s]+\.[^@\s]+$')


def col_index(ref):
    n = 0
    for ch in re.match(r'[A-Z]+', ref).group(0):
        n = n * 26 + ord(ch) - 64
    return n - 1


def read_sheet(z):
    """依儲存格座標（r="E2"）放回正確欄位，空白格不會讓後面的欄位錯位；支援共用字串表"""
    names = z.namelist()
    shared = []
    if 'xl/sharedStrings.xml' in names:
        for si in re.findall(r'<si>(.*?)</si>', z.read('xl/sharedStrings.xml').decode(), re.S):
            shared.append(''.join(re.findall(r'<t[^>]*>(.*?)</t>', si, re.S)))  # 跟其他儲存格一起在下面解碼一次
    rows = []
    for row_xml in re.findall(r'<row[^>]*>(.*?)</row>', z.read('xl/worksheets/sheet1.xml').decode(), re.S):
        row = {}
        for attrs, body in re.findall(r'<c\b([^>]*?)(?:/>|>(.*?)</c>)', row_xml, re.S):
            ref = re.search(r'\br="([A-Z]+)\d+"', attrs)
            if not ref:
                sys.exit('停止：儲存格沒有座標，格式跟預期不同')
            kind = re.search(r'\bt="([^"]+)"', attrs)
            kind = kind.group(1) if kind else ''
            if kind == 'inlineStr':
                val = ''.join(re.findall(r'<t[^>]*>(.*?)</t>', body or '', re.S))
            else:
                v = re.findall(r'<v>(.*?)</v>', body or '')
                val = v[0] if v else ''
                if kind == 's' and val:
                    val = shared[int(val)]
            row[col_index(ref.group(1))] = html.unescape(val).strip()
        rows.append(row)
    return rows


def norm_date(s):
    m = re.match(r'(\d{4})[/-](\d{1,2})[/-](\d{1,2})', s or '')
    return f'{m.group(1)}-{int(m.group(2)):02d}-{int(m.group(3)):02d}' if m else ''


def main():
    args = sys.argv[1:]
    allow_unknown = '--allow-unknown' in args
    args = [a for a in args if a != '--allow-unknown']
    if len(args) != 3 or args[1] != '--out':
        sys.exit('用法：legacy-buyers-prep.py <xlsx> --out <csv> [--allow-unknown]')
    src, out = Path(args[0]), Path(args[2]).expanduser()
    real = str(out.resolve())
    home = str(Path.home())
    if any(x in real for x in ('Mobile Documents', 'CloudStorage', 'Dropbox')) or real.startswith((home + '/Documents/', home + '/Desktop/')):
        sys.exit('停止：--out 在可能同步到雲端的位置（文件、桌面、iCloud、雲端硬碟），請放到不同步的私密資料夾')
    rows = read_sheet(zipfile.ZipFile(src))
    head = {v: k for k, v in rows[0].items()}
    missing = [k for k in ('專案', '交易時間', '交易狀態', 'E-mail') if k not in head]
    if missing:
        sys.exit('停止：表頭少了 ' + '、'.join(missing) + '（要用「商品管理 → 交易列表」那份匯出）')
    seen, kept, skipped, unknown, statuses = set(), [], 0, {}, {}
    for r in rows[1:]:
        g = lambda k: r.get(head[k], '')
        proj, st, email = re.sub(r'\s+', ' ', g('專案')).strip(), g('交易狀態'), g('E-mail').strip().lower()
        statuses[st] = statuses.get(st, 0) + 1
        if norm(proj) in SKIP_N or st not in OK_STATUS or not EMAIL_RE.match(email):
            skipped += 1
            continue
        title = TITLES_N.get(norm(proj))
        if not title:
            unknown[proj] = unknown.get(proj, 0) + 1
            title = proj
        key = (email, title)
        if key in seen:
            continue
        seen.add(key)
        kept.append((email, title, norm_date(g('交易時間'))))
    if unknown and not allow_unknown:
        sys.exit(f'停止：有 {len(unknown)} 個專案沒有對照課名（共 {sum(unknown.values())} 筆），先補 TITLES 再跑；確定照原名就加 --allow-unknown')
    out.parent.mkdir(parents=True, exist_ok=True)
    tmp = out.with_name(out.name + '.tmp')
    if tmp.exists():
        tmp.unlink()  # 舊暫存檔權限可能較寬，先刪掉再用 0600 新建
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f)
        w.writerow(['email', 'course', 'date'])
        w.writerows(sorted(kept, key=lambda x: (x[0], x[2])))
    os.chmod(tmp, 0o600)
    os.replace(tmp, out)
    print(f'交易狀態：{statuses}')
    print(f'寫出 {len(kept)} 筆（{len({k[0] for k in kept})} 個 Email），略過 {skipped} 筆')
    if unknown:
        print(f'照原名的專案：{len(unknown)} 個')


main()
