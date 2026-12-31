// 頁面最底下的隱私說明：兩份內容要一致；隱私權頁不能寫跟程式不符的話（2026-12-31）
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PRIVACY_FOOT, page } from '../cloudflare/member-access.mjs';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('前端與會員頁的浮動視窗內容、樣式一致，而且連到完整說明', () => {
  const js = read('privacy-note.js');
  const css = js.match(/var CSS = '([^']+)'/)[1], html = js.match(/var HTML = '([^']+)'/)[1];
  assert.ok(PRIVACY_FOOT.includes(css) && PRIVACY_FOOT.includes(html));
  assert.match(html, /href="\/privacy\/"/);
});
test('每頁都有的小工具會帶入提醒，首頁頁尾有連結', () => {
  assert.match(read('mika-chat-widget.js'), /\/privacy-note\.js/);
  assert.match(read('index.html'), /<a href="\/privacy\/">隱私說明<\/a>/);
});
test('會員頁底下只有一個隱私說明，登入鈕旁不放', async () => {
  const h = await page('x', '<p>y</p>').text();
  assert.equal(h.split('class="jy-priv"').length - 1, 1);
  assert.ok(h.indexOf('class="jy-priv"') > h.indexOf('</main>'));
  assert.ok(!(read('cloudflare/member-access.mjs') + read('cloudflare/member-video.mjs') + read('privacy-note.js')).includes('jy-pnote'));
});
test('隱私權頁照實寫：訊息送去哪、管理員看得到什麼、Email 用途', () => {
  const p = read('privacy/index.html');
  for (const s of ['Trello 和 Slack', '看過、讀完、按讚、收藏了哪些文章', '對會員權限', '查詢或看你的資料', '不登入會怎樣']) assert.ok(p.includes(s), s);
  assert.ok(!p.includes('看不到是誰按的') && !p.includes('@@'));
});
