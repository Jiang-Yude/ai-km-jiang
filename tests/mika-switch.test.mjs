// 咪卡客服全站開關（2026-12-29）。用法：node tests/mika-switch.test.mjs
// 驗：開關關著時 /api/mika-chat 回 403、不呼叫處理程式（不叫模型、不碰儲存）；缺設定仍回 503；前端旗標關著時不建任何元素；兩邊旗標一致。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {serve} from '../cloudflare/runtime.mjs';
import {MIKA_CHAT_ON} from '../cloudflare/mika-switch.mjs';
let called = 0, fetched = 0;
const factory = () => async (req, res) => { called++; res.status(200).json({reply: 'hi'}); };
const transport = async () => { fetched++; return Response.json([]); };
const base = {KV_REST_API_URL: 'https://r.invalid', KV_REST_API_TOKEN: 't', MIKA_LLM_API_KEY: 'k', CF_SITE_MODE: 'production', CF_PROD_KEYS: 'original'};
const call = (env, host = 'jiangyude.com', opts) => serve('mika-chat', factory, {env, request: new Request(`https://${host}/api/mika-chat`, {method: 'POST',
  body: JSON.stringify({messages: [{role: 'user', text: 'hi'}], pageText: '不該被讀到的頁面內容'}), headers: {'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.7'}})}, transport, opts);
const widget = fs.readFileSync(new URL('../mika-chat-widget.js', import.meta.url), 'utf8');
const flag = widget.match(/var MIKA_WIDGET_ON = (true|false); \/\/ mika-switch:widget/);
assert.ok(flag, '小視窗的開關行不見了或被改壞');
const widgetOn = flag[1] === 'true';
assert.equal(widgetOn, MIKA_CHAT_ON, '前端與後端的開關不一致');
if (!MIKA_CHAT_ON) {
  for (const host of ['jiangyude.com', 'candidate.pages.dev']) {
    const r = await call(base, host), d = await r.json();
    assert.equal(r.status, 403); assert.equal(d.error, 'disabled'); assert.match(r.headers.get('Cache-Control'), /no-store/);
  }
  // 環境變數改不開：只有測試直接帶 opts 才行
  assert.equal((await call({...base, MIKA_SWITCH_TEST_ON: '1', MIKA_CHAT_ON: '1'})).status, 403);
  assert.equal(called, 0); assert.equal(fetched, 0);
  console.log('  ✅ 關著：正式站與預覽站都回 403，沒呼叫處理程式，環境變數改不開');
  let made = 0;
  const g = globalThis;
  g.document = {getElementById: () => null, createElement: () => { made++; return {}; }, head: {appendChild() { made++; }}, currentScript: null};
  g.window = {jyNav() {}, jyPrivacyNote: true}; /* 同檔開頭的會員登入鈕載入器視為已載入，這裡只驗咪卡 */ g.location = {protocol: 'https:'}; g.localStorage = {getItem: () => null, setItem() {}};
  createRequire(import.meta.url)('../mika-chat-widget.js');
  assert.equal(made, 0); console.log('  ✅ 關著：小視窗不建任何元素');
}
assert.equal((await call({})).status, 503);
assert.equal((await call(base, 'jiangyude.com', {mikaOn: true})).status, 200); assert.equal(called, 1);
console.log(`✅ 咪卡開關：現在是${MIKA_CHAT_ON ? '開' : '關'}，缺設定仍回 503，測試參數可開`);
