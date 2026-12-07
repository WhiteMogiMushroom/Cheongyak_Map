// 데이터 검증: 손으로 고친 src/data.js·src/comp.js 의 실수를 빌드 전에 잡는다.
// 사용: node scripts/validate.mjs   (문제 있으면 종료 코드 1)
import { COMPLEXES, STATIONS, LINES, SCHED } from '../src/data.js';
import { PAN_ORDER } from '../src/calc.js';

export function validate(list = COMPLEXES) {
  const errs = [], warns = [];
  const E = (c, m) => errs.push(`${c.id}: ${m}`), W = (c, m) => warns.push(`${c.id}: ${m}`);
  const ids = new Set();
  const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s));
  for (const c of list) {
    if (!c.id) { errs.push(`id 없음: ${c.name}`); continue; }
    if (ids.has(c.id)) E(c, 'id 중복'); ids.add(c.id);
    for (const k of ['name', 'area', 'type', 'pan']) if (!c[k]) E(c, `${k} 없음`);
    if (c.pan && !(c.pan in PAN_ORDER)) E(c, `판정 값 이상: ${c.pan}`);
    if (!(c.size > 0)) E(c, '면적 없음');
    else if (c.size < 20 || c.size > 100) W(c, `면적 ${c.size}㎡ 확인`);
    // 좌표: 수도권 범위
    if (c.lat != null && !(c.lat > 37.2 && c.lat < 37.9 && c.lng > 126.6 && c.lng < 127.3)) E(c, `좌표가 수도권 밖: ${c.lat}, ${c.lng}`);
    if (c.st && !STATIONS[c.st]) E(c, `역 이름이 STATIONS에 없음: ${c.st}`);
    // 일정: 순서가 공고 ≤ 접수 ≤ 계약 ≤ 입주
    const seq = ['notice', 'apply', 'contract', 'movein'].filter(k => c[k]);
    for (const k of seq) if (!isDate(c[k])) E(c, `${k} 날짜 형식: ${c[k]}`);
    for (let i = 1; i < seq.length; i++) if (c[seq[i - 1]] > c[seq[i]]) E(c, `일정 순서: ${seq[i - 1]} ${c[seq[i - 1]]} > ${seq[i]} ${c[seq[i]]}`);
    for (const k of ['apply', 'contract', 'movein']) if (!c[k]) E(c, `${k} 없음`);
    if (c.sched && !SCHED[c.sched]) E(c, `일정 근거 없음: ${c.sched}`);
    if (c.checked && !isDate(c.checked)) E(c, `checked 날짜 형식: ${c.checked}`);
    // 가격
    if (c.dep != null) {
      if (!(c.dep > 0)) E(c, `보증금 이상: ${c.dep}`);
      if (c.rent == null || c.rent < 0) E(c, `월세 이상: ${c.rent}`);
      if (c.dep > 100000) W(c, `보증금 ${c.dep}만 (10억 초과) 단위 확인`);
      if (c.rent > 200) W(c, `월세 ${c.rent}만 단위 확인`);
    }
    // 경로
    for (const [k, legs] of Object.entries(c.routes || {})) for (const l of legs) {
      if (l[0] === 'S') { if (!LINES[l[1]]) E(c, `${k} 경로 노선 없음: ${l[1]}`); for (const s of [l[2], l[3]]) if (!STATIONS[s]) E(c, `${k} 경로 역 없음: ${s}`); }
      if (l[0] === 'W' && l[2] && !STATIONS[l[2]]) E(c, `${k} 경로 역 없음: ${l[2]}`);
      if ((l[0] === 'W' && !(l[1] >= 0)) || (l[0] === 'S' && !(l[4] > 0))) E(c, `${k} 경로 시간 이상`);
    }
  }
  return { errs, warns };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { errs, warns } = validate();
  warns.forEach(w => console.warn('⚠', w));
  errs.forEach(e => console.error('✕', e));
  console.log(`단지 ${COMPLEXES.length}곳 · 오류 ${errs.length} · 경고 ${warns.length}`);
  process.exit(errs.length ? 1 : 0);
}
