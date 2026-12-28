import test from 'node:test'; import assert from 'node:assert/strict';
import { COMPLEXES } from '../src/data.js';
import { DEFAULTS, calcAll } from '../src/calc.js';
import { DEFAULT_PLACES } from '../src/route.js';

const R = calcAll(DEFAULTS, { places: DEFAULT_PLACES, cache: {} });

test('빠른 필터: 운용자 기본값 + 사용자 덮어쓰기, 켠 조건만 적용', async () => {
  const { qfConfig, qfPass } = await import('../src/quickf.js');
  const { QUICK_FILTERS } = await import('../src/config.js');
  const cfg = qfConfig({ monthly: { v: 60 }, area: { on: true } });
  assert.equal(cfg.length, QUICK_FILTERS.length);
  assert.equal(cfg.find(f => f.id === 'monthly').v, 60);
  assert.equal(cfg.find(f => f.id === 'area').on, true);
  assert.equal(cfg.find(f => f.id === 'walk').v, QUICK_FILTERS.find(f => f.id === 'walk').v);
  const all = COMPLEXES.filter(c => qfPass(cfg, new Set(), c, R[c.id]));
  assert.equal(all.length, COMPLEXES.length);
  const cheap = COMPLEXES.filter(c => qfPass(cfg, new Set(['monthly']), c, R[c.id]));
  assert.ok(cheap.length > 0 && cheap.every(c => R[c.id].monthly <= 60));
  const both = COMPLEXES.filter(c => qfPass(cfg, new Set(['monthly', 'walk']), c, R[c.id]));
  assert.ok(both.every(c => c.walk <= 10 && R[c.id].monthly <= 60));
  for (const f of cfg) assert.equal(typeof f.label(f.v), 'string');
});

test('다음 할 일: ★ 우선, 같은 날 접수 묶기', async () => {
  const { targetsOf, nextApply } = await import('../src/todof.js');
  const t = targetsOf(R, new Set(['dangsan', 'hyochang']));
  assert.equal(t.from, 'fav'); assert.deepEqual(t.list.map(c => c.id).sort(), ['dangsan', 'hyochang']);
  assert.equal(targetsOf(R, new Set()).from, 'auto');
  const n = nextApply(COMPLEXES.filter(c => c.pan === '◎'));
  assert.ok(n && n.list.every(c => c.apply === n.date));
});

test('압축 공유 링크: 되돌리면 같은 값, 예전 링크도 읽힘', async () => {
  const { encZ, decZ, enc } = await import('../src/share.js');
  const o = { ids: ['dangsan', 'hyochang'], m: { dangsan: '역 가까움 · 한글 메모' }, big: 'x'.repeat(2000) };
  const z = await encZ(o);
  assert.ok(z.startsWith('z') && z.length < 400);
  assert.deepEqual(await decZ(z), o);
  assert.deepEqual(await decZ(enc({ a: 1 })), { a: 1 });
});

test('기준판: 제도별 판정 묶음, 기준 연도 지나면 확인 권유', async () => {
  const { snapshot, yearStale, CRIT_VER, PROFILE0 } = await import('../src/elig.js');
  const s = snapshot({ ...PROFILE0, inc1: 5000, inc2: 4000 }, COMPLEXES);
  assert.ok('happy' in s && !('sale' in s));
  assert.equal(yearStale(new Date(CRIT_VER.year, 11, 1)), false);
  assert.equal(yearStale(new Date(CRIT_VER.year + 1, 3, 1)), true);
});

test('예비번호 흐름: 자료 단지는 앱 id, 속도·개월 계산', async () => {
  const { WAIT, WAIT_POSTS, waitRate, monthsFor } = await import('../src/waitflow.js');
  const ids = new Set(COMPLEXES.map(c => c.id));
  assert.ok(Object.keys(WAIT).length >= 15);
  for (const [id, rows] of Object.entries(WAIT)) { assert.ok(ids.has(id), id); for (const r of rows) { assert.ok(WAIT_POSTS[r[4]], r[4]); assert.ok(r[1] > 0 && r[3] >= 0); } }
  const w = waitRate('dangsan'); // 2025-2 예비 6차 4번까지 → 12개월 4번
  assert.ok(Math.abs(w.perMonth - 4 / 12) < 1e-9);
  assert.equal(monthsFor(2, w), 6);
  assert.equal(waitRate('nope'), null);
});

