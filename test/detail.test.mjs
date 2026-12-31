import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'fs';
import { COMPLEXES } from '../src/data.js';
import { parseLabeled, summarizeSupply, summarizeDetail, lhDetailUrl, SPL_API } from '../scripts/lh-detail.mjs';
import { parseLH, relevant, isSale, dueSoon, isComp, enrichTargets } from '../scripts/fetch-notices.mjs';
import { buildMessages } from '../scripts/notify.mjs';
import { namesFromTitle, candidateSeeds, buildICS } from '../scripts/derive.mjs';
import { applyLive } from '../src/overlay.js';
const fx = f => fs.readFileSync(new URL(`./fixtures/${f}`, import.meta.url), 'utf8');

// 공급정보 응답: 필드 코드 + 한글 이름 표(dsList01Nm)
const SPL = [{ dsSch: [{ PAN_ID: '1' }] }, { resHeader: [{ SS_CODE: 'Y' }],
  dsList01: [{ SBD_LGO_NM: '서울대방', HTY_NM: '36A', DDO_AR: '36.95', SPL_AR: '50.12', HSH_CNT: '20', LS_GMY: '135,200,000', MM_RFE: '541,000' },
             { SBD_LGO_NM: '서울대방', HTY_NM: '46A', DDO_AR: '46.8', HSH_CNT: '12', LS_GMY: '공고문 참조', MM_RFE: '공고문 참조' }],
  dsList01Nm: [{ SBD_LGO_NM: '단지명', HTY_NM: '주택형', DDO_AR: '전용면적', SPL_AR: '공급면적', HSH_CNT: '세대수', LS_GMY: '임대보증금', MM_RFE: '월임대료' }] }];
const DTL = [{ resHeader: [{ SS_CODE: 'Y' }],
  dsSbd: [{ LCC_NT_NM: '서울대방 신혼희망타운', LCT: '서울특별시 영등포구 신길동 1280', MVIN: '2027.03' }],
  dsSbdNm: [{ LCC_NT_NM: '단지명', LCT: '소재지', MVIN: '입주예정월' }],
  dsSplScdl: [{ SPL_TP: '일반공급 접수', ACP: '2026.12.08 10:00 ~ 2026.12.10 17:00' }, { SPL_TP: '당첨자 발표', ACP: '20261230' }, { SPL_TP: '계약체결', ACP: '2027.01.20 ~ 2027.01.22' }],
  dsSplScdlNm: [{ SPL_TP: '구분', ACP: '일정' }] }];

