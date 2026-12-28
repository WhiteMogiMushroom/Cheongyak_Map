// 1지망 고르기: 같은 공고 안에서는 한 곳만 신청할 수 있어, 내 조건으로 어디가 나은지 순서를 매긴다 (화면 없는 순수 로직)
// 순서: ① 자격 ② 자금 ③ 바로 입주할 호수 ④ 위치 기준(면적별 역 도보·출퇴근) ⑤ 우선공급 순위 ⑥ 당첨 가능성 ⑦ 월 주거비
import { verdict, score } from './elig.js';
import { fmt1 } from './calc.js';

export function rankFirst(list, R, P, extraOf = () => ({})) {
  const rows = list.map(c => {
    const r = R[c.id], v = verdict(c, r, P, extraOf(c.id)), s = score(c, P), o = c.offer;
    const eligible = v.e.ok !== false, money = !!r?.feasible, now = o ? o.now > 0 : null;
    const why = [], warn = [];
    if (!eligible) warn.push(`${v.e.checks.find(x => x.ok === false)?.k || '자격'} 미달`);
    if (eligible && v.e.ok === null) warn.push('자격 정보 일부 빠짐');
    if (!money && r?.hasPrice) warn.push('자금 부족');
    if (now === false) warn.push(`바로 입주할 집 없음 · 예비 ${o.wait}명`);
    if (o?.now > 0) why.push(`바로 입주 ${o.now}호`);
    if (r?.critPass) why.push('위치 기준 충족'); else if (r?.crit) warn.push('위치 기준 미달');
    if (s?.rank === 1) why.push('우선 1순위');
    if (s?.under2 && s.rank <= 2) why.push('2세 미만 자녀 우선');
    if (v.ch?.p != null) why.push(`당첨 가능성 ${v.t.replace('당첨 ', '')}`);
    if (r?.hasPrice) why.push(`월 ${fmt1(r.monthly)}만`);
    if (r?.mainTime != null) why.push(`${(r.mainName || '').replace(/역$/, '')} ${r.mainTime}분`);
    const key = [eligible ? 0 : 1, money ? 0 : 1, now === false ? 1 : 0, r?.critPass ? 0 : 1, s?.rank === 1 ? 0 : 1, -(v.ch?.p ?? 0), r?.monthly ?? 999];
    return { c, key, why, warn, ok: eligible && money };
  });
  const cmp = (a, b) => { for (let i = 0; i < a.key.length; i++) if (a.key[i] !== b.key[i]) return a.key[i] - b.key[i]; return 0; };
  return rows.sort(cmp);
}
