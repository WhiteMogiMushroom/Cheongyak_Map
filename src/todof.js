import { COMPLEXES } from './data.js';
import { daysUntil } from './calc.js';

// 관심(★) 단지 → 없으면 순위 안 단지·최우선(◎)
export function targetsOf(R, fav) {
  const ok = c => !R[c.id].excluded && !['✕', '참고'].includes(c.pan);
  const f = COMPLEXES.filter(c => fav.has(c.id) && ok(c));
  return f.length ? { list: f, from: 'fav' } : { list: COMPLEXES.filter(c => ok(c) && (R[c.id].rank || c.pan === '◎')), from: 'auto' };
}
// 접수일이 가장 가까운 묶음 (같은 날 접수하는 단지들)
export function nextApply(list) {
  const up = list.filter(c => c.apply && daysUntil(c.apply) >= -3).sort((a, b) => a.apply.localeCompare(b.apply));
  if (!up.length) return null;
  return { date: up[0].apply, d: daysUntil(up[0].apply), list: up.filter(c => c.apply === up[0].apply) };
}

