// 자동 갱신으로 단지 값이 바뀐 기록 (접수일·계약일·보증금·월세·면적, 추정 → 공고 확정)
// 앱이 받은 공고(data/notices.json)를 적용하기 전후를 비교하고, 처음 본 날을 이 기기에 남긴다 (ls 'chg').
export const CHG_FIELDS = [['apply', '접수일'], ['contract', '계약일'], ['dep', '보증금'], ['rent', '월세'], ['size', '면적']];

export function snap(list) {
  const o = {};
  for (const c of list) {
    if (c.mine) continue;
    o[c.id] = { apply: c.apply, contract: c.contract, dep: c.dep, rent: c.rent, size: c.size, asm: !!(c.assumed?.price || c.depAsm) };
  }
  return o;
}

export function diffSnap(a, b) {
  const out = [];
  for (const id of Object.keys(b)) {
    const x = a[id], y = b[id];
    if (!x) continue;
    for (const [k, label] of CHG_FIELDS) if (x[k] != null && y[k] != null && x[k] !== y[k]) out.push({ id, k, label, from: x[k], to: y[k] });
    if (x.asm && !y.asm) out.push({ id, k: 'asm', label: '금액', from: '추정', to: '공고 확정' });
  }
  return out;
}

// 처음 본 날을 붙인다. store = { 'id|k|to': 'YYYY-MM-DD' } → { list, store }
export function stampChanges(diffs, store = {}, now) {
  const next = {}, list = [];
  for (const d of diffs) {
    const key = `${d.id}|${d.k}|${d.to}`;
    next[key] = store[key] || now;
    list.push({ ...d, key, at: next[key] });
  }
  return { list: list.sort((a, b) => b.at.localeCompare(a.at)), store: next };
}

const won = n => n >= 10000 ? `${Math.floor(n / 10000)}억${n % 10000 ? ' ' + (n % 10000).toLocaleString('ko-KR') + '만' : ''}` : `${n.toLocaleString('ko-KR')}만`;
export function chgText(d) {
  if (d.k === 'asm') return '금액이 공고로 확정됐어요';
  const f = v => d.k === 'dep' || d.k === 'rent' ? won(v) : d.k === 'size' ? `${v}㎡` : v;
  return `${d.label} ${f(d.from)} → ${f(d.to)}`;
}
