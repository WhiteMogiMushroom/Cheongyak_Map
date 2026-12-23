// 직접 추가한 단지 (이 기기 localStorage 'mine' + 백업에만). 앱 단지와 같은 계산을 받도록 같은 모양으로 바꾼다.
// 입력 단위: 보증금·관리비 만원, 월세 만원, 면적 ㎡(전용), 도보 분
export const MINE_TYPES = ['SH 행복주택', 'LH 행복주택', 'SH 장기전세Ⅱ', 'SH 매입임대', 'LH 국민임대', 'LH 통합공공임대', '청년안심주택'];
const addMonths = (ds, n) => { const d = new Date(ds + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 10); };
const num = v => v === '' || v == null || isNaN(+v) ? null : +v;

// 입력이 쓸 만한지: 빠진 칸 이름 목록 (비면 저장 가능)
export function mineMissing(m) {
  const miss = [];
  if (!(m.name || '').trim()) miss.push('이름');
  if (!(num(m.size) > 0)) miss.push('전용면적');
  if (num(m.dep) == null) miss.push('보증금');
  if (num(m.rent) == null) miss.push('월세');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(m.apply || '')) miss.push('접수일');
  return miss;
}

export function mineToComplex(m) {
  const type = MINE_TYPES.includes(m.type) ? m.type : MINE_TYPES[0];
  const lat = num(m.lat), lng = num(m.lng), walk = num(m.walk);
  const contract = /^\d{4}-\d{2}-\d{2}$/.test(m.contract || '') ? m.contract : addMonths(m.apply, 5);
  const movein = /^\d{4}-\d{2}-\d{2}$/.test(m.movein || '') ? m.movein : addMonths(contract, 1);
  const mgmt = num(m.mgmt);
  return {
    id: m.id, mine: true, pan: '○', kind: '', area: (m.area || '').trim() || '직접 추가',
    name: m.name.trim(), sub: (m.addr || '').trim() || '주소 미입력', type, sup: type.startsWith('LH') ? 'LH' : 'SH',
    size: num(m.size), st: (m.st || '').trim().replace(/역$/, ''), walk: walk ?? 10,
    ...(lat != null && lng != null ? { lat, lng } : {}),
    dep: num(m.dep), rent: num(m.rent), mgmt: mgmt ?? 0, mgmtAsm: mgmt == null,
    apply: m.apply, contract, movein, notice: null,
    next: '직접 넣은 일정', dev: '-', memo: (m.memo || '').trim() || '-', priceSrc: '직접 입력',
    assumed: { ...(walk == null ? { loc: true } : {}), ...(m.contract ? {} : { sched: true }) },
  };
}

// COMPLEXES(같은 배열)에서 예전 직접 추가 단지를 빼고 지금 목록을 넣는다. 넣은 수를 돌려줌
export function syncMine(list, mines) {
  for (let i = list.length - 1; i >= 0; i--) if (list[i].mine) list.splice(i, 1);
  let n = 0;
  for (const m of mines || []) { if (!m?.id || mineMissing(m).length) continue; list.push(mineToComplex(m)); n++; }
  return n;
}
export const newMineId = () => 'u_' + Date.now().toString(36);