test('지난 경쟁률 요약 문구', async () => {
  const { compText, roundLabel } = await import('../src/comphist.js');
  assert.equal(compText({ id: 'dangsan' }), '228 : 1');
  assert.equal(compText({ id: 'hyochang' }), '81.1 : 1 (청년)');
  assert.equal(compText({ id: 'nope' }), '자료 없음');
  assert.equal(roundLabel('2024-1R'), '2024년 서울리츠');
});

// ---- 시작 안내 · 이름 검색 · 갱신 상태 · 당첨 뒤 일정 ----
import { searchMatch, feedHealth, winSteps, winIcs, needsOnboard } from '../src/flow.js';
test('이름 검색: 띄어쓰기·역 이름·동네', () => {
  const c = { name: '녹번역e편한세상캐슬', sub: '녹번동 · 은평로 220', area: '서울 은평', st: '녹번', type: 'SH 행복주택' };
  assert.ok(searchMatch(c, '녹번 e편한'));
  assert.ok(searchMatch(c, '녹번역'));
  assert.ok(searchMatch(c, '은평'));
  assert.ok(searchMatch(c, ''));
  assert.ok(!searchMatch(c, '마포'));
});
test('갱신 상태: 3일 넘으면 멈춤, 출처 실패 표시', () => {
  const day = n => new Date(Date.now() + 9 * 3600e3 - n * 864e5).toISOString().slice(0, 10);
  assert.equal(feedHealth(null), null);
  assert.equal(feedHealth({ updated: day(0), sources: { LH: { ok: true } } }).bad, false);
  assert.equal(feedHealth({ updated: day(5), sources: {} }).stale, true);
  assert.deepEqual(feedHealth({ updated: day(0), sources: { LH: { ok: false }, SH: { ok: true } } }).failed, ['LH']);
});
test('당첨 뒤 일정: 날짜순 · 전입신고는 입주 14일 뒤 · ics', () => {
  const c = { id: 'x', name: '테스트', contract: '2027-11-16', movein: '2027-12-01', dep: 10000 };
  const s = winSteps(c, { contractCash: 2000, loanAmt: 6400, balance: 8000, balanceCash: 1600 });
  assert.deepEqual(s.map(x => x.d), [...s.map(x => x.d)].sort());
  assert.equal(s.find(x => x.k === 'jeonip').d, '2027-12-15');
  assert.equal(s.find(x => x.k === 'contract').money, 2000);
  assert.ok(s.find(x => x.k === 'loan').d > c.contract);   // 대출은 계약서가 있어야 신청
  assert.ok(s.every(x => x.est));             // 공고 확정 전이면 모두 추정
  const ics = winIcs(c, s);
  assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, s.length);
  assert.deepEqual(winSteps({}, {}), []);
});
test('시작 안내: 처음이면 보이고, 정보가 있거나 끝냈으면 안 보임', () => {
  const st = o => ({ get: (k, d) => k in o ? o[k] : d });
  assert.equal(needsOnboard(st({})), true);
  assert.equal(needsOnboard(st({ profile: { inc1: 4000 } })), false);
  assert.equal(needsOnboard(st({ onboarded: true })), false);
  assert.equal(needsOnboard(st({ log: [{ id: 1 }] })), false);
});

