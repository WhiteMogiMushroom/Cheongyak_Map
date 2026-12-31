import { won as fmtWon, BTM_DEP_MAX, BTM_DEP_SRC } from './calc.js';
import { latestComp } from './comphist.js';
import { compFor, COMP_SRC } from './comp.js';
// 자격·가능성 판정. 내 정보(P)는 localStorage에만 저장되고 저장소에는 없음.
// 금액 단위: 만원. 소득은 세전 연봉 합 ÷ 12 를 월평균소득으로 근사.

export const PROFILE0 = { inc1: 0, inc2: 0, status: 'pre', marry: '', kids: 0, newborn: false, assets: 0, car: 0, seoul: true, homeless: true, gu: '', liveYears: 0, payCount: 0 };

const R = {
  sh3u2: ['SH 2026년 3차 행복주택 공고문: 우선공급 신청자 중 2세 미만 자녀(태아·입양 포함)가 있으면 다른 신청자보다 우선 선정 (많으면 추첨)', 'https://www.i-sh.co.kr/app/lay2/program/S48T1581C563/www/brd/m_247/view.do?multi_itm_seq=2&seq=315316'],
  sh3: ['SH 2026년 3차 행복주택 공고문 소득기준 표: 2인 맞벌이 신혼 120% 762만 6,151원 · 3인 120% 980만 2,115원 · 4인 120% 1,056만 2,642원', 'https://www.i-sh.co.kr/app/lay2/program/S48T1581C563/www/brd/m_247/view.do?multi_itm_seq=2&seq=315316'],
  base: ['2026 도시근로자 월평균소득표·행복주택 2인 110% (주거나침반)', 'https://jugeo.co.kr/blog/guide/gonggong-imdae-sodeuk-jasan-gijun'],
  base3: ['3인 100% 816만 8,429원 (2026 LH 공고 정리)', 'https://incomeflow.co.kr/%ED%96%89%EB%B3%B5%EC%A3%BC%ED%83%9D/'],
  assetDef: ['총자산 = 부동산+자동차+금융+기타 − 부채 (마이홈포털)', 'https://www.myhome.go.kr/hws/portal/cont/selectNationalRentalHouseView.do'],
  asset: ['신혼 총자산 3억4,500만·자동차 4,542만 (2026 2차 공고 분석)', 'https://30miju.com/sh-happy-housing-2026-second-notice/'],
  maeip: ['매입임대Ⅱ 130%(맞벌이 200%)·자산 3억6,200만 (서울시)', 'https://mediahub.seoul.go.kr/archives/2019069'],
  jeonse: ['미리내집 60㎡ 이하 120%(맞벌이 180%)·자산 6억6,200만 (서울시)', 'https://news.seoul.go.kr/citybuild/archives/525640'],
  jeonseSeoul: ['미리내집: 서울 거주·5년 무주택 (공고 체크리스트)', 'https://homedubu.com/9572/'],
  mr9: ['제9차 미리내집 소득·자산·배점·제8차 경쟁률 (공고 정리 글)', 'https://mhb-blog.com/mirinaejip-9th-guide-2027/'],
  tonghap: ['통합공공임대 일반공급 798만 → 924만 (브런치 정리)', 'https://brunch.co.kr/@kjcpower/335'],
  marry: ['신혼: 혼인 7년 이내·6세 이하 자녀·예비신혼 (마이홈)', 'https://www.myhome.go.kr/hws/portal/cont/selectHappyHouseView.do'],
  rate2: ['SH 2026 2차 신혼부부 계층 32.7대 1 (데일리팝)', 'http://www.dailypop.kr/news/articleView.html?idxno=103523'],
  rate1: ['SH 2026 1차 평균 48.7대 1, 인기 단지 신혼 1,000대 1 이상 (이투데이)', 'https://www.etoday.co.kr/news/view/2595034'],
  low: ['비인기 단지 신혼 일반공급 0.5대 1 사례 (네이트뉴스)', 'https://m.news.nate.com/view/20260918n13933'],
  dup: ['같은 공고 여러 단지 중복 신청 시 전부 무효 (LH 공고문)', 'https://files-scs.pstatic.net/2025/06/15/D9Q43L7hvx/행복주택_표준입주자공고문(안)_일반형_양원S2BL.pdf'],
  wait: ['새로 신청하면 기존 행복주택 예비 명부에서 빠질 수 있음, 입주 시 모든 예비 명부 제외 (SH 공고)', 'https://www.i-sh.co.kr/app/lay2/program/S48T1581C563/www/brd/m_247/view.do?multi_itm_seq=2&seq=287466'],
  score: ['SH 행복주택 공고: 우선공급 1순위 해당 자치구·2순위 그 외 서울, 거주 3년 이상 3점·미만 1점 (2025 3차 공고문)', 'http://gbhouse.or.kr/pages/download.php?sn=375&fname=m192%2F2601%2F02%2F20260102_c1c656f4f08a5c031db182744dcf9f0f'],
  scoreNews: ['인기 단지는 거주기간이 길어야 당첨 (뉴스1·다음)', 'https://v.daum.net/v/20250613111508595'],
  scoreLH: ['청약저축 납입 24회 3점·12~23회 2점·6~11회 1점, 동점 추첨 (뉴:홈 입주자 선정방식)', 'https://xn--vg1bl39d.kr/subscriptionIntro/qualify.do'],
  youth: ['청년안심주택 공공임대 2026년 2차 신혼부부Ⅱ: 130%(맞벌이 200%, 2인 +10%p)·총자산 3억6,200만 (주거나침반)', 'https://jugeo.co.kr/announcements/3422f300-ec33-4985-9f96-c2fd152799a8'],
  btm: ['버팀목: 합산 7,500만 또는 신청인 5,000만 이하 (기금 안내 정리)', 'https://www.make2t.kr/2026/10/2026-newlywed-beotimmok-loan-income-limit.html'],
};
export const ELIG_REFS = R;

