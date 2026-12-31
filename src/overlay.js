import { COMPLEXES } from './data.js';

const norm = s => (s || '').replace(/\s|[()·]/g, '');
// 여러 단지가 한 공고에 묶이면(고양시 행복주택 등) 그 단지 줄만 쓴다: 단지명에 site(예 '지축4')가 든 줄.
// 줄에 단지명이 없는데 공고가 여러 단지와 이어졌으면 어느 단지 값인지 몰라 쓰지 않는다.
export function unitsFor(c, x, units) {
  const named = units.filter(u => u.name);
  if (named.length) return c.site ? named.filter(u => norm(u.name).includes(norm(c.site))) : (x.match || []).filter(m => m.how === 'name').length > 1 ? [] : units;
  return (x.match || []).filter(m => m.how === 'name').length > 1 ? [] : units;
}

// SH 공고문 PDF 글자에서 공급 표 부분만 (공백·기호 없앤 소문자) → notices.json 에 저장해 앱에서 단지 이름을 찾는다
const squash = s => (s || '').replace(/[\s·()_\-,.㈜]/g, '').toLowerCase();
export function shSection(text) {
  const parts = [];
  for (const chunk of text.split('\f\n').join('\n').split(/(?=임대\s*대상\s*및\s*금액)/).slice(1)) {
    const end = chunk.search(/신청\s*자격\s*및\s*입주자/);
    parts.push(end > 0 ? chunk.slice(0, end) : chunk.slice(0, 40000));
  }
  return squash(parts.join(' ')).slice(0, 60000);
}
// SH 공고문 PDF(-raw 글자)의 공급 표에서 신혼부부 행 읽기.
// 한 행: [단지명] 주택형 신혼부부 공급계 우선 일반 예비 보증금 계약금 잔금 월임대료 전용 주거공용 기타공용 합계 (금액 천원·원)
// 단지명이 길면 그 행 바로 위 줄들에 나뉘어 있고, 세로로 쓴 자치구 이름(한 글자 줄)이 끼어 있다
const UNIT_ROW = /^(.*?)\s*(\d{2,3}[A-Z]?)\s+신혼부부\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+([\d,]+)\s+([\d,]+)\s+([\d,]+)\s+([\d,]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*$/;
const STOP = /청년|고령자|신혼부부|대학생|주거급여|소득있음|소득없음|\d{1,3},\d{3}/;
export function shUnits(raw) {
  const lines = String(raw || '').split(/\r?\n/).map(l => l.trim()), out = [], seen = new Set();
  lines.forEach((l, i) => {
    const m = l.match(UNIT_ROW); if (!m) return;
    const num = k => +m[k].replace(/,/g, '');
    const [n, pri, gen, wait] = [3, 4, 5, 6].map(num), dep = num(7);
    if (pri + gen + wait !== n || num(8) + num(9) !== dep) return;   // 표가 아닌 줄
    let name = m[1].trim();
    if (!name) {
      const got = [];
      for (let j = i - 1; j >= 0 && got.length < 4; j--) { const t = lines[j]; if (!t || t.length <= 1) continue; if (STOP.test(t)) break; got.unshift(t); }
      name = got.join('');
    }
    const u = { name, type: m[2], n, pri, gen, wait, dep: Math.round(dep / 10), rent: Math.round(num(10) / 1000) / 10, ex: +m[11], co: +m[12] };
    const k = `${u.type}|${dep}|${u.rent}|${n}`; if (seen.has(k) || !name) return; seen.add(k);
    out.push(u);
  });
  return out;
}
// SH 공고문(-layout) 소득기준 표: "가구원수별 가구당 월평균소득의 N퍼센트" 줄 → 1~5인 금액(원). 칸이 없으면 null
export function shIncome(text) {
  const lines = String(text || '').split(/\r?\n/), out = {};
  const money = /^(?:-|\d{1,2},\d{3},\d{3})$/;
  lines.forEach((l, i) => {
    const m = l.match(/(\d{3})퍼센트/); if (!m || out[m[1]]) return;
    for (const j of [i - 1, i - 2, i]) {
      const toks = (lines[j] || '').trim().split(/\s+/); const tail = [];
      for (let k = toks.length - 1; k >= 0 && money.test(toks[k]); k--) tail.unshift(toks[k]);
      if (tail.length === 5 && tail.some(t => t !== '-')) { out[m[1]] = tail.map(t => t === '-' ? null : +t.replace(/,/g, '')); return; }
    }
  });
  return Object.keys(out).length ? out : null;
}

// 이 단지의 신혼부부 행 (이름 또는 alias가 행 이름 안에 있는 것, 면적이 가장 가까운 것)
export function unitFor(c, units) {
  const keys = (c.pdfKeys ?? [c.name.replace(/\s*\(.*?\)\s*/g, ''), ...(c.alias || [])]).map(squash).filter(k => k.length >= 4);
  const hit = (units || []).filter(u => keys.some(k => squash(u.name).includes(k)));
  return hit.sort((a, b) => Math.abs(parseFloat(a.type) - (c.size || 0)) - Math.abs(parseFloat(b.type) - (c.size || 0)))[0] || null;
}

// 이 단지가 공급 표에 있는지: 이름(괄호 뺀 것)이나 alias. 괄호 안 구역명(대흥2 등)은 다른 단지와 겹쳐 쓰지 않는다
export function inSection(c, sec) {
  if (!sec) return null;
  // pdfKeys: SH 표기와 앱 이름이 엇갈리는 단지 (SH '마포그랑자이(대흥2)' = 앱 '신촌그랑자이'). 빈 배열이면 판단 안 함
  const keys = c.pdfKeys ?? [c.name.replace(/\s*\(.*?\)\s*/g, ''), ...(c.alias || [])];
  if (!keys.length) return null;
  return keys.some(k => squash(k).length >= 4 && sec.includes(squash(k)));
}

// 접수일이 공고로 확정됐는지 (공고 실제값 또는 SH 정기공고 본문 일정)
export const applyFixed = c => !!(c.liveFrom || c.schedFrom || c.fixed);   // fixed: data.js 에 공고문 일정을 직접 넣은 회차

// 공급 표에서 이 단지 이름 바로 뒤(면적·구역명·리츠 표기 정도)에 "신혼부부" 행이 있는지. 청년·고령자만 있는 단지는 false
export function hasNewlywed(c, sec) {
  if (!sec) return null;
  const keys = (c.pdfKeys ?? [c.name.replace(/\s*\(.*?\)\s*/g, ''), ...(c.alias || [])]).map(squash).filter(k => k.length >= 4);
  for (const k of keys) for (let i = sec.indexOf(k); i >= 0; i = sec.indexOf(k, i + 1)) if (sec.slice(i + k.length, i + k.length + 24).includes('신혼부부')) return true;
  return false;
}

// 단지마다 따로가 아니라 차수별로 한 번에 모집하는 SH 공고(미리내집·청년안심주택): 어느 유형 카드의 일정인지 제목으로 가린다
//  '제9차 장기전세주택2(미리내집)' → 장기전세Ⅱ · '제2차 일반주택형 미리내집'·'신혼·신생아 매입임대' → 매입임대Ⅱ
//  일반 장기전세('제52차 장기전세주택')·청년 매입임대·잔여세대·공공한옥은 다른 공고라 null
export function shProgram(title) {
  const t = String(title || '').replace(/[\s·.,]/g, '');
  if (!/모집/.test(t) || /결과|경쟁률|당첨|발표|계약|서류|연장|잔여|한옥/.test(t)) return null;
  if (/청년안심/.test(t)) return '청년안심';
  if (/일반주택형/.test(t) || (/매입임대/.test(t) && /신혼|신생아/.test(t))) return '매입임대';
  if (/장기전세(주택)?(2|Ⅱ|II)|미리내집/.test(t)) return '장기전세';
  return null;
}
// 공고문·공급표로 이번 회차에 없는 게 확인된 단지 (data.js notIn: ['제9차'] 처럼 회차 이름)
export const notInRound = (c, title) => (c.notIn || []).some(k => String(title || '').replace(/\s/g, '').startsWith(k));
const plusDays = (s, n) => new Date(Date.parse(s) + n * 864e5).toISOString().slice(0, 10);
// 위 공고의 본문 일정을 그 유형 카드에 넣는다. 접수가 끝났으면 신청한 사람이 볼 지난 회차(pastRound)로만 남긴다
function applyProgram(x, c, now) {
  const d = x.detail, next = `${x.title.replace(/\s*\([^()]*\d{4}[^()]*\)\s*$/, '').replace(/\s*입주자\s*모집\s*공고/, '')} (접수 ${+d.apply[0].slice(5, 7)}.${+d.apply[0].slice(8)}~${+d.apply[1].slice(5, 7)}.${+d.apply[1].slice(8)})`;
  const rd = { notice: d.notice || x.date, apply: d.apply[0], applyEnd: d.apply[1], winner: d.winner || null, docsAnn: d.docsAnnounce || null, docsDue: d.docs || null };
  if (d.apply[1] < now) {
    if (!rd.winner || rd.winner < now || (c.pastRound && c.pastRound.apply >= rd.apply)) return false;
    c.pastRound = { ...rd, next, sched: c.sched, schedFrom: { id: x.id } };
    return true;
  }
  if (c.schedFrom && c.schedFrom.id !== x.id && c.schedFrom.title !== x.title) return false;   // 제목이 같으면 SH가 다시 올린 같은 공고
  if (c.schedFrom && Object.keys(rd).every(k => String(c[k] ?? '') === String(rd[k] ?? ''))) return false;
  // 계약·입주는 본문에 없어 추정: 당첨 발표 2주 뒤 계약 → 두 달 뒤 입주 (data.js 에 이미 이 회차로 적어 둔 단지는 그 값)
  if (c.apply !== rd.apply) { c.contract = plusDays(rd.winner || rd.applyEnd, 14); c.movein = plusDays(c.contract, 60); }
  Object.assign(c, rd, { next, inNotice: null, schedFrom: { id: x.id, title: x.title, url: x.url, date: x.date } });
  return true;
}

// SH 행복주택 정기 모집공고(본문 일정) → 같은 회차(SH1/SH2)·같은 해 일정으로 잡힌 SH 행복주택 단지의 공고·접수일을 바꾼다.
// 이 단지가 이번 공고 공급 목록에 실제로 들어 있는지는 첨부 공고문에만 있어 앱이 알 수 없다 → 화면에 "포함 여부는 공고문 확인"
export function applySHSched(n, list = COMPLEXES, now = new Date().toISOString().slice(0, 10)) {
  let changed = 0;
  for (const x of n?.items || []) {
    const d = x.detail;
    if (x.src !== 'SH' || !d?.apply) continue;
    const prog = shProgram(x.title);
    if (prog) { for (const c of list) if (c.sup === 'SH' && !c.mine && !c.liveFrom && (c.type || '').includes(prog) && !notInRound(c, x.title) && applyProgram(x, c, now)) changed++; continue; }
    if (!d.round) continue;
    for (const c of list) {
      if (c.sup !== 'SH' || !/행복주택/.test(c.type || '') || c.liveFrom || c.schedFrom) continue;
      // 같은 회차로 잡힌 단지(회차 해 = 공고일의 해), 또는 다른 회차로 잡혀 있어도 이번 공고 표에 신혼부부 행이 있고 접수가 더 이른 단지
      const same = c.sched === `SH${d.round.n}` && +(c.notice || c.apply).slice(0, 4) === d.round.year && d.apply[0] <= c.contract;
      const listed = !same && d.apply[1] >= now && d.apply[0] < c.apply && hasNewlywed(c, d.sec) === true;
      if (!same && !listed) continue;
      c.apply = d.apply[0]; c.applyEnd = d.apply[1];
      if (d.notice) c.notice = d.notice;
      c.winner = d.winner || null; c.docsDue = d.docs || null; c.docsAnn = d.docsAnnounce || null;
      c.schedFrom = { id: x.id, title: x.title, url: x.url, date: x.date, pdf: d.pdf };
      // 공고문 표에서 읽은 이 단지 신혼부부 행: 임대조건·면적·이번 공급 호수
      const u = d.units && c.name ? unitFor(c, d.units) : null;
      if (u) {
        c.dep = u.dep; c.rent = u.rent; c.size = Math.floor(u.ex); c.exArea = u.ex; c.supply = Math.round((u.ex + u.co) * 100) / 100;
        c.depAsm = false; c.assumed = { ...c.assumed, price: false, size: false };
        c.priceSrc = `${x.title.replace(/\s*\(.*?\)\s*$/, '').replace(/ 입주자 모집공고/, '')} 공고문 표 · ${u.type}형 신혼부부 (자동)`; c.priceUrl = x.url;
        c.offer = { n: u.n, now: u.pri + u.gen, wait: u.wait, title: x.title };
      }
      c.inNotice = listed || inSection(c, d.sec);   // true 공급 목록에 있음 · false 없음 · null 모름
      if (listed) c.next = `${x.title.replace(/\s*\(.*?\)\s*$/, '')} (공고 표에 신혼부부 물량)`;
      changed++;
    }
  }
  return changed;
}

// 공고에 실제 임대조건·일정이 붙어 오면 그 단지 값을 바꾼다 (이름으로 이어진 단지만)
// COMPLEXES 객체를 직접 고치고, main.jsx 가 ver 로 다시 계산한다.
export function applyLive(n, list = COMPLEXES) {
  let changed = 0;
  for (const x of n?.items || []) {
    for (const m of x.match || []) {
      if (m.how !== 'name') continue;
      const c = list.find(c => c.id === m.id);
      if (!c || c.liveFrom) continue;
      const units = unitsFor(c, x, (x.supply || []).filter(u => u.dep != null && u.rent != null));
      const u = units.sort((a, b) => Math.abs((a.area || c.size) - c.size) - Math.abs((b.area || c.size) - c.size))[0];
      let hit = false;
      if (u && c.dep != null) {
        c.dep = u.dep; c.rent = u.rent; if (u.area) c.size = Math.round(u.area); if (u.supply) c.supply = Math.round(u.supply * 10) / 10;
        c.assumed = { ...c.assumed, price: false, size: false }; c.depAsm = false;
        c.priceSrc = '공고 실제값 (자동)'; hit = true;
      }
      // 공고 페이지의 실제 평면도: 단지 면적에 가장 가까운 주택형 (이미 확인된 평면도가 없을 때만)
      const pl = (x.plans || []).map(p => ({ ...p, n: parseFloat(p.type) })).filter(p => p.img && !isNaN(p.n));
      const many = (x.match || []).filter(m => m.how === 'name').length > 1;
      if (pl.length && !c.planImg && !many) {
        const p = pl.sort((a, b) => Math.abs(a.n - c.size) - Math.abs(b.n - c.size))[0];
        c.planImg = p.img; c.planType = p.type.replace(/형.*$/, ''); c.plans = [{ label: `LH 공고 평면도 · ${p.type}`, url: x.url }, ...(c.plans || [])];
      }
      const a = x.detail?.apply?.[0];
      if (a && a <= c.contract) { c.apply = a; if (x.date && x.date <= a) c.notice = x.date; hit = true; }
      if (x.detail?.contract && x.detail.contract >= c.apply && x.detail.contract <= c.movein) { c.contract = x.detail.contract; hit = true; }
      if (hit) { c.liveFrom = { id: x.id, title: x.title, url: x.url, date: x.date }; c.checked = x.date || c.checked; changed++; }
    }
  }
  return changed;
}

