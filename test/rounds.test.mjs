// 일정 탭: 공고별 묶기 · 날짜별 일정
import test from 'node:test';
import assert from 'node:assert/strict';
import { roundsOf, eventsOf, eventsIn, roundTitle, mdw, span } from '../src/rounds.js';

const base = { sup: 'SH', type: 'SH 행복주택', pan: '○', contract: '2027-06-09', movein: '2027-07-01' };
const mk = (id, o = {}) => ({ ...base, id, name: id + '단지', apply: '2027-01-11', applyEnd: '2027-01-13', fixed: true, next: 'SH 2026년 3차 (2026.12.23 공고)', docsDue: ['2027-02-01', '2027-02-03'], winner: '2027-05-28', ...o });

test('다가오는 접수: 같은 공고끼리 묶고 접수일순, 마감일까지 남긴다', () => {
  const L = [mk('a'), mk('b'), mk('c', { sup: 'LH', apply: '2027-01-04', applyEnd: '2027-01-06' }), mk('x', { pan: '✕' }), mk('d', { type: 'SH 장기전세Ⅱ' })];
  const r = roundsOf(L, '2027-01-06');
  assert.deepEqual(r.map(x => x.list.map(c => c.id)), [['c'], ['a', 'b'], ['d']]);
  assert.equal(r[1].title, 'SH 2026년 3차 행복주택');
  assert.equal(roundsOf(L, '2027-01-07').length, 2);
  assert.equal(roundTitle({ next: '수시 (물량 적음)', name: '통합공공임대' }), '통합공공임대');
});

test('날짜별 일정: 같은 공고는 한 줄, 기간 가운데 날에도 나오고, 추정을 가린다', () => {
  const ev = eventsOf([mk('a'), mk('b'), mk('e', { fixed: false, apply: '2027-06-15', applyEnd: undefined, docsDue: null, winner: null })]);
  const mid = eventsIn(ev, '2027-01-12');
  assert.deepEqual(mid.map(e => [e.k, e.list.length, e.est]), [['apply', 2, false]]);
  assert.equal(eventsIn(ev, '2027-01-14').length, 0);
  assert.equal(eventsIn(ev, '2027-06-15')[0].est, true);
  assert.equal(ev.find(e => e.k === 'contract').est, true);   // 계약·입주는 공고 자료로 바뀐 단지만 확정
  assert.deepEqual(eventsIn(ev, '2027-02-01', '2027-02-28').map(e => e.k), ['docs']);
});

test('접수가 끝난 회차의 발표일은 신청한 단지만 달력에 남는다', () => {
  const past = { ...mk('a') }, now = { ...mk('a'), fixed: false, apply: '2027-06-15', applyEnd: undefined, docsDue: null, winner: null, pastRound: past };
  const win = log => eventsOf([now], log).filter(e => e.k === 'winner').map(e => e.d);
  assert.deepEqual(win([]), []);
  assert.deepEqual(win([{ cid: 'a', at: '2027-01-12', stage: 'applied' }]), ['2027-05-28']);
  assert.deepEqual(win([{ cid: 'a', at: '2027-01-12', stage: 'lose' }]), []);
});

test('날짜 표기: 요일과 기간', () => {
  assert.equal(mdw('2027-01-04'), '1.4(월)');
  assert.equal(span('2027-01-04', '2027-01-06'), '1.4(월)~1.6(수)');
  assert.equal(span('2027-01-04', '2027-01-04'), '1.4(월)');
});