// ---- 지금 집 · 소득·자산 도우미 · 임장 점수 · 오류 제보 ----
import { curMonthly, vsNow, vsText, monthlyFromNhis, monthlyFromPay, assetSum, visitAvg, reportUrl } from '../src/flow.js';
test('지금 집과 비교: 아낌은 음수', () => {
  assert.equal(curMonthly({}), null);
  assert.equal(curMonthly({ rent: 60, mgmt: 15, loanInt: 20 }), 95);
  assert.equal(vsNow(70.4, { rent: 60, mgmt: 15, loanInt: 20 }), -24.6);
  assert.equal(vsText(-24.6), '지금보다 24.6만 아낌');
  assert.equal(vsText(3), '지금보다 3만 더');
  assert.equal(vsNow(70, null), null);
});
test('소득 도우미: 건보료 107,850원 → 보수월액 300만 (7.19%)', () => {
  assert.equal(monthlyFromNhis(107850, 0.0719), 300);
  assert.equal(monthlyFromNhis(0, 0.0719), null);
  assert.equal(monthlyFromPay(4800, 12), 400);
  assert.equal(monthlyFromPay(2400, 6), 400);
});
test('총자산: 부채는 빼고 음수는 0', () => {
  assert.equal(assetSum({ deposit: 20000, fin: 5000, debt: 12000 }), 13000);
  assert.equal(assetSum({ fin: 100, debt: 500 }), 0);
});
test('임장 점수 평균: 매긴 항목만', () => {
  assert.equal(visitAvg({ s: { light: 4, noise: 3, around: 0 } }), 3.5);
  assert.equal(visitAvg({}), null);
});
test('오류 제보 주소: 개인정보 없이 단지·항목만', () => {
  const u = reportUrl('o/r', { id: 'x', name: '테스트' }, ['일정'], '공고문 3쪽', 'abc');
  assert.ok(u.startsWith('https://github.com/o/r/issues/new?'));
  const q = new URL(u).searchParams;
  assert.equal(q.get('title'), '[데이터] 테스트 · 일정');
  assert.match(q.get('body'), /`x`/);
});

test('임장 점수: 부부 각자 · 둘 평균', async () => {
  const { visitPair, visitAvg, visitText } = await import('../src/flow.js');
  const v = { s: { light: 4, noise: 4 }, s2: { light: 3, noise: 4, way: 4 } };
  assert.deepEqual(visitPair(v), { me: 4, sp: 3.7, avg: 3.9 });
  assert.equal(visitAvg(v, 'sp'), 3.7);
  assert.equal(visitText(v), '3.9점 (나 4 · 배우자 3.7)');
  assert.equal(visitText({ s: { light: 5 } }), '5점');
  assert.equal(visitText({}), null);
});

test('월별 저축: 순서·속도·목표까지', async () => {
  const { saveSeries, savePace, saveEta, addMonths } = await import('../src/flow.js');
  const s = saveSeries({ '2026-12': 1600, '2026-09': 1000, bad: 5, '2026-10': 1200 });
  assert.deepEqual(s.map(x => x[0]), ['2026-09', '2026-10', '2026-12']);
  assert.equal(savePace(s), 200);
  assert.equal(savePace(s.slice(0, 1)), null);
  assert.equal(saveEta(1600, 2500, 200), 5);
  assert.equal(saveEta(3000, 2500, 0), 0);
  assert.equal(saveEta(1000, 2500, -10), null);
  assert.equal(addMonths('2026-12', 5), '2027-05');
});

test('납입 기록·공고 할 일·서류 발급일', async () => {
  const T = await import('../src/todof.js');
  assert.deepEqual(T.payToggle(['2026-10'], 20, '2026-11'), { paylog: ['2026-10', '2026-11'], count: 21 });
  assert.deepEqual(T.payToggle(['2026-10'], 20, '2026-10'), { paylog: [], count: 19 });
  assert.deepEqual(T.lastMonths('2026-02-10', 3), ['2025-12', '2026-01', '2026-02']);
  const c = { id: 'x', name: 'X', apply: '2026-12-20', applyEnd: '2026-12-22', docsDue: ['2027-01-10', '2027-01-14'], winner: '2027-03-02', schedFrom: { seq: 1 } };
  const t = T.noticeTasks([c, { id: 'y', apply: '2027-01-01' }], '2026-12-21');
  assert.equal(t.length, 1);
  assert.deepEqual(t[0].steps.map(s => s.k), ['apply', 'docs', 'winner']);
  assert.equal(T.noticeTasks([c], '2027-01-20')[0].steps.length, 1);
  assert.equal(T.docWarn('resident', '2026-08-01', '2026-08-28', '2026-09-01'), 'early');
  assert.equal(T.docWarn('resident', '2026-09-01', '2026-08-28', '2026-09-01'), null);
  assert.equal(T.docWarn('resident', true, '2026-08-28', '2026-09-01'), null);
  assert.equal(T.docWarn('resident', false, '2026-08-28', '2026-08-01'), 'wait');
  assert.equal(T.docWarn('apply', '2026-08-01', '2026-08-28', '2026-09-01'), null);
});

