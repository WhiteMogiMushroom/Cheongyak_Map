import { won as fmtWon } from './calc.js';
import { compFor, COMP_SRC } from './comp.js';
// 자격·가능성 판정. 내 정보(P)는 localStorage에만 저장되고 저장소에는 없음.
// 금액 단위: 만원. 소득은 세전 연봉 합 ÷ 12 를 월평균소득으로 근사.

export const PROFILE0 = { inc1: 0, inc2: 0, status: 'pre', marry: '', kids: 0, newborn: false, assets: 0, car: 0, seoul: true, homeless: true };

const R = {
  happy939: ['행복주택 맞벌이 신혼 763만 → 939만 (YTN)', 'https://www.ytn.co.kr/_ln/0102_202606091655554007'],
  base: ['2026 도시근로자 월평균소득표·행복주택 2인 110% (주거나침반)', 'https://jugeo.co.kr/blog/guide/gonggong-imdae-sodeuk-jasan-gijun'],
  base3: ['3인 100% 816만 8,429원 (2026 LH 공고 정리)', 'https://incomeflow.co.kr/%ED%96%89%EB%B3%B5%EC%A3%BC%ED%83%9D/'],
  asset: ['신혼 총자산 3억4,500만·자동차 4,542만 (2026 2차 공고 분석)', 'https://30miju.com/sh-happy-housing-2026-second-notice/'],
  maeip: ['매입임대Ⅱ 130%(맞벌이 200%)·자산 3억6,200만 (서울시)', 'https://mediahub.seoul.go.kr/archives/2019069'],
  jeonse: ['미리내집 60㎡ 이하 120%(맞벌이 180%)·자산 6억6,200만 (서울시)', 'https://news.seoul.go.kr/citybuild/archives/525640'],
  jeonseSeoul: ['미리내집: 서울 거주·5년 무주택 (공고 체크리스트)', 'https://homedubu.com/9572/'],
  tonghap: ['통합공공임대 일반공급 798만 → 924만 (브런치 정리)', 'https://brunch.co.kr/@kjcpower/335'],
  marry: ['신혼: 혼인 7년 이내·6세 이하 자녀·예비신혼 (마이홈)', 'https://www.myhome.go.kr/hws/portal/cont/selectHappyHouseView.do'],
  rate2: ['SH 2026 2차 신혼부부 계층 32.7대 1 (데일리팝)', 'http://www.dailypop.kr/news/articleView.html?idxno=103523'],
  rate1: ['SH 2026 1차 평균 48.7대 1, 인기 단지 신혼 1,000대 1 이상 (이투데이)', 'https://www.etoday.co.kr/news/view/2595034'],
  low: ['비인기 단지 신혼 일반공급 0.5대 1 사례 (네이트뉴스)', 'https://m.news.nate.com/view/20260918n13933'],
  dup: ['같은 공고 여러 단지 중복 신청 시 전부 무효 (LH 공고문)', 'https://files-scs.pstatic.net/2025/06/15/D9Q43L7hvx/행복주택_표준입주자공고문(안)_일반형_양원S2BL.pdf'],
  wait: ['새로 신청하면 기존 행복주택 예비 명부에서 빠질 수 있음, 입주 시 모든 예비 명부 제외 (SH 공고)', 'https://www.i-sh.co.kr/app/lay2/program/S48T1581C563/www/brd/m_247/view.do?multi_itm_seq=2&seq=287466'],
  btm: ['버팀목: 합산 7,500만 또는 신청인 5,000만 이하 (기금 안내 정리)', 'https://www.make2t.kr/2026/10/2026-newlywed-beotimmok-loan-income-limit.html'],
};
export const ELIG_REFS = R;

// 2026 도시근로자 가구원수별 월평균소득 100% (만원/월)
const BASE = { 2: 586.627, 3: 816.8429 };
const base = hh => hh <= 2 ? BASE[2] : BASE[3]; // 4인 이상은 3인 값으로 보수적으로

export function progOf(c) {
  const t = c.type || '';
  if (t.includes('분양')) return 'sale';
  if (t.includes('장기전세')) return 'jeonse';
  if (t.includes('매입임대')) return 'maeip';
  if (t.includes('통합공공')) return 'tonghap';
  if (t.includes('청년안심')) return 'youth';
  return 'happy';
}
export const PROG_NAME = { happy: '행복주택 신혼', jeonse: '미리내집 장기전세Ⅱ', maeip: '매입임대Ⅱ(미리내집 일반주택형)', tonghap: '통합공공임대', youth: '청년안심주택 공공임대', sale: '공공분양' };

const filled = P => (P.inc1 || 0) + (P.inc2 || 0) > 0;

