import { CRITERIA, COMPLEXES } from './data.js';
import { estimateMin, routeKey, membersOf } from './route.js';

export const PAN_ORDER = { '◎': 1, '○': 2, '△': 3, '후순위': 4, '참고': 8, '✕': 9 };
export const PAN = {
  '◎': { label: '최우선', color: '#15803d', soft: 'bg-green-50 text-green-700' },
  '○': { label: '지원', color: '#2563eb', soft: 'bg-blue-50 text-blue-700' },
  '△': { label: '조건부', color: '#b45309', soft: 'bg-amber-50 text-amber-700' },
  '후순위': { label: '후순위', color: '#6b7280', soft: 'bg-slate-100 text-slate-600' },
  '참고': { label: '참고', color: '#64748b', soft: 'bg-slate-100 text-slate-600' },
  '✕': { label: '제외', color: '#475569', soft: 'bg-slate-200 text-slate-600' },
};
export const DEFAULTS = { saved: 0, cap: 200, loan: 0.8, loanLimit: 25000, rate: 2.5, shDep: 0.2, lhDep: 0.05, okLim: 80, maxLim: 100, furn: 0 };

// 신혼부부 버팀목은 수도권 보증금 4억원까지. 넘으면 시중은행 전세대출이라 금리를 은행 기준보다 낮게 잡지 않는다
export const BTM_DEP_MAX = 40000;
export const BANK_RATE = 4.5;
export const BTM_DEP_SRC = ['버팀목은 수도권 보증금 4억원 이하만 · 제9차 미리내집의 93%가 초과 (MTN)', 'https://news.mtn.co.kr/article/2026122116270970165'];

export const routeTotal = legs => legs ? legs.reduce((a, l) => a + (l[0] === 'W' ? l[1] : l[0] === 'S' ? l[4] + 3 : l[5] + 3), 0) : null;
export function monthsUntil(ds, now = new Date()) { const d = new Date(ds); return Math.max(1, (d.getFullYear() - now.getFullYear()) * 12 + d.getMonth() - now.getMonth()); }
export function daysUntil(ds) { const d = new Date(ds + 'T00:00:00'), t = new Date(); t.setHours(0, 0, 0, 0); return Math.round((d - t) / 864e5); }
// 오늘 (한국 시간) YYYY-MM-DD
export const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
export function crit(size) { let c = null; for (const x of CRITERIA) if (size >= x.min) c = x; return c; }

// 대출 비율(ratio)일 때 돈 계산. 계약금은 계약 때 현금(SH 20%, LH 5%), 대출은 입주(잔금) 때만 실행
export function moneyAt(c, S, ratio) {
  const depRatio = c.depRatio ?? (c.sup === 'LH' ? S.lhDep : S.shDep);
  const contractCash = c.dep * depRatio;
  const deferAmt = c.defer ? c.dep * c.defer.ratio : 0;                // 퇴거 때까지 미루는 보증금 (미리내집)
  const balance = c.dep - contractCash - deferAmt;                     // 잔금
  const policy = c.dep <= BTM_DEP_MAX, rate = policy ? S.rate : Math.max(S.rate, BANK_RATE);
  const loanAmt = Math.min(c.dep * ratio, S.loanLimit, balance);       // 대출 (비율·한도·잔금 중 작은 값)
  const balanceCash = Math.max(0, balance - loanAmt);                  // 잔금 중 내 돈
  const furn = S.furn || 0;                                            // 입주 때 가구·이사 비용 (사용자 입력)
  const moveinCash = balanceCash + furn;                               // 입주 때 현금 = 잔금 중 대출 외 금액 + 가구·이사 비용
  const ownDeposit = contractCash + balanceCash;                       // 보증금 중 내 돈
  const cashTotal = contractCash + moveinCash;                         // 필요한 현금 합계 = 계약금 + 입주 때 현금
  const interest = loanAmt * (rate / 100) / 12;                        // 대출 월 이자 (만기일시상환)
  const deferInt = c.defer ? deferAmt * (c.defer.rate / 100) / 12 : 0; // 미룬 보증금의 월 이자
  const mgmt = c.mgmt || 0;                                            // 관리비 (K-apt 단지 평균 원/㎡ × 전용면적)
  return { depRatio, contractCash, balance, loanAmt, balanceCash, furn, moveinCash, ownDeposit, cashTotal, interest, mgmt, deferAmt, deferInt, policy, rate, monthly: c.rent + interest + deferInt + mgmt };
}

