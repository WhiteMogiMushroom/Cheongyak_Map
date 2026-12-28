import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'fs';
import { COMPLEXES } from '../src/data.js';
import { parseLH, parseSH, matchComplexes, merge, alertsFor, lhUrl, relevant, isCall } from '../scripts/fetch-notices.mjs';
import { parseRent, summarize, monthlyOf, CONV, marketDue } from '../scripts/fetch-market.mjs';
import { umdOf, ymd } from '../scripts/lib.mjs';
const fx = f => fs.readFileSync(new URL(`./fixtures/${f}`, import.meta.url), 'utf8');

test('LH 응답 파싱 (활용가이드 예제 형식)', () => {
  const xs = parseLH(JSON.parse(fx('lh.json')));
  assert.equal(xs.length, 5);
  assert.equal(xs[0].id, 'LH-2015122300019901');
  assert.equal(xs[0].date, '2026-12-01'); assert.equal(xs[0].close, '2026-12-15');
  assert.match(xs[0].url, /^https:\/\/apply\.lh\.or\.kr/);            // 앞 공백 제거
  assert.equal(xs[3].title, '[신혼희망타운(행복예비)]서울대방 행복주택 예비 입주자 모집'); // 줄바꿈 정리
  assert.equal(parseLH({ items: [{ pan_id: '1', pan_nm: 'x', pan_dt: '20260102' }] })[0].date, '2026-01-02');
});
test('LH 오류 응답·요청 주소', () => {
  assert.throws(() => parseLH([{ resHeader: [{ SS_CODE: 'N', RS_MSG: 'SERVICE KEY IS NOT REGISTERED' }] }]), /LH 오류 N/);
  const u = new URL(lhUrl('a+b/c==', '06', '11', 2, new Date('2026-12-07T00:00:00Z')));
  assert.equal(u.searchParams.get('serviceKey'), 'a+b/c==');
  assert.equal(u.searchParams.get('PAN_ST_DT'), '20261008');      // 필수: 60일 전
  assert.equal(u.searchParams.get('PAN_ED_DT'), '20261207');
  assert.equal(u.searchParams.get('PAGE'), '2'); assert.equal(u.searchParams.get('CNP_CD'), '11');
  assert.equal(new URL(lhUrl('x', '39', null, 1)).searchParams.get('CNP_CD'), null);
  assert.equal(new URL(lhUrl('ab%2Bc%3D', '06', '11', 1)).searchParams.get('serviceKey'), 'ab+c=');   // 이미 인코딩된 키는 그대로
});
test('LH 알림 대상: 서울·고양 관련만', () => {
  const xs = parseLH(JSON.parse(fx('lh.json')));
  assert.deepEqual(xs.map(relevant), [true, false, false, true, false]);   // 창릉, 영구임대(관련 유형 아님), 남양주, 서울대방, 광주
  const ids = n => matchComplexes(n, COMPLEXES).map(m => m.id);
  assert.deepEqual(ids(xs[3]), ['daebang']);
});
test('SH 게시판 파싱 (href·onclick 둘 다)', () => {
  const xs = parseSH(fx('sh.html'));
  assert.deepEqual(xs.map(x => x.id), ['SH-311001', 'SH-311000', 'SH-310900']);
  assert.equal(xs[0].title, '2026년 3차 행복주택 입주자 모집 공고');
  assert.equal(xs[2].date, '2026-11-27');
});
test('공고 ↔ 단지 연결', () => {
  const [sh3, docs, mirinae] = parseSH(fx('sh.html'));
  const ids = n => matchComplexes(n, COMPLEXES).map(m => m.id);
  assert.ok(ids(sh3).includes('hyochang'));
  assert.ok(!ids(sh3).includes('cr_a4'));         // LH 단지는 SH 공고와 안 묶임
  assert.deepEqual(ids(docs), []);                 // 서류심사 발표는 제외
  assert.ok(ids(mirinae).includes('mirinae'));
  const [a6] = parseLH(JSON.parse(fx('lh.json')));
  assert.deepEqual(ids(a6), ['cr_new']);           // A-6 행복주택: 신규 블록만, A-4·통합공공은 아님
});
test('알림: 처음 읽는 출처는 기록만, 다음부터 새 관련 공고만', () => {
  const sh = parseSH(fx('sh.html'));
  const r1 = merge(null, sh, '2026-12-07', COMPLEXES);
  assert.equal(alertsFor(null, r1.added).alert.length, 0);
  const prev = { sources: { SH: { ok: true, n: 2 } }, items: r1.items.filter(x => x.id !== 'SH-311001') };
  const r2 = merge(prev, sh, '2026-12-08', COMPLEXES);
  assert.deepEqual(r2.added.map(x => x.id), ['SH-311001']);
  assert.deepEqual(alertsFor(prev, r2.added).alert.map(x => x.id), ['SH-311001']);
  assert.equal(r2.items.find(x => x.id === 'SH-310900').seen, '2026-12-07');   // 처음 본 날 유지
});
test('실거래가 XML 파싱·요약', () => {
  const deals = parseRent(fx('rent-11440.xml'));
  assert.equal(deals.length, 48);
  assert.equal(typeof deals[0].dep, 'number');
  const s = summarize(COMPLEXES.find(c => c.id === 'sinchonsup'), deals);
  assert.match(s.scope, /^마포 전체/);                       // 신수동 거래는 이 단지 자체(신촌숲아이파크)라 빠지고 구 전체로
  assert.ok(!s.apts.includes('신촌숲아이파크')); assert.equal(s.n, 24);
  assert.equal(monthlyOf(12000, 0), 12000 * CONV / 100 / 12);
  assert.throws(() => parseRent('<OpenAPI_ServiceResponse><cmmMsgHeader><errMsg>SERVICE ERROR</errMsg><returnAuthMsg>SERVICE_KEY_IS_NOT_REGISTERED_ERROR</returnAuthMsg><returnReasonCode>30</returnReasonCode></cmmMsgHeader></OpenAPI_ServiceResponse>'), /API 오류 30 SERVICE_KEY/);
  assert.throws(() => parseRent('<response><header><resultCode>30</resultCode><resultMsg>SERVICE KEY IS NOT REGISTERED</resultMsg></header></response>'), /30/);
});
test('시세: 갱신 계약은 신규가 충분하면 빼고 계산', () => {
  const item = (dep, rent, type) => `<item><aptNm>A</aptNm><umdNm>신수동</umdNm><excluUseAr>59.9</excluUseAr><deposit>${dep.toLocaleString('en')}</deposit><monthlyRent>${rent}</monthlyRent><contractType>${type}</contractType></item>`;
  const xml = `<response><header><resultCode>000</resultCode></header><body><items>${[...Array(6)].map(() => item(60000, 0, '신규')).join('')}${[...Array(6)].map(() => item(30000, 0, '갱신')).join('')}</items></body></response>`;
  const s = summarize(COMPLEXES.find(c => c.id === 'sinchonsup'), parseRent(xml));
  assert.equal(s.n, 6); assert.equal(s.newOnly, true); assert.equal(s.jeonse.dep, 60000);
  const few = `<response><body><items>${[...Array(2)].map(() => item(60000, 0, '신규')).join('')}${[...Array(4)].map(() => item(30000, 0, '갱신')).join('')}</items></body></response>`;
  assert.equal(summarize(COMPLEXES.find(c => c.id === 'sinchonsup'), parseRent(few)).n, 6);   // 신규가 적으면 전부
});
test('실제 첫 수집에서 나온 제목들: 모집 공고만 알림 대상', () => {
  const sh = t => ({ src: 'SH', title: t, region: '서울특별시' });
  const lh = (t, region = '서울특별시') => ({ src: 'LH', title: t, region, kind: '행복주택' });
  const yes = [sh('2027년 1차 행복주택 입주자 모집 공고'), sh('미리내집 제10차 장기전세주택 입주자 모집공고'), lh('서울가좌,휘경 행복주택 예비입주자 모집공고(2026.11.30)')];
  const no = [sh('2026년 1차 청년 매입임대주택 전자계약 기간 연장 안내'), sh('행복주택 계약결과 알림'), sh('[청년형] 특화형 매입임대주택(금천구) 입주자 모집 공고(운영기관 : 사단법인 가치있는누림)'),
    sh('[당첨자발표] 2026년 다자녀 매입임대주택 예비자 공급 계약대상자 발표(2026년 예비3차) 및 계약 안내'), sh('마곡 이음스테이(도전숙) 입주자 모집 공고'), lh('[정정공고]서울번동3 행복주택 예비입주자 모집')];
  assert.deepEqual(yes.map(relevant), [true, true, true]);
  assert.deepEqual(no.map(relevant), [false, false, false, false, false, false]);
  assert.deepEqual(matchComplexes(no[2], COMPLEXES), []);   // 청년 매입임대는 신혼 매입임대Ⅱ와 안 묶임
  assert.ok(matchComplexes(yes[0], COMPLEXES).length > 10);
});
test('시세: 같은 이름 단지·지나치게 낮은 계약 제외', () => {
  const item = (apt, umd, dep, rent) => `<item><aptNm>${apt}</aptNm><umdNm>${umd}</umdNm><excluUseAr>39.9</excluUseAr><deposit>${dep}</deposit><monthlyRent>${rent}</monthlyRent><contractType>신규</contractType></item>`;
  const xml = '<response><body><items>' + [...Array(6)].map(() => item('아크로리버하임', '흑석동', 3000, 10)).join('') + [...Array(6)].map(() => item('흑석한강센트레빌', '흑석동', 40000, 0)).join('') + [...Array(2)].map(() => item('기타', '흑석동', 2000, 5)).join('') + '</items></body></response>';
  const s = summarize(COMPLEXES.find(c => c.id === 'acroriver'), parseRent(xml));
  assert.equal(s.n, 6); assert.deepEqual(s.apts, ['흑석한강센트레빌']);
});
test('시세 받는 날: 월요일, 또는 월요일에 실패해 7일이 지났으면 다른 요일에도', () => {
  const prev = { updated: '2026-12-21' };                 // 월요일에 받음
  assert.equal(marketDue(prev, '2026-12-22'), false);
  assert.equal(marketDue(prev, '2026-12-27'), false);
  assert.equal(marketDue(prev, '2026-12-28'), true);      // 다음 월요일
  assert.equal(marketDue(prev, '2026-12-29'), true);      // 월요일에 실패했으면 화요일에 다시
  assert.equal(marketDue({ updated: '2026-12-29' }, '2026-12-30'), false);
  assert.equal(marketDue({ updated: '2026-12-29' }, '2027-01-04'), true);   // 화요일에 받았어도 월요일로 돌아옴
  assert.equal(marketDue(null, '2026-12-30'), true);
});
test('데이터 점검: 시세를 3주 넘게 못 받으면 알림', async () => {
  const { checkData } = await import('../scripts/check-data.mjs');
  const has = async now => (await checkData([], { items: [] }, now, { updated: '2026-12-21' })).some(([t]) => /주변 시세/.test(t));
  assert.equal(await has('2027-01-11'), false);
  assert.equal(await has('2027-01-12'), true);
});
test('법정동·날짜 정규화', () => {
  assert.equal(umdOf('당산동5가 · 영신로 247'), '당산동5가');
  assert.equal(umdOf('효창동 · 백범로 313'), '효창동');
  assert.equal(umdOf('녹번역 인근 (위치 근사)'), null);
  assert.equal(umdOf('대흥동 (위치 가정)'), '대흥동');
  assert.equal(ymd('2026.4.1'), '2026-04-01');
});

