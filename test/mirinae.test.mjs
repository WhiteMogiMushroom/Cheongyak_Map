// 제9차 미리내집: 공급표 합계 · 분할납부와 대출 계산 · 자격과 배점 · 이번 회차에 없는 단지
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COMPLEXES } from '../src/data.js';
import { MR9_NEW, MR9_RE, MR9_ALL } from '../src/mirinae9.js';
import { moneyAt, DEFAULTS, BANK_RATE } from '../src/calc.js';
import { score, jeonseAsset, checkLoan, chance, PROFILE0 } from '../src/elig.js';
import { applySHSched, applyFixed } from '../src/overlay.js';

const C = id => COMPLEXES.find(c => c.id === id), sum = L => L.reduce((a, r) => a + r[3], 0), names = L => new Set(L.map(r => r[0] + r[1])).size;
test('제9차 공급표: 세대수·단지 수가 보도 합계와 같다', () => {
  assert.deepEqual([sum(MR9_NEW), names(MR9_NEW), sum(MR9_RE), names(MR9_RE)], [387, 6, 436, 81]);
  assert.equal(MR9_ALL.filter(x => x.dep > 40000).reduce((a, x) => a + x.n, 0), 769);                 // 4억 초과 769세대 (MTN)
  for (const [gu, n] of [['서초구', 164], ['강남구', 68], ['강서구', 68], ['강동구', 38]]) assert.equal(sum(MR9_RE.filter(r => r[0] === gu)), n);
});
test('앱 카드의 전세금·세대수가 공급표와 같다', () => {
  for (const [id, name] of [['mapofirst', '힐스테이트 마포더퍼스트'], ['mapofirst44', '힐스테이트 마포더퍼스트'], ['lachels', '마포자이힐스테이트 라첼스']]) {
    const c = C(id), x = MR9_ALL.find(x => x.name === name && x.size === c.size);
    assert.deepEqual([c.dep, c.offer.n], [x.dep, x.n], id);
  }
});
test('미리내집 자금: 계약금 10% · 30% 유예 · 4억 초과는 은행 금리', () => {
  const m = moneyAt(C('mapofirst'), { ...DEFAULTS, furn: 0 }, 0.8), near = (a, b) => assert.ok(Math.abs(a - b) < 0.1, `${a} ≠ ${b}`);
  near(m.contractCash, 6466.2); near(m.deferAmt, 19398.6); assert.equal(m.loanAmt, 25000);
  near(m.contractCash + m.deferAmt + m.loanAmt + m.balanceCash, 64662);                                // 나눈 돈의 합 = 보증금
  assert.equal(m.rate, BANK_RATE); near(m.interest, 93.75); near(m.deferInt, 44.1);
  near(m.monthly, m.interest + m.deferInt + m.mgmt);
  assert.equal(moneyAt(C('mapofirst'), { ...DEFAULTS, rate: 5 }, 0.8).rate, 5);
  const h = moneyAt(C('hyochang'), DEFAULTS, 0.8);                                                     // 행복주택은 그대로
  assert.deepEqual([h.policy, h.rate, h.deferAmt, h.deferInt], [true, DEFAULTS.rate, 0, 0]);
});
test('미리내집 배점·자산·대출·가능성', () => {
  const P = { ...PROFILE0, inc1: 4000 }, c = C('mapofirst');
  assert.equal(score(c, { ...P, liveYears: 10, payCount: 120 }).total, 10);
  assert.equal(score(c, { ...P, liveYears: 3, payCount: 35 }).total, 3);
  assert.equal(score(c, { ...P, seoul: false }), null);
  assert.deepEqual([jeonseAsset(P), jeonseAsset({ ...P, kids: 1, nb: 1 }), jeonseAsset({ ...P, kids: 2, nb: 1 })], [[66200, 4542], [72800, 4996], [79400, 5451]]);
  assert.equal(checkLoan(P).ok, true); assert.equal(checkLoan(P, c).ok, false); assert.equal(checkLoan(P, C('hyochang')).ok, true);
  assert.equal(chance(c, null).ratio, 46.1);
});
test('제9차 공급표에 없는 단지는 이번 접수일을 받지 않는다', () => {
  const x = { src: 'SH', id: 'SH-1', title: '제9차 장기전세주택2(미리내집) 입주자 모집 공고(2026. 12. 21.)', url: 'u', date: '2026-12-21', detail: { notice: '2026-12-21', apply: ['2027-01-04', '2027-01-06'], winner: '2027-05-31' } };
  const c = structuredClone(C('mirinae'));
  assert.equal(applySHSched({ items: [x] }, [c], '2026-12-31'), 0);
  assert.equal(applyFixed(c), false); assert.notEqual(c.apply, '2027-01-04');
  assert.equal(applySHSched({ items: [{ ...x, title: x.title.replace('9', '10'), detail: { ...x.detail, apply: ['2027-04-05', '2027-04-07'] } }] }, [c], '2026-12-31'), 1);
});