test('공급정보: 한글 이름으로 읽고 원 → 만원', () => {
  const u = summarizeSupply(parseLabeled(SPL));
  assert.deepEqual(u[0], { name: '서울대방', type: '36A', area: 36.95, supply: 50.12, count: 20, dep: 13520, rent: 54.1 });
  assert.equal(u[1].dep, null); assert.equal(u[1].rent, null);           // "공고문 참조"
  assert.throws(() => parseLabeled([{ resHeader: [{ SS_CODE: 'N' }] }]), /LH 오류 N/);
});
test('상세정보: 접수·발표·계약 일정과 단지', () => {
  const d = summarizeDetail(parseLabeled(DTL));
  assert.deepEqual(d.apply, ['2026-12-08', '2026-12-10']);
  assert.equal(d.win, '2026-12-30'); assert.equal(d.contract, '2027-01-20');
  assert.equal(d.sites[0].name, '서울대방 신혼희망타운'); assert.equal(d.sites[0].movein, '2027.03');
});
test('공급·상세 요청 주소에 공고 코드 5개', () => {
  const [x] = parseLH(JSON.parse(fx('lh.json')));
  assert.equal(x.codes.PAN_ID, '2015122300019901'); assert.equal(x.codes.SPL_INF_TP_CD, '051');
  const u = new URL(lhDetailUrl(SPL_API, 'k%2B', x.codes));
  assert.equal(u.searchParams.get('serviceKey'), 'k+');
  for (const k of ['PAN_ID', 'SPL_INF_TP_CD', 'CCR_CNNT_SYS_DS_CD', 'UPP_AIS_TP_CD', 'AIS_TP_CD']) assert.ok(u.searchParams.get(k), k);
});
test('공공분양은 알림 제외, 신혼희망타운 행복주택은 유지', () => {
  const sale = { src: 'LH', title: '고양장항 A-2, A-4, A-5블록 신혼희망타운(공공분양) 잔여세대 추가입주자모집공고', region: '경기도', kind: '공공분양(신혼희망)' };
  assert.equal(isSale(sale), true); assert.equal(relevant(sale), false);
  const happy = { src: 'LH', title: '[신혼희망타운(행복예비)]서울대방 행복주택 예비 입주자 모집', region: '전국', kind: '행복주택(신혼희망)' };
  assert.equal(isSale(happy), false); assert.equal(relevant(happy), true);
});
test('마감 3일 전 알림은 한 번만, 경쟁률 게시 감지', () => {
  const xs = [{ rel: true, close: '2026-12-10' }, { rel: true, close: '2026-12-11' }, { rel: true, close: '2026-12-09', reminded: true }, { rel: false, close: '2026-12-08' }];
  assert.equal(dueSoon(xs, '2026-12-07').length, 1);
  assert.ok(isComp({ title: 'SH 2026년 3차 행복주택 최종 청약 경쟁률 게시' }));
  assert.ok(!isComp({ title: '2026년 3차 행복주택 입주자 모집 공고' }));
});
test('상세정보는 관련 LH 공고만, 마감 전, 7일마다 (실패했으면 다음 날)', () => {
  const base = { src: 'LH', codes: { PAN_ID: '1' }, rel: true, close: '2026-12-20' };
  const xs = [base, { ...base, close: '2026-12-01' }, { ...base, enrichedAt: '2026-12-05' }, { ...base, enrichedAt: '2026-11-20' }, { ...base, src: 'SH' }, { ...base, rel: false }];
  assert.equal(enrichTargets(xs, '2026-12-07').length, 2);
  const err = { ...base, enrichedAt: '2026-12-07', supplyErr: 'HTTP 403' };
  assert.equal(enrichTargets([err], '2026-12-07').length, 0);
  assert.equal(enrichTargets([err], '2026-12-08').length, 1);
});
test('디스코드 메시지: 10개씩 나눔, 관심 단지 표시', () => {
  const x = i => ({ src: 'LH', title: `공고 ${i}`, url: 'https://apply.lh.or.kr/x', date: '2026-12-01', close: '2026-12-10', match: [{ id: 'daebang', how: 'name' }], supply: [{ type: '36A', area: 36.95, count: 20, dep: 13520, rent: 54.1 }] });
  const msgs = buildMessages({ new: Array.from({ length: 12 }, (_, i) => x(i)), due: [x('d')] }, '2026-12-07', { daebang: '서울대방' });
  assert.equal(msgs.length, 2); assert.equal(msgs[0].embeds.length, 10);
  assert.match(msgs[0].content, /마감 임박 1 · 🆕 새 공고 12/);
  assert.match(msgs[0].embeds[0].title, /^⏰/);
  assert.match(msgs[0].embeds[1].description, /관심 단지: 서울대방/);
  assert.match(msgs[0].embeds[1].description, /36A 36.95㎡ 20세대 · 13,520만\/54.1만/);
  assert.deepEqual(buildMessages({}, '2026-12-07', {}), []);
});
test('후보 이름 뽑기·이미 있는 단지 제외', () => {
  assert.deepEqual(namesFromTitle('서울가좌,휘경 행복주택 예비입주자 모집공고(2026.11.30)').map(x => x.name), ['서울가좌', '휘경']);
  assert.deepEqual(namesFromTitle('서울삼전,강동천호,LH수서1,LH수서2 행복주택 예비입주자 모집공고').map(x => x.name), ['서울삼전', '강동천호', '수서1', '수서2']);
  assert.deepEqual(namesFromTitle('2026년 3차 행복주택 입주자 모집 공고'), []);
  const items = [
    { rel: true, title: '서울가좌,휘경 행복주택 예비입주자 모집공고', match: [] },
    { rel: true, title: '[신혼희망타운(행복예비)]서울대방 행복주택 예비 입주자 모집', match: [{ id: 'daebang', how: 'name' }] },
    { rel: true, title: '서울 매입임대주택 입주자 모집', match: [] },
  ];
  assert.deepEqual(candidateSeeds(items, COMPLEXES).map(x => x.name), ['서울가좌', '휘경']);
});
test('구독 캘린더(.ics): 일정·마감 알림·줄 접기', () => {
  const x = { id: 'LH-1', src: 'LH', title: '서울가좌, 휘경 행복주택; 예비입주자 모집', url: 'https://apply.lh.or.kr/x', rel: true, date: '2026-11-30', close: '2026-12-15', detail: { apply: ['2026-12-08', '2026-12-10'], win: '2026-12-30' } };
  const ics = buildICS([x, { ...x, id: 'LH-2', rel: false }], '2026-12-07');
  assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, 5);                 // 공고·접수·접수 마지막 날·발표·마감
  assert.match(ics, /DTSTART;VALUE=DATE:20261208\r\nDTEND;VALUE=DATE:20261211/);
  assert.match(ics.replace(/\r\n /g, ''), /서울가좌\\, 휘경 행복주택\\;/);   // 접힌 줄을 펴서 확인
  // 알림: 3일 전 아침 9시(-2일 15시간)와 당일 아침 9시. 모든 일정에 하나 이상
  assert.match(ics, /TRIGGER:-P2DT15H/); assert.match(ics, /TRIGGER:PT9H/);
  for (const e of ics.split('BEGIN:VEVENT').slice(1)) assert.match(e, /BEGIN:VALARM/);
  for (const l of ics.split('\r\n')) assert.ok(Buffer.byteLength(l) <= 75, l);
});
test('공고 실제값을 단지에 반영 (이름으로 이어진 단지만)', () => {
  const list = COMPLEXES.map(c => ({ ...c, assumed: { ...c.assumed } }));
  const n = { items: [
    { id: 'LH-9', title: '서울대방', url: 'u', date: '2026-11-25', match: [{ id: 'daebang', how: 'name' }], supply: [{ area: 36.95, dep: 13520, rent: 54.1 }, { area: 46.8, supply: 63.4, dep: 16000, rent: 64 }], detail: { apply: ['2026-12-08', '2026-12-10'] } },
    { id: 'SH-1', title: 'x', match: [{ id: 'hyochang', how: 'program' }], supply: [{ area: 39, dep: 1, rent: 1 }] },
  ] };
  assert.equal(applyLive(n, list), 1);
  const d = list.find(c => c.id === 'daebang'), h = list.find(c => c.id === 'hyochang');
  assert.equal(d.dep, 16000); assert.equal(d.size, 47); assert.equal(d.supply, 63.4); assert.equal(d.assumed.price, false);   // 46㎡에 가까운 주택형
  assert.equal(d.apply, '2026-12-08'); assert.equal(d.priceSrc, '공고 실제값 (자동)');
  assert.equal(h.dep, COMPLEXES.find(c => c.id === 'hyochang').dep);                                // 유형만 같은 공고는 안 바꿈
});

test('최장 거주기간: 유형별', async () => {
  const { tenureOf, tenureText } = await import('../src/calc.js');
  const { COMPLEXES } = await import('../src/data.js');
  const by = id => tenureOf(COMPLEXES.find(c => c.id === id));
  assert.equal(tenureText(by('yongsancp')), '10년 (자녀 14년)');   // SH 행복주택 (용산)
  assert.equal(tenureText(by('mirinae')), '10년 (자녀 20년)');
  assert.equal(tenureText(by('maeip2')), '10년 (자녀 14년)');
  assert.equal(tenureText(by('tonghap')), '30년');
  assert.equal(by('cr_s2'), null);                                  // 분양
});

test('면적: 평 환산, 공급면적 추정/실제', async () => {
  const { areaOf, supplyText, areaText } = await import('../src/calc.js');
  assert.equal(areaText({ size: 39 }), '39㎡ (12평)');
  assert.equal(areaText({ size: 44 }), '44㎡ (13평)');
  const e = areaOf({ size: 39 });
  assert.equal(e.supAsm, true); assert.equal(Math.round(e.sup), 52); assert.equal(supplyText({ size: 39 }), '약 52㎡ (16평)');
  const r = areaOf({ size: 46, supply: 63.4 });
  assert.equal(r.supAsm, false); assert.equal(supplyText({ size: 46, supply: 63.4 }), '63.4㎡ (19평)');
});

