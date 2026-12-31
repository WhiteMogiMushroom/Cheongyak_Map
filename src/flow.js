// 화면 없이 테스트할 수 있는 계산들: 이름 검색 · 자동 갱신 상태 · 당첨 뒤 일정 · 시작 안내 필요 여부
import { daysUntil } from './calc.js';

// ---------- 이름 검색 (띄어쓰기·대소문자 무시, 이름·동네·역·유형에서 찾음) ----------
const norm = s => String(s || '').toLowerCase().replace(/[\s·()\-_.]/g, '');
export function searchMatch(c, q) {
  // 띄어 쓴 낱말은 모두 들어 있어야 함 ('녹번 e편한' → 녹번역e편한세상캐슬)
  const ks = String(q || '').split(/\s+/).map(norm).filter(Boolean);
  const hay = [c.name, c.sub, c.area, c.st && c.st + '역', c.type, c.site].map(norm).join('|');
  return ks.every(k => hay.includes(k));
}

// ---------- 자동 갱신 상태: 며칠째 안 돌았거나 출처가 실패했는지 ----------
export const FEED_STALE_DAYS = 3;
export function feedHealth(n) {
  if (!n?.updated) return null;                       // 아직 한 번도 안 돌았으면 따로 안내함 (live.jsx)
  const age = -daysUntil(n.updated);
  const failed = Object.entries(n.sources || {}).filter(([, v]) => v && v.ok === false).map(([k]) => k);
  const stale = age > FEED_STALE_DAYS;
  return { age, failed, stale, bad: stale || failed.length > 0 };
}

