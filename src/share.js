// 백업·공유용 직렬화 (브라우저·Node 테스트 공용)
const P = 'cy_';
export const ALL = ['profile', 'plan', 'extra', 'fav', 'memo', 'settings', 'places2', 'log', 'odsay', 'routes'];
export const SHARE = ['profile', 'plan', 'extra', 'fav', 'memo', 'settings', 'places2', 'log']; // API 키·경로 캐시는 공유하지 않음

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