test('알림 모아보기: 마감 임박·새 공고·예비·확정·납입', async () => {
  const { collectAlerts } = await import('../src/todof.js');
  const a = collectAlerts({
    now: '2026-12-11',
    news: [{ id: 'nokbeon', no: 14, seq: 9, date: '2026-12-10', rows: [['2025-3', 4, '39', 12, 9]] }],
    notices: [{ id: 'a', rel: true, title: 'A', src: 'SH', close: '2026-12-13', seen: '2026-12-01' }, { id: 'b', match: [{ id: 'x' }], title: 'B', src: 'LH', seen: '2026-12-09' }, { id: 'c', rel: true, title: 'C', seen: '2026-11-01' }, { id: 'd', title: 'D', seen: '2026-12-10' }],
    tasks: [{ c: { id: 'x', name: 'X' }, steps: [{ k: 'apply', t: '청약 접수', d: '2026-12-20', sub: '' }] }],
    payDue: '2026-12', names: { nokbeon: '녹번' },
  });
  assert.deepEqual(a.map(x => x.kind), ['due', 'wait', 'task', 'new', 'pay']);
  assert.equal(a[0].title, '마감 D-2 · A');
  assert.equal(a[1].title, '녹번 예비 12번까지 불렀어요');
  assert.equal(a[3].id, 'x');
});

test('배우자 임장 점수 합치기: 내 점수는 그대로, 배우자 칸에만', async () => {
  const { visitPayload, mergeSpouseVisit } = await import('../src/share.js');
  const theirs = visitPayload({ a: { s: { light: 3 }, note: '밝음', date: '2026-12-01' }, b: { s: {} }, c: { note: 'x' } });
  assert.deepEqual(Object.keys(theirs), ['a']);
  const m = mergeSpouseVisit({ a: { s: { light: 5 }, note: '내 메모' } }, theirs);
  assert.deepEqual(m.a, { s: { light: 5 }, note: '내 메모', s2: { light: 3 }, note2: '밝음', date: '2026-12-01' });
});

test('청약 결과 통계: 반기별 · 당첨·예비 비율 · 예비번호 변화', async () => {
  const { logStats } = await import('../src/todof.js');
  const s = logStats([
    { cid: 'a', at: '2026-03-02', stage: 'lose' }, { cid: 'b', at: '2026-04-10', stage: 'reserve', waitNo: 30 },
    { cid: 'b', at: '2026-09-10', stage: 'reserve', waitNo: 12, round: '2026-2' }, { cid: 'c', at: '2026-09-11', stage: 'applied' },
  ]);
  assert.deepEqual(s.rows.map(r => [r.k, r.n, r.reserve, r.open]), [['2026 하반기', 2, 1, 1], ['2026 상반기', 2, 1, 0]]);
  assert.equal(s.done, 3); assert.equal(Math.round(s.hit * 100), 67);
  assert.deepEqual(s.waits.b, [['2026-04-10', 30, ''], ['2026-09-10', 12, '2026-2']]);
  assert.equal(logStats([]).hit, null);
});