test('방 구성: 실제 평면도 값만, 없으면 도면 확인 전 (추정 안 함)', async () => {
  const { roomsOf } = await import('../src/calc.js');
  assert.equal(roomsOf({ size: 39 }).known, false);
  assert.equal(roomsOf({ size: 39 }).text, '도면 확인 전');
  const r = roomsOf({ size: 39, rooms: { beds: 2, baths: 1 } });
  assert.equal(r.text, '주방·거실, 방 2, 화장실 1'); assert.equal(r.known, true);
  assert.equal(roomsOf({ size: 26, rooms: { beds: 0, baths: 1 } }).short, '원룸 · 화장실 1');
});

test('LH 공고 페이지 평면도 목록 읽기 + 단지에 붙이기', async () => {
  const { parseFloorplans, lhFileUrl } = await import('../scripts/lh-detail.mjs');
  const html = `<script>\n// \tvar wrtancFloorplan = JSON.parse('[[]]');\n\tvar wrtancFloorplan = JSON.parse('[[{"htyNna":"16형(대학생)","cmnAhflSn":26401697,"lsSplInfUplFlDsCdNm":"평면도"},{"htyNna":"16형(청년)","cmnAhflSn":26401697,"lsSplInfUplFlDsCdNm":"평면도"}],[{"htyNna":"36형(신혼부부)","cmnAhflSn":26398695,"lsSplInfUplFlDsCdNm":"평면도"}]]');`;
  assert.deepEqual(parseFloorplans(html), [{ type: '16형(대학생)', sn: 26401697 }, { type: '36형(신혼부부)', sn: 26398695 }]);
  assert.deepEqual(parseFloorplans('<html>'), []);
  assert.equal(lhFileUrl({ cmnAhflPth: '/Files/upload_dec/2016/', cmnPhyAhflNm: 'a.jpg' }), 'https://apply.lh.or.kr/upload/Files/upload_dec/2016/a.jpg');
  const c = { id: 'z', size: 36, dep: 1, rent: 1, contract: '2027-01-01', apply: '2026-12-01', movein: '2027-03-01' };
  applyLive({ items: [{ id: 'L', title: 't', url: 'u', match: [{ id: 'z', how: 'name' }], plans: [{ type: '16형(청년)', img: 'a' }, { type: '36형(신혼부부)', img: 'b' }] }] }, [c]);
  assert.equal(c.planImg, 'b'); assert.equal(c.planType, '36');
});

test('실제 평면도: 그림 파일이 있고 방 구성·공급면적이 확인값', async () => {
  const fs = await import('node:fs');
  const { PLANS, PRICES } = await import('../src/plans.js');
  for (const [id, p] of Object.entries(PLANS)) {
    assert.ok(fs.existsSync(new URL(`../assets/plans/${id}.jpg`, import.meta.url)), id);
    const c = COMPLEXES.find(c => c.id === id); assert.ok(c, id);
    assert.equal(c.planImg, `assets/plans/${id}.jpg`); assert.ok(c.rooms && c.supply > c.exArea, id); assert.ok(!c.assumed?.size, id);
  }
  for (const [id, q] of Object.entries(PRICES)) { const c = COMPLEXES.find(c => c.id === id); assert.equal(c.dep, q.dep); assert.ok(!c.assumed?.price, id); }
});
test('공고 표의 면적·공고문 원문 링크 (응암역효성해링턴플레이스 59형)', () => {
  const c = COMPLEXES.find(c => c.id === 'eungam');
  assert.equal(c.dep, 13440); assert.equal(c.rent, 53.6);
  assert.equal(c.size, 59); assert.equal(c.exArea, 59.94); assert.equal(c.supply, 83.39);
  assert.ok(!c.assumed?.size && !c.assumed?.price);
  assert.match(c.priceUrl, /i-sh\.co\.kr.*seq=304864$/);
  for (const x of COMPLEXES.filter(x => /^SH \d{4}년/.test(x.priceSrc || ''))) assert.ok(x.priceUrl, x.id + ' 공고문 링크');
});
test('청약 기록은 백업·공유에 포함', async () => {
  const { ALL, SHARE, collect, restore } = await import('../src/share.js');
  assert.ok(ALL.includes('log') && SHARE.includes('log'));
  const m = new Map(), store = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  restore({ log: [{ id: 'a', cid: 'eungam', at: '2026-12-01', stage: 'reserve', waitNo: 12 }] }, store);
  assert.equal(collect(['log'], store).log[0].waitNo, 12);
});

// 관리비 · 주변 · 경기 북부 · 서류
import { moneyAt, calcOne, DEFAULTS, tenureOf, tenureText } from '../src/calc.js';
import { FEES } from '../src/fees.js';
import { NEARBY, NEAR_GROUPS } from '../src/nearby.js';
import { docsFor } from '../src/docs.js';
test('관리비: K-apt 값이 있으면 (공용+개별) × 전용, 없으면 추정 표시', () => {
  const c = COMPLEXES.find(c => FEES[c.id]);
  const f = FEES[c.id];
  assert.equal(c.mgmt, Math.round((f.common + f.indiv) * c.exArea / 1000) / 10);
  assert.equal(c.mgmtAsm, false);
  const m = moneyAt(c, DEFAULTS, 0.8);
  assert.ok(Math.abs(m.monthly - (c.rent + m.interest + c.mgmt)) < 1e-9);
  const none = COMPLEXES.find(c => !FEES[c.id]);
  assert.equal(none.mgmtAsm, true); assert.ok(none.mgmt > 0);
});
test('주변 시설: 4분류 모두 있고 위치가 확인된 단지만', () => {
  assert.deepEqual(NEAR_GROUPS.map(g => g[0]), ['life', 'kids', 'food', 'play']);
  for (const [id, g] of Object.entries(NEARBY)) {
    const c = COMPLEXES.find(c => c.id === id); assert.ok(c && !c.assumed?.loc, id);
    for (const [k] of NEAR_GROUPS) assert.ok(g[k].length > 0, id + k);
  }
});
test('경기 북부 고양 단지: LH 공고 실제값 · 평면도', () => {
  for (const id of ['jichuk3', 'jichuk4', 'hyangdong4', 'samsong10', 'samsong11', 'haengsin12']) {
    const c = COMPLEXES.find(c => c.id === id);
    assert.equal(c.sup, 'LH'); assert.ok(!c.assumed?.price && !c.assumed?.loc && !c.assumed?.size, id);
    assert.ok(c.planImg && fs.existsSync(new URL('../' + c.planImg, import.meta.url)), id);
    assert.match(c.priceUrl, /apply\.lh\.or\.kr/);
  }
  const r = calcOne(COMPLEXES.find(c => c.id === 'jichuk4'), DEFAULTS, { places: [], cache: {} });
  assert.equal(r.contractCash, 5995 * 0.05);
});
test('서류 체크리스트: 예비신혼은 혼인 예정 서류, 자녀 있으면 출생 서류', () => {
  const ids = P => docsFor(P, 'docs').flatMap(g => g.items.map(x => x.id));
  const pre = ids({ status: 'pre', kids: 0 }), mar = ids({ status: 'married', kids: 1 });
  assert.ok(pre.includes('marriage2') && !pre.includes('marriage') && !pre.includes('birth'));
  assert.ok(mar.includes('marriage') && mar.includes('birth') && !mar.includes('marriage2'));
});

