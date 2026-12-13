#!/usr/bin/env node
// 傳送門付款方案同步（2026-12-06 立）：照 cloudflare/course-catalog.mjs 的 OFFERS，在傳送門建／更新一次性付款方案。
// 江江：「在傳送門建好每個方案。這個你幫我建就好了」。
//
// 規則：
// - 一個官網方案（offer）對一個傳送門方案（plan），用 merchantPlanId＝offer.id 對應，先查再建，不重複建。
// - 方案在傳送門是「測試與正式共用」，所以 planId 測試、正式同一個。
// - 價格改了就重跑：有差異才 PUT 更新名稱與金額（billingPeriod、pricingType 建立後鎖死，不送）。
// - 不收手機號碼（collectPhone:false）：線上課不需要。
// - 金鑰從標準輸入讀（不進參數、不進檔案、不印出）：
//     security find-generic-password -s portaly-payment-test-api-key -a jiangyude -w | node scripts/portaly-plans.mjs [--apply]
//   沒帶 --apply 只列出要做什麼（dry run）。
import * as CAT from '../cloudflare/course-catalog.mjs';

const HOST = 'https://portaly.ai/api/creator-subscription';
const apply = process.argv.includes('--apply');
const key = (await new Promise(r => { let s = ''; process.stdin.on('data', d => s += d); process.stdin.on('end', () => r(s.trim())); }));
if (!/^pcs_(test|live)_/.test(key)) { console.error('⛔ 標準輸入不是傳送門金鑰'); process.exit(2); }

async function call(method, path, body) {
  const r = await fetch(HOST + path, { method, headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: body ? JSON.stringify(body) : undefined });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${method} ${path} → ${r.status} ${JSON.stringify(d).slice(0, 300)}`);
  return d.data ?? d;
}

const SITE = 'https://jiangyude.com/online-course/';
const want = CAT.OFFERS.filter(o => o.status !== 'hidden' && Number.isInteger(o.price) && o.price > 0).map(o => ({
  merchantPlanId: o.id,
  name: 'LINE AI 應用｜' + o.title,
  description: o.units.map(id => { const u = CAT.UNITS.find(x => x.id === id); return u.no + ' ' + u.title; }).join('＋'),
  amount: o.price,
}));

const existing = [];
for (let page = 0, after = ''; page < 20; page++) {
  const d = await call('GET', '/plans' + (after ? '?startAfter=' + encodeURIComponent(after) : ''));
  const list = Array.isArray(d) ? d : (d.items || d.plans || []);
  existing.push(...list);
  if (Array.isArray(d) || !d.nextCursor && !d.hasMore) break;
  after = d.nextCursor || list.at(-1)?.id; if (!after) break;
}
const byMerchant = new Map(existing.filter(p => p.merchantPlanId).map(p => [p.merchantPlanId, p]));

const result = {};
for (const w of want) {
  const p = byMerchant.get(w.merchantPlanId);
  if (!p) {
    console.log(`＋ 建立 ${w.merchantPlanId}｜${w.name}｜NT$${w.amount}`);
    if (apply) {
      const c = await call('POST', '/plans', { ...w, currency: 'TWD', billingPeriod: 'one-time', pricingType: 'fixed', status: 'active', collectPhone: false,
        externalInformationUrl: { url: SITE, text: '回官網看課程' } });
      result[w.merchantPlanId] = c.id;
    }
    continue;
  }
  if (p.billingPeriod !== 'one-time' || (p.pricingType && p.pricingType !== 'fixed')) { console.log(`⛔ ${w.merchantPlanId} 已存在但不是一次性固定價（${p.billingPeriod}/${p.pricingType}），不動，請人工處理`); continue; }
  const diff = {};
  if (p.name !== w.name) diff.name = w.name;
  if (Number(p.amount) !== w.amount) diff.amount = w.amount;
  if (p.description !== w.description) diff.description = w.description;
  if (Object.keys(diff).length) { console.log(`～ 更新 ${w.merchantPlanId}：${Object.keys(diff).join('、')}`); if (apply) await call('PUT', '/plans/' + encodeURIComponent(p.id), diff); }
  else console.log(`＝ 已同步 ${w.merchantPlanId}（${p.id}）`);
  result[w.merchantPlanId] = p.id;
}
console.log(apply ? '\n方案 ID（貼回 course-catalog.mjs 的 PLAN_IDS）：' : '\n（dry run，沒有改任何東西；加 --apply 才會建立／更新）');
console.log(JSON.stringify(result, null, 2));