test('알림: 정정공고는 원래 공고가 관련일 때만', async () => {
  const { collectAlerts } = await import('../src/todof.js');
  const a = collectAlerts({ now: '2026-12-11', notices: [
    { id: 'f', fix: 'o', fixRel: true, src: 'LH', title: '[정정공고]서울삼전 행복주택 예비입주자 모집공고', seen: '2026-12-08', match: [] },
    { id: 'g', fix: 'p', src: 'LH', title: '[정정공고]부천 모집', seen: '2026-12-08', match: [] },
  ] });
  assert.equal(a.length, 1); assert.equal(a[0].kind, 'fix');
  assert.equal(a[0].title, '정정공고가 나왔어요 · 서울삼전 행복주택 예비입주자 모집공고');
});

test('백업 알림: 30일 · 한 번도 안 함 · 기록 없음', async () => {
  const { backupDue, collectAlerts } = await import('../src/todof.js');
  assert.equal(backupDue('2026-12-22', '2026-12-01T00:00:00Z', true), null);
  assert.deepEqual(backupDue('2026-12-22', '2026-11-20T09:00:00Z', true), { at: '2026-11-20T09:00:00Z', days: 32 });
  assert.deepEqual(backupDue('2026-12-22', '', true), { at: null });
  assert.equal(backupDue('2026-12-22', '', false), null);
  const a = collectAlerts({ now: '2026-12-22', backup: { at: null }, payDue: '2026-12' });
  assert.deepEqual(a.map(x => x.kind), ['pay', 'backup']); assert.equal(a[1].title, '아직 백업한 적이 없어요');
});
test('이사 비용 합계', async () => {
  const { moveSum } = await import('../src/calc.js');
  assert.equal(moveSum({ move: 150, clean: 40, appl: '300', etc: -5, bogus: 999 }), 490);
  assert.equal(moveSum(undefined), 0);
});

test('확인이 필요한 값: 추정 항목 · 오래된 확인일 · 관심 먼저', async () => {
  const { checkList } = await import('../src/todof.js');
  const C = [
    { id: 'a', name: '가', checked: '2026-12-01', assumed: { walk: true, price: false } },
    { id: 'b', name: '나', checked: '2026-06-01' },
    { id: 'c', name: '다', checked: '2026-12-01', mgmtAsm: true, svc: { a: 5, real: false }, assumed: { walk: true } },
    { id: 'd', name: '라', checked: '2026-12-01', svc: { a: 5, real: true } },
    { id: 'x', name: '엑스', pan: '✕', assumed: { price: true } },
  ];
  const L = checkList(C, '2026-12-22', new Set(['a']));
  assert.deepEqual(L.map(x => x.c.id), ['a', 'b', 'c']); assert.deepEqual(L.map(x => x.key), [false, true, true]);
  assert.deepEqual(L[0].est, ['walk']); assert.equal(L[1].old, true); assert.equal(L[1].days, 204);
  assert.deepEqual(L[2].est, ['walk', 'mgmtAsm', 'svc']);
});

test('노선 색 위 글자색: 대비 4.5:1', async () => {
  const src = (await import('node:fs')).readFileSync('src/ui.jsx', 'utf8');
  const fn = new Function(src.match(/export function inkOn\(hex\) \{[\s\S]*?\n\}/)[0].replace('export ', '') + '; return inkOn;')();
  assert.equal(fn('#9ca3af'), '#111827'); assert.equal(fn('#cd7c2f'), '#111827');
  assert.equal(fn('#0052a4'), '#fff'); assert.equal(fn('bad'), '#fff');
});

test('홈 꾸미기: 순서·숨기기·새 카드', async () => {
  const { homeLayout, homeMove, homeToggle } = await import('../src/todof.js');
  assert.deepEqual(homeLayout().left.map(x => x.k), ['wait', 'todo', 'news']);
  let s = homeMove({}, 'news', -1);
  assert.deepEqual(homeLayout(s).left.map(x => x.k), ['wait', 'news', 'todo']);
  s = homeMove(s, 'top', 1); assert.deepEqual(homeLayout(s).right.map(x => x.k), ['cash', 'top', 'cand']);
  assert.deepEqual(homeLayout(s).left.map(x => x.k), ['wait', 'news', 'todo']);
  assert.equal(homeMove(s, 'wait', -1), s);
  s = homeToggle(s, 'cash'); assert.equal(homeLayout(s).right[0].hidden, true);
  s = homeToggle(s, 'cash'); assert.equal(homeLayout(s).right[0].hidden, false);
  assert.deepEqual(homeLayout({ order: ['todo'] }).left.map(x => x.k), ['todo', 'wait', 'news']);
});

