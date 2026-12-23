// SH "행복주택 예비당첨자 게시" 첨부 '공급순번' PDF 글자 → 단지·주택형별 "몇 번까지 공급"
// 자동 수집(scripts/fetch-notices.mjs)과 테스트에서 같이 쓴다
const norm = s => (s || '').replace(/\(.*?\)|_.*$|\s|아파트|행복주택|[·.\-]/g, '').toLowerCase();

// 파일 이름 "2025년 3차 행복주택 예비3차 공급순번.pdf" → { round: '2025-3', wave: 3 }
export function waitMeta(name) {
  const m = (name || '').match(/(\d{4})년\s*(\d)차\s*행복주택\s*예비\s*(\d+)차/);
  return m ? { round: `${m[1]}-${m[2]}`, wave: +m[3] } : null;
}

export function parseWaitText(text) {
  const out = [];
  for (const line of (text || '').split('\n')) {
    const m = line.match(/^\s*(\S+구)\s+(.+?)\s{2,}(\d+[A-Z]?S?)\s+(\d+)번까지/);
    if (m) out.push({ gu: m[1], name: m[2].trim(), type: m[3], n: +m[4] });
  }
  return out;
}

// SH 표기 이름 → 앱 단지 id. 경쟁률 표(comp.js)의 SH 이름, 앱 이름·별칭, 4글자 이상 겹치면 같은 단지
export function waitAliases(complexes, compRows = []) {
  const a = {};
  for (const r of compRows) if (r.id) a[norm(r.name)] ||= r.id;
  for (const c of complexes) { a[norm(c.name)] ||= c.id; for (const x of c.alias || []) a[norm(x)] ||= c.id; }
  return a;
}
export function waitId(name, alias) {
  const key = norm(name);
  if (alias[key]) return alias[key];
  for (const [k, v] of Object.entries(alias)) if (k.length >= 4 && key.length >= 4 && (key.includes(k) || k.includes(key))) return v;
  return null;
}

// 앱 단지 면적과 ±1㎡인 줄만 → { id: [[회차, 예비 차수, 주택형, 몇 번까지, seq]] }
export function waitRows(rows, meta, seq, complexes, alias) {
  const by = Object.fromEntries(complexes.map(c => [c.id, c])), out = {};
  for (const r of rows) {
    const id = waitId(r.name, alias), c = by[id];
    if (!c || Math.abs(parseInt(r.type) - c.size) > 1) continue;
    (out[id] ||= []).push([meta.round, meta.wave, r.type, r.n, seq]);
  }
  return out;
}

// 고정 자료(waitflow.js WAIT)에 자동 수집분을 얹는다. 같은 회차·차수·주택형은 하나만
export function mergeWait(base, live) {
  const out = {};
  for (const src of [base, live?.rows || {}]) for (const [id, rows] of Object.entries(src)) {
    const have = out[id] ||= [];
    for (const r of rows) if (!have.some(h => h[0] === r[0] && h[1] === r[1] && h[2] === r[2])) have.push(r);
  }
  for (const rows of Object.values(out)) rows.sort((a, b) => b[4] - a[4] || b[0].localeCompare(a[0]));
  return out;
}