test('후보 단지 캘린더: 같은 날 청약하는 단지가 많으면 알림은 한 번만 "외 N곳"', async () => {
  const { buildScheduleICS } = await import('../scripts/derive.mjs');
  const cs = ['가', '나', '다'].map(n => ({ id: n, name: n + '단지', pan: '◎', apply: '2027-06-15' }));
  const s = buildScheduleICS(cs, '2026-12-09');
  assert.equal((s.match(/BEGIN:VEVENT/g) || []).length, 3);
  assert.equal((s.match(/BEGIN:VALARM/g) || []).length, 3);   // 2주·3일·당일, 첫 단지에만
  assert.match(s.replace(/\r\n /g, ''), /가단지 외 2곳 청약 \(추정\) 오늘/);
});
test('후보 단지 예상 일정 캘린더: ✕ 제외, 일정마다 알림, 추정 표시', async () => {
  const { buildScheduleICS } = await import('../scripts/derive.mjs');
  const cs = [{ id: 'a', name: '가단지', pan: '◎', apply: '2027-03-02', contract: '2027-05-01', movein: '2027-07-01' },
    { id: 'b', name: '나단지', pan: '✕', apply: '2027-03-02', contract: '2027-05-01', movein: '2027-07-01' },
    { id: 'c', name: '다단지', pan: '○', apply: '2026-01-01', contract: '2027-02-01', movein: '2027-04-01', liveFrom: { id: 'x' } }];
  const s = buildScheduleICS(cs, '2026-12-09');
  assert.equal((s.match(/BEGIN:VEVENT/g) || []).length, 5);
  assert.equal((s.match(/BEGIN:VALARM/g) || []).length, 9);   // 청약 2주·3일·당일, 계약 3일·당일, 입주 2주 (× 가단지, 다단지는 청약 지남)
  assert.match(s.replace(/\r\n /g, ''), /DESCRIPTION:가단지 청약 \(추정\) 3일 전/);
  assert.match(s, /\[청약 \(추정\)\] 가단지/); assert.match(s, /\[계약\] 다단지/); assert.doesNotMatch(s, /나단지/);
});
test('후보 단지 캘린더: 서류 대상자 발표·서류 제출 기간 일정과 알림', async () => {
  const { buildScheduleICS } = await import('../scripts/derive.mjs');
  const s = buildScheduleICS([{ id: 'a', name: '가단지', pan: '○', apply: '2027-01-11', docsAnn: '2027-01-26', docsDue: ['2027-02-01', '2027-02-03'], schedFrom: {} }], '2026-12-28').replace(/\r\n /g, '');
  assert.match(s, /SUMMARY:\[서류 대상자 발표\] 가단지/);
  assert.match(s, /DTSTART;VALUE=DATE:20270201\r\nDTEND;VALUE=DATE:20270204\r\nSUMMARY:\[서류 제출\] 가단지/);   // 기간 전체
  assert.match(s, /가단지 서류 제출 3일 전/);
});
test('접수가 끝난 회차는 다음 예상 회차로 넘기고, 지난 회차 발표·계약 일정은 캘린더에 남긴다', async () => {
  const { rollOver } = await import('../src/data.js');
  const { buildScheduleICS } = await import('../scripts/derive.mjs');
  const c = { id: 'a', name: '가단지', pan: '○', notice: '2026-12-23', apply: '2027-01-11', applyEnd: '2027-01-13', winner: '2027-05-28', contract: '2027-06-09', movein: '2027-07-01', next: 'SH 2026년 3차 (공고)', sched: 'SH3', fixed: true, offer: { n: 3, now: 1, wait: 2 },
    nextRound: { notice: '2027-05-28', apply: '2027-06-15', contract: '2027-11-16', movein: '2027-12-01', next: 'SH 2027년 1차 (추정)', sched: 'SH1' } };
  assert.equal(rollOver({ ...c }, '2027-01-13'), false);                  // 마감일까지는 그대로
  assert.equal(rollOver(c, '2027-01-14'), true);
  assert.equal(c.apply, '2027-06-15'); assert.equal(c.sched, 'SH1'); assert.ok(!c.fixed && !c.offer && c.assumed.sched);
  assert.equal(c.pastRound.winner, '2027-05-28'); assert.equal(c.pastRound.offer.n, 3);
  const s = buildScheduleICS([c], '2027-01-14').replace(/\r\n /g, '');
  assert.match(s, /\[당첨 발표 · SH 2026년 3차\] 가단지/);
  assert.match(s, /\[청약 \(추정\)\] 가단지/);
});
test('추정 회차는 접수일이 지나면 1년 뒤 같은 시기로, 데이터 점검은 문제만 보고', async () => {
  const { rollAll } = await import('../src/data.js');
  const { checkData, toMarkdown } = await import('../scripts/check-data.mjs');
  const c = { id: 'a', name: '가', pan: '○', sched: 'SH1', notice: '2027-05-28', apply: '2027-06-15', contract: '2027-11-16', movein: '2027-12-01', next: 'SH 2027년 1차 (추정)', size: 40, area: '서울 마포', type: 'SH 행복주택' };
  assert.equal(rollAll('2027-07-01', [c]), 1);
  assert.equal(c.apply, '2028-06-15'); assert.equal(c.movein, '2028-12-01'); assert.match(c.next, /작년 같은 시기로 추정/);
  assert.equal(toMarkdown([], '2027-07-01'), '');
  const rows = await checkData([{ ...c, apply: '2027-06-15', sched: 'X' }], { items: [] }, '2027-07-01');
  assert.ok(rows.some(([t]) => /다음 일정이 없는/.test(t)));
});