test('같은 공고 단지: 공급처·접수일·제도가 같을 때', async () => {
  const { sameRound } = await import('../src/todof.js');
  const L = [
    { id: 'a', sup: 'SH', apply: '2027-06-15', type: 'SH 행복주택' }, { id: 'b', sup: 'SH', apply: '2027-06-15', type: 'SH 행복주택' },
    { id: 'c', sup: 'LH', apply: '2027-06-15', type: 'LH 행복주택' }, { id: 'd', sup: 'SH', apply: '2027-03-15', type: 'SH 행복주택' },
    { id: 'e', sup: 'SH', apply: '2027-06-15', type: 'SH 행복주택', pan: '✕' },
  ];
  assert.deepEqual(sameRound(L[0], L).map(x => x.id), ['a', 'b']);
  assert.deepEqual(sameRound(L[4], L), []);
});

test('인쇄용 요약: 추정 표시 · 글자 이스케이프', async () => {
  const { printHtml } = await import('../src/print.js');
  const c = { id: 'a', name: '<테스트>', area: '서울 은평', type: 'SH 행복주택', pan: '○', size: 44, dep: 23000, apply: '2027-06-15', movein: '2028-03-01', assumed: { price: true } };
  const h = printHtml([c], { a: { hasPrice: true, monthly: 61.24, cashTotal: 6200, mainName: '공덕역', mainTime: 33 } }, { verdict: () => '당첨 보통', saved: 5000 });
  assert.match(h, /&lt;테스트&gt;/); assert.doesNotMatch(h, /<테스트>/);
  assert.match(h, /2억 3,000만<sup>\*<\/sup>/); assert.match(h, /61\.2만<sup>\*<\/sup>/);
  assert.match(h, /공덕 33분/); assert.match(h, /2027-06-15<sup>\*<\/sup>/); assert.match(h, /모아 둔 돈 5,000만/);
});

test('입주 뒤 재계약 일정: 2년마다 · 최장 거주', async () => {
  const { renewSteps } = await import('../src/flow.js');
  const c = { movein: '2028-03-01' }, t = { base: 10, kid: 14 };
  const a = renewSteps(c, t, false);
  assert.deepEqual(a.filter(x => /^renew-\d/.test(x.k)).map(x => x.d), ['2030-03-01', '2032-03-01', '2034-03-01', '2036-03-01']);
  assert.equal(a.find(x => x.k === 'renew-prep-2').d, '2029-12-31');
  assert.deepEqual(a.at(-1), { d: '2038-03-01', k: 'tenure-end', t: '최장 거주 10년 끝', sub: '자녀가 있으면 14년까지 (공고 확인)', est: true });
  assert.equal(renewSteps(c, t, true).at(-1).d, '2042-03-01');
  assert.deepEqual(renewSteps(c, null), []);
});

test('소득이 바뀌면: 한 사람 연봉만 바꿔 자격·버팀목 비교', async () => {
  const { withIncome, incomeDiff } = await import('../src/elig.js');
  const { COMPLEXES } = await import('../src/data.js');
  const P = { inc1: 4800, inc2: 4200, status: 'married', marry: '2025-05', kids: 0, assets: 20000, car: 1000, seoul: true, homeless: true };
  assert.equal(withIncome(P, 2, 0).inc2, 0);
  assert.equal(withIncome(P, 1, -5).inc1, 0);
  const same = incomeDiff(COMPLEXES, P, withIncome(P, 1, 4800));
  assert.equal(same.rows.length, 0);
  const up = incomeDiff(COMPLEXES, P, withIncome(P, 1, 9000));   // 월 1,100만 → 상한 넘는 제도가 생김
  assert.ok(up.rows.length > 0 && up.rows.every(x => x.before === true && x.after === false));
  assert.equal(up.progs.reduce((a, x) => a + x.n, 0), up.rows.length);
  assert.equal(up.loanNow.ok, true);
  assert.equal(Math.round(up.monNew), Math.round((9000 + 4200) / 12));
});