// 판정 기준 판: 소득·자산 표를 새 연도/새 공고 값으로 바꿀 때 id와 label을 같이 바꾸면
// 앱이 '기준이 바뀌었어요' 알림과 함께 바뀌기 전후 판정을 보여준다.
export const CRIT_VER = { id: '2026-3', year: 2026, label: '2026년 도시근로자 월평균소득 · SH 2026년 3차 공고', since: '2026-12-23' };
// 2026 도시근로자 가구원수별 월평균소득 100% (만원/월)
// 4·5인은 SH 2026년 3차 공고문 표 (6인 이상은 5인 값으로 보수적으로)
const BASE = { 2: 586.627, 3: 816.8429, 4: 880.2202, 5: 932.6985 };
const base = hh => BASE[Math.min(Math.max(hh, 2), 5)];
// 최신 SH 행복주택 공고문의 소득기준 표(원, 1~5인)로 2~5인 100% 기준을 맞춘다. 2인 칸은 +10%p 가산된 금액.
// 바뀐 칸 목록을 돌려준다 (앱에 적힌 값과 1천 원 넘게 다르면)
export function applyIncomeTable(t, src) {
  const row = t?.['100']; if (!row) return [];
  const diffs = [];
  for (const n of [2, 3, 4, 5]) {
    const v = row[n - 1]; if (!v) continue;
    const want = n === 2 ? v / 1.1 / 1e4 : v / 1e4;
    if (Math.abs(want - BASE[n]) * 1e4 > 1000) diffs.push({ n, app: BASE[n] * (n === 2 ? 1.1 : 1), notice: v / 1e4 });
    BASE[n] = want;
  }
  if (src) INCOME_SRC.v = src;
  return diffs;
}
export const INCOME_SRC = { v: null };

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

export const filled = P => (P.inc1 || 0) + (P.inc2 || 0) > 0;

