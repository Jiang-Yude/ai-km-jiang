#!/usr/bin/env node
// 會員區管理（2026-12-02）：不做網頁後台，管理員在本機用這支改 R2 上的授權表、專屬連結、登記表、私密檔。
// 一律要帶 --env preview|production；寫正式環境另外要 --yes-production。
// 依賴：wrangler 已登入（先 source scripts/deploy-path.sh）、macOS 鑰匙圈（ACCESS_SECRET 存這裡，值不印出）。
//
//   node scripts/member-access.mjs secret-init --env preview          產生 ACCESS_SECRET，存鑰匙圈並設成 Pages secret（已有就停）
//   node scripts/member-access.mjs grant --env preview --email a@b.com --label 艾筆窗口 --tags org:aibi,role:aibi:manager
//   node scripts/member-access.mjs revoke --env preview --email a@b.com
//   node scripts/member-access.mjs link --env preview --label 美華窗口 --items meihua-course --days 60 [--path partners/meihua/]
//   node scripts/member-access.mjs revoke-link --env preview --label 美華窗口
//   node scripts/member-access.mjs list --env preview
//   node scripts/member-access.mjs passcode --env preview --slug wenzao --code "文藻 agent" --label "文藻大學 12/09 Agent 課" --tags org:wenzao,course:wenzao-agent-1209 --until 2026-12-31 --days 365
//       通關密語（2026-12-08）：學員掃 jiangyude.com/join/<slug> 或在 /members/join/ 輸入密語，登入後自動拿到這些標籤，效期 --days 天；--until 之後密語不再收
//   node scripts/member-access.mjs revoke-passcode --env preview --slug wenzao
//   node scripts/member-access.mjs legacy-import --env preview <私密資料夾>/legacy-buyers.csv [--dry-run]
//       舊學員購課紀錄（2026-12-19）：CSV 欄位 email,course,date，由 scripts/legacy-buyers-prep.py 從傳送門匯出整理；
//       整份換掉 buyers（原始購課紀錄），binds（手動綁定）不動。CSV 有任何一列格式不對就整份不上傳。R2 只存 HMAC
//   node scripts/member-access.mjs legacy-bind --env preview --from 買課用@x.com --to 登入用@gmail.com
//       換了 Email 的學員：江江確認是同一人後，讓登入 Email 也看得到買課 Email 的課（可綁多個買課 Email）
//   node scripts/member-access.mjs legacy-unbind --env preview --email 登入用@gmail.com [--from 買課用@x.com]
//       解除綁定（不帶 --from 就解除這個登入 Email 的全部綁定）；本人自己買的課不受影響
//   node scripts/member-access.mjs legacy-check --env preview --email 某人@x.com   查這個 Email 登入後會看到哪些課
//   node scripts/member-access.mjs calendar --env preview --id 2027-01-10-xxx --tags course:xxx --meet https://meet.google.com/xxx [--location 地點] [--details 說明]
//       會員版行事曆（2026-12-21）：身上有這些標籤的人按「加入行事曆」會帶上課連結；付費會員標籤是 role:member:p3000
//       同一門課在 courses-data.js 要寫 calendar.member:true。不帶 --meet／--location／--details 就只查目前有沒有設定
//   node scripts/member-access.mjs manifest-check <file.json>
//   node scripts/member-access.mjs manifest-put --env preview <file.json>
//   node scripts/member-access.mjs put --env preview <本機資料夾> <prefix，例 partners/aibi/>
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { validateManifest, normCode } from '../cloudflare/member-access.mjs';
import { validateCalendar, calendarKey, CAL_ID_RE } from '../cloudflare/course-calendar.mjs';

const ACCOUNT = '83b6a5f53818ce6c45a780af6fb7a601';
const PROJECT = 'ai-km-jiang-cf-20261004';
const ENVS = {
  preview: { bucket: 'jy-member-files-test', origin: 'https://safe-candidate.ai-km-jiang-cf-20261004.pages.dev', pagesEnv: ['--env', 'preview'] },
  production: { bucket: 'jy-member-files', origin: 'https://jiangyude.com', pagesEnv: [] },
};
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json; charset=utf-8', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg',
  webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', pdf: 'application/pdf', mp4: 'video/mp4', vtt: 'text/vtt; charset=utf-8', mp3: 'audio/mpeg', woff2: 'font/woff2', txt: 'text/plain; charset=utf-8', zip: 'application/zip' };
