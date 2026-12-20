#!/usr/bin/env node
// 在 articles.html 與 courses.html 各寫一份靜態連結目錄（標記之間，冪等）。
// 為什麼：2026-12-03 4O 檢測發現 articles.html 的文章卡片全靠 articles-render.js 畫，原始碼裡 0 個文章連結。
//         不跑 JavaScript 的爬蟲（多數 AI 搜尋爬蟲）看不到文章，49 頁正式內容頁被判成「沒有其他頁連進來」。
//         目錄放在頁面底部的 <details>，讀者也能用，不是只給機器看的隱藏內容。
// 資料：文章只讀 articles/*/article.json；課程只讀 courses-data.js 的 detail_url（跟 courses-render.js 畫連結用同一欄），
//   排除 registration.status="private" 的邀約場次，且只收 repo 裡真的有的頁面檔。
//   兩頁原本就由 JS 從同一份資料連過去，目錄不會多公開任何頁。
// 用法：node scripts/build-articles-static-index.mjs          寫入
//       node scripts/build-articles-static-index.mjs --check  只檢查是否最新，不是就 exit 1
// merge-publish 重建生成檔時會一起跑；分支上不必手動跑。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CHECK = process.argv.includes("--check");
const PAGE = path.join(root, "articles.html");
const START = "<!-- static-article-index:start（build-articles-static-index.mjs 生成，勿手改） -->";
const END = "<!-- static-article-index:end -->";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const dir = path.join(root, "articles");
const items = [];
for (const slug of fs.readdirSync(dir).sort()) {
  const aj = path.join(dir, slug, "article.json");
  if (!fs.existsSync(aj) || !fs.existsSync(path.join(dir, slug, "index.html"))) continue;
  let m;
  try { m = JSON.parse(fs.readFileSync(aj, "utf8")); } catch { console.error(`✗ articles/${slug}/article.json 解析失敗`); process.exit(2); }
  if (!m.title || !m.date) continue;
  const url = "/" + String(m.url || `articles/${slug}/`).replace(/^https:\/\/jiangyude\.com\//, "").replace(/^\/+/, "");
  const paid = fs.existsSync(path.join(root, "functions", "articles", slug, "[[path]].js"));
  items.push({ url, title: m.title, date: m.date, paid });
}
items.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.url.localeCompare(b.url)));

const block = [
  START,
  `    <details class="articles-static-index" style="margin-top:40px;">`,
  `      <summary>全部 ${items.length} 篇文章目錄（新到舊）</summary>`,
  `      <ul style="margin-top:12px;line-height:1.9;">`,
  ...items.map((i) => `        <li><a href="${esc(i.url)}">${esc(i.title)}</a>${i.paid ? "（付費會員）" : ""} <time datetime="${esc(i.date)}">${esc(i.date)}</time></li>`),
  `      </ul>`,
  `    </details>`,
  `    ${END}`,
].join("\n");

function writeBlock(PAGE, START, END, block, anchor) {
  const html = fs.readFileSync(PAGE, "utf8");
  let next;
  const s = html.indexOf(START), e = html.indexOf(END);
  if (s >= 0 && e > s) next = html.slice(0, s) + block + html.slice(e + END.length);
  else {
    if (html.split(anchor).length !== 2) { console.error(`✗ ${path.basename(PAGE)} 找不到唯一的插入點，請人工放標記`); process.exit(2); }
    const i = html.indexOf(anchor); next = html.slice(0, i) + `    ${block}\n\n` + html.slice(i);
  }
  return { html, next };
}

const results = [];
results.push({ name: "articles.html 全部文章目錄", n: items.length, PAGE, ...writeBlock(PAGE, START, END, block, '    <div class="cta-box" style="margin-top:48px;">') });

// ─── 課程 ───
const CPAGE = path.join(root, "courses.html");
const CSTART = "<!-- static-course-index:start（build-articles-static-index.mjs 生成，勿手改） -->";
const CEND = "<!-- static-course-index:end -->";
const ctx = { window: {} }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, "courses-data.js"), "utf8"), ctx);
const LOCAL = /^(https:\/\/jiangyude\.com\/|\/)?(courses\/[^?#\s]+)/;
const isPage = (f) => { try { return fs.statSync(f).isFile() && f.endsWith(".html"); } catch { return false; } };
const seen = new Set(), courses = [];
for (const c of ctx.window.COURSES || []) {
  if (c.registration && c.registration.status === "private") continue;
  const m = typeof c.detail_url === "string" && c.detail_url.match(LOCAL);
  if (!m) continue;
  const u = m[2];
  const f = u.endsWith("/") ? path.join(root, u, "index.html") : path.join(root, u);
  if (!isPage(f) || seen.has(u)) continue;
  seen.add(u);
  courses.push({ url: "/" + u, title: c.title || u, date: c.date || "" });
}
courses.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.url.localeCompare(b.url)));
const cblock = [
  CSTART,
  `    <details class="courses-static-index" style="margin-top:32px;">`,
  `      <summary>課程與講座頁面目錄（${courses.length} 頁，新到舊）</summary>`,
  `      <ul style="margin-top:12px;line-height:1.9;">`,
  ...courses.map((i) => `        <li><a href="${esc(i.url)}">${esc(i.title)}</a>${i.date ? ` <time datetime="${esc(i.date)}">${esc(i.date)}</time>` : ""}</li>`),
  `      </ul>`,
  `    </details>`,
  `    ${CEND}`,
].join("\n");
results.push({ name: "courses.html 課程頁面目錄", n: courses.length, PAGE: CPAGE, ...writeBlock(CPAGE, CSTART, CEND, cblock, "    <!-- 講師經歷：唯一正本") });

let stale = 0;
for (const r of results) {
  if (r.next === r.html) { console.log(`✓ ${r.name} 是最新的（${r.n}）。`); continue; }
  if (CHECK) { stale++; console.log(`✗ ${r.name} 不是最新，跑 node scripts/build-articles-static-index.mjs`); continue; }
  fs.writeFileSync(r.PAGE, r.next); console.log(`已更新：${r.name}（${r.n}）。`);
}
process.exit(stale ? 1 : 0);