// 단지 → 목적지 시간: ODsay 결과(api) > 수동 경로(manual) > 직선거리 추정(est)
export function timeOne(c, p, cache) {
  const hit = cache?.[routeKey(c.id, p)];
  if (hit?.length) return { min: Math.min(...hit.map(o => o.time)), src: 'api' };
  const m = c.routes ? routeTotal(c.routes[p.id]) : ({ gongdeok: c.gd, mapo: c.md, sindorim: c.sd, mullae: c.sd, yeongdeungpo: c.sd })[p.id];
  if (m != null) return { min: m, src: 'manual' };
  if (c.lat) return { min: estimateMin([c.lat, c.lng], [p.lat, p.lng]), src: 'est' };
  return { min: null, src: 'none' };
}
// 묶음(공덕·마포 등)은 가장 빠른 역. 정확도가 높은 출처(api > manual > est)끼리만 비교
const RANK = { api: 0, manual: 1, est: 2, none: 3 };
export function timeTo(c, p, cache) {
  const all = membersOf(p).map(m => ({ ...timeOne(c, m, cache), via: m }));
  const best = Math.min(...all.map(t => RANK[t.src]));
  return all.filter(t => RANK[t.src] === best && t.min != null).sort((a, b) => a.min - b.min)[0] || all[0];
}

export function calcOne(c, S, ctx) {
  const r = { times: {}, timeSrc: {} };
  r.via = {};
  for (const p of ctx.places) { const t = timeTo(c, p, ctx.cache); r.times[p.id] = t.min; r.timeSrc[p.id] = t.src; r.via[p.id] = t.via; }
  const main = ctx.places.find(p => p.main) || ctx.places[0];
  r.mainName = main ? (r.via[main.id]?.name || main.name) : null; r.mainTime = main ? r.times[main.id] : null; r.mainSrc = main ? r.timeSrc[main.id] : 'none';
  r.crit = crit(c.size);
  r.critPass = !!r.crit && c.walk <= r.crit.walk && (r.mainTime == null || r.mainTime <= r.crit.gongdeok);
  r.critText = !r.crit ? '36㎡ 미만' : r.critPass ? '위치 기준 충족' : '위치 기준 미달';   // 면적별 역 도보·출퇴근 기준
  r.hasPrice = c.dep != null;
  if (r.hasPrice) {
    Object.assign(r, moneyAt(c, S, S.loan));
    r.loanRatio = S.loan; r.loanLimit = S.loanLimit;
    r.priceJudge = r.monthly <= S.okLim ? '적정' : r.monthly <= S.maxLim ? '허용' : '초과';
    r.mC = monthsUntil(c.contract); r.mM = monthsUntil(c.movein);
    r.need = Math.max(Math.max(0, r.contractCash - S.saved) / r.mC, Math.max(0, r.cashTotal - S.saved) / r.mM);
    r.feasible = r.need <= S.cap;
    r.savedNeeded = Math.ceil(Math.max(0, r.contractCash - S.cap * r.mC, r.cashTotal - S.cap * r.mM) / 10) * 10;
    r.byRatio = [0, 0.5, 0.7, 0.8].map(x => ({ ratio: x, ...moneyAt(c, S, x) }));
  }
  r.excluded = c.pan === '✕' || c.pan === '참고';
  r.group = c.kind === '공공임대' ? '공공임대' : c.size < 44 ? '36~43㎡' : c.size < 55 ? '44~54㎡' : '55㎡ 이상';
  r.score = (PAN_ORDER[c.pan] || 9) * 1e4 + (r.critPass ? 0 : 5000) + (r.hasPrice && !r.feasible ? 2e5 : 0) + (r.monthly ?? 999);
  return r;
}
export function calcAll(S, ctx) {
  const R = {};
  COMPLEXES.forEach(c => { R[c.id] = calcOne(c, S, ctx); });
  let n = 0;
  COMPLEXES.filter(c => !R[c.id].excluded).sort((a, b) => R[a.id].score - R[b.id].score)
    .forEach(c => { R[c.id].rank = (R[c.id].hasPrice && !R[c.id].feasible) || c.pan === '후순위' ? null : ++n; });
  COMPLEXES.forEach(c => { const r = R[c.id]; r.tier = r.excluded ? 3 : c.pan === '후순위' ? 2 : r.rank ? 0 : 1; });
  return R;
}