test('단지 직접 추가: 빈칸 검사 · 같은 모양 · 다시 넣어도 중복 없음', async () => {
  const { mineMissing, mineToComplex, syncMine } = await import('../src/mine.js');
  const { calcOne, DEFAULTS } = await import('../src/calc.js');
  assert.deepEqual(mineMissing({}), ['이름', '전용면적', '보증금', '월세', '접수일']);
  const m = { id: 'u_t', name: ' 테스트 ', type: 'LH 행복주택', size: '44', dep: '8000', rent: '30', mgmt: '', apply: '2027-05-01', walk: '' };
  assert.deepEqual(mineMissing(m), []);
  const c = mineToComplex(m);
  assert.equal(c.name, '테스트'); assert.equal(c.sup, 'LH'); assert.equal(c.contract, '2027-10-01'); assert.equal(c.movein, '2027-11-01');
  assert.ok(c.mgmtAsm && c.assumed.sched && c.assumed.loc); assert.equal(c.walk, 10);
  const r = calcOne(c, DEFAULTS, { places: [], cache: {} });
  assert.ok(r.hasPrice && r.monthly >= 30);
  const list = [{ id: 'a' }];
  assert.equal(syncMine(list, [m, { id: 'u_bad', name: '' }]), 1);
  syncMine(list, [m]);
  assert.equal(list.length, 2);
  syncMine(list, []);
  assert.deepEqual(list, [{ id: 'a' }]);
});

test('최근 바뀐 값: 전후 비교와 처음 본 날', async () => {
  const { snap, diffSnap, stampChanges, chgText } = await import('../src/changes.js');
  const a = snap([{ id: 'x', apply: '2027-06-15', contract: '2027-11-16', dep: 8000, rent: 30, size: 44, assumed: { price: true } }, { id: 'u', mine: true, apply: '2027-01-01' }]);
  assert.deepEqual(Object.keys(a), ['x']);
  const b = { x: { ...a.x, apply: '2027-06-10', dep: 8200, asm: false } };
  const d = diffSnap(a, b);
  assert.deepEqual(d.map(x => x.k), ['apply', 'dep', 'asm']);
  assert.equal(chgText(d[1]), '보증금 8,000만 → 8,200만');
  const s1 = stampChanges(d, {}, '2026-12-20');
  const s2 = stampChanges(d.slice(0, 1), s1.store, '2026-12-24');
  assert.equal(s2.list[0].at, '2026-12-20');
  assert.equal(Object.keys(s2.store).length, 1);
  assert.equal(chgText(d[2]), '금액이 공고로 확정됐어요');
});

