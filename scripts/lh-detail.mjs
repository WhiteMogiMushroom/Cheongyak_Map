// LH 공고별 공급정보·상세정보 (공공데이터포털, 같은 인증키로 각각 활용신청 필요)
//   공급정보: lhLeaseNoticeSplInfo1 — 주택형·전용면적·세대수·임대보증금(LS_GMY)·월임대료(MM_RFE)
//   상세정보: lhLeaseNoticeDtlInfo1 — 단지(dsSbd)·공급일정(dsSplScdl)
// 응답은 [{...},{dsList01:[...], dsList01Nm:[{필드코드: 한글이름}]}] 모양이라 필드 코드를 몰라도
// 한글 이름으로 바꿔 읽고, 이름 패턴으로 필요한 값을 찾는다.
import { ymd, get } from './lib.mjs';

export const SPL_API = 'https://apis.data.go.kr/B552555/lhLeaseNoticeSplInfo1/getLeaseNoticeSplInfo1';
export const DTL_API = 'https://apis.data.go.kr/B552555/lhLeaseNoticeDtlInfo1/getLeaseNoticeDtlInfo1';
export const CODE_KEYS = ['PAN_ID', 'SPL_INF_TP_CD', 'CCR_CNNT_SYS_DS_CD', 'UPP_AIS_TP_CD', 'AIS_TP_CD'];

export function lhDetailUrl(base, key, codes) {
  const k = key.includes('%') ? key : encodeURIComponent(key);
  return `${base}?serviceKey=${k}&` + CODE_KEYS.filter(c => codes[c] != null && codes[c] !== '').map(c => `${c}=${encodeURIComponent(codes[c])}`).join('&');
}

// 모든 ds* 배열을 { 목록이름: [ {한글이름: 값} ] } 로
export function parseLabeled(j) {
  const m = {};
  for (const b of Array.isArray(j) ? j : [j]) if (b && typeof b === 'object') Object.assign(m, b);
  const h = Array.isArray(m.resHeader) ? m.resHeader[0] : null;
  if (h?.SS_CODE && h.SS_CODE !== 'Y') throw new Error(`LH 오류 ${h.SS_CODE} ${h.RS_MSG || ''}`.trim());
  const out = {};
  for (const [k, v] of Object.entries(m)) {
    if (!/^ds/i.test(k) || /Nm$/.test(k) || /^dsSch$/i.test(k) || !Array.isArray(v)) continue;
    const names = (Array.isArray(m[k + 'Nm']) && m[k + 'Nm'][0]) || {};
    out[k] = v.map(r => Object.fromEntries(Object.entries(r).map(([f, val]) => [names[f] || f, typeof val === 'string' ? val.trim() : val])));
  }
  return out;
}

const pick = (row, re) => { for (const [k, v] of Object.entries(row)) if (re.test(k) && v !== '' && v != null) return v; return null; };
const num = v => { if (v == null) return null; const n = +String(v).replace(/[,\s원㎡]/g, ''); return isFinite(n) && String(v).trim() !== '' ? n : null; };

// 공급정보 → 주택형 목록 (금액은 만원)
export function summarizeSupply(lists) {
  const units = [];
  for (const rows of Object.values(lists)) for (const r of rows) {
    const type = pick(r, /주택형|형명|HTY_NM/i);
    const area = num(pick(r, /전용면적|전용|DDO_AR/i));
    if (!type && !area) continue;
    const dep = num(pick(r, /임대보증금|보증금|LS_GMY/i)), rent = num(pick(r, /월임대료|임대료|MM_RFE/i));
    units.push({
      name: pick(r, /단지명|블록|지구명|SBD_LGO_NM|LCC_NT_NM/i) || null, type: type || null, area,
      supply: num(pick(r, /공급면적|SPL_AR|SPL_XCU_AR/i)),
      count: num(pick(r, /세대수|공급호수|호수|HSH_CNT/i)),
      dep: dep != null ? Math.round(dep / 1e4) : null, rent: rent != null ? Math.round(rent / 1e3) / 10 : null,
    });
  }
  return units.slice(0, 40);
}