// 소득 상한(만원/월)과 근거
function incomeLimit(prog, P, c) {
  const hh = 2 + (P.kids || 0), dual = P.inc1 > 0 && P.inc2 > 0;
  if (prog === 'happy' || prog === 'youth') {
    if (hh <= 2) return dual ? { lim: 939, why: '2인 맞벌이 신혼 939만', refs: [R.happy939], est: prog === 'youth' } : { lim: BASE[2] * 1.1, why: '2인 가구 110%', refs: [R.base], est: prog === 'youth' };
    return dual ? { lim: Math.max(939, BASE[3] * 1.2), why: '3인 이상 맞벌이 (완화 후 금액 미확인 → 종전 120%로 보수 계산)', refs: [R.happy939, R.base3], est: true } : { lim: BASE[3], why: '3인 100%', refs: [R.base3] };
  }
  if (prog === 'maeip') return { lim: base(hh) * (dual ? 2 : 1.3), why: dual ? '맞벌이 200%' : '130%', refs: [R.maeip, R.base], est: hh > 3 };
  if (prog === 'jeonse') { const big = (c.size || 0) > 60; return { lim: base(hh) * (big ? (dual ? 2 : 1.5) : (dual ? 1.8 : 1.2)), why: `${big ? '60㎡ 초과' : '60㎡ 이하'} ${dual ? (big ? '맞벌이 200%' : '맞벌이 180%') : (big ? '150%' : '120%')}`, refs: [R.jeonse, R.base], est: hh > 3 }; }
  if (prog === 'tonghap') return dual && hh <= 2 ? { lim: 924, why: '2인 맞벌이 일반공급 924만', refs: [R.tonghap] } : { lim: null, why: '외벌이·3인 이상 금액은 공고 확인', refs: [R.tonghap] };
  return null;
}
const ASSET = { happy: [34500, 4542, R.asset], youth: [34500, 4542, R.asset], tonghap: [34500, 4542, R.asset], maeip: [36200, null, R.maeip], jeonse: [66200, null, R.jeonse] };

// 결과: { checks:[{k, ok:true|false|null, text, refs, est}], ok:true|false|null }
export function checkElig(c, P) {
  const prog = progOf(c), checks = [];
  if (prog === 'sale') return { prog, checks: [{ k: '유형', ok: null, text: '공공분양이라 임대 자격 판정 대상이 아니에요.' }], ok: null };
  const won = v => fmtWon(Math.round(v));
  // 신혼 요건
  let mOk = true, mText = '예비 신혼부부: 입주 전까지 혼인신고 필요';
  if (P.status === 'married') {
    if (P.marry) { const y = (Date.now() - new Date(P.marry + '-01')) / 3.156e10; mOk = y <= 7 || (P.kids > 0); mText = `혼인 ${y.toFixed(1)}년 차 ${mOk ? '(7년 이내)' : '→ 7년 초과'}`; }
    else { mOk = null; mText = '혼인신고 연월을 넣으면 7년 이내인지 봐요'; }
  }
  checks.push({ k: '신혼 요건', ok: mOk, text: mText, refs: [R.marry] });
  checks.push({ k: '무주택', ok: P.homeless ? true : false, text: P.homeless ? '세대원 전원 무주택' : '주택 보유 → 신청 불가' + (prog === 'jeonse' ? ' (미리내집은 최근 5년 이내 소유 이력도 안 됨)' : '') });
  if (prog === 'jeonse') checks.push({ k: '서울 거주', ok: P.seoul ? true : false, text: P.seoul ? '공고일 기준 서울 거주' : '서울 거주자만 신청 가능', refs: [R.jeonseSeoul] });
  // 소득
  const L = incomeLimit(prog, P, c), mon = ((P.inc1 || 0) + (P.inc2 || 0)) / 12;
  if (!filled(P)) checks.push({ k: '소득', ok: null, text: '자금 탭 → 내 정보에 연봉을 넣으면 판정해요', refs: L?.refs });
  else if (L?.lim == null) checks.push({ k: '소득', ok: null, text: `월 ${won(mon)} · 기준: ${L?.why}`, refs: L?.refs });
  else { const ok = mon <= L.lim; checks.push({ k: '소득', ok, text: `월 ${won(mon)} / 상한 ${won(L.lim)} (${L.why})${ok ? ` · 여유 ${won(L.lim - mon)}` : ` · ${won(mon - L.lim)} 초과`}`, refs: L.refs, est: L.est }); }
  // 자산·차량
  const A = ASSET[prog];
  if (A) {
    const tot = (P.assets || 0) + (A[1] == null ? (P.car || 0) : 0);
    checks.push({ k: '총자산', ok: tot <= A[0], text: `${won(tot)} / 상한 ${won(A[0])}${A[1] == null ? ' (자동차 포함)' : ''}`, refs: [A[2]] });
    if (A[1] != null) checks.push({ k: '자동차', ok: (P.car || 0) <= A[1], text: `${won(P.car || 0)} / 상한 ${won(A[1])}`, refs: [A[2]] });
  }
  if (prog === 'youth') checks.push({ k: '참고', ok: null, text: '청년안심주택 공공임대분은 공고마다 기준이 달라 행복주택 기준으로 대신 계산했어요.', est: true });
  const vals = checks.map(x => x.ok);
  return { prog, checks, ok: vals.includes(false) ? false : vals.includes(null) ? null : true };
}