// 소득 상한(만원/월)과 근거
function incomeLimit(prog, P, c) {
  const hh = 2 + (P.kids || 0), dual = P.inc1 > 0 && P.inc2 > 0;
  if (prog === 'happy') {
    // SH 2026년 3차 공고문 소득기준 표 (신혼부부 계층). 2인 가구는 표 금액에 +10%p 가 이미 들어 있다
    //  외벌이 100% · 2023.3.28 이후 출생 자녀(태아 포함) 1명 110% · 그 자녀 2명 이상 또는 1명 + 그 전 자녀 120%
    //  맞벌이 120% · 맞벌이 + 그 자녀 1명 130% · 맞벌이 + (그 자녀 2명 이상 또는 1명 + 그 전 자녀) 140%
    const { nb, older } = kidsOf(P);
    const many = nb >= 2 || (nb === 1 && older >= 1);
    const pct = dual ? (many ? 140 : nb === 1 ? 130 : 120) : (many ? 120 : nb === 1 ? 110 : 100);
    const add = hh <= 2 ? 10 : 0, kid = nb ? ` · 2023.3.28 이후 출생 ${nb}명${older ? `+그 전 ${older}명` : ''}` : '';
    const lim = base(hh) * (pct + add) / 100;
    return { lim, why: `${Math.min(hh, 5)}인 ${dual ? '맞벌이 ' : ''}신혼 ${pct}%${add ? ' (2인 +10%p 가산)' : ''}${kid}`, refs: [R.sh3], est: hh > 5 };
  }
  // 신혼부부Ⅱ: 2차 공고 2인 금액 130% 821.3만 · 200% 1,231.9만 = 표 100%의 140% · 210%
  if (prog === 'youth') { const add = hh <= 2 ? 10 : 0; return { lim: base(hh) * ((dual ? 200 : 130) + add) / 100, why: `신혼부부Ⅱ ${dual ? '맞벌이 200%' : '130%'}${add ? ' (2인 +10%p 가산)' : ''}`, refs: [R.youth], est: true }; }
  if (prog === 'maeip') return { lim: base(hh) * (dual ? 2 : 1.3), why: dual ? '맞벌이 200%' : '130%', refs: [R.maeip, R.base], est: hh > 3 };
  if (prog === 'jeonse') { const big = (c.size || 0) > 60; return { lim: base(hh) * (big ? (dual ? 2 : 1.5) : (dual ? 1.8 : 1.2)), why: `${big ? '60㎡ 초과' : '60㎡ 이하'} ${dual ? (big ? '맞벌이 200%' : '맞벌이 180%') : (big ? '150%' : '120%')}`, refs: [R.jeonse, R.base], est: hh > 3 }; }
  if (prog === 'tonghap') return dual && hh <= 2 ? { lim: 924, why: '2인 맞벌이 일반공급 924만', refs: [R.tonghap] } : { lim: null, why: '외벌이·3인 이상 금액은 공고 확인', refs: [R.tonghap] };
  return null;
}
// 자녀: kids = 전체(태아 포함), nb = 그중 2023.3.28 이후 출생(태아 포함). 예전 기록의 newborn: true 는 1명으로
export const kidsOf = P => { const kids = P.kids || 0, nb = Math.min(kids, P.nb ?? (P.newborn ? 1 : 0)); return { kids, nb, older: kids - nb }; };
// 행복주택 자산·자동차 상한: 2023.3.28 이후 출생 자녀가 있으면 올라간다 (SH 2026년 3차 공고문)
export function happyAsset(P) {
  const { nb, older } = kidsOf(P);
  if (nb >= 2 || (nb === 1 && older >= 1)) return [41300, 5451];
  if (nb === 1) return [37900, 4996];
  return [34500, 4542];
}
// 미리내집: 60㎡ 이하 6억 6,200만(서울시). 자동차와 출생 자녀 가산은 제9차 공고 정리 글 기준
export function jeonseAsset(P) {
  const { nb, older } = kidsOf(P);
  if (nb >= 2 || (nb === 1 && older >= 1)) return [79400, 5451];
  if (nb === 1) return [72800, 4996];
  return [66200, 4542];
}
// 제도별 [총자산, 자동차, 근거] 상한 (자녀 가산 반영)
const assetOf = (prog, P) => { const A = ASSET[prog]; return A && (prog === 'happy' ? [...happyAsset(P), A[2]] : prog === 'jeonse' ? [...jeonseAsset(P), A[2]] : A); };
const ASSET = { happy: [34500, 4542, R.asset], youth: [36200, null, R.youth], tonghap: [34500, 4542, R.asset], maeip: [36200, null, R.maeip], jeonse: [66200, 4542, R.jeonse] };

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
  const A = assetOf(prog, P);
  if (A) {
    // 총자산 = 부동산 + 자동차 + 금융자산 + 기타자산 − 부채 → 자동차도 총자산에 들어감 (자동차 상한은 따로 한 번 더)
    const tot = (P.assets || 0) + (P.car || 0);
    checks.push({ k: '총자산', ok: tot <= A[0], text: `${won(tot)} / 상한 ${won(A[0])} (자동차 포함)${tot <= A[0] ? ` · 여유 ${won(A[0] - tot)}` : ''}`, refs: [A[2], R.assetDef] });
    if (A[1] != null) checks.push({ k: '자동차', ok: (P.car || 0) <= A[1], text: `${won(P.car || 0)} / 상한 ${won(A[1])}`, refs: [prog === 'jeonse' ? R.mr9 : A[2]], est: prog === 'jeonse' });
  }
  if (prog === 'youth') checks.push({ k: '참고', ok: null, text: '공고일 기준 만 19~39세만 신청할 수 있어요. 소득·자산은 2026년 2차 공고 값이라 이번 공고문에서 확인하세요 (자녀가 있으면 총자산 상한이 더 높아요).', refs: [R.youth], est: true });
  const vals = checks.map(x => x.ok);
  return { prog, checks, ok: vals.includes(false) ? false : vals.includes(null) ? null : true };
}