test('서비스(발코니) 면적: 평면도 있는 단지는 모두 값, LH는 팸플릿 실제값, SH는 계산값(추정)', async () => {
  const { svcText, svcNote } = await import('../src/calc.js');
  const withPlan = COMPLEXES.filter(c => c.planImg);
  assert.ok(withPlan.length >= 39);
  for (const c of withPlan) { assert.ok(c.svc && c.svc.a > 2 && c.svc.a < 30, c.id); }
  const ss11 = COMPLEXES.find(c => c.id === 'samsong11');
  assert.equal(svcText(ss11), '+7.2'); assert.match(svcNote(ss11), /LH 팸플릿/);
  const dmc = COMPLEXES.find(c => c.id === 'dmccxi');
  assert.equal(svcText(dmc), '+약 7.5'); assert.match(svcNote(dmc), /계산/);
  const db = COMPLEXES.find(c => c.id === 'daebang');
  assert.equal(svcText(db), '+29.4'); assert.equal(db.dep, 22320); assert.ok(!db.assumed?.price && !db.assumed?.size);
  assert.equal(svcText(COMPLEXES.find(c => c.id === 'cr_a4')), '+26.91');
  const none = COMPLEXES.find(c => !c.planImg);
  assert.equal(svcText(none), null); assert.match(svcNote(none), /확인 전/);
});

test('지난 경쟁률 자료: 회차는 출처가 있고 앱 단지 id만', async () => {
  const { COMP_HIST, COMP_HIST_SEQ } = await import('../src/comphist.js');
  const ids = new Set(COMPLEXES.map(c => c.id));
  assert.ok(Object.keys(COMP_HIST).length >= 25);
  for (const [id, rows] of Object.entries(COMP_HIST)) {
    assert.ok(ids.has(id), id);
    for (const [round, , tier, hh, ratio] of rows) { assert.ok(COMP_HIST_SEQ[round], round); assert.ok(['신혼', '청년', '고령'].includes(tier)); assert.ok(hh > 0 && ratio >= 0); }
  }
  assert.deepEqual(COMP_HIST.dangsan.at(-1), ['2026-1', '46', '신혼', 5, 228]);
});

test('LH 여러 단지 공고: 자기 단지 줄만 반영', () => {
  const mk = (id, site) => ({ id, site, name: id, size: 36, dep: 1, rent: 1, apply: '2027-01-01', contract: '2027-03-01', movein: '2027-06-01', assumed: {} });
  const a = mk('a', '지축4'), b = mk('b', '삼송10'), z = mk('z');
  const x = { id: 'L', title: '고양시 행복주택', url: 'u', match: [{ id: 'a', how: 'name' }, { id: 'b', how: 'name' }, { id: 'z', how: 'name' }],
    supply: [{ name: '고양지축4', area: 36, dep: 3000, rent: 15 }, { name: '고양삼송10', area: 36, dep: 2500, rent: 12 }], plans: [{ type: '36형', img: 'p' }] };
  applyLive({ items: [x] }, [a, b, z]);
  assert.deepEqual([a.dep, b.dep, z.dep], [3000, 2500, 1]);
  assert.equal(a.planImg, undefined);
});

test('단지 정보·배치도: 그림 파일이 있고 앱 단지 id만', async () => {
  const { APT, SITE } = await import('../src/apt.js');
  const ids = new Set(COMPLEXES.map(c => c.id));
  assert.ok(Object.keys(APT).length >= 30 && Object.keys(SITE).length >= 30);
  for (const [id, s] of Object.entries(SITE)) { assert.ok(ids.has(id), id); assert.ok(fs.existsSync(s.img), s.img); assert.ok(s.page > 0 && /^https:/.test(s.url)); }
  for (const [id, a] of Object.entries(APT)) { assert.ok(ids.has(id), id); assert.match(a.built, /^\d{4}-\d{2}-\d{2}$/); }
  assert.equal(APT.hyochang.hh, 478);
});

