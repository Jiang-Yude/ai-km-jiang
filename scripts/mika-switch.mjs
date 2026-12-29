#!/usr/bin/env node
// ─── 咪卡客服全站開關 ───
// 用法：node scripts/mika-switch.mjs status   看現在開還是關（兩邊不一致 exit 1）
//       node scripts/mika-switch.mjs off      全站不顯示咪卡客服，/api/mika-chat 回 403、不呼叫模型
//       node scripts/mika-switch.mjs on       開回來
// 2026-12-29 江江：「先不要移除，我們先關掉一陣子」「我希望能夠有一個一鍵關掉的功能」。
// 只改兩行旗標，程式、每頁的掛載行、對話紀錄都不動。改完照平常流程部署才會生效。
import {readFileSync, writeFileSync} from 'node:fs';

const root = new URL('../', import.meta.url);
const SPOTS = [
  ['mika-chat-widget.js', /(var MIKA_WIDGET_ON = )(true|false)(; \/\/ mika-switch:widget)/],
  ['cloudflare/mika-switch.mjs', /(export const MIKA_CHAT_ON = )(true|false)(; \/\/ mika-switch:api)/],
];
const read = () => SPOTS.map(([f, re]) => {
  const src = readFileSync(new URL(f, root), 'utf8');
  const hits = src.match(new RegExp(re.source, 'g')) || [];
  if (hits.length !== 1) { console.error(`✗ ${f} 找不到唯一的開關行（找到 ${hits.length} 行）`); process.exit(1); }
  return {f, re, src, on: src.match(re)[2] === 'true'};
});

const cmd = process.argv[2] || 'status';
if (!['status', 'on', 'off'].includes(cmd)) { console.error('用法：node scripts/mika-switch.mjs status｜on｜off'); process.exit(1); }
let spots = read();
if (cmd !== 'status') {
  const want = cmd === 'on';
  for (const s of spots) if (s.on !== want) writeFileSync(new URL(s.f, root), s.src.replace(s.re, `$1${want}$3`));
  spots = read();
}
for (const s of spots) console.log(`${s.on ? '開' : '關'}　${s.f}`);
if (spots[0].on !== spots[1].on) { console.error('✗ 咪卡開關兩邊不一致：前端與後端要同開同關，請跑 node scripts/mika-switch.mjs on 或 off'); process.exit(1); }
console.log(`咪卡客服開關：${spots[0].on ? '開' : '關'}（前後端一致）${cmd === 'status' ? '' : '；部署後才生效'}`);
