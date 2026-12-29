// 일정 탭: 단지별 날짜를 공고(회차)별로 묶는다. 같은 공고 = 같은 공급처 · 접수일 · 제도 (todof.js sameRound 와 같은 기준)
import { progOf } from './elig.js';
import { applyFixed } from './overlay.js';

export const KINDS = { apply: '접수', docsAnn: '서류 대상 발표', docs: '서류 제출', winner: '당첨 발표', contract: '계약', movein: '입주' };

// 'SH 2026년 3차 (2026.12.23 공고 · 접수 1.11~13)' → 'SH 2026년 3차'. 남는 말이 '수시'처럼 짧으면 단지 이름
export const roundTitle = c => {
  const t = String(c.next || '').split(' (')[0].trim();
  if (t.length < 4) return c.name;
  return /차$/.test(t) && /행복주택/.test(c.type || '') ? `${t} 행복주택` : t;
};
const shown = c => c.pan !== '✕' && c.pan !== '참고' && c.apply;
const keyOf = c => `${c.sup}|${c.apply}|${progOf(c)}`;

// 아직 접수가 끝나지 않은 공고, 접수일순
export function roundsOf(list, now) {
  const m = new Map();
  for (const c of list) {
    if (!shown(c) || (c.applyEnd || c.apply) < now) continue;
    const k = keyOf(c);
    if (!m.has(k)) m.set(k, { key: k, title: roundTitle(c), c, apply: c.apply, end: c.applyEnd || c.apply, fixed: applyFixed(c), list: [] });
    m.get(k).list.push(c);
  }
  return [...m.values()].sort((a, b) => a.apply.localeCompare(b.apply) || b.fixed - a.fixed || b.list.length - a.list.length);
}

// 달력에 넣을 일정: 같은 공고의 같은 날 같은 일은 한 줄. est = 공고로 확인 안 된 날짜
// 접수가 끝난 회차(pastRound)의 서류·발표·계약은 신청한 단지만 (log: 내 청약 기록)
export function eventsOf(list, log = []) {
  const m = new Map();
  const put = (c, r, k, d, end) => {
    if (!d) return;
    const est = k === 'contract' || k === 'movein' ? !r.liveFrom : !applyFixed(r), id = `${keyOf({ ...c, apply: r.apply })}|${k}|${d}|${end || d}`;
    if (!m.has(id)) m.set(id, { id, k, d, end: end || d, est, title: roundTitle({ ...r, name: c.name, type: c.type }), list: [] });
    m.get(id).list.push(c);
  };
  const all = (c, r) => {
    put(c, r, 'apply', r.apply, r.applyEnd); put(c, r, 'docsAnn', r.docsAnn); put(c, r, 'docs', r.docsDue?.[0], r.docsDue?.[1]);
    put(c, r, 'winner', r.winner); put(c, r, 'contract', r.contract); put(c, r, 'movein', r.movein);
  };
  for (const c of list) {
    if (!shown(c)) continue;
    all(c, c);
    const p = c.pastRound;
    if (p && log.some(e => e.cid === c.id && e.stage !== 'lose' && e.at <= (p.applyEnd || p.apply))) all(c, p);
  }
  const order = Object.keys(KINDS);
  return [...m.values()].sort((a, b) => a.d.localeCompare(b.d) || order.indexOf(a.k) - order.indexOf(b.k));
}

// from ~ to 사이에 하루라도 걸치는 일정
export const eventsIn = (ev, from, to = from) => ev.filter(e => e.d <= to && e.end >= from);

const DOW = '일월화수목금토';
export const mdw = s => `${+s.slice(5, 7)}.${+s.slice(8)}(${DOW[new Date(s + 'T00:00:00Z').getUTCDay()]})`;
export const span = (a, b) => !b || a === b ? mdw(a) : `${mdw(a)}~${mdw(b)}`;
