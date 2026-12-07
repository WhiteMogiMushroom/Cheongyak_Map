import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'fs';
import { COMPLEXES } from '../src/data.js';
import { parseLH, parseSH, matchComplexes, merge, alertsFor } from '../scripts/fetch-notices.mjs';
import { parseRent, summarize, monthlyOf, CONV } from '../scripts/fetch-market.mjs';
import { umdOf, ymd } from '../scripts/lib.mjs';
const fx = f => fs.readFileSync(new URL(`./fixtures/${f}`, import.meta.url), 'utf8');

test('LH 응답 파싱 (dsList, 대문자 키, 날짜 형식 섞임)', () => {
  const xs = parseLH(JSON.parse(fx('lh.json')));
  assert.equal(xs.length, 3);
  assert.equal(xs[0].date, '2026-12-01'); assert.equal(xs[2].date, '2026-11-20');
  assert.match(xs[0].url, /^https:\/\/apply\.lh\.or\.kr/);
  assert.equal(parseLH({ items: [{ pan_id: '1', pan_nm: 'x', pan_dt: '2026-01-02' }] })[0].date, '2026-01-02');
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
  assert.throws(() => parseRent('<response><header><resultCode>30</resultCode><resultMsg>SERVICE KEY IS NOT REGISTERED</resultMsg></header></response>'), /30/);
});
test('법정동·날짜 정규화', () => {
  assert.equal(umdOf('당산동5가 · 영신로 247'), '당산동5가');
  assert.equal(umdOf('효창동 · 백범로 313'), '효창동');
  assert.equal(umdOf('녹번역 인근 (위치 근사)'), null);
  assert.equal(umdOf('대흥동 (위치 가정)'), '대흥동');
  assert.equal(ymd('2026.4.1'), '2026-04-01');
});
