import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'fs';
import { COMPLEXES } from '../src/data.js';
import { parseLH, parseSH, matchComplexes, merge, alertsFor, lhUrl, relevant } from '../scripts/fetch-notices.mjs';
import { parseRent, summarize, monthlyOf, CONV } from '../scripts/fetch-market.mjs';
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
  assert.equal(xs[0].title, '2026년 3차 행복주택 입주자 모집 공고 N');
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
  assert.match(s.scope, /^신수동/); assert.equal(s.n, 12);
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
test('법정동·날짜 정규화', () => {
  assert.equal(umdOf('당산동5가 · 영신로 247'), '당산동5가');
  assert.equal(umdOf('효창동 · 백범로 313'), '효창동');
  assert.equal(umdOf('녹번역 인근 (위치 근사)'), null);
  assert.equal(umdOf('대흥동 (위치 가정)'), '대흥동');
  assert.equal(ymd('2026.4.1'), '2026-04-01');
});