const TAG_RE = /^(org:[a-z0-9-]{2,40}|role:[a-z0-9-]{2,40}:[a-z0-9-]{2,40}|course:[a-z0-9-]{2,60})$/;

const argv = process.argv.slice(2);
const cmd = argv[0];
const opt = name => { const i = argv.indexOf('--' + name); return i > 0 ? argv[i + 1] : undefined; };
const flag = name => argv.includes('--' + name);
const positional = argv.slice(1).filter((a, i, arr) => !a.startsWith('--') && !(i > 0 && arr[i - 1].startsWith('--') && !['--yes-production'].includes(arr[i - 1])));
const die = m => { console.error('停止：' + m); process.exit(2); };

function envConf() {
  const e = opt('env');
  if (!ENVS[e]) die('要帶 --env preview 或 --env production');
  if (e === 'production' && !['list', 'manifest-check'].includes(cmd) && !flag('yes-production')) die('寫正式環境要另外加 --yes-production');
  return { name: e, ...ENVS[e] };
}
const wrangler = (args, input) => execFileSync('wrangler', args, { env: { ...process.env, CLOUDFLARE_ACCOUNT_ID: ACCOUNT }, input, stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });
function r2Get(conf, key) {
  try { return wrangler(['r2', 'object', 'get', `${conf.bucket}/${key}`, '--remote', '--pipe']).toString('utf8'); }
  catch (e) { if (/not found|does not exist|404|NoSuchKey/i.test(String(e.stderr || e.message))) return null; throw e; }
}
function r2Put(conf, key, file, type) {
  wrangler(['r2', 'object', 'put', `${conf.bucket}/${key}`, '--remote', '--file', file, '--content-type', type]);
}
function r2PutJson(conf, key, data) {
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'jy-member-')), 'data.json');
  fs.writeFileSync(tmp, JSON.stringify(data, null, 1), { mode: 0o600 });
  try { r2Put(conf, key, tmp, 'application/json'); } finally { fs.rmSync(path.dirname(tmp), { recursive: true, force: true }); }
}
const keychainService = conf => 'jy-member-access-secret-' + conf.name;
function readSecret(conf) {
  try { return execFileSync('security', ['find-generic-password', '-s', keychainService(conf), '-a', 'jiangyude', '-w'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); }
  catch { die(`鑰匙圈沒有 ${keychainService(conf)}，先跑 secret-init`); }
}
const accessKey = (secret, email) => crypto.createHmac('sha256', secret).update(String(email).trim().toLowerCase()).digest('base64url');
const mask = email => { const [u, d] = String(email).trim().toLowerCase().split('@'); return (u || '?')[0] + '***@' + (d || '?'); };
const loadGrants = conf => JSON.parse(r2Get(conf, '_system/grants.json') || '{"grants":{}}');
const loadPasscodes = conf => JSON.parse(r2Get(conf, '_system/passcodes.json') || '{"codes":{}}');
const AK_RE = /^[A-Za-z0-9_-]{43}$/;
// 讀回時只留格式正確的鍵（ak 是 43 字元 base64url），用無原型物件組裝，舊檔裡的怪鍵不會污染
function loadLegacy(conf) {
  const text = r2Get(conf, '_system/legacy.json');
  if (text !== null && !String(text).trim()) die('R2 上的 legacy.json 是空的，可能讀取異常；先停下，不覆寫');
  const raw = JSON.parse(text || '{}');
  const clean = (o, fn) => { const out = Object.create(null); if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (AK_RE.test(k) && v && typeof v === 'object') { const x = fn(v); if (x) out[k] = x; } return out; };
  return {
    buyers: clean(raw.buyers, v => Array.isArray(v.courses) && v.courses.length ? { courses: v.courses } : null),
    binds: clean(raw.binds, v => { const froms = Array.isArray(v.froms) ? [...new Set(v.froms.filter(f => AK_RE.test(f)))] : []; return froms.length ? { froms, masked: String(v.masked || ''), updated: v.updated } : null; }),
  };
}
const saveLegacy = (conf, L) => r2PutJson(conf, '_system/legacy.json', { buyers: L.buyers, binds: L.binds, updated: new Date().toISOString() });
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
// 嚴格 CSV：引號只在欄位開頭生效，引號沒關、欄數不對都直接停，不猜
function parseCsv(text) {
  const rows = []; let row = [], cur = '', q = false, quoted = false;
  const endField = () => { row.push(cur); cur = ''; quoted = false; };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') { q = false; const nx = text[i + 1]; if (nx !== undefined && nx !== ',' && nx !== '\n' && nx !== '\r') die(`CSV 第 ${rows.length + 1} 列引號後面還有字`); }
      else cur += ch;
    } else if (ch === '"' && cur === '' && !quoted) { q = true; quoted = true; }
    else if (ch === ',') endField();
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; endField(); rows.push(row); row = []; }
    else cur += ch;
  }
  if (q) die('CSV 有沒關上的引號');
  if (cur || row.length) { endField(); rows.push(row); }
  return rows.filter(r => r.some(c => c.trim()));
}
const mergeCourses = (...lists) => {
  const m = new Map();
  for (const c of lists.flat()) if (c && c.t && !m.has(c.t)) m.set(c.t, { t: c.t, d: c.d || '' });
  return [...m.values()].sort((a, b) => a.d.localeCompare(b.d));
};
const visibleCourses = (L, ak) => mergeCourses(L.buyers[ak] ? L.buyers[ak].courses : [], ...((L.binds[ak] || {}).froms || []).map(f => L.buyers[f] ? L.buyers[f].courses : []));
const loadLinks = conf => JSON.parse(r2Get(conf, '_system/links.json') || '{"links":{}}');

