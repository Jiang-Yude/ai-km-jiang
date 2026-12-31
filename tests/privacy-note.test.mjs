// 登入前的隱私提醒：兩份文字要一致；隱私權頁不能寫跟程式不符的話（2026-12-31）
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PRIVACY_NOTE } from '../cloudflare/member-access.mjs';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('前端與會員頁的提醒文字一致，而且連到隱私說明', () => {
  const js = read('privacy-note.js');
  const note = js.match(/var NOTE = '([^']+)'/)[1], link = js.match(/LINK = '([^']+)'/)[1];
  assert.equal(PRIVACY_NOTE.replace(/<[^>]+>/g, ''), note + link);
  assert.match(PRIVACY_NOTE, /href="\/privacy\/"/);
});
test('每頁都有的小工具會帶入提醒，首頁頁尾有連結', () => {
  assert.match(read('mika-chat-widget.js'), /\/privacy-note\.js/);
  assert.match(read('index.html'), /<a href="\/privacy\/">隱私說明<\/a>/);
});
test('會員頁每一顆登入鈕所在的畫面都有提醒', () => {
  const src = read('cloudflare/member-access.mjs') + read('cloudflare/member-video.mjs');
  assert.ok((src.match(/\$\{PRIVACY_NOTE\}/g) || []).length >= 6);
});
test('隱私權頁照實寫：訊息送去哪、管理員看得到什麼、Email 用途', () => {
  const p = read('privacy/index.html');
  for (const s of ['Trello 和 Slack', '看過、讀完、按讚、收藏了哪些文章', '對會員權限', '查詢或看你的資料', '不登入會怎樣']) assert.ok(p.includes(s), s);
  assert.ok(!p.includes('看不到是誰按的') && !p.includes('@@'));
});
