// 주변 전월세 시세 → data/market.json
//   공공데이터포털 "국토교통부_아파트 전월세 실거래가 자료" (무료, 키: MOLIT_API_KEY)
//   단지마다 같은 법정동(없으면 같은 구) · 전용면적 ±8㎡ 아파트의 최근 6개월 계약을 모아
//   보증금을 월 비용으로 바꾼 "월 환산 비용"의 중간값을 구한다.
//   한 번이라도 못 받으면 바로 멈추고 지난 시세를 그대로 둔다 (서버가 죽었을 때 요청마다 40초씩 기다리지 않게).
//   --if-due: 월요일이거나 지난 시세가 7일 넘었을 때만 받는다 → 월요일에 실패하면 성공할 때까지 매일 다시 시도
// 테스트: FIXTURE_DIR=test/fixtures node scripts/fetch-market.mjs --dry
import fs from 'fs'; import path from 'path';
import { dataDir, readJSON, writeJSON, today, loadComplexes, get, LAWD, umdOf } from './lib.mjs';

const OUT = path.join(dataDir, 'market.json');
const DRY = process.argv.includes('--dry');
const FIX = process.env.FIXTURE_DIR;
const API = 'https://apis.data.go.kr/1613000/RTMSDataSvcAptRent/getRTMSDataSvcAptRent';
export const CONV = 4.5;   // 보증금 → 월 환산 비율(연 %). 전월세 전환율 법정 상한(기준금리+2%) 수준으로 가정
const BAND = 8, MONTHS = 6, MIN_N = 5;

// XML <item> 파싱. 새 영문 태그와 옛 한글 태그 모두 지원
const tag = (s, ...names) => { for (const n of names) { const m = s.match(new RegExp(`<${n}>\\s*([^<]*?)\\s*</${n}>`)); if (m) return m[1]; } return null; };
const num = v => v == null || v === '' ? null : +String(v).replace(/,/g, '');
export function parseRent(xml) {
  // 공공데이터포털 공통 오류(키 미등록·미승인 등)는 <OpenAPI_ServiceResponse><cmmMsgHeader> 로 온다
  const gw = tag(xml, 'returnReasonCode');
  if (gw && !/^0+$/.test(gw)) throw new Error(`API 오류 ${gw} ${tag(xml, 'returnAuthMsg', 'errMsg') || ''}`.trim());
  const code = tag(xml, 'resultCode');
  if (code && !/^0+$/.test(code)) throw new Error(`API 오류 ${code} ${tag(xml, 'resultMsg') || ''}`.trim());
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, s]) => ({
    apt: tag(s, 'aptNm', '아파트'), umd: tag(s, 'umdNm', '법정동'),
    area: num(tag(s, 'excluUseAr', '전용면적')), dep: num(tag(s, 'deposit', '보증금액')), rent: num(tag(s, 'monthlyRent', '월세금액')) ?? 0,
    y: num(tag(s, 'dealYear', '년')), m: num(tag(s, 'dealMonth', '월')),
    renew: (tag(s, 'contractType', '계약구분') || '').trim() === '갱신',
  })).filter(x => x.area && x.dep != null);
}
const median = a => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
export const monthlyOf = (dep, rent) => rent + dep * CONV / 100 / 12;