// ---- SH 행복주택 모집공고 본문 일정 ----
import { parseSHDetail, isSHHappyCall } from '../scripts/fetch-notices.mjs';
import { applySHSched, applyFixed } from '../src/overlay.js';
test('SH 공고 본문에서 접수·서류·당첨 날짜를 읽는다', () => {
  const html = fs.readFileSync(new URL('./fixtures/sh-view.html', import.meta.url), 'utf8');
  const d = parseSHDetail(html, '2026년 2차 행복주택 입주자 모집공고 (2026. 8. 28. 공고)');
  assert.deepEqual(d.apply, ['2026-09-09', '2026-09-11']);
  assert.equal(d.notice, '2026-08-28');
  assert.deepEqual(d.docs, ['2026-09-28', '2026-09-30']);
  assert.equal(d.winner, '2027-01-29');
  assert.deepEqual(d.round, { year: 2026, n: 2 });
  assert.equal(parseSHDetail('<p>아무 내용</p>'), null);
  assert.ok(isSHHappyCall('2027년 1차 행복주택 입주자 모집공고 (2027. 5. 28. 공고)'));
  assert.ok(!isSHHappyCall('2026년 2차 행복주택 입주자 모집(2026.08.28.공고) 최종 청약 경쟁률 게시'));
});
test('SH 공고 일정은 같은 회차·같은 해 SH 행복주택 단지에만', () => {
  const mk = (id, sched, apply, type = 'SH 행복주택') => ({ id, sup: 'SH', type, sched, apply, contract: '2027-11-16', movein: '2027-12-01' });
  const list = [mk('a', 'SH1', '2027-06-15'), mk('b', 'SH2', '2027-09-08'), mk('c', 'SH1', '2028-06-15'), mk('d', 'ANY', '2027-06-15', 'SH 매입임대')];
  const n = { items: [{ src: 'SH', id: 'SH-1', title: 't', url: 'u', detail: { round: { year: 2027, n: 1 }, apply: ['2027-06-09', '2027-06-11'], notice: '2027-05-28', winner: '2027-10-29' } }] };
  assert.equal(applySHSched(n, list), 1);
  assert.equal(list[0].apply, '2027-06-09');
  assert.equal(list[0].winner, '2027-10-29');
  assert.ok(applyFixed(list[0]) && !applyFixed(list[1]) && !applyFixed(list[2]) && !applyFixed(list[3]));
  assert.equal(applySHSched(n, list), 0);       // 두 번 적용하지 않음
});

import { parseSHFiles, shFileUrl } from '../scripts/fetch-notices.mjs';
import { shSection, inSection } from '../src/overlay.js';
test('SH 첨부파일 목록·다운로드 주소', () => {
  const html = fs.readFileSync(new URL('./fixtures/sh-view.html', import.meta.url), 'utf8');
  const fs0 = parseSHFiles(html);
  assert.equal(fs0[0].name, '2026년 2차 행복주택 공고문(2026_08_28_ 공고).pdf');
  assert.equal(shFileUrl(fs0[0]), 'https://www.i-sh.co.kr/app/com/file/innoFD.do?brdId=GS0401&seq=309337&fileTp=A&fileSeq=1');
});
test('SH 공고문 공급 표에서 단지 찾기 (이름 · alias · pdfKeys)', () => {
  const sec = shSection(fs.readFileSync(new URL('./fixtures/sh-supply.txt', import.meta.url), 'utf8'));
  const C = id => COMPLEXES.find(c => c.id === id);
  assert.equal(inSection(C('crosscity'), sec), true);        // '공덕동 크로시티' alias
  assert.equal(inSection(C('sinchongrand'), sec), true);     // SH 표기 '마포그랑자이'
  assert.equal(inSection(C('mapogrand'), sec), null);        // 이름이 겹쳐 판단 안 함
  assert.equal(inSection({ name: '없는단지이름' }, sec), false);
  assert.equal(inSection(C('crosscity'), null), null);
});

test('예비 공급순번: 파일 이름·줄 읽기·단지 연결·합치기', async () => {
  const W = await import('../src/waitparse.js');
  const { COMPLEXES } = await import('../src/data.js');
  const { COMP } = await import('../src/comp.js');
  assert.deepEqual(W.waitMeta('2025년 3차 행복주택 예비3차 공급순번.pdf'), { round: '2025-3', wave: 3 });
  assert.equal(W.waitMeta('[참고] 상호전환 절차 안내.pdf'), null);
  const rows = W.parseWaitText('          센터    단지명   공급유형(㎡)    공급순번\n          마포구             공덕동 크로시티              36      4번까지 공급\n          강동구           푸르내(서울리츠1호)             28S     3번까지 공급\n');
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0], { gu: '마포구', name: '공덕동 크로시티', type: '36', n: 4 });
  const out = W.waitRows(rows, { round: '2025-3', wave: 3 }, 313455, COMPLEXES, W.waitAliases(COMPLEXES, COMP));
  assert.deepEqual(out, { crosscity: [['2025-3', 3, '36', 4, 313455]] });
  const m = W.mergeWait({ crosscity: [['2025-3', 3, '36', 4, 313455]] }, { rows: { crosscity: [['2025-3', 3, '36', 4, 313455], ['2025-3', 4, '36', 7, 314000]] } });
  assert.deepEqual(m.crosscity.map(r => r[4]), [314000, 313455]);
});

test('예비번호 알림: 내 번호 있는 단지의 안 본 게시만', async () => {
  const F = await import('../src/waitflow.js');
  F.applyWait({ posts: { 399999: '2027-01-05' }, rows: { nokbeon: [['2025-3', 4, '39', 13, 399999]] } });
  const news = F.waitNews({ nokbeon: { waitNo: 20 }, hyochang: { waitNo: 0 } }, {});
  assert.equal(news.length, 1);
  assert.equal(news[0].seq, 399999);
  assert.equal(news[0].date, '2027-01-05');
  assert.deepEqual(news[0].rows, [['2025-3', 4, '39', 13, 399999]]);
  assert.equal(F.waitNews({ nokbeon: { waitNo: 20 } }, { nokbeon: 399999 }).length, 0);
});

test('LH 예비 모집 간격: 공고 날짜 쌓기 · 평균 간격', async () => {
  const { recordLHWait } = await import('../scripts/fetch-notices.mjs');
  const { lhWaitInfo } = await import('../src/waitflow.js');
  const w = { lh: { jichuk4: [['2025-04-07', '고양 행복주택 예비입주자 통합모집']] } };
  const n = recordLHWait([
    { src: 'LH', date: '2026-04-06', title: '고양시 행복주택 예비입주자 통합모집', match: [{ id: 'jichuk4' }] },
    { src: 'LH', date: '2026-04-08', title: '[정정공고] 고양시 행복주택 예비입주자 통합모집', match: [{ id: 'jichuk4' }] },
    { src: 'LH', date: '2026-04-06', title: '고양시 행복주택 예비입주자 통합모집', match: [{ id: 'jichuk4' }] },
    { src: 'SH', date: '2026-04-06', title: '예비입주자', match: [{ id: 'x' }] },
  ], w);
  assert.equal(n, 1);
  const info = lhWaitInfo('jichuk4', w.lh);
  assert.equal(info.every, 12);
  assert.equal(info.last, '2026-04-06');
  assert.equal(lhWaitInfo('none', w.lh), null);
});