export const won = n => { if (n == null || isNaN(n)) return '-'; const e = Math.floor(n / 10000), m = Math.round(n % 10000); return e ? `${e}억${m ? ' ' + m.toLocaleString('ko-KR') + '만' : ''}` : `${m.toLocaleString('ko-KR')}만`; };
export const fmt = n => (n == null || isNaN(n)) ? '-' : Math.round(n).toLocaleString('ko-KR');
export const fmt1 = n => (n == null || isNaN(n)) ? '-' : (Math.round(n * 10) / 10).toLocaleString('ko-KR');
export const ym = s => s.slice(0, 7).replace('-', '.');
export const md = s => `${+s.slice(5, 7)}.${+s.slice(8, 10)}`;
// 공고일: 데이터에 없으면 접수 약 2.5주 전으로 추정
export const noticeOf = c => c.notice || (() => { const d = new Date(c.apply); d.setDate(d.getDate() - 18); return d.toISOString().slice(0, 10); })();

export function downloadICS(list) {
  const d8 = s => s.replace(/-/g, ''); const nx = s => { const d = new Date(s); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10).replace(/-/g, ''); };
  let s = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//cheongyak_map//KO\r\nCALSCALE:GREGORIAN\r\n';
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  list.forEach(c => [['apply', c.liveFrom || c.schedFrom || c.fixed ? '청약' : '청약(추정)'], ['contract', '계약(추정)'], ['movein', '입주(추정)']].forEach(([k, t]) => {
    s += `BEGIN:VEVENT\r\nUID:${c.id}-${k}@cheongyak_map\r\nDTSTAMP:${stamp}\r\nDTSTART;VALUE=DATE:${d8(c[k])}\r\nDTEND;VALUE=DATE:${nx(k === 'apply' && c.applyEnd || c[k])}\r\nSUMMARY:[${t}] ${c.name}\r\nDESCRIPTION:${(c.next || '').replace(/[,;]/g, ' ')} · 실제 공고일 확인 필요\r\n` +
      (k === 'apply' ? [['-P13DT15H', '2주 전'], ['-P2DT15H', '3일 전'], ['PT9H', '오늘']].map(([g, w]) => `BEGIN:VALARM\r\nTRIGGER:${g}\r\nACTION:DISPLAY\r\nDESCRIPTION:${c.name} ${t} ${w}\r\nEND:VALARM\r\n`).join('') : '') + 'END:VEVENT\r\n';
  }));
  s += 'END:VCALENDAR\r\n';
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], { type: 'text/calendar' })); a.download = '청약일정.ics'; a.click();
}

// 최장 거주기간 (신혼부부 기준, 2년마다 재계약). 기사·안내 기준 추정값 → 공고문의 "거주기간"으로 꼭 확인.
const TENURE_REF = {
  happy: ['행복주택 거주 6년→10년, 자녀 있으면 14년 (경향신문)', 'https://www.khan.co.kr/article/202410271100001'],
  maeip: ['미리내집 일반주택형: 최장 10년, 자녀 있으면 14년 (내 손안에 서울)', 'https://mediahub.seoul.go.kr/archives/2019069'],
  youth: ['청년안심주택 공공임대 2026년 2차: 신혼부부Ⅱ 10년, 자녀 있으면 14년 (주거나침반)', 'https://jugeo.co.kr/announcements/3422f300-ec33-4985-9f96-c2fd152799a8'],
  jeonse: ['장기전세Ⅱ 미리내집: 10년, 자녀 낳으면 20년 (내 손안에 서울)', 'https://mediahub.seoul.go.kr/archives/2013348'],
};
export function tenureOf(c) {
  const t = c.type || '';
  if (c.kind === '분양' || /분양/.test(t)) return null;
  if (/행복주택/.test(t)) return { base: 10, kid: 14, note: '2년마다 재계약 · 소득·자산 기준 넘으면 재계약 불가', refs: [TENURE_REF.happy] };
  if (/장기전세/.test(t)) return { base: 10, kid: 20, note: '자녀 2명 이상이면 우선매수 청구 가능', refs: [TENURE_REF.jeonse] };
  if (/매입임대/.test(t)) return { base: 10, kid: 14, note: '2년마다 재계약', refs: [TENURE_REF.maeip] };
  if (/청년안심/.test(t)) return { base: 10, kid: 14, note: '신혼부부Ⅱ 기준 (소득이 낮은 신혼부부Ⅰ은 최장 20년) · 2년마다 재계약', refs: [TENURE_REF.youth] };
  if (/통합공공/.test(t)) return { base: 30, kid: 30, note: '소득 기준 넘으면 임대료 할증', refs: [] };
  if (/공공임대/.test(t)) return { base: 6, kid: 10, note: '유형별로 다름 · 공고 확인', refs: [] };
  return null;
}
export const tenureText = x => !x ? '-' : x.kid > x.base ? `${x.base}년 (자녀 ${x.kid}년)` : `${x.base}년`;

