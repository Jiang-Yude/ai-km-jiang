#!/usr/bin/env node
// 會員制度五分鐘說明：把教學網頁的 index.html 轉成官網 /members/guide/ 用的模組
// 用法：node scripts/build-member-guide.mjs <教學頁 index.html>。教學頁內容改了就重跑，不手改產出檔
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const src = process.argv[2];
if (!src) { console.error('要給教學頁 index.html 的路徑'); process.exit(1); }
const die = m => { console.error('❌ ' + m); process.exit(1); };
let html = readFileSync(src, 'utf8');
// 帶 data-site="/members" 的連結：預覽連 artifact，官網直達會員頁第三區
html = html.replace(/<a\b[^>]*\bdata-site="\/members"[^>]*>/g, '<a href="/members/#guide">')
  .replaceAll('href="https://jiangyude.com/members"', 'href="/members/"')
  .replace(/<meta name="claude:search"[^>]*>\n?/, '')
  .replace('<title>', '<meta name="robots" content="noindex, nofollow">\n<title>');
if (!html.includes('href="/members/#guide"')) die('找不到 data-site="/members" 的連結');
if (/claude\.ai|data-site/.test(html)) die('還有連到 claude.ai 或沒換掉的 data-site');
const scripts = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)];
if (scripts.length !== 1 || scripts[0][1].trim()) die('只准一段沒有屬性的 inline script');
if (/\son[a-z]+\s*=\s*["']/i.test(html)) die('有 inline 事件屬性，會被安全標頭擋掉');
const hash = 'sha256-' + createHash('sha256').update(scripts[0][2]).digest('base64');
writeFileSync(new URL('../cloudflare/member-guide.mjs', import.meta.url), `// 由 scripts/build-member-guide.mjs 產生，不要手改；GUIDE_HASH 只放行頁內那一段 script
export const GUIDE_HASH = ${JSON.stringify(hash)};
export const GUIDE_PAGE = ${JSON.stringify(html)};
`);
console.log('✅ cloudflare/member-guide.mjs', hash);
