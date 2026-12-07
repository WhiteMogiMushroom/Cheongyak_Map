import { COMPLEXES } from './data.js';

// 공고에 실제 임대조건·일정이 붙어 오면 그 단지 값을 바꾼다 (이름으로 이어진 단지만)
// COMPLEXES 객체를 직접 고치고, main.jsx 가 ver 로 다시 계산한다.
export function applyLive(n, list = COMPLEXES) {
  let changed = 0;
  for (const x of n?.items || []) {
    for (const m of x.match || []) {
      if (m.how !== 'name') continue;
      const c = list.find(c => c.id === m.id);
      if (!c || c.liveFrom) continue;
      const units = (x.supply || []).filter(u => u.dep != null && u.rent != null);
      const u = units.sort((a, b) => Math.abs((a.area || c.size) - c.size) - Math.abs((b.area || c.size) - c.size))[0];
      let hit = false;
      if (u && c.dep != null) {
        c.dep = u.dep; c.rent = u.rent; if (u.area) c.size = Math.round(u.area); if (u.supply) c.supply = Math.round(u.supply * 10) / 10;
        c.assumed = { ...c.assumed, price: false, size: false }; c.depAsm = false;
        c.priceSrc = '공고 실제값 (자동)'; hit = true;
      }
      const a = x.detail?.apply?.[0];
      if (a && a <= c.contract) { c.apply = a; if (x.date && x.date <= a) c.notice = x.date; hit = true; }
      if (x.detail?.contract && x.detail.contract >= c.apply && x.detail.contract <= c.movein) { c.contract = x.detail.contract; hit = true; }
      if (hit) { c.liveFrom = { id: x.id, title: x.title, url: x.url, date: x.date }; c.checked = x.date || c.checked; changed++; }
    }
  }
  return changed;
}