// ---------- 당첨 뒤 일정 ----------
const addDays = (ds, n) => { const d = new Date(ds + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
// c: 단지, r: calc 결과(계약금·잔금·대출). est: 날짜가 공고 확정이 아니면 true
// 법정 기한(전입신고 14일·임대차 갱신거절 통지 2개월)은 법 조항, 나머지는 보통 이렇게 한다는 권장 시점
export function winSteps(c, r) {
  if (!c?.contract || !c?.movein) return [];
  const est = !c.liveFrom;
  const s = [
    { d: c.contract, k: 'contract', t: '임대차 계약', sub: '계약금 내고 계약서 쓰기 (신분증·도장·계약금)', money: r?.contractCash, est },
    { d: addDays(c.movein, -75), k: 'notice', t: '지금 사는 집에 이사 알리기', sub: '전월세라면 계약 끝나기 2개월 전까지 집주인에게 알려야 해요', law: '주택임대차보호법 제6조', est: true },
    // 버팀목은 임대차 계약서가 있어야 신청 가능 → 계약 다음 날과 잔금 60일 전 중 늦은 날
    { d: [addDays(c.contract, 1), addDays(c.movein, -60)].sort()[1], k: 'loan', t: r?.policy === false ? '은행 전세대출 신청' : '버팀목 대출 신청', sub: '계약서가 있어야 신청돼요. 계약 뒤 바로, 늦어도 잔금 1개월 전까지 은행에', money: r?.loanAmt, est: true },
    { d: addDays(c.movein, -30), k: 'move', t: '이사업체·입주 청소 예약', sub: '손 없는 날·주말은 일찍 차요', est: true },
    { d: addDays(c.movein, -7), k: 'check', t: '사전 점검·관리사무소 연락', sub: '하자 사진 찍기, 관리비 예치금·주차 등록 확인', est: true },
    { d: c.movein, k: 'movein', t: '입주 · 잔금', sub: '잔금 = 대출 + 내 현금', money: r?.balance, cash: r?.balanceCash, est },
    { d: addDays(c.movein, 14), k: 'jeonip', t: '전입신고·확정일자 마감', sub: '이사 후 14일 안에 주민센터나 정부24에서', law: '주민등록법 제16조', est },
  ];
  return s.sort((a, b) => a.d.localeCompare(b.d));
}
// 입주 뒤: 2년마다 재계약 (그때 세대 전원 소득·자산 다시 조회) → 최장 거주 끝. tenure = tenureOf(c), kid = 자녀 있음
// 할증률·재계약 횟수 제한은 법령 원문으로 확인 못 해 숫자는 넣지 않는다 (공고문·관리기관 확인)
const addYears = (ds, n) => { const d = new Date(ds + 'T00:00:00Z'); d.setUTCFullYear(d.getUTCFullYear() + n); return d.toISOString().slice(0, 10); };
export function renewSteps(c, tenure, kid = false) {
  if (!c?.movein || !tenure) return [];
  const max = kid ? tenure.kid : tenure.base, out = [];
  for (let y = 2; y < max; y += 2) {
    out.push({ d: addDays(addYears(c.movein, y), -60), k: `renew-prep-${y}`, t: `${y}년 차 재계약 준비`, sub: '소득·자산 조사 동의서 제출 안내가 와요. 최근 소득·자산이 기준 안인지 미리 확인', est: true });
    out.push({ d: addYears(c.movein, y), k: `renew-${y}`, t: `${y}년 차 재계약`, sub: '세대 전원 소득·자산 다시 조회 → 기준 안이면 갱신, 넘으면 할증 안내나 재계약 불가 통보 (할증률은 공고·관리기관 확인)', est: true });
  }
  out.push({ d: addYears(c.movein, max), k: 'tenure-end', t: `최장 거주 ${max}년 끝`, sub: kid ? '자녀가 있을 때 기준이에요' : `자녀가 있으면 ${tenure.kid}년까지 (공고 확인)`, est: true });
  return out;
}
export function winIcs(c, steps) {
  const ev = steps.map((x, i) => {
    const d = x.d.replace(/-/g, ''), e = addDays(x.d, 1).replace(/-/g, '');
    return `BEGIN:VEVENT\r\nUID:win-${c.id}-${x.k}-${i}@cheongyak_map\r\nDTSTAMP:${d}T000000Z\r\nDTSTART;VALUE=DATE:${d}\r\nDTEND;VALUE=DATE:${e}\r\nSUMMARY:${c.name} · ${x.t}${x.est ? ' (추정)' : ''}\r\nDESCRIPTION:${x.sub}\r\nBEGIN:VALARM\r\nTRIGGER:-P3D\r\nACTION:DISPLAY\r\nDESCRIPTION:${x.t}\r\nEND:VALARM\r\nEND:VEVENT\r\n`;
  }).join('');
  return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//cheongyak_map//KO\r\nCALSCALE:GREGORIAN\r\n${ev}END:VCALENDAR\r\n`;
}

// ---------- 시작 안내: 내 정보도 기록도 없는 첫 방문이면 보여 줌 ----------
export function needsOnboard(store) {
  if (store.get('onboarded', false)) return false;
  const p = store.get('profile', null);
  return !(p && (p.inc1 || p.inc2 || p.status === 'married')) && !store.get('log', []).length;
}

// ---------- 지금 집과 비교 ----------
// cur: { rent 월세, mgmt 관리비, loanInt 전세·보증금 대출 월 이자 } (만 원)
export function curMonthly(cur) {
  if (!cur) return null;
  const t = (+cur.rent || 0) + (+cur.mgmt || 0) + (+cur.loanInt || 0);
  return t > 0 ? t : null;
}
// 단지 월 주거비 − 지금 집 (음수 = 아낌)
export function vsNow(monthly, cur) {
  const now = curMonthly(cur);
  return now == null || monthly == null ? null : Math.round((monthly - now) * 10) / 10;
}
export const vsShort = d => d == null ? '' : d === 0 ? '지금과 같음' : d < 0 ? `${Math.abs(d)}만 아낌` : `${d}만 더`;
export const vsText = d => d == null ? '' : d === 0 ? '지금과 같음' : d < 0 ? `지금보다 ${Math.abs(d)}만 아낌` : `지금보다 ${d}만 더`;

// ---------- 소득 도우미 ----------
// 건강보험료(장기요양 제외, 본인 부담 월액) → 보수월액. 본인 부담률 = 보험료율 ÷ 2
export const monthlyFromNhis = (premium, rate) => premium > 0 ? Math.round(premium / (rate / 2) / 1e4) : null;   // 만 원
// 원천징수영수증 총급여(비과세 제외, 만 원) ÷ 일한 달 수
export const monthlyFromPay = (total, months = 12) => total > 0 && months > 0 ? Math.round(total / months) : null;

// ---------- 자산 항목 → 총자산(자동차 빼고. 자동차는 따로 넣고 판정 때 더함) ----------
export const ASSET_ITEMS = [
  ['realty', '부동산', '토지·건물 공시가격 (무주택이면 보통 0)'],
  ['deposit', '임차보증금', '지금 집 전세·월세 보증금 (내 돈 + 대출 포함 전액)'],
  ['fin', '금융자산', '예금·적금·주식·펀드·청약통장·보험 해약환급금'],
  ['other', '기타자산', '회원권 등'],
  ['debt', '부채 (뺌)', '전세대출·신용대출 등 금융기관 빚'],
];
export function assetSum(it = {}) {
  const v = k => Math.max(0, +it[k] || 0);
  return Math.max(0, v('realty') + v('deposit') + v('fin') + v('other') - v('debt'));
}

// ---------- 임장 노트 점수 ----------
export const VISIT_ITEMS = [['light', '채광'], ['noise', '조용함'], ['around', '주변 편의'], ['way', '역·버스 길'], ['inside', '단지 관리']];
// 부부 각자 점수: s = 나, s2 = 배우자. who 없이 부르면 두 사람 평균의 평균 (한 사람만 매겼으면 그 사람 점수)
const r1 = x => Math.round(x * 10) / 10;
function avgOf(s) {
  const xs = VISIT_ITEMS.map(([k]) => s?.[k]).filter(x => x > 0);
  return xs.length ? r1(xs.reduce((a, b) => a + b, 0) / xs.length) : null;
}
export function visitPair(v) {
  const me = avgOf(v?.s), sp = avgOf(v?.s2), both = [me, sp].filter(x => x != null);
  return { me, sp, avg: both.length ? r1(both.reduce((a, b) => a + b, 0) / both.length) : null };
}
export function visitAvg(v, who) {
  return who === 'me' ? avgOf(v?.s) : who === 'sp' ? avgOf(v?.s2) : visitPair(v).avg;
}
// 비교표·요약 글: "3.8점 (나 4 · 배우자 3.6)"
export function visitText(v) {
  const p = visitPair(v);
  if (p.avg == null) return null;
  return p.me != null && p.sp != null ? `${p.avg}점 (나 ${p.me} · 배우자 ${p.sp})` : `${p.avg}점${p.sp != null ? ' (배우자)' : ''}`;
}

// ---------- 틀린 정보 알리기 → GitHub 이슈 주소 ----------
export const REPORT_FIELDS = ['가격·보증금', '일정', '위치·역·도보', '면적·평면도', '관리비', '경쟁률', '단지 정보', '기타'];
export function reportUrl(repo, c, fields, text, ver = '') {
  const title = `[데이터] ${c.name} · ${fields.length ? fields.join(', ') : '확인 요청'}`;
  const body = [`단지: ${c.name} (\`${c.id}\`)`, `항목: ${fields.join(', ') || '-'}`, '', '내용:', text || '(적지 않음)', '', `앱 버전: ${ver}`].join('\n');
  return `https://github.com/${repo}/issues/new?labels=data&title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
}

// ---------- 월별 저축 기록 ----------
// months = { 'YYYY-MM': 그 달 말 모아둔 돈(만원) } → 날짜순 [[월, 금액]]
export const saveSeries = months => Object.entries(months || {}).filter(([k, v]) => /^\d{4}-\d{2}$/.test(k) && v >= 0).sort(([a], [b]) => a.localeCompare(b));
const monthIdx = ym => +ym.slice(0, 4) * 12 + +ym.slice(5, 7) - 1;
// 최근 6개월(기록 간격 기준) 한 달 평균 증가액. 기록 2개 미만이면 null
export function savePace(series) {
  if (series.length < 2) return null;
  const s = series.slice(-7), a = s[0], b = s[s.length - 1], m = monthIdx(b[0]) - monthIdx(a[0]);
  return m > 0 ? Math.round((b[1] - a[1]) / m) : null;
}
// 목표까지 몇 달 (이 속도면). 이미 넘었으면 0, 늘지 않으면 null
export function saveEta(cur, goal, pace) {
  if (cur >= goal) return 0;
  return pace > 0 ? Math.ceil((goal - cur) / pace) : null;
}
export const addMonths = (ym, n) => { const i = monthIdx(ym) + n; return `${Math.floor(i / 12)}-${String(i % 12 + 1).padStart(2, '0')}`; };
