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

// ---------- 부부 기록 합치기 ----------
// 받은 값으로 덮어쓰지 않고 합친다: 목록은 합집합, 메모는 둘 다 남기고, 한 사람 값만 있는 설정(내 정보·자금 조건 등)은 이 기기 값을 우선
const uniq = (a, key) => { const seen = new Set(); return a.filter(x => { const k = key ? key(x) : JSON.stringify(x); if (seen.has(k)) return false; seen.add(k); return true; }); };
export function mergeKey(k, mine, theirs) {
  if (theirs == null) return mine;
  if (mine == null) return theirs;
  if (k === 'fav' || k === 'paylog') return uniq([...mine, ...theirs]);
  if (k === 'log' || k === 'mine') return uniq([...mine, ...theirs], x => x.id);
  if (k === 'plan') return uniq([...mine, ...theirs], x => x.cid);
  if (k === 'savelog') return uniq([...mine, ...theirs], x => x.ym || JSON.stringify(x));
  if (k === 'memo') {
    const out = { ...mine };
    for (const [id, t] of Object.entries(theirs)) out[id] = !out[id] ? t : out[id] === t || out[id].includes(t) ? out[id] : `${out[id]}\n— 배우자: ${t}`;
    return out;
  }
  if (k === 'prep') { const out = { ...mine }; for (const [id, v] of Object.entries(theirs)) out[id] = out[id] || v; return out; }
  if (k === 'visit') return mergeSpouseVisit(mine, theirs);
  if (k === 'extra') { const out = { ...theirs }; for (const [id, v] of Object.entries(mine)) out[id] = { ...(theirs[id] || {}), ...v }; return out; }
  return mine;   // profile · settings · places2 · qf · ui 등은 이 기기 값 유지
}
export function mergeAll(o, store = localStorage) {
  let n = 0;
  for (const [k, v] of Object.entries(o || {})) {
    if (!ALL.includes(k)) continue;
    let cur = null; try { cur = JSON.parse(store.getItem(P + k)); } catch { }
    const m = mergeKey(k, cur, v);
    if (JSON.stringify(m) !== JSON.stringify(cur)) { store.setItem(P + k, JSON.stringify(m)); n++; }
  }
  return n;
}
