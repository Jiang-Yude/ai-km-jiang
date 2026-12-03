#!/usr/bin/env node
// 文章頁 Article JSON-LD 缺 datePublished／dateModified 時，從 article.json 的 date／updated 補上。
// 只補缺的，不覆蓋頁面上已有的日期：2026-12-03 試跑發現 17 篇頁面日期跟 article.json 對不上，
//   有的頁面日期較新（之後有實質改版），覆蓋會把真的更新日期往回改。對不上的只列出來，不動。
// 為什麼：2026-12-03 4O 檢測發現 129 篇文章的結構化資料沒有日期（文章範本少了這兩欄）。
//         日期只認 article.json，不拿 git 修改日（那會讓全站看起來都剛更新，等於假的新鮮度）。
// 用法：node scripts/sync-article-jsonld-dates.mjs          寫入（冪等，跑幾次結果都一樣）
//       node scripts/sync-article-jsonld-dates.mjs --check  只檢查，有缺日期就 exit 1（跟 article.json 不同只提示）
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CHECK = process.argv.includes("--check");
const SECTIONS = ["articles", "ai-trends"];
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const LD = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;

let changed = 0, ok = 0, problems = 0;
const mismatch = [];
const say = (m) => { problems++; console.error("✗ " + m); };

for (const sec of SECTIONS) {
  const dir = path.join(root, sec);
  if (!fs.existsSync(dir)) continue;
  for (const slug of fs.readdirSync(dir).sort()) {
    const aj = path.join(dir, slug, "article.json");
    const page = path.join(dir, slug, "index.html");
    if (!fs.existsSync(aj) || !fs.existsSync(page)) continue;
    const rel = `${sec}/${slug}`;
    let meta;
    try { meta = JSON.parse(fs.readFileSync(aj, "utf8")); } catch { say(`${rel}：article.json 解析失敗`); continue; }
    const pub = meta.date, mod = meta.updated || meta.date;
    if (!ISO.test(pub || "") || !ISO.test(mod || "")) { say(`${rel}：article.json 的 date／updated 不是 YYYY-MM-DD（${pub}／${mod}）`); continue; }
    if (mod < pub) { say(`${rel}：updated（${mod}）早於 date（${pub}）`); continue; }

    const html = fs.readFileSync(page, "utf8");
    let found = false, pageChanged = false, bad = false;
    const out = html.replace(LD, (whole, body) => {
      let obj;
      try { obj = JSON.parse(body); } catch { return whole; }
      if (!obj || Array.isArray(obj)) return whole;
      if (Array.isArray(obj["@graph"])) {
        const idx = obj["@graph"].findIndex((o) => o && o["@type"] === "Article");
        if (idx < 0) return whole;
        found = true;
        const r = fix(obj["@graph"][idx]);
        if (r === null) return whole;
        obj["@graph"][idx] = r;
        pageChanged = true;
        return `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}</script>`;
      }
      if (obj["@type"] !== "Article") return whole;
      found = true;
      const r = fix(obj);
      if (r === null) return whole;
      pageChanged = true;
      return `<script type="application/ld+json">${JSON.stringify(r).replace(/</g, "\\u003c")}</script>`;
    });
    // 回傳 null＝不改；回傳物件＝補好日期的新物件
    function fix(obj) {
      const hasP = ISO.test(String(obj.datePublished || "").slice(0, 10));
      const hasM = ISO.test(String(obj.dateModified || "").slice(0, 10));
      if (hasP && hasM) {
        if (obj.datePublished !== pub || obj.dateModified !== mod) mismatch.push(`${rel}：頁面 ${obj.datePublished}／${obj.dateModified}，article.json ${pub}／${mod}`);
        if (String(obj.dateModified).slice(0, 10) < String(obj.datePublished).slice(0, 10)) bad = true;
        return null;
      }
      if (CHECK) { bad = true; return null; }
      const P = hasP ? obj.datePublished : pub;
      let M = hasM ? obj.dateModified : mod;
      if (String(M).slice(0, 10) < String(P).slice(0, 10)) M = P;
      // 依好例子的欄位順序：headline、description 後面接兩個日期，其餘照原順序
      const next = {};
      for (const [k, v] of Object.entries(obj)) {
        if (k === "datePublished" || k === "dateModified") continue;
        next[k] = v;
        if (k === "description") { next.datePublished = P; next.dateModified = M; }
      }
      if (!("datePublished" in next)) { next.datePublished = P; next.dateModified = M; }
      return next;
    }
    if (!found) { say(`${rel}：找不到 Article JSON-LD`); continue; }
    if (bad) { say(`${rel}：JSON-LD 缺日期，或 dateModified 早於 datePublished`); continue; }
    if (pageChanged) { fs.writeFileSync(page, out); changed++; } else ok++;
  }
}

if (mismatch.length) console.log(`ℹ ${mismatch.length} 篇頁面已有日期但跟 article.json 不同（不動，人工判斷哪個對）：\n  ` + mismatch.join("\n  "));
if (CHECK) console.log(problems ? `共 ${problems} 篇有問題，跑 node scripts/sync-article-jsonld-dates.mjs 補上。` : `✓ ${ok} 篇文章 JSON-LD 都有發布與更新日期。`);
else console.log(`寫入 ${changed} 篇，原本就一致 ${ok} 篇，問題 ${problems} 篇。`);
process.exit(problems ? 1 : 0);
