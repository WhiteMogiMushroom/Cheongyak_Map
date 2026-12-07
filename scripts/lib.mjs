// 수집 스크립트 공용 도구. 앱 데이터(src/data.js)를 그대로 읽어 단지 목록·지역을 맞춘다.
import fs from 'fs'; import path from 'path';
export const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
export const dataDir = path.join(root, 'data');

// 시군구 코드(법정동 앞 5자리) — 국토부 실거래가 API의 LAWD_CD
export const LAWD = {
  '서울 종로': '11110', '서울 중구': '11140', '서울 용산': '11170', '서울 성동': '11200', '서울 은평': '11380',
  '서울 서대문': '11410', '서울 마포': '11440', '서울 양천': '11470', '서울 강서': '11500', '서울 구로': '11530',
  '서울 영등포': '11560', '서울 동작': '11590', '서울 관악': '11620', '고양 덕양': '41281',
};

// "당산동5가 · 영신로 247" → "당산동5가", "녹번역 인근" → null
export function umdOf(sub = '') {
  const m = sub.match(/([가-힣]+(?:동|가|리)\d*(?:가)?)(?=\s|$|·|\()/);
  return m && !/역$/.test(m[1]) ? m[1] : null;
}

export const readJSON = (f, d = null) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
export const writeJSON = (f, v) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(v, null, 1) + '\n'); };

// 날짜 문자열 정규화: 2026.04.21 / 20260421 / 2026-04-21 → 2026-04-21
export function ymd(s) {
  if (!s) return null;
  const m = String(s).match(/(\d{4})[.\-/]?\s*(\d{1,2})[.\-/]?\s*(\d{1,2})/);
  return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : null;
}
export const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // KST

export async function loadComplexes() {
  const { COMPLEXES } = await import(path.join(root, 'src/data.js'));
  return COMPLEXES;
}

// fetch + 재시도
export async function get(url, opt = {}, tries = 3) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { ...opt, signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r;
    } catch (e) { last = e; await new Promise(res => setTimeout(res, 1500 * (i + 1))); }
  }
  throw last;
}