test('정정공고 → 원래 공고 연결', async () => {
  const { linkFixes } = await import('../scripts/fetch-notices.mjs');
  const items = [
    { id: 'o', src: 'LH', title: '서울삼전,강동천호,LH수서1,LH수서2 행복주택 예비입주자 모집공고', rel: true, match: [{ id: 'x', how: 'name' }] },
    { id: 'f', src: 'LH', title: '[정정공고]서울삼전,강동천호,LH수서1,LH수서2 행복주택 예비입주자 모집공고', rel: false, match: [] },
    { id: 'g', src: 'SH', title: '[정정공고]서울삼전,강동천호,LH수서1,LH수서2 행복주택 예비입주자 모집공고', match: [] },
    { id: 'h', src: 'LH', title: '[정정공고] 정정', match: [] },
  ];
  linkFixes(items);
  assert.equal(items[1].fix, 'o'); assert.equal(items[1].fixRel, true); assert.deepEqual(items[1].match, [{ id: 'x', how: 'name' }]);
  assert.equal(items[2].fix, undefined); assert.equal(items[3].fix, undefined);
});

test('후보 이름 뽑기: 이름 조각이 없는 제목도 멈추지 않음', async () => {
  const { namesFromTitle, candidateSeeds } = await import('../scripts/derive.mjs');
  assert.deepEqual(namesFromTitle('제7차 장기전세주택2(2026.4.24.공고) 예비 2차 입주대상자 발표'), []);
  assert.deepEqual(namesFromTitle('LH 행복주택 예비입주자 모집공고'), []);
  assert.doesNotThrow(() => candidateSeeds([{ rel: true, title: '제7차 장기전세주택2 예비 2차 입주대상자 발표', match: [] }], []));
});
test('다른 회차로 잡힌 단지도 공고 표에 신혼부부 행이 있으면 이번 공고 일정으로 (청년·고령자만이면 그대로)', async () => {
  const { hasNewlywed } = await import('../src/overlay.js');
  // SH 2026년 3차 공고문 표를 글자만 남긴 모양
  const sec = '연희파크푸르지오59신혼부부5014155200 공덕동크로시티17s고령자8017684 녹번역이편한세상캐슬응암2서울리츠2호39신혼부부9009152460';
  const mk = (id, name, extra = {}) => ({ id, name, sup: 'SH', type: 'SH 행복주택', sched: 'SH1', notice: '2027-05-28', apply: '2027-06-15', contract: '2027-11-16', movein: '2027-12-01', ...extra });
  const list = [mk('y', '연희파크푸르지오 (연희1)'), mk('c', '공덕크로시티', { alias: ['공덕동 크로시티'] }), mk('n', '녹번역e편한세상캐슬', { alias: ['녹번역이편한세상캐슬'] })];
  assert.equal(hasNewlywed(list[0], sec), true); assert.equal(hasNewlywed(list[1], sec), false); assert.equal(hasNewlywed(list[2], sec), true);
  const n = { items: [{ src: 'SH', id: 'SH-3', title: '2026년 3차 행복주택 입주자 모집공고(2026.12.23. 공고)', url: 'u', detail: { round: { year: 2026, n: 3 }, apply: ['2027-01-11', '2027-01-13'], notice: '2026-12-23', winner: '2027-05-28', sec } }] };
  assert.equal(applySHSched(n, list.map(c => ({ ...c })), '2027-01-14'), 0);   // 접수가 끝난 공고는 반영하지 않음
  assert.equal(applySHSched(n, list, '2026-12-28'), 2);
  assert.equal(list[0].apply, '2027-01-11'); assert.equal(list[0].inNotice, true); assert.match(list[0].next, /3차 행복주택.*신혼부부 물량/);
  assert.equal(list[1].apply, '2027-06-15');
});
test('SH 공고문 표(-raw)에서 신혼부부 행 읽기: 단지명·호수·임대조건·면적 (2026년 3차)', async () => {
  const { shUnits, unitFor, applySHSched } = await import('../src/overlay.js');
  const u = shUnits(fs.readFileSync(new URL('./fixtures/sh-units-raw.txt', import.meta.url), 'utf8'));
  assert.equal(u.length, 15);
  const m = u.find(x => x.name === '마포더클래시');
  assert.deepEqual({ ...m }, { name: '마포더클래시', type: '43', n: 22, pri: 3, gen: 3, wait: 16, dep: 13600, rent: 53.4, ex: 43.27, co: 16.04 });
  assert.equal(u.find(x => /폴라리스/.test(x.name)).name, '북서울자이폴라리스(미아3)_서울리츠2호');   // 여러 줄 이름 + 세로 자치구 글자 건너뜀
  const C = id => COMPLEXES.find(c => c.id === id);
  assert.equal(unitFor(C('nokbeon'), u).wait, 9);          // alias 녹번역이편한세상캐슬
  assert.equal(unitFor(C('dmccxi'), u), null);
  // 공고 일정을 받는 단지에는 표 값과 이번 공급 호수가 들어간다
  const c = { id: 'z', name: '마포더클래시', sup: 'SH', type: 'SH 행복주택', sched: 'SH1', notice: '2027-05-28', apply: '2027-06-15', contract: '2027-11-16', movein: '2027-12-01', size: 40, dep: 1, rent: 1 };
  const n = { items: [{ src: 'SH', id: 'SH-3', title: '2026년 3차 행복주택 입주자 모집공고(2026.12.23. 공고)', url: 'u', detail: { round: { year: 2026, n: 3 }, apply: ['2027-01-11', '2027-01-13'], sec: '마포더클래시43신혼부부', units: u } }] };
  assert.equal(applySHSched(n, [c], '2026-12-28'), 1);
  assert.equal(c.dep, 13600); assert.equal(c.rent, 53.4); assert.equal(c.size, 43);
  assert.deepEqual({ n: c.offer.n, now: c.offer.now, wait: c.offer.wait }, { n: 22, now: 6, wait: 16 });
});
test('SH 청약 접수 결과 PDF(-raw)에서 단지별 경쟁률 읽기 (2026년 2차 표 = 손으로 옮긴 값과 같음)', async () => {
  const { parseCompPdf, compRowsFor, mergeComp, COMP_HIST } = await import('../src/comphist.js');
  const { compRound } = await import('../scripts/fetch-notices.mjs');
  const rows = parseCompPdf(fs.readFileSync(new URL('./fixtures/sh-comp-2026-2-raw.txt', import.meta.url), 'utf8'));
  const C = id => COMPLEXES.find(c => c.id === id);
  assert.deepEqual(compRowsFor(C('dusanweave'), rows, '2026-2'), [['2026-2', '40', '신혼', 34, 31.8]]);   // 한 줄짜리 행
  assert.deepEqual(compRowsFor(C('dmccxi'), rows, '2026-2'), [['2026-2', '39', '신혼', 1, 14.2]]);       // 여러 줄 이름 · 칸이 나뉜 행
  assert.ok(rows.some(r => r.name === '고덕 그라시움' && r.n === 7 && r.ratio === 219.4));                  // 예비자만 모집 행
  assert.equal(compRound('2026년 2차 행복주택 입주자 모집(2026.08.28.공고) 최종 청약 경쟁률 게시'), '2026-2');
  // 같은 회차·주택형·계층은 두 번 넣지 않는다
  const before = COMP_HIST.dusanweave.length;
  assert.equal(mergeComp({ rounds: { '2026-2': { rows } } }, [C('dusanweave')]), 0);
  assert.equal(COMP_HIST.dusanweave.length, before);
});