// 버팀목 신혼 (보증금 대출을 쓸 때)
export function checkLoan(P) {
  if (!filled(P)) return { ok: null, text: '연봉을 넣으면 버팀목 가능 여부를 봐요', refs: [R.btm] };
  const sum = (P.inc1 || 0) + (P.inc2 || 0), low = Math.min(...[P.inc1, P.inc2].filter(v => v > 0));
  if (sum <= 7500) return { ok: true, text: `합산 ${sum.toLocaleString('ko-KR')}만 ≤ 7,500만`, refs: [R.btm] };
  if (low <= 5000) return { ok: true, text: `합산은 넘지만 연봉 ${low.toLocaleString('ko-KR')}만인 사람이 신청인이면 가능 (≤ 5,000만)`, refs: [R.btm] };
  return { ok: false, text: `합산 ${sum.toLocaleString('ko-KR')}만, 두 사람 다 5,000만 초과 → 시중은행 전세대출(금리 ↑)`, refs: [R.btm] };
}

// 한 회차 당첨(예비 포함) 확률 = 1 / 경쟁률. 경쟁률은 SH 공식 경쟁률표 기반 (comp.js)
export function chance(c, r, extra = {}) {
  const prog = progOf(c);
  if (extra.ratio > 0) return { p: Math.min(1, 1 / extra.ratio), ratio: extra.ratio, why: `직접 넣은 경쟁률 ${extra.ratio}대 1`, refs: [], mine: true };
  if (prog === 'sale') return { p: null, why: '분양은 계산하지 않아요' };
  if (prog === 'maeip') { const ratio = 10.3; return { p: 1 / ratio, ratio, why: 'SH 미리내집(매입임대Ⅱ) 2025 2-1차 7대 1 · 2-2차 13.6대 1의 중간값', refs: [COMP_SRC.mr25], est: true }; }
  const k = c.sup === 'SH' || (c.area || '').startsWith('서울') ? compFor(c) : null;
  if (k) {
    const ratio = Math.max(0.5, k.ratio);
    return { p: Math.min(1, 1 / ratio), ratio, why: k.why + (k.kind === 'own' ? '' : ' (이 단지 기록이 없어 근처 비슷한 단지로 대신)') + (prog !== 'happy' ? ` · ${PROG_NAME[prog]}은 행복주택 기록으로 대신` : ''), refs: [COMP_SRC['26-1'], COMP_SRC['26-2']], est: k.kind !== 'own', rows: k.rows, kind: k.kind };
  }
  return { p: 1 / 32.7, ratio: 32.7, why: '이 지역 공식 기록이 없어 SH 2026 2차 신혼부부 계층 평균 32.7대 1로 대신', refs: [R.rate2], est: true };
}
export const chanceLabel = p => p == null ? { t: '-', cls: 'bg-slate-100 text-slate-500' } : p >= 0.3 ? { t: '높음', cls: 'bg-green-100 text-green-700' } : p >= 0.1 ? { t: '보통', cls: 'bg-brand-100 text-brand-700' } : p >= 0.03 ? { t: '낮음', cls: 'bg-amber-100 text-amber-700' } : { t: '희박', cls: 'bg-red-100 text-red-600' };
export const cumul = (p, n) => 1 - (1 - p) ** n;

// 종합 판정
export function verdict(c, r, P, extra) {
  const e = checkElig(c, P), ch = chance(c, r, extra);
  if (e.prog === 'sale') return { key: 'na', t: '해당 없음', cls: 'bg-slate-100 text-slate-500', e, ch };
  if (e.ok === false) return { key: 'no', t: '자격 미달', cls: 'bg-red-600 text-white', e, ch };
  if (r && !r.feasible) return { key: 'money', t: '자금 부족', cls: 'bg-red-100 text-red-600', e, ch };
  const L = chanceLabel(ch.p);
  return { key: L.t, t: `당첨 ${L.t}`, cls: L.cls, e, ch, pending: e.ok === null };
}