// 면적·평수. 공급면적 = 전용 + 주거공용(계단·복도). 단지별 값(c.supply)이 없으면 아파트 평균 전용률 75%로 추정.
export const PY = 3.3058;
export const SUPPLY_RATIO = 1 / 0.75;
export const py = m2 => Math.round(m2 / PY * 10) / 10;
export function areaOf(c) {
  const ex = c.exArea || c.size, supAsm = !c.supply, sup = c.supply || Math.round(ex * SUPPLY_RATIO * 10) / 10;
  return { ex, exPy: py(ex), sup, supPy: py(sup), supAsm };
}
export const areaText = c => { const x = areaOf(c); return `${x.ex}㎡ (${Math.round(x.exPy)}평)`; };
// 서비스(발코니) 면적: '+7.2' (LH 표 실제값) / '+약 7.2' (도면 치수로 계산) / null (평면도 없음)
export const svcText = c => c.svc ? `+${c.svc.real ? '' : '약 '}${c.svc.a}` : null;
export const svcNote = c => !c.svc ? '평면도가 없어 확인 전' : (c.svc.real ? 'LH 팸플릿 발코니면적 표' : '평면도 치수로 계산 (±10%)') + (c.svc.ext ? ' · 확장형이라 남은 발코니만' : '');
// 실제로 쓰는 넓이 = 전용 + 서비스(발코니). 서비스 모르면 전용만
export const realArea = c => Math.round(((c.exArea || c.size) + (c.svc?.a || 0)) * 10) / 10;
// ㎡당 월 주거비 (원): 같은 돈으로 얼마나 넓게 사는지
export const perM2 = (c, r) => r?.hasPrice && r.monthly ? Math.round(r.monthly * 1e4 / realArea(c) / 100) * 100 : null;
export const supplyText = c => { const x = areaOf(c); return `${x.supAsm ? '약 ' : ''}${x.supAsm ? Math.round(x.sup) : x.sup}㎡ (${Math.round(x.supPy)}평)`; };

// 방 구성: 실제 평면도로 확인된 값(c.rooms = { beds, baths, layout })만. 없으면 '도면 확인 전'.
// 이 단지 값 중 추정인 것: 계산에 들어가는 순서대로 (임대조건·면적·관리비·접수일·출퇴근·역 도보·위치)
export function estList(c, r) {
  const a = c.assumed || {}, out = [];
  if (a.price || c.depAsm) out.push('임대조건'); if (a.size) out.push('면적'); if (c.mgmtAsm) out.push('관리비');
  if (!(c.liveFrom || c.schedFrom || c.fixed)) out.push('접수일'); if (r?.mainSrc === 'est' || a.time) out.push('출퇴근'); if (a.walk) out.push('역 도보'); if (a.loc) out.push('위치');
  return out;
}
export function roomsOf(c) {
  const r = c.rooms;
  if (!r) return c.planImg ? { beds: null, baths: null, text: '방 구성은 평면도 그림 참고', short: '평면도 참고', known: false } : { beds: null, baths: null, text: '도면 확인 전', short: '도면 확인 전', known: false };
  const text = r.layout || `${r.beds ? '주방·거실' : '원룸(주방 일체)'}${r.beds ? `, 방 ${r.beds}` : ''}, 화장실 ${r.baths}`;
  return { beds: r.beds, baths: r.baths, text, short: r.beds ? `방 ${r.beds} · 화장실 ${r.baths}` : `원룸 · 화장실 ${r.baths}`, known: true };
}

// 이사 비용 계산기 항목 (만원). 합계 = 자금 설정의 '가구·이사 비용'
export const MOVE_ITEMS = [['move', '이사업체'], ['clean', '입주 청소'], ['appl', '가전'], ['furn', '가구'], ['deco', '커튼·조명·소품'], ['etc', '기타 (중개·등기 등)']];
export const moveSum = it => MOVE_ITEMS.reduce((a, [k]) => a + (Math.max(0, +it?.[k] || 0)), 0);