const conf = cmd === 'manifest-check' ? null : envConf();
switch (cmd) {
  case 'secret-init': {
    let exists = true;
    try { execFileSync('security', ['find-generic-password', '-s', keychainService(conf), '-a', 'jiangyude'], { stdio: 'ignore' }); } catch { exists = false; }
    if (exists) die(`鑰匙圈已有 ${keychainService(conf)}；要換密鑰得先想清楚：換了以後所有授權都要重發`);
    const secret = crypto.randomBytes(48).toString('base64url');
    execFileSync('security', ['add-generic-password', '-s', keychainService(conf), '-a', 'jiangyude', '-w', secret], { stdio: 'ignore' });
    wrangler(['pages', 'secret', 'put', 'ACCESS_SECRET', '--project-name', PROJECT, ...conf.pagesEnv], secret + '\n');
    console.log(`已產生 ACCESS_SECRET（${conf.name}），存進鑰匙圈 ${keychainService(conf)} 並設成 Pages secret；值沒有印出。要重新部署才會生效。`);
    break;
  }
  case 'grant': {
    const email = opt('email'), label = opt('label'), tags = String(opt('tags') || '').split(',').map(s => s.trim()).filter(Boolean);
    if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) die('--email 格式不對');
    if (!label) die('要帶 --label（顯示名稱，例：艾筆窗口）');
    if (!tags.length || !tags.every(t => TAG_RE.test(t))) die('--tags 要用 org:x、role:x:y、course:x，逗號分隔');
    // --until YYYY-MM-DD：到那天晚上 23:59:59（台灣時間）為止；不帶＝沒有期限
    const until = opt('until');
    if (until !== undefined && (!/^\d{4}-\d{2}-\d{2}$/.test(String(until)) || !(Date.parse(until + 'T23:59:59+08:00') > Date.now()) || new Date(until + 'T00:00:00Z').toISOString().slice(0, 10) !== until)) die('--until 要用 YYYY-MM-DD，而且還沒過期');
    const g = loadGrants(conf);
    g.grants[accessKey(readSecret(conf), email)] = { label, tags, masked: mask(email), revoked: false, updated: new Date().toISOString(), ...(until ? { until: until + 'T23:59:59+08:00' } : {}) };
    r2PutJson(conf, '_system/grants.json', g);
    console.log(`已授權 ${mask(email)}（${label}）：${tags.join('、')}，${until ? '到 ' + until + ' 為止' : '沒有期限'}。對方要用這個 Google 帳號重新登入一次。`);
    break;
  }
  case 'revoke': {
    const email = opt('email'); if (!email) die('要帶 --email');
    const g = loadGrants(conf), ak = accessKey(readSecret(conf), email);
    if (!g.grants[ak]) die('找不到這個 email 的授權');
    g.grants[ak].revoked = true; g.grants[ak].updated = new Date().toISOString();
    r2PutJson(conf, '_system/grants.json', g);
    console.log(`已撤銷 ${mask(email)}，下一次請求就擋。`);
    break;
  }
  case 'link': {
    const label = opt('label'), items = String(opt('items') || '').split(',').map(s => s.trim()).filter(Boolean);
    const days = Math.min(60, Math.max(1, Number(opt('days') || 60)));
    if (!label || !items.length) die('要帶 --label 與 --items（manifest 的 id，逗號分隔）');
    const token = crypto.randomBytes(32).toString('base64url');
    const hash = crypto.createHash('sha256').update(token).digest('base64url');
    const l = loadLinks(conf);
    l.links[hash] = { label, items, exp: Date.now() + days * 86400e3, revoked: false, created: new Date().toISOString() };
    r2PutJson(conf, '_system/links.json', l);
    const p = String(opt('path') || '').replace(/^\/+/, '');
    console.log(`專屬連結（${days} 天，只顯示這一次）：\n${conf.origin}/members/${p}?k=${token}`);
    break;
  }
  case 'revoke-link': {
    const label = opt('label'); if (!label) die('要帶 --label');
    const l = loadLinks(conf); let count = 0;
    for (const v of Object.values(l.links)) if (v.label === label && !v.revoked) { v.revoked = true; count++; }
    if (!count) die('找不到這個名稱的有效連結');
    r2PutJson(conf, '_system/links.json', l);
    console.log(`已撤銷 ${count} 條「${label}」的連結。`);
    break;
  }
  case 'passcode': {
    const slug = opt('slug'), code = opt('code'), label = opt('label'), until = opt('until'), days = Number(opt('days') || 365);
    const tags = String(opt('tags') || '').split(',').map(s => s.trim()).filter(Boolean);
    if (!/^[a-z0-9][a-z0-9-]{1,40}$/.test(slug || '')) die('--slug 只能小寫英數與連字號（會變成 jiangyude.com/join/<slug>）');
    if (normCode(code).length < 2) die('--code 去掉空白標點後至少兩個字');
    if (!label) die('要帶 --label（學員看到的名稱，例：文藻大學 12/09 Agent 課）');
    if (!tags.length || !tags.every(t => TAG_RE.test(t))) die('--tags 要用 org:x、role:x:y、course:x，逗號分隔');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(until || '')) die('--until 用 YYYY-MM-DD（這天台灣時間結束後密語不再收）');
    if (!(days >= 1 && days <= 3650)) die('--days 要 1 到 3650');
    const p = loadPasscodes(conf);
    const clash = Object.entries(p.codes).find(([k, v]) => k !== slug && !v.revoked && Date.parse(v.until) >= Date.now() && normCode(v.code) === normCode(code));
    if (clash) die(`密語跟「${clash[0]}」撞了（比對時忽略空白、大小寫、標點），換一個或先 revoke-passcode`);
    p.codes[slug] = { code: String(code).trim(), label, tags, until: until + 'T23:59:59+08:00', days, revoked: false, updated: new Date().toISOString() };
    r2PutJson(conf, '_system/passcodes.json', p);
    console.log(`已設定通關密語「${code}」（${label}）→ ${tags.join('、')}，收到 ${until}，效期 ${days} 天。連結：${conf.origin}/join/${slug}`);
    break;
  }
  case 'calendar': {
    const id = opt('id');
    if (!CAL_ID_RE.test(id || '')) die('--id 要跟 courses-data.js 的課程 id 一樣（YYYY-MM-DD-名稱）');
    if (!opt('meet') && !opt('location') && !opt('details')) {
      let c = null; try { c = validateCalendar(JSON.parse(r2Get(conf, calendarKey(id)) || 'null')); } catch { c = null; }
      console.log(c ? `已設定：${c.allow.join('、')} 看得到｜連結 ${c.meet ? '有' : '無'}｜地點 ${c.location || '無'}` : '還沒設定');
      break;
    }
    const tags = String(opt('tags') || '').split(',').map(s => s.trim()).filter(Boolean);
    const cal = validateCalendar({ allow: tags, meet: opt('meet') || '', location: opt('location') || '', details: opt('details') || '' });
    if (!cal) die('格式不對：--tags 要用 org:x、role:x:y、course:x；--meet 要是 https 網址');
    r2PutJson(conf, calendarKey(id), cal);
    console.log(`已設定 ${id} 的會員版行事曆，${tags.join('、')} 看得到。`);
    break;
  }
  case 'revoke-passcode': {
    const slug = opt('slug'); const p = loadPasscodes(conf);
    if (!p.codes[slug]) die('沒有這個 --slug');
    p.codes[slug].revoked = true; r2PutJson(conf, '_system/passcodes.json', p);
    console.log(`已停用通關密語 ${slug}（已加入的人標籤照舊到期）`);
    break;
  }
  case 'list': {
    const g = loadGrants(conf), l = loadLinks(conf), pc = loadPasscodes(conf);
    console.log('通關密語：'); for (const [k, v] of Object.entries(pc.codes)) console.log(`  ${v.revoked ? '（已停用）' : ''}${k}「${v.code}」${v.label} → ${v.tags.join('、')}，收到 ${String(v.until).slice(0, 10)}，效期 ${v.days} 天`);
    { const L = loadLegacy(conf); console.log(`舊學員購課紀錄：${Object.keys(L.buyers).length} 個買課 Email、${Object.keys(L.binds).length} 筆手動綁定`); }
    console.log('授權：'); for (const v of Object.values(g.grants)) console.log(`  ${v.revoked ? '（已撤銷）' : v.until && !(Date.parse(v.until) > Date.now()) ? '（已到期）' : ''}${v.label} ${v.masked} → ${v.tags.join('、')}，${v.until ? '到 ' + String(v.until).slice(0, 10) : '沒有期限'}`);
    console.log('專屬連結：'); for (const v of Object.values(l.links)) console.log(`  ${v.revoked ? '（已撤銷）' : v.exp < Date.now() ? '（已過期）' : ''}${v.label} → ${v.items.join('、')}，到 ${new Date(v.exp).toISOString().slice(0, 10)}`);
    break;
  }
  case 'manifest-check':
  case 'manifest-put': {
    const file = positional[0]; if (!file || !fs.existsSync(file)) die('要給 manifest 檔案路徑');
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    const { items, errors } = validateManifest(raw);
    if (errors.length) die('manifest 有錯，整份不上傳：\n  ' + errors.join('\n  '));
    console.log(`manifest 檢查通過：${items.length} 項`);
    if (cmd === 'manifest-put') { r2PutJson(conf, '_system/manifest.json', raw); console.log('已上傳 manifest'); }
    break;
  }
  case 'put': {
    const [dir, prefix] = positional;
    if (!dir || !fs.statSync(dir).isDirectory()) die('要給本機資料夾');
    if (!/^[a-z0-9][a-z0-9-]*(\/[a-z0-9][a-z0-9-]*)*\/$/.test(prefix || '')) die('prefix 要小寫英數、以 / 結尾，例 partners/aibi/');
    const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
    let count = 0;
    for (const f of walk(dir)) {
      const rel = path.relative(dir, f).split(path.sep).join('/');
      if (rel.split('/').some(s => !s || s.length > 200 || /^[._]/.test(s) || /[\u0000-\u001f\u007f\\#?]/.test(s))) { console.log('  跳過（檔名不合規）：' + rel); continue; }
      const type = TYPES[(rel.split('.').pop() || '').toLowerCase()];
      if (!type) { console.log('  跳過（不在副檔名白名單）：' + rel); continue; }
      r2Put(conf, 'members/' + prefix + rel, f, type); count++;
    }
    console.log(`已上傳 ${count} 個檔到 members/${prefix}`);
    break;
  }
  case 'legacy-import': {
    const file = positional[0]; if (!file || !fs.existsSync(file)) die('要給整理好的 CSV（email,course,date）');
    const rows = parseCsv(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
    if (rows.length < 2) die('CSV 沒有資料列；要清空名單請另外處理，不用空檔覆蓋');
    const head = rows.shift().map(h => h.trim().toLowerCase());
    const ix = { email: head.indexOf('email'), course: head.indexOf('course'), date: head.indexOf('date') };
    if (ix.email < 0 || ix.course < 0 || ix.date < 0) die('CSV 表頭要有 email、course、date');
    const secret = readSecret(conf);
    const buyers = Object.create(null); const bad = [];
    rows.forEach((r, n) => {
      const email = String(r[ix.email] || '').trim().toLowerCase(), t = String(r[ix.course] || '').trim().slice(0, 80), d = String(r[ix.date] || '').trim();
      if (r.length !== head.length || !EMAIL_RE.test(email) || !t || (d && !/^\d{4}-\d{2}-\d{2}$/.test(d))) { bad.push(n + 2); return; }
      const ak = accessKey(secret, email);
      buyers[ak] = { courses: mergeCourses(buyers[ak] ? buyers[ak].courses : [], [{ t, d }]) };
    });
    if (bad.length) die(`CSV 第 ${bad.slice(0, 10).join('、')} 列格式不對（共 ${bad.length} 列），整份不上傳`);
    const L = loadLegacy(conf);
    const orphan = Object.values(L.binds).reduce((n, b) => n + b.froms.filter(f => !buyers[f]).length, 0);
    const courses = Object.values(buyers).reduce((n, v) => n + v.courses.length, 0);
    console.log(`${flag('dry-run') ? '（試跑，沒有上傳）' : ''}${Object.keys(buyers).length} 個買課 Email、共 ${courses} 堂課（原本 ${Object.keys(L.buyers).length} 個）；手動綁定 ${Object.keys(L.binds).length} 筆保留${orphan ? `，其中 ${orphan} 個來源這次名單裡沒有，先不顯示` : ''}`);
    if (!flag('dry-run')) { L.buyers = buyers; saveLegacy(conf, L); console.log('已上傳 _system/legacy.json'); }
    break;
  }
  case 'legacy-bind': {
    const from = String(opt('from') || '').trim().toLowerCase(), to = String(opt('to') || '').trim().toLowerCase();
    if (!EMAIL_RE.test(from) || !EMAIL_RE.test(to)) die('--from（買課用）與 --to（登入用）都要是 Email');
    if (from === to) die('兩個 Email 一樣，不用綁，登入就會自動對上');
    const secret = readSecret(conf), L = loadLegacy(conf);
    const fk = accessKey(secret, from), tk = accessKey(secret, to);
    if (!L.buyers[fk]) die(`${mask(from)} 沒有購課紀錄；先確認買課 Email 有沒有打對（只能綁原始買課 Email，不能接力綁）`);
    const b = L.binds[tk] || { froms: [] };
    if (b.froms.includes(fk)) die('已經綁過了');
    if (b.froms.length >= 10) die('一個登入 Email 最多綁 10 個買課 Email（會員頁只讀前 10 個）');
    L.binds[tk] = { froms: [...b.froms, fk], masked: mask(to), updated: new Date().toISOString() };
    saveLegacy(conf, L);
    console.log(`已讓 ${mask(to)} 看得到 ${mask(from)} 的 ${L.buyers[fk].courses.length} 堂課；對方重新整理會員專區就看得到。綁錯了用 legacy-unbind --email 登入用 --from 買課用 解除`);
    break;
  }
  case 'legacy-unbind': {
    const email = String(opt('email') || '').trim().toLowerCase(); if (!EMAIL_RE.test(email)) die('要帶 --email（登入用）');
    const secret = readSecret(conf), L = loadLegacy(conf), tk = accessKey(secret, email);
    if (!L.binds[tk]) die('這個 Email 沒有手動綁定（本人買的課要改 CSV 重匯）');
    const from = opt('from');
    if (argv.includes('--from') && (!from || from.startsWith('--'))) die('--from 後面要接買課 Email；要解除全部就不要帶 --from');
    if (from) {
      const fk = accessKey(secret, String(from).trim().toLowerCase());
      if (!L.binds[tk].froms.includes(fk)) die('這個登入 Email 沒有綁這個買課 Email');
      L.binds[tk].froms = L.binds[tk].froms.filter(f => f !== fk);
      if (!L.binds[tk].froms.length) delete L.binds[tk];
    } else delete L.binds[tk];
    saveLegacy(conf, L);
    console.log(`已解除 ${mask(email)} 的${from ? '一筆' : '全部'}手動綁定；本人自己買的課不受影響`);
    break;
  }
  case 'legacy-check': {
    const email = String(opt('email') || '').trim().toLowerCase(); if (!EMAIL_RE.test(email)) die('要帶 --email');
    const L = loadLegacy(conf), ak = accessKey(readSecret(conf), email), list = visibleCourses(L, ak);
    if (!list.length) { console.log(`${mask(email)}：沒有對上購課紀錄`); break; }
    console.log(`${mask(email)}${L.binds[ak] ? `（含 ${L.binds[ak].froms.length} 個綁定來源）` : ''}：${list.map(c => c.t).join('、')}`);
    break;
  }
  default:
    die('不認得的指令；看檔頭說明');
}