test('검색 최근 기록: 앞에 넣고 중복 없이 5개', async () => {
  const { pushRecent } = await import('../src/todof.js');
  assert.deepEqual(pushRecent([], ' 녹번 '), ['녹번']);
  assert.deepEqual(pushRecent(['a1', '녹번'], '녹번'), ['녹번', 'a1']);
  assert.deepEqual(pushRecent(['a1'], 'x'), ['a1']);
  assert.equal(pushRecent(['1a', '2a', '3a', '4a', '5a'], '6a').length, 5);
});
test('추정값 목록: 확인값만 있으면 비고, 공고 확정이면 접수일은 빠짐', async () => {
  const { estList } = await import('../src/calc.js');
  const base = { assumed: {}, depAsm: false, mgmtAsm: false };
  assert.deepEqual(estList({ ...base, schedFrom: {} }, { mainSrc: 'manual' }), []);
  assert.deepEqual(estList({ ...base, assumed: { price: true }, mgmtAsm: true }, { mainSrc: 'est' }), ['임대조건', '관리비', '접수일', '출퇴근']);
});
test('1지망 고르기: 자격·자금 → 바로 입주할 호수 → 위치 기준 순', async () => {
  const { rankFirst } = await import('../src/firstpick.js');
  const { PROFILE0 } = await import('../src/elig.js');
  const mk = (id, offer) => ({ id, name: id, type: 'SH 행복주택', sup: 'SH', area: '서울 마포', size: 40, offer });
  const r = (o = {}) => ({ feasible: true, hasPrice: true, monthly: 60, critPass: true, crit: {}, mainTime: 30, mainName: '공덕역', ...o });
  const P = { ...PROFILE0, status: 'married', marry: '2025-05', inc1: 5000, inc2: 3000, homeless: true, seoul: true, assets: 10000, car: 0 };
  const L = [mk('wait', { n: 9, now: 0, wait: 9 }), mk('poor', { n: 5, now: 2, wait: 3 }), mk('good', { n: 22, now: 6, wait: 16 })];
  const R = { wait: r(), poor: r({ feasible: false }), good: r() };
  const rows = rankFirst(L, R, P);
  assert.deepEqual(rows.map(x => x.c.id), ['good', 'wait', 'poor']);
  assert.ok(rows[1].warn.some(w => /예비 9명/.test(w))); assert.ok(rows[2].warn.includes('자금 부족'));
});
test('신청 뒤 흐름: 대상자 발표 기다림 → 대상자인지 묻기 → 서류 마감 → 당첨 발표 (지난 회차 일정 사용)', async () => {
  const { afterApply } = await import('../src/todof.js');
  const pr = { apply: '2027-01-11', applyEnd: '2027-01-13', docsAnn: '2027-01-26', docsDue: ['2027-02-01', '2027-02-03'], winner: '2027-05-28' };
  const c = { id: 'a', name: '가', apply: '2027-06-15', pastRound: pr };
  const f = () => c, L = st => [{ id: '1', cid: 'a', at: '2027-01-12', stage: st }];
  assert.equal(afterApply(L('applied'), f, '2027-01-20')[0].kind, 'docsAnnWait');
  assert.equal(afterApply(L('applied'), f, '2027-01-26')[0].kind, 'docsAsk');
  assert.deepEqual(afterApply(L('docs'), f, '2027-02-02').map(x => [x.kind, x.d]), [['docsDue', 1]]);
  assert.equal(afterApply(L('docs'), f, '2027-02-04')[0].kind, 'winWait');
  assert.deepEqual(afterApply(L('lose'), f, '2027-02-04'), []);
});
test('부부 기록 합치기: 목록은 합집합, 메모는 둘 다, 내 정보는 이 기기 값', async () => {
  const { mergeKey, mergeAll } = await import('../src/share.js');
  assert.deepEqual(mergeKey('fav', ['a', 'b'], ['b', 'c']), ['a', 'b', 'c']);
  assert.deepEqual(mergeKey('log', [{ id: 1, cid: 'a' }], [{ id: 1, cid: 'a' }, { id: 2, cid: 'b' }]).map(x => x.id), [1, 2]);
  assert.equal(mergeKey('memo', { a: '역 가까움' }, { a: '주차 좁음' }).a, '역 가까움\n— 배우자: 주차 좁음');
  assert.equal(mergeKey('memo', { a: '같음' }, { a: '같음' }).a, '같음');
  assert.deepEqual(mergeKey('profile', { inc1: 5000 }, { inc1: 1 }), { inc1: 5000 });
  const m = new Map([['cy_fav', '["a"]']]), store = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  assert.equal(mergeAll({ fav: ['b'], profile: { inc1: 1 } }, store), 2);   // fav 합침 + 이 기기에 없던 profile 은 받음
  assert.equal(m.get('cy_fav'), '["a","b"]');
});