// 상세정보 → 단지·일정
const DATE = /(\d{4})[.\-/]?(\d{2})[.\-/]?(\d{2})/g;
export function summarizeDetail(lists) {
  const sites = [], sched = [];
  for (const [k, rows] of Object.entries(lists)) for (const r of rows) {
    const text = Object.values(r).filter(v => typeof v === 'string').join(' ');
    const dates = [...text.matchAll(DATE)].map(m => ymd(m[0])).filter(Boolean);
    const name = pick(r, /단지명|블록명|지구명|SBD_LGO_NM|LCC_NT_NM/i);
    if (/Scdl/i.test(k) || (dates.length && /접수|순위|공급|당첨|발표|계약|서류/.test(text) && !name)) {
      const what = (pick(r, /구분|공급유형|일정|SPL_TP|SBSC/i) || text.replace(DATE, '').replace(/[~:\d\s]+/g, ' ').trim()).slice(0, 40);
      if (dates.length) sched.push({ what, start: dates[0], end: dates.at(-1) });
    } else if (name) {
      sites.push({ name, addr: pick(r, /소재지|주소|위치|LCT|ADR/i), movein: pick(r, /입주예정|입주시기|MVIN/i), households: num(pick(r, /총세대|세대수/i)) });
    }
  }
  const by = re => sched.filter(s => re.test(s.what));
  const applyRows = by(/접수|순위|공급|청약/);
  const first = a => a.map(s => s.start).sort()[0] || null, last = a => a.map(s => s.end).sort().at(-1) || null;
  return {
    sites: sites.slice(0, 10), sched: sched.slice(0, 15),
    apply: applyRows.length ? [first(applyRows), last(applyRows)] : null,
    win: first(by(/당첨|발표/)), contract: first(by(/계약/)),
  };
}

async function call(url) {
  const t = await (await get(url, {}, 2)).text();
  try { return JSON.parse(t); } catch {
    const code = (t.match(/<returnReasonCode>(\d+)</) || [])[1];
    throw new Error(code ? `API 오류 ${code} ${(t.match(/<returnAuthMsg>([^<]+)/) || [])[1] || ''}`.trim() : 'JSON 아님: ' + t.slice(0, 100).replace(/\s+/g, ' '));
  }
}
export async function fetchSupply(key, codes) { return summarizeSupply(parseLabeled(await call(lhDetailUrl(SPL_API, key, codes)))); }
export async function fetchDetail(key, codes) { return summarizeDetail(parseLabeled(await call(lhDetailUrl(DTL_API, key, codes)))); }

// ---------- 공고 페이지의 실제 평면도 (API 키 필요 없음) ----------
// LH 청약플러스 공고 상세 페이지에 주택형별 평면도 목록(wrtancFloorplan JSON)이 들어 있다.
// 그림 주소는 /lhapply/getFilePath.do 로 파일 번호(cmnAhflSn)를 실제 경로로 바꿔서 만든다.
export function parseFloorplans(html) {
  const m = html.match(/\n[ \t]*var wrtancFloorplan = JSON\.parse\('(.*?)'\);/);
  if (!m) return [];
  let groups; try { groups = JSON.parse(m[1]); } catch { return []; }
  const seen = new Set(), out = [];
  for (const g of groups) for (const x of g || []) {
    if (!x?.cmnAhflSn || seen.has(x.cmnAhflSn) || !/평면/.test(x.lsSplInfUplFlDsCdNm || '평면')) continue;
    seen.add(x.cmnAhflSn);
    out.push({ type: String(x.htyNna || '').trim(), sn: x.cmnAhflSn });
  }
  return out;
}
export const lhFileUrl = r => r?.cmnAhflPth && r?.cmnPhyAhflNm ? `https://apply.lh.or.kr/upload${r.cmnAhflPth}${r.cmnPhyAhflNm}` : null;
export async function fetchPlans(pageUrl) {
  const html = await (await get(pageUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } }, 2)).text();
  const list = parseFloorplans(html).slice(0, 12), out = [];
  for (const p of list) {
    try {
      const r = await (await get('https://apply.lh.or.kr/lhapply/getFilePath.do', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'Mozilla/5.0' }, body: `cmnAhflSn=${p.sn}` }, 2)).json();
      const img = lhFileUrl(r); if (img) out.push({ type: p.type, img });
    } catch { /* 한 장 실패는 건너뜀 */ }
  }
  return out;
}