const normName = t => (t || '').replace(/\s|\(.*?\)|아파트/g, '');
export function summarize(c, deals) {
  // 같은 이름 단지(행복주택이 들어 있는 민간 단지)는 공공임대 계약이 섞여 빼고,
  // 구 전체 중간값의 40% 미만인 계약(공공임대·특수 계약으로 보이는 값)도 뺀다
  const own = normName(c.name);
  const band = deals.filter(d => Math.abs(d.area - c.size) <= BAND && !(d.apt && normName(d.apt).length >= 3 && own.includes(normName(d.apt))));
  const floor = 0.4 * (median(band.map(d => monthlyOf(d.dep, d.rent))) || 0);
  const near = band.filter(d => monthlyOf(d.dep, d.rent) >= floor);
  const umd = umdOf(c.sub);
  const same = umd ? near.filter(d => d.umd === umd) : [];
  const pool = same.length >= MIN_N ? same : near;
  if (pool.length < MIN_N) return null;
  // 갱신 계약은 인상 상한(5%)이 걸린 옛 가격이라 신규 계약이 충분하면 신규만 쓴다
  const fresh = pool.filter(d => !d.renew);
  const use = fresh.length >= MIN_N ? fresh : pool;
  const jeonse = use.filter(d => !d.rent), wol = use.filter(d => d.rent > 0);
  return {
    newOnly: use === fresh && fresh.length < pool.length,
    scope: pool === same ? `${umd} · 전용 ${c.size - BAND}~${c.size + BAND}㎡` : `${c.area.replace('서울 ', '')} 전체 · 전용 ${c.size - BAND}~${c.size + BAND}㎡`,
    n: use.length, monthly: Math.round(median(use.map(d => monthlyOf(d.dep, d.rent))) * 10) / 10,
    jeonse: jeonse.length ? { n: jeonse.length, dep: median(jeonse.map(d => d.dep)) } : null,
    wolse: wol.length ? { n: wol.length, dep: median(wol.map(d => d.dep)), rent: median(wol.map(d => d.rent)) } : null,
    apts: [...new Set(use.map(d => d.apt))].slice(0, 6),
  };
}

// 시세를 받을 날인가: 월요일이거나, 받은 적이 없거나, 받은 지 7일이 지났거나
export const marketDue = (prev, now) => !prev?.updated || new Date(now).getUTCDay() === 1 || Date.parse(now) - Date.parse(prev.updated) >= 7 * 864e5;

function months(n) {
  const out = [], d = new Date(); d.setDate(1);
  for (let i = 1; i <= n; i++) { const x = new Date(d.getFullYear(), d.getMonth() - i, 1); out.push(`${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, '0')}`); }
  return out;
}
async function fetchGu(lawd, ym, key) {
  if (FIX) { const f = path.join(FIX, `rent-${lawd}.xml`); return fs.existsSync(f) ? parseRent(fs.readFileSync(f, 'utf8')) : []; }
  const k = key.includes('%') ? key : encodeURIComponent(key), all = [];
  for (let page = 1; page <= 5; page++) {
    const xml = await (await get(`${API}?serviceKey=${k}&LAWD_CD=${lawd}&DEAL_YMD=${ym}&numOfRows=1000&pageNo=${page}`)).text();
    const xs = parseRent(xml); all.push(...xs);
    if (xs.length < 1000) break;
  }
  return all;
}

async function main() {
  const key = process.env.MOLIT_API_KEY;
  if (!key && !FIX) { console.log('MOLIT_API_KEY 없음 → 시세 수집 건너뜀'); return; }
  if (process.argv.includes('--if-due') && !marketDue(readJSON(OUT), today())) { console.log('시세는 월요일에만 받아요 (받은 지 7일이 안 됨)'); return; }
  const complexes = (await loadComplexes()).filter(c => c.dep != null && LAWD[c.area]);
  const gus = [...new Set(complexes.map(c => LAWD[c.area]))];
  const yms = FIX ? ['fixture'] : months(MONTHS);
  const deals = {};
  for (const g of gus) {
    deals[g] = [];
    for (const ym of yms) {
      try { deals[g].push(...await fetchGu(g, ym, key)); } catch (e) { throw new Error(`${g} ${ym} 시세를 못 받아 지난 시세를 유지해요: ${e.message}`); }
      if (!FIX) await new Promise(r => setTimeout(r, 150));
    }
    console.log(g, deals[g].length, '건');
  }
  const by = {};
  for (const c of complexes) { const s = summarize(c, deals[LAWD[c.area]] || []); if (s) by[c.id] = s; }
  const out = { updated: today(), conv: CONV, months: FIX ? 'fixture' : `${yms.at(-1)}~${yms[0]}`, byComplex: by };
  if (!Object.keys(by).length && readJSON(OUT)) { console.warn('결과가 비어 기존 파일을 유지해요'); return; }
  if (DRY) { console.log(JSON.stringify(out, null, 1).slice(0, 1500)); return; }
  writeJSON(OUT, out);
  console.log('저장', OUT, Object.keys(by).length, '곳');
}
if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error(e); process.exit(1); });
