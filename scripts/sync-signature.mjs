/* 簽名檔同步（2026-12-27 江江：「我签名档一改的时候，全部的页面都改」）
   正本：signature.json。文字直接寫進頁面，搜尋引擎與 AI 不跑程式也讀得到。
   用法：node scripts/sync-signature.mjs          全站換成正本的文字
         node scripts/sync-signature.mjs --check  只檢查，有頁面沒跟上就 exit 1
   頁面怎麼接：<span data-sign="full">（頭銜，一句話）、data-sign="line"（一句話）、data-sign="role"（頭銜）。
   新文章不用自己寫介紹，文末由 article-cta.js 統一放。
   不動的地方：過去的課程頁是當時紀錄；文章內文裡談到頭銜的句子。 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const ROOT = path.resolve(import.meta.dirname, '..');
const CHECK = process.argv.includes('--check');
const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'signature.json'), 'utf8'));
for (const k of ['標題', '頭銜', '一句話', '介紹', '邀請']) {
  if (typeof S[k] !== 'string' || !S[k].trim()) throw new Error(`signature.json 缺「${k}」`);
  if (/[<>"\\\n]/.test(S[k])) throw new Error(`「${k}」不能有 < > " \\ 或換行`);
}
const full = `${S.頭銜}，${S.一句話}`;
const V = { full, line: S.一句話, role: S.頭銜 };
const esc = (t) => t.replace(/&/g, '&amp;');
const js = (t) => `'${t.replace(/'/g, "\\'")}'`;
let changed = [], spots = 0;
const out = new Map(); // 先全部算好，都沒錯才一次寫入，避免只換一半
function apply(f, fn) {
  const p = path.join(ROOT, f), a = fs.readFileSync(p, 'utf8'), b = fn(a);
  if (a !== b) { changed.push(f); out.set(p, b); }
}
function must(s, re, to, name) {
  const n = (s.match(new RegExp(re.source, 'g')) || []).length;
  if (n !== 1) throw new Error(`${name} 應該剛好有一處，找到 ${n} 處`);
  spots++;
  return s.replace(re, to);
}
const html = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '*.html'], { cwd: ROOT, maxBuffer: 1 << 26 }).toString().split('\0').filter(Boolean);
for (const f of html) {
  if (!fs.existsSync(path.join(ROOT, f))) continue;
  apply(f, (s) => {
    let n = 0;
    const b = s.replace(/(<span data-sign="([^"]*)">)([^<]*)(<\/span>)/g, (m, a, k, t, z) => {
      if (!Object.hasOwn(V, k)) throw new Error(`${f} 有不認得的 data-sign="${k}"`);
      n++; return a + esc(V[k]) + z;
    });
    const want = (s.match(/data-sign\s*=/g) || []).length;
    if (n !== want) throw new Error(`${f} 有 ${want - n} 處 data-sign 寫法不對，只能寫 <span data-sign="full">純文字</span>`);
    spots += n; return b;
  });
}
apply('article-cta.js', (s) => {
  for (const [k, v] of [['INTRO_TITLE', S.標題], ['INTRO', S.介紹], ['INVITE', S.邀請]])
    s = must(s, new RegExp(`var ${k} = '(?:[^'\\\\]|\\\\.)*';`), () => `var ${k} = ${js(v)};`, `article-cta.js 的 ${k}`);
  return s;
});
/* 首頁給搜尋引擎看的資料與 llms.txt：從開頭換到固定的「做企業內訓」為止 */
apply('index.html', (s) => must(s, /("description": ")[^"]*?(。做企業內訓、企業 AI 導入)/, (m, a, z) => a + full + z, '首頁 description'));
apply('llms.txt', (s) => must(s, /(江昱德（江江教練），)[^\n]*?(。做企業內訓、企業 AI 導入)/, (m, a, z) => a + full + z, 'llms.txt 自我介紹'));
if (!CHECK) for (const [p, b] of out) fs.writeFileSync(p, b);
if (CHECK && changed.length) {
  console.log(`❌ 簽名檔有 ${changed.length} 個檔沒跟上正本，請跑 node scripts/sync-signature.mjs\n   ${changed.slice(0, 10).join('\n   ')}`);
  process.exit(1);
}
console.log(`✅ 簽名檔${CHECK ? '一致' : `已同步，改了 ${changed.length} 個檔`}（共 ${spots} 處）`);