// ---- SH 미리내집 공고 (장기전세주택2 · 일반주택형) 본문 일정 ----
import { isSHSchedCall, fillClose, matchComplexes as matchC } from '../scripts/fetch-notices.mjs';
import { shProgram } from '../src/overlay.js';
import { rollAll } from '../src/data.js';
const T9 = '제9차 장기전세주택2(미리내집) 입주자 모집 공고(2026. 12. 21.)', TB2 = '2026년 제2차 일반주택형 미리내집 입주자 모집공고(2026.12.24.)';
// 날짜 줄은 SH 게시글 표기 그대로 (seq 315160 · 315491)
const V9 = '<p>■ 모집공고일 : 2026. 12. 21.(월)</p><p>[인터넷청약] 2027. 1. 4.(월) 10:00 ~ 2027. 1. 6.(수) 17:00</p><p>[방문청약] 2027. 1. 4.(월) 10:00 ~ 2027. 1. 6.(수) 17:00</p><p>■ 서류심사대상자 발표 : 2027. 2. 15.(월) 17:00 이후</p><p>■ 서류심사대상자 서류제출기간 : 2027. 2. 22.(월) ~ 2027. 2. 24.(수)</p><p>■ 당첨자 발표 : 2027. 5. 31.(월) 17:00 이후</p>';
const VB2 = '<p>■ 모집공고일: 2026.12.24.</p><p>○ 인터넷접수: 2027.01.20.(수) 10시 ~ 2027.01.22.(금) 17시</p><p>■ 서류심사대상자 발표: 2027.01.27.(수) 17시</p><p>■ 심사대상자 서류제출기간: 2027.01.28.(목) ~ 02.03.(수)</p><p>■ 당첨자발표: 2027.06.08.(화) 17시</p>';
test('미리내집 공고: 제목으로 유형을 가리고 맞는 카드에만 잇는다', () => {
  assert.equal(shProgram(T9), '장기전세'); assert.equal(shProgram(TB2), '매입임대');
  for (const t of ['제52차 장기전세주택 입주자 모집공고(2026.12.21. 공고)', '제7차 장기전세주택2(2026.4.24.공고) 예비 2차 입주대상자 발표', '2026년 1차 청년 매입임대주택 입주자 모집공고', '2026년 일반주택형 미리내집(공공한옥) 잔여세대 입주자 모집공고(2026. 8. 24.)', '2026년 3차 행복주택 입주자 모집공고(2026.12.23. 공고)']) assert.equal(shProgram(t), null, t);
  const ids = title => matchC({ src: 'SH', title }, COMPLEXES).map(m => m.id);
  assert.deepEqual(ids(T9), ['mapofirst', 'mapofirst44', 'lachels']);   // 동작시그니처는 제9차 공급표에 없음
  assert.ok(ids(T9.replace('제9차', '제10차')).includes('mirinae'));
  assert.deepEqual(ids(TB2), ['maeip2']);
  assert.ok(isSHSchedCall(T9) && isSHSchedCall(TB2));
});
test('미리내집 공고 본문 일정: 표기가 달라도, 끝 날짜에 해가 빠져도 읽는다', () => {
  assert.deepEqual(parseSHDetail(V9, T9), { notice: '2026-12-21', docsAnnounce: '2027-02-15', winner: '2027-05-31', apply: ['2027-01-04', '2027-01-06'], docs: ['2027-02-22', '2027-02-24'] });
  assert.deepEqual(parseSHDetail(VB2, TB2), { notice: '2026-12-24', docsAnnounce: '2027-01-27', winner: '2027-06-08', apply: ['2027-01-20', '2027-01-22'], docs: ['2027-01-28', '2027-02-03'] });
  assert.deepEqual(parseSHDetail('<p>인터넷 접수 : 2026. 12. 30.(수) 10:00 ~ 1. 4.(월) 17:00</p>').apply, ['2026-12-30', '2027-01-04']);
});
test('미리내집 일정 반영: 접수 전엔 카드 일정으로, 끝나면 신청자용 지난 회차로', () => {
  const card = () => ({ id: 'm', sup: 'SH', type: 'SH 장기전세Ⅱ', sched: 'ANY', apply: '2027-05-06', contract: '2027-10-01', movein: '2027-12-01' });
  const n = { items: [{ src: 'SH', id: 'SH-1', title: T9, url: 'u', date: '2026-12-21', detail: parseSHDetail(V9, T9) }] };
  const c = card(), other = { ...card(), type: 'SH 매입임대' };
  assert.equal(applySHSched(n, [c, other], '2026-12-28'), 1);
  assert.deepEqual([c.apply, c.applyEnd, c.contract], ['2027-01-04', '2027-01-06', '2027-06-14']);
  assert.ok(applyFixed(c) && !applyFixed(other));
  assert.equal(applySHSched(n, [c, other], '2026-12-28'), 0);
  const late = card(); applySHSched(n, [late], '2027-01-07');
  assert.equal(late.apply, '2027-05-06'); assert.deepEqual(late.pastRound.docsDue, ['2027-02-22', '2027-02-24']);
  // 앱에 적어 둔 값과 본문 값이 같고, 접수가 끝나면 다음 추정 회차로
  const L = structuredClone(COMPLEXES.filter(x => ['mapofirst', 'maeip2'].includes(x.id)));
  assert.deepEqual(L.map(x => [x.apply, x.applyEnd]), [['2027-01-04', '2027-01-06'], ['2027-01-20', '2027-01-22']]);
  rollAll('2027-01-23', L);
  assert.deepEqual(L.map(x => [x.apply, applyFixed(x), x.pastRound.winner]), [['2027-05-06', false, '2027-05-31'], ['2027-08-31', false, '2027-06-08']]);
});
test('SH 공고 마감일: 본문 접수 마지막 날 → 마감 3일 전 알림', async () => {
  const { dueSoon } = await import('../scripts/fetch-notices.mjs');
  const items = fillClose([{ src: 'SH', id: 'a', title: T9, rel: true, close: null, detail: parseSHDetail(V9, T9) }, { src: 'SH', id: 'b', title: 'x', rel: true, close: null }]);
  assert.deepEqual(items.map(x => x.close), ['2027-01-06', null]);
  assert.deepEqual(dueSoon(items, '2027-01-03').map(x => x.id), ['a']);
});