// 버팀목 신혼 (보증금 대출을 쓸 때)
export function checkLoan(P, c) {
  if (c?.dep > BTM_DEP_MAX) return { ok: false, text: `보증금 ${fmtWon(c.dep)} → 버팀목은 수도권 4억 이하만 돼요. 시중은행 전세대출로 알아봐야 해요 (금리 ↑)`, refs: [BTM_DEP_SRC] };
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
  if (prog === 'jeonse') { const ratio = 46.1; return { p: 1 / ratio, ratio, why: '제8차 미리내집 평균 46.1대 1 (496세대 · 단지마다 0.4~478대 1로 차이가 커요)', refs: [R.mr9], est: true }; }
  const k = c.sup === 'SH' || (c.area || '').startsWith('서울') ? compFor(c) : null;
  if (k) {
    const ratio = Math.max(0.5, k.ratio);
    return { p: Math.min(1, 1 / ratio), ratio, why: k.why + (k.kind === 'own' ? '' : ' (이 단지 기록이 없어 근처 비슷한 단지로 대신)') + (prog !== 'happy' ? ` · ${PROG_NAME[prog]} 기록이 없어 행복주택 기록으로 계산` : ''), refs: [COMP_SRC['26-1'], COMP_SRC['26-2']], est: k.kind !== 'own', rows: k.rows, kind: k.kind };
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

// ---------- 배점 (우선공급 순위 + 점수) ----------
// SH 행복주택: 1순위 = 단지가 있는 자치구 거주, 2순위 = 그 외 서울. 배점 = 서울 거주기간 + 청약통장 납입 횟수.
// LH 행복주택: 같은 시·도 거주 3년 이상 3 / 1~3년 2 / 1년 미만 1 + 납입 횟수. 공고마다 다를 수 있어 추정으로 표시.
export const SEOUL_GU = ['종로', '중구', '용산', '성동', '광진', '동대문', '중랑', '성북', '강북', '도봉', '노원', '은평', '서대문', '마포', '양천', '강서', '구로', '금천', '영등포', '동작', '관악', '서초', '강남', '송파', '강동'];
export const payPts = n => n >= 24 ? 3 : n >= 12 ? 2 : n >= 6 ? 1 : 0;
// 미리내집: 서울 연속 거주 5점 + 청약통장 납입 5점, 동점이면 추첨 (제9차 공고 정리 글)
export const mrLivePts = y => y >= 10 ? 5 : y >= 7 ? 4 : y >= 5 ? 3 : y >= 3 ? 2 : 1;
export const mrPayPts = n => n >= 120 ? 5 : n >= 84 ? 4 : n >= 60 ? 3 : n >= 36 ? 2 : 1;
export function score(c, P) {
  const prog = progOf(c);
  if (prog === 'jeonse') {
    if (!P.seoul) return null;   // 서울 거주자만 신청
    const live = mrLivePts(P.liveYears || 0), pay = mrPayPts(P.payCount || 0);
    return { rank: null, live, pay, total: live + pay, max: 10, why: `서울 거주 ${live}점 + 통장 납입 ${pay}점 · 부부 합산 가능`, refs: [R.mr9], est: true };
  }
  if (prog !== 'happy') return null;
  const gu = (c.area || '').replace(/^서울\s*/, '').trim();
  const pay = payPts(P.payCount || 0), y = P.liveYears || 0;
  if (c.sup === 'LH') {
    const inSido = (c.area || '').startsWith('서울') ? P.seoul : false; // 고양 단지는 경기 거주 여부를 묻지 않으므로 보수적으로 0
    const live = !inSido ? 0 : y >= 3 ? 3 : y >= 1 ? 2 : 1;
    return { rank: null, live, pay, total: live + pay, max: 6, why: inSido ? '같은 시·도 거주기간 + 납입 횟수' : '해당 시·도 거주자가 아니면 거주 점수 없음', refs: [R.scoreLH], est: true };
  }
  if (!P.seoul) return { rank: 3, live: 0, pay, total: pay, max: 6, why: '서울 거주자가 아니면 우선공급 순위 밖(일반공급 추첨)', refs: [R.score], est: true };
  const rank = P.gu && gu && P.gu === gu ? 1 : 2;
  const live = y >= 3 ? 3 : 1;
  // SH 2026년 3차 공고문: 우선공급 1·2순위 요건을 갖추고 공고일 기준 2세 미만 자녀(태아 포함)가 있으면 우선공급 안에서 먼저 선정
  const u2 = !!P.under2 && (P.kids || 0) > 0;
  return { rank, live, pay, total: live + pay, max: 6, under2: u2, why: `${rank === 1 ? `${gu} 거주 → 1순위` : `${gu || '다른 구'} 단지 → 그 외 서울 2순위`}${u2 ? ' · 2세 미만 자녀 우선 선정' : ''}`, refs: [R.score, R.scoreLH, R.scoreNews, ...(u2 ? [R.sh3u2] : [])], est: true };
}

// ---------- 아이가 생기면 ----------
// 가구원 +1, 신생아. 소득 기준은 3인 가구 값(맞벌이 완화 미확인분은 보수 계산), 버팀목은 신생아 특례 한도로 본다.
export function withKid(P) { const { nb } = kidsOf(P); return { ...P, kids: (P.kids || 0) + 1, newborn: true, nb: nb + 1 }; }
export function checkLoanNewborn(P) {
  if (!filled(P)) return { ok: null, text: '연봉을 넣으면 봐요' };
  const sum = (P.inc1 || 0) + (P.inc2 || 0), dual = P.inc1 > 0 && P.inc2 > 0, lim = dual ? 20000 : 13000;
  return { ok: sum <= lim, text: `신생아 특례 버팀목: 합산 ${sum.toLocaleString('ko-KR')}만 / 한도 ${lim.toLocaleString('ko-KR')}만${dual ? ' (맞벌이)' : ''}`, est: true };
}
export function kidDiff(complexes, P) {
  const P2 = withKid(P), rows = [];
  for (const c of complexes) {
    if (c.pan === '✕' || c.pan === '참고' || progOf(c) === 'sale') continue;
    const a = checkElig(c, P).ok, b = checkElig(c, P2).ok;
    if (a !== b) rows.push({ c, before: a, after: b });
  }
  return { P2, rows, loanNow: checkLoan(P), loanKid: checkLoanNewborn(P) };
}

// 기준판 비교용: 제도별 판정 결과 한 벌 (list = 단지 목록)
export function snapshot(P, list) {
  const o = {};
  for (const c of list) { const p = progOf(c); if (p === 'sale' || o[p] !== undefined) continue; o[p] = checkElig(c, P).ok; }
  return o;
}
// 새 연도 소득표는 보통 봄에 나온다: 기준 연도보다 해가 바뀌고 3월이 지나면 확인 권유
export const yearStale = (now = new Date()) => now.getFullYear() > CRIT_VER.year && now.getMonth() >= 2;


// ---------- 당첨 가능성 한 줄 요약 ----------
// 자격 → 순위·배점 → 경쟁률 → 판정을 한 줄로. parts: [{t, tone, est}] (tone: ok|warn|bad|info)
export function oneLine(c, r, P, extra) {
  const v = verdict(c, r, P, extra), s = score(c, P), parts = [];
  if (v.key === 'na') return null;
  const bad = v.e.checks.find(x => x.ok === false);
  parts.push(bad ? { t: `${bad.k} 미달`, tone: 'bad' } : v.e.ok === null ? { t: '자격 확인 필요', tone: 'warn' } : { t: '자격 충족', tone: 'ok' });
  if (s) parts.push({ t: `${s.rank === 1 ? '우선 1순위 · ' : s.rank === 2 ? '우선 2순위 · ' : s.rank === 3 ? '일반공급 · ' : ''}배점 ${s.total}/${s.max}${s.under2 && s.rank <= 2 ? ' · 2세 미만 자녀 우선' : ''}`, tone: s.rank === 1 || (s.under2 && s.rank <= 2) ? 'ok' : 'info', est: s.est });
  // 숫자는 상세 맨 위 "최근 경쟁률"과 같은 값 (기록이 없으면 판정에 쓴 대신값)
  const l = latestComp(c);
  if (l) parts.push({ t: `최근 경쟁률 ${l.ratio >= 100 ? Math.round(l.ratio) : l.ratio}:1${l.mine ? '' : ` (${l.tier})`}`, tone: 'info' });
  // 이 단지 기록이 없으면 판정에 쓴 대신값(근처 단지·SH 평균)임을 밝힌다. 위 "최근 경쟁률" 칸은 '자료 없음'
  else if (v.ch?.ratio) parts.push({ t: v.ch.mine ? `직접 넣은 경쟁률 ${v.ch.ratio}:1` : v.e.prog === 'jeonse' ? `제8차 평균 ${v.ch.ratio}:1로 계산` : `기록 없음 · 비슷한 단지 ${Math.round(v.ch.ratio * 10) / 10}:1로 계산`, tone: 'info', est: !v.ch.mine });
  const tone = v.key === 'no' || v.key === 'money' ? 'bad' : v.key === '높음' ? 'ok' : v.key === '보통' ? 'info' : 'warn';
  return { parts, result: { t: v.t + (v.pending ? '?' : ''), tone }, est: parts.some(p => p.est) };
}

// ---------- 소득·자산 기준까지 여유 ----------
// 제도별 기준 하나씩 (전세Ⅱ는 60㎡ 이하 기준). left > 0 이면 여유, < 0 이면 초과. 연봉으로는 left×12
export function margins(P) {
  if (!filled(P)) return null;
  const mon = ((P.inc1 || 0) + (P.inc2 || 0)) / 12, tot = (P.assets || 0) + (P.car || 0);
  return ['happy', 'jeonse', 'maeip', 'tonghap'].map(prog => {
    const L = incomeLimit(prog, P, { size: 59 }), A = assetOf(prog, P);
    return {
      prog, name: PROG_NAME[prog],
      inc: L?.lim != null ? { now: mon, lim: L.lim, left: L.lim - mon, why: L.why, est: L.est } : null,
      asset: A ? { now: tot, lim: A[0], left: A[0] - tot } : null,
      car: A?.[1] != null ? { now: P.car || 0, lim: A[1], left: A[1] - (P.car || 0) } : null,
    };
  });
}

// ---------- 소득이 바뀌면 ----------
// 한 사람 연봉을 새 금액으로 바꿔 자격·버팀목을 지금과 비교. who: 1|2, inc: 새 연봉(만원)
export function withIncome(P, who, inc) { return { ...P, [who === 2 ? 'inc2' : 'inc1']: Math.max(0, Math.round(+inc || 0)) }; }
export function incomeDiff(complexes, P, P2) {
  const rows = [], seen = new Set();
  for (const c of complexes) {
    if (c.pan === '✕' || c.pan === '참고' || progOf(c) === 'sale') continue;
    const a = checkElig(c, P).ok, b = checkElig(c, P2).ok;
    if (a !== b) rows.push({ c, before: a, after: b });
  }
  // 제도별 한 줄 (같은 제도는 판정이 같아 단지 수만 센다)
  const progs = [];
  for (const x of rows) { const p = progOf(x.c); if (seen.has(p)) { progs.find(y => y.prog === p).n++; continue; } seen.add(p); progs.push({ prog: p, name: PROG_NAME[p], before: x.before, after: x.after, n: 1 }); }
  const mon = Q => ((Q.inc1 || 0) + (Q.inc2 || 0)) / 12;
  return { rows, progs, monNow: mon(P), monNew: mon(P2), loanNow: checkLoan(P), loanNew: checkLoan(P2) };
}
