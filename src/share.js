// 백업·공유용 직렬화 (브라우저·Node 테스트 공용)
const P = 'cy_';
export const ALL = ['profile', 'plan', 'extra', 'fav', 'memo', 'settings', 'places2', 'log', 'odsay', 'routes', 'qf', 'prep', 'fold', 'visit', 'ui', 'waitseen', 'savelog', 'brief', 'paylog', 'alertseen', 'tour', 'mine', 'qhist', 'chg'];
export const SHARE = ['profile', 'plan', 'extra', 'fav', 'memo', 'settings', 'places2', 'log', 'qf', 'prep', 'visit', 'savelog', 'paylog', 'mine']; // API 키·경로 캐시는 공유하지 않음

export function collect(keys, store = localStorage) {
  const o = {};
  for (const k of keys) { const v = store.getItem(P + k); if (v != null) { try { o[k] = JSON.parse(v); } catch { } } }
  return o;
}
export function restore(o, store = localStorage) {
  let n = 0;
  for (const [k, v] of Object.entries(o || {})) if (ALL.includes(k)) { store.setItem(P + k, JSON.stringify(v)); n++; }
  return n;
}
// UTF-8 JSON ↔ base64url
export const enc = o => btoa(Array.from(new TextEncoder().encode(JSON.stringify(o)), b => String.fromCharCode(b)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const dec = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), ch => ch.charCodeAt(0))));


// 압축 링크: 'z' + deflate-raw(JSON) base64url. 긴 백업도 메신저로 보낼 만한 길이로 줄인다.
const b64u = bytes => btoa(Array.from(bytes, b => String.fromCharCode(b)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), ch => ch.charCodeAt(0));
async function pipe(bytes, stream) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()); }
export async function encZ(o) {
  if (typeof CompressionStream === 'undefined') return enc(o);
  return 'z' + b64u(await pipe(new TextEncoder().encode(JSON.stringify(o)), new CompressionStream('deflate-raw')));
}
export async function decZ(s) {
  if (!s.startsWith('z')) return dec(s);
  return JSON.parse(new TextDecoder().decode(await pipe(unb64u(s.slice(1)), new DecompressionStream('deflate-raw'))));
}

// 배우자 폰에서 보낸 임장 점수 합치기: 보낸 사람의 '나'(s) 점수·메모를 받는 쪽 '배우자'(s2) 칸에 넣는다. 받는 쪽 자기 점수(s)는 그대로
export const visitPayload = visit => Object.fromEntries(Object.entries(visit || {}).filter(([, v]) => v?.s && Object.values(v.s).some(x => x > 0)).map(([id, v]) => [id, { s: v.s, note: v.note || '', date: v.date || '' }]));
export function mergeSpouseVisit(mine, theirs) {
  const out = { ...(mine || {}) };
  for (const [id, v] of Object.entries(theirs || {})) {
    if (!v?.s) continue;
    out[id] = { ...(out[id] || {}), s2: v.s, ...(v.note ? { note2: v.note } : {}), ...(!out[id]?.date && v.date ? { date: v.date } : {}) };
  }
  return out;
}
