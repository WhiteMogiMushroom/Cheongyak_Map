import test from 'node:test'; import assert from 'node:assert/strict';
import { COMPLEXES } from '../src/data.js';
import { PROFILE0, checkElig, checkLoan, score, payPts, kidDiff, checkLoanNewborn, progOf } from '../src/elig.js';
import { moneyAt, DEFAULTS } from '../src/calc.js';

const C = id => COMPLEXES.find(c => c.id === id);
const P = v => ({ ...PROFILE0, homeless: true, seoul: true, ...v });
const ok = (c, p, k) => checkElig(c, p).checks.find(x => x.k === k).ok;

test('행복주택 2인 맞벌이 소득 상한 939만', () => {
  const c = C('hyochang');
  assert.equal(progOf(c), 'happy');
  assert.equal(ok(c, P({ inc1: 6000, inc2: 5000 }), '소득'), true);     // 월 916.7만
  assert.equal(ok(c, P({ inc1: 6000, inc2: 5400 }), '소득'), false);    // 월 950만
});
test('외벌이 2인은 110% 기준', () => {
  assert.equal(ok(C('hyochang'), P({ inc1: 7700 }), '소득'), true);     // 641.7 ≤ 645.3
  assert.equal(ok(C('hyochang'), P({ inc1: 7800 }), '소득'), false);    // 650 > 645.3
});
test('자산·자동차·무주택', () => {
  const c = C('hyochang');
  assert.equal(ok(c, P({ assets: 34500 }), '총자산'), true);
  assert.equal(ok(c, P({ assets: 34501 }), '총자산'), false);
  assert.equal(ok(c, P({ car: 4600 }), '자동차'), false);
  assert.equal(checkElig(c, P({ homeless: false })).ok, false);
});
test('혼인 7년 초과는 자녀 없으면 미달', () => {
  const y = new Date().getFullYear() - 8;
  assert.equal(ok(C('hyochang'), P({ status: 'married', marry: `${y}-01` }), '신혼 요건'), false);
  assert.equal(ok(C('hyochang'), P({ status: 'married', marry: `${y}-01`, kids: 1 }), '신혼 요건'), true);
});
test('버팀목: 합산 7,500만 또는 신청인 5,000만', () => {
  assert.equal(checkLoan(P({ inc1: 4000, inc2: 3500 })).ok, true);
  assert.equal(checkLoan(P({ inc1: 6000, inc2: 4500 })).ok, true);
  assert.equal(checkLoan(P({ inc1: 6000, inc2: 5500 })).ok, false);
  assert.equal(checkLoanNewborn(P({ inc1: 6000, inc2: 5500 })).ok, true);   // 맞벌이 2억
  assert.equal(checkLoanNewborn(P({ inc1: 14000 })).ok, false);             // 외벌이 1.3억
});
test('배점: 납입 횟수 구간', () => {
  assert.deepEqual([0, 5, 6, 11, 12, 23, 24, 100].map(payPts), [0, 0, 1, 1, 2, 2, 3, 3]);
});
test('배점: SH 자치구 1순위·거주 3년', () => {
  const s1 = score(C('hyochang'), P({ gu: '용산', liveYears: 3, payCount: 24 }));
  assert.equal(s1.rank, 1); assert.equal(s1.total, 6);
  const s2 = score(C('hyochang'), P({ gu: '마포', liveYears: 2, payCount: 12 }));
  assert.equal(s2.rank, 2); assert.equal(s2.total, 3);
  assert.equal(score(C('hyochang'), P({ seoul: false })).rank, 3);
  assert.equal(score(C('mirinae'), P({})), null);    // 장기전세는 배점 대상 아님
});
test('아이가 생기면: 소득 상한이 오르는 단지가 생김', () => {
  const p = P({ inc1: 8000 });            // 외벌이 월 666.7만: 2인 110% 초과, 3인 100% 이하
  const d = kidDiff(COMPLEXES, p);
  assert.ok(d.rows.some(x => x.c.id === 'hyochang' && x.before === false && x.after === true));
  assert.equal(d.P2.kids, 1);
});
test('돈 계산: SH 계약금 20% · 대출 80%', () => {
  const c = { dep: 10000, rent: 40, sup: 'SH' };
  const m = moneyAt(c, { ...DEFAULTS, furn: 0 }, 0.8);
  assert.equal(m.contractCash, 2000); assert.equal(m.loanAmt, 8000); assert.equal(m.balanceCash, 0);
  assert.equal(m.cashTotal, 2000);
  assert.ok(Math.abs(m.interest - 8000 * 0.025 / 12) < 1e-9);
});

test('총자산에는 자동차도 들어감 (총자산 = 부동산+자동차+금융+기타−부채)', () => {
  const c = COMPLEXES.find(x => x.type === 'SH 행복주택');
  const r = checkElig(c, { ...PROFILE0, inc1: 3000, assets: 33000, car: 2000 });
  assert.equal(r.checks.find(x => x.k === '총자산').ok, false);
});
