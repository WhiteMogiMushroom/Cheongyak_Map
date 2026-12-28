// 빠른 필터 판정 (화면 없는 순수 로직, 테스트용으로 분리)
import { QUICK_FILTERS } from './config.js';
import { ls } from './route.js';
import { APT } from './apt.js';
import { latestComp } from './comphist.js';
import { estList } from './calc.js';

export const TEST = {
  monthly: (c, r, v) => r.hasPrice && r.monthly <= v,
  walk: (c, r, v) => c.walk != null && c.walk <= v,
  commute: (c, r, v) => r.mainTime != null && r.mainTime <= v,
  movein: (c, r, v) => !!c.movein && c.movein.slice(0, 7) <= v,
  live: c => !!(c.liveFrom || c.offer),   // LH 공고 실제값 또는 SH 공고문 표 값
  noest: (c, r) => estList(c, r).length === 0,
  area: (c, r, v) => (c.exArea || c.size) >= v,
  comp: (c, r, v) => { const l = latestComp(c); return !!l?.mine && l.ratio <= v; },
  park: (c, r, v) => { const a = APT[c.id]; return !!(a?.park && a?.hh) && a.park / a.hh >= v; },
};
// 사용자 값 + 운용자 기본값 합치기
export function qfConfig(user = ls.get('qf', {})) {
  return QUICK_FILTERS.map(f => ({ ...f, v: user[f.id]?.v ?? f.v, on: user[f.id]?.on ?? f.on }));
}
export const qfPass = (cfg, active, c, r) => cfg.every(f => !active.has(f.id) || TEST[f.id](c, r, f.v));