// ---- SH 청년안심주택(공공임대) 공고 ----
import { checkElig as eligY, score as scoreY, PROFILE0 as P0Y } from '../src/elig.js';
const TY = '2026년 3차 청년안심주택(공공임대) 입주자 모집공고';
const VY = '<p>■ 모집공고일 : 2026.12.28.(월)</p><p>■ 인터넷 접수 : 2027.01.25.(월) 10:00 ~ 2027.01.27.(수) 17:00</p><p>■ 서류심사대상자 발표 : 2027.02.04.(목)</p><p>■ 서류제출기간 : 2027.02.10.(수) ~ 2027.02.12.(금)</p><p>■ 당첨자 발표 : 2027.05.21.(금) 예정</p>';
test('청년안심주택 공고: 그 카드에만 잇고, 본문 일정이 앱에 적어 둔 값과 같다', () => {
  assert.deepEqual(matchC({ src: 'SH', title: TY }, COMPLEXES).map(m => m.id), ['youthsafe']);   // 통합공공임대 카드에는 안 붙음
  for (const t of ['2026년 2차 청년안심주택(2026. 7. 31. 공고) 당첨자 및 예비자 발표', '2025년 3차 청년안심주택(2025. 12. 30. 공고) 예비6차 당첨자 발표']) assert.equal(shProgram(t), null, t);
  assert.ok(isSHSchedCall(TY));
  const detail = parseSHDetail(VY, TY), n = { items: [{ src: 'SH', id: 'SH-315784', title: TY, url: 'u', date: '2026-12-28', detail }] };
  const orig = COMPLEXES.find(c => c.id === 'youthsafe');
  assert.equal(applySHSched(n, [structuredClone(orig)], '2026-12-29'), 0);
  const { nextRound, schedFrom, fixed, applyEnd, ...old } = structuredClone(orig);
  Object.assign(old, nextRound);
  assert.equal(applySHSched(n, [old], '2026-12-29'), 1);
  assert.deepEqual([old.apply, old.applyEnd, old.winner, old.next], [orig.apply, orig.applyEnd, orig.winner, orig.next]);
  const L = [structuredClone(orig)]; rollAll('2027-01-28', L);
  assert.deepEqual([L[0].apply, applyFixed(L[0]), L[0].pastRound.winner], ['2027-04-13', false, '2027-05-21']);
});
test('청년안심주택 자격: 행복주택이 아니라 신혼부부Ⅱ 기준', () => {
  const c = COMPLEXES.find(x => x.id === 'youthsafe'), inc = P => eligY(c, { ...P0Y, ...P }).checks.find(x => x.k === '소득').ok;
  assert.equal(inc({ inc1: 9800 }), true); assert.equal(inc({ inc1: 9900 }), false);                      // 외벌이 821.3만
  assert.equal(inc({ inc1: 7300, inc2: 7400 }), true); assert.equal(inc({ inc1: 7400, inc2: 7500 }), false); // 맞벌이 1,231.9만
  assert.equal(eligY(c, { ...P0Y, inc1: 5000 }).ok, null);   // 나이는 앱이 몰라 '확인 필요'
  assert.equal(scoreY(c, P0Y), null);
  assert.equal(tenureText(tenureOf(c)), '10년 (자녀 14년)');
});
test('SH 다시 올린 공고: 같은 제목·날짜면 새 글만 남기고, 바뀐 날짜도 카드에 반영', async () => {
  const { merge } = await import('../scripts/fetch-notices.mjs');
  const it = (id, title = TY, date = '2026-12-28') => ({ src: 'SH', id, title, date, url: id });
  const W = '행복주택 예비당첨자 게시';   // 결과 글은 같은 날 여러 번 올라올 수 있어 그대로 둔다
  const { items } = merge({ items: [it('SH-315688'), it('SH-1', W)] }, [it('SH-315784'), it('SH-2', W), it('SH-3', TY, '2027-04-01')], '2026-12-30', COMPLEXES);
  assert.deepEqual(items.map(x => x.id).sort(), ['SH-1', 'SH-2', 'SH-3', 'SH-315784']);
  const c = structuredClone(COMPLEXES.find(c => c.id === 'youthsafe')), detail = parseSHDetail(VY.replace('01.27.(수)', '01.28.(목)'), TY);
  assert.equal(applySHSched({ items: [{ ...it('SH-9'), detail }] }, [c], '2026-12-30'), 1);
  assert.equal(c.applyEnd, '2027-01-28');
});
