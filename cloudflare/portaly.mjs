// 傳送門 Portaly Payment 串接（2026-12-05 立）
// 官方文件：github.com/portaly-ai/portaly-skills skills/portaly-payment（api-contract.md、callback-signature-v1.md）
// 簽章 v1：HMAC-SHA256(callbackSecret, timestamp + "." + stableJson(JSON.parse(body)))，小寫 hex。
//   注意不是算原始 body；stableJson 必須跟官方 sign_callback.webcrypto.mjs 一字不差（localeCompare 排序）。
// 金鑰：PORTALY_API_KEY（pcs_test_／pcs_live_）、PORTALY_CALLBACK_SECRET（pcs_cb_），都用 secret-paste 設成機密，不進 repo。

export const PORTALY_HOST = 'https://portaly.ai';
const TS_TOLERANCE = 5 * 60_000;

// ↓ 官方實作原樣（scripts/sign_callback.webcrypto.mjs），改了會跟傳送門算出不同簽章
export function stableJson(value) {
  if (Array.isArray(value)) {
    return `[${value
      .map((item) =>
        typeof item === "undefined" ? "null" : stableJson(item)
      )
      .join(",")}]`;
  }

  if (value && typeof value === "object") {
    const entries = Object.entries(value)
      .filter(([, val]) => typeof val !== "undefined")
      .sort(([a], [b]) => a.localeCompare(b));

    return `{${entries
      .map(([key, val]) => `${JSON.stringify(key)}:${stableJson(val)}`)
      .join(",")}}`;
  }

  return JSON.stringify(value);
}
// ↑ 官方實作原樣

const enc = new TextEncoder();
const toHex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');

export async function signCallback(secret, timestamp, payload) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return toHex(await crypto.subtle.sign('HMAC', key, enc.encode(`${timestamp}.${stableJson(payload)}`)));
}

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let x = 0;
  for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}

// 驗 callback：三個標頭都要有、時間差 5 分鐘內、簽章對、body.event＝標頭 event。過了才回 payload，否則丟錯（錯誤訊息不含任何密鑰）
export async function verifyCallback({ secret, headers, bodyText, now }) {
  const event = headers.get('x-portaly-event');
  const timestamp = headers.get('x-portaly-timestamp');
  const signature = headers.get('x-portaly-signature');
  if (!secret) throw new Error('callback secret missing');
  if (!event || !timestamp || !signature) throw new Error('missing signature headers');
  const ts = Date.parse(timestamp);
  if (!Number.isFinite(ts) || Math.abs(now - ts) > TS_TOLERANCE) throw new Error('timestamp out of range');
  let payload;
  try { payload = JSON.parse(bodyText); } catch { throw new Error('bad json'); }
  const expected = await signCallback(secret, timestamp, payload);
  if (!safeEqual(expected, signature)) throw new Error('bad signature');
  if (!payload || payload.event !== event) throw new Error('event mismatch');
  return payload;
}

export const keyMode = key => String(key || '').startsWith('pcs_live_') ? 'live' : String(key || '').startsWith('pcs_test_') ? 'test' : '';

export function portalyClient({ apiKey, fetchImpl, host = PORTALY_HOST }) {
  const call = async (method, path, body) => {
    const r = await fetchImpl(host + '/api/creator-subscription' + path, {
      method,
      headers: { Authorization: 'Bearer ' + apiKey, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(10_000),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error('portaly ' + r.status); e.status = r.status; e.code = data?.error?.code || data?.code || ''; throw e; }
    return data?.data ?? data;
  };
  return {
    call,
    createSession: body => call('POST', '/checkout-sessions', body),
    getSession: id => call('GET', '/checkout-sessions/' + encodeURIComponent(id)),
    listPlans: () => call('GET', '/plans'),
    getPlan: id => call('GET', '/plans/' + encodeURIComponent(id)),
  };
}
