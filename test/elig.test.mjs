import test from 'node:test'; import assert from 'node:assert/strict';
import { COMPLEXES } from '../src/data.js';
import { PROFILE0, checkElig, checkLoan, score, payPts, kidDiff, checkLoanNewborn, progOf } from '../src/elig.js';
import { moneyAt, DEFAULTS } from '../src/calc.js';

const C = id => COMPLEXES.find(c => c.id === id);
const P = v => ({ ...PROFILE0, homeless: true, seoul: true, ...v });
const ok = (c, p, k) => checkElig(c, p).checks.find(x => x.k === k).ok;

test('행복주택 2인 맞벌이 소득 상한: SH 2026년 3차 공고문 762.6만 (120%, 2인 +10%p)', () => {
  const c = C('hyochang');
  assert.equal(progOf(c), 'happy');
  assert.equal(ok(c, P({ inc1: 5000, inc2: 4100 }), '소득'), true);     // 월 758.3만
  assert.equal(ok(c, P({ inc1: 5000, inc2: 4200 }), '소득'), false);    // 월 766.7만
});
test('3·4인 맞벌이 신혼은 120%, 4인은 공고문 4인 표', () => {
  const c = C('hyochang');
  assert.equal(ok(c, P({ inc1: 6000, inc2: 5700, kids: 1 }), '소득'), true);   // 975 ≤ 980.2
  assert.equal(ok(c, P({ inc1: 6000, inc2: 5800, kids: 1 }), '소득'), false);  // 983.3
  assert.equal(ok(c, P({ inc1: 6400, inc2: 6200, kids: 2 }), '소득'), true);   // 1,050 ≤ 1,056.3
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
  assert.equal(score(C('maeip2'), P({})), null);     // 매입임대는 배점 계산 안 함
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

test('한 줄 요약 · 기준까지 여유', async () => {
  const { oneLine, margins, PROFILE0 } = await import('../src/elig.js');
  const { COMPLEXES } = await import('../src/data.js');
  const c = COMPLEXES.find(x => x.id === 'nokbeon');
  const P = { ...PROFILE0, inc1: 4800, inc2: 4200, assets: 20000, car: 1000, seoul: true, gu: '은평', liveYears: 4, payCount: 30 };
  const o = oneLine(c, { hasPrice: true, feasible: true }, P, {});
  assert.equal(o.parts[0].t, '자격 충족');
  assert.equal(o.parts[1].t, '우선 1순위 · 배점 6/6');
  assert.match(o.parts[2].t, /^최근 경쟁률 [\d.]+:1$/);
  const bad = oneLine(c, { hasPrice: true, feasible: true }, { ...P, inc1: 9000 }, {});
  assert.equal(bad.parts[0].t, '소득 미달'); assert.equal(bad.result.tone, 'bad');
  const m = margins(P), h = m.find(x => x.prog === 'happy');
  assert.equal(Math.round(h.inc.lim * 10) / 10, 762.6); assert.equal(Math.round(h.inc.left), 13);
  assert.equal(h.asset.left, 34500 - 21000);
  assert.equal(margins(PROFILE0), null);
});
test('2023.3.28 이후 출생 자녀: 소득 110~140% · 자산·자동차 상한 (SH 2026년 3차 공고문 표)', async () => {
  const { happyAsset } = await import('../src/elig.js');
  const c = C('hyochang'), L = p => checkElig(c, P(p)).checks.find(x => x.k === '소득').text;
  assert.match(L({ inc1: 9000, kids: 1, nb: 1 }), /상한 899만.*3인 신혼 110%/);              // 8,985,272원
  assert.match(L({ inc1: 6000, inc2: 5000, kids: 1, nb: 1 }), /상한 1,062만.*3인 맞벌이 신혼 130%/);   // 10,618,958원
  assert.match(L({ inc1: 6000, inc2: 5000, kids: 2, nb: 1 }), /4인 맞벌이 신혼 140%/);        // 12,323,083원
  assert.deepEqual(happyAsset(P({ kids: 1, nb: 1 })), [37900, 4996]);
  assert.deepEqual(happyAsset(P({ kids: 2, nb: 2 })), [41300, 5451]);
  assert.deepEqual(happyAsset(P({ kids: 1, newborn: true })), [37900, 4996]);                // 예전 기록
  assert.deepEqual(happyAsset(P({ kids: 1 })), [34500, 4542]);
});
test('공고문 소득기준 표 읽기 → 앱 기준과 비교·맞추기', async () => {
  const fs = await import('node:fs');
  const { shIncome } = await import('../src/overlay.js');
  const { applyIncomeTable } = await import('../src/elig.js');
  const t = shIncome(fs.readFileSync(new URL('./fixtures/sh-income-layout.txt', import.meta.url), 'utf8'));
  assert.deepEqual(t['100'], [4576036, 6452897, 8168429, 8802202, 9326985]);
  assert.deepEqual(t['120'], [null, 7626151, 9802115, 10562642, 11192382]);
  assert.deepEqual(applyIncomeTable(t), []);                                   // 3차 공고 = 앱 기준
  const next = { '100': [0, 6600000, 8400000, 9000000, 9500000] };              // 다음 해 표가 올라가면
  const d = applyIncomeTable(next);
  assert.deepEqual(d.map(x => x.n), [2, 3, 4, 5]);
  assert.equal(ok(C('hyochang'), P({ inc1: 7900 }), '소득'), true);           // 658만 ≤ 660만 (전엔 645.3만)
  applyIncomeTable(t);                                                          // 되돌림
  assert.equal(ok(C('hyochang'), P({ inc1: 7900 }), '소득'), false);
});
test('2세 미만 자녀: SH 우선공급 1·2순위 안에서 먼저 선정 (표시만, 가능성 숫자는 그대로)', () => {
  const c = C('hyochang');
  const s = score(c, P({ kids: 1, under2: true, gu: '마포', liveYears: 4, payCount: 30 }));
  assert.ok(s.under2); assert.match(s.why, /2세 미만 자녀 우선 선정/);
  assert.equal(score(c, P({ kids: 0, under2: true })).under2, false);   // 자녀가 없으면 무시
});
