// 새 공고 수집 → data/notices.json. 새 관련 공고·마감 3일 전·경쟁률 게시는 디스코드로 알림.
//   LH: 공공데이터포털 "한국토지주택공사_분양임대공고문 조회 서비스" (무료, 키: LH_API_KEY)
//   LH 관련 공고는 공급정보·상세정보 API로 주택형·임대조건·접수일정까지 붙임 (같은 키, 각각 활용신청)
//   SH: 공식 API가 없어 SH 공고 게시판 첫 페이지를 읽음 (키 불필요)
// 키·알림 설정은 모두 GitHub Secrets. 하나라도 실패하면 그 출처는 직전 결과를 그대로 둔다.
// 테스트: FIXTURE_DIR=test/fixtures node scripts/fetch-notices.mjs --dry
import fs from 'fs'; import path from 'path'; import os from 'os'; import { execFileSync } from 'child_process';
import { shSection, shUnits, shIncome, shProgram, notInRound } from '../src/overlay.js';
import { waitMeta, parseWaitText, waitRows, waitAliases } from '../src/waitparse.js';
import { dataDir, readJSON, writeJSON, ymd, today, loadComplexes, get } from './lib.mjs';
import { fetchSupply, fetchDetail, fetchPlans, CODE_KEYS } from './lh-detail.mjs';
import { notify } from './notify.mjs';

const OUT = path.join(dataDir, 'notices.json');
const DRY = process.argv.includes('--dry');
const FIX = process.env.FIXTURE_DIR;
const KEEP_DAYS = 180;

export const SH_LIST = 'https://www.i-sh.co.kr/app/lay2/program/S48T1581C563/www/brd/m_247/list.do?multi_itm_seq=2';
const SH_VIEW = seq => `https://www.i-sh.co.kr/app/lay2/program/S48T1581C563/www/brd/m_247/view.do?multi_itm_seq=2&seq=${seq}`;
const LH_API = 'https://apis.data.go.kr/B552555/lhLeaseNoticeInfo1/lhLeaseNoticeInfo1';
const LH_LIST = 'https://apply.lh.or.kr/lhapply/apply/wt/wrtanc/selectWrtancList.do?mi=1026';

// ---------- LH ----------
// 응답 모양이 [{dsSch},{resHeader, dsList}] 이든 {items:[...]} 이든 dsList/items 배열을 찾아 쓴다.
function findList(j) {
  if (Array.isArray(j)) { for (const x of j) { const r = findList(x); if (r) return r; } return null; }
  if (j && typeof j === 'object') {
    for (const k of ['dsList', 'items', 'item']) if (Array.isArray(j[k])) return j[k];
    for (const v of Object.values(j)) { const r = findList(v); if (r) return r; }
  }
  return null;
}
// 활용가이드(2026.7): resHeader.SS_CODE 'Y' = 정상, 날짜 PAN_NT_ST_DT 'YYYY.MM.DD', DTL_URL 앞에 공백이 올 수 있음
export function lhHeader(j) {
  const find = o => Array.isArray(o) ? o.map(find).find(Boolean) : o && typeof o === 'object' ? (Array.isArray(o.resHeader) ? o.resHeader[0] : Object.values(o).map(find).find(Boolean)) : null;
  return find(j) || null;
}
export function parseLH(j) {
  const h = lhHeader(j);
  if (h && h.SS_CODE && h.SS_CODE !== 'Y') throw new Error(`LH 오류 ${h.SS_CODE} ${h.RS_MSG || ''}`.trim());
  const list = findList(j) || [];
  return list.map(o => {
    const x = Object.fromEntries(Object.entries(o).map(([k, v]) => [k.toLowerCase(), typeof v === 'string' ? v.trim() : v]));
    return {
      src: 'LH', id: 'LH-' + (x.pan_id || x.pan_nm), title: (x.pan_nm || '').replace(/\s+/g, ' ').trim(),
      kind: x.ais_tp_cd_nm || x.upp_ais_tp_nm || '', region: x.cnp_cd_nm || '', status: x.pan_ss || '',
      date: ymd(x.pan_nt_st_dt || x.pan_dt), close: ymd(x.clsg_dt), url: x.dtl_url || x.dtl_url_mob || x.detail_url || LH_LIST,
      total: +x.all_cnt || null,
      codes: Object.fromEntries(CODE_KEYS.map(k => [k, x[k.toLowerCase()] ?? null])),
    };
  }).filter(x => x.title);
}
const yyyymmdd = d => d.toISOString().slice(0, 10).replace(/-/g, '');
// 조회 조합: 임대주택(06)은 서울(11)·경기(41), 신혼희망타운(39)은 지역이 "전국"으로 오는 경우가 있어 지역 없이
export const LH_QUERIES = [['06', '11'], ['06', '41'], ['39', null]];
export function lhUrl(key, upp, cnp, page, now = new Date()) {
  const k = key.includes('%') ? key : encodeURIComponent(key);
  const st = new Date(now.getTime() - 60 * 864e5); // 게시일 기간은 필수. 최근 60일
  return `${LH_API}?serviceKey=${k}&PG_SZ=100&PAGE=${page}&PAN_ST_DT=${yyyymmdd(st)}&PAN_ED_DT=${yyyymmdd(now)}&UPP_AIS_TP_CD=${upp}${cnp ? `&CNP_CD=${cnp}` : ''}`;
}
async function fetchLH() {
  const key = process.env.LH_API_KEY;
  if (FIX) return parseLH(JSON.parse(fs.readFileSync(path.join(FIX, 'lh.json'), 'utf8')));
  if (!key) throw new Error('LH_API_KEY 없음 (건너뜀)');
  const out = [];
  for (const [upp, cnp] of LH_QUERIES) {
    for (let page = 1; page <= 5; page++) {
      const t = await (await get(lhUrl(key, upp, cnp, page))).text();
      let j; try { j = JSON.parse(t); } catch { throw new Error('LH 응답이 JSON이 아님: ' + t.slice(0, 160).replace(/\s+/g, ' ')); }
      const xs = parseLH(j); out.push(...xs);
      console.log(`  LH ${upp}/${cnp || '전체'} p${page}: ${xs.length}건 (전체 ${xs[0]?.total ?? 0})`);
      if (xs.length < 100 || page * 100 >= (xs[0]?.total || 0)) break;
    }
  }
  return [...new Map(out.map(x => [x.id, x])).values()];
}

// ---------- SH ----------
const strip = s => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
export function parseSH(html) {
  const out = [];
  for (const row of html.split(/<tr[\s>]/i).slice(1)) {
    const seq = (row.match(/seq=(\d{4,})/) || row.match(/(?:fnView|goView|view)\w*\(\s*['"]?(\d{4,})/i) || [])[1];
    if (!seq) continue;
    const a = row.match(/<a[^>]*>([\s\S]*?)<\/a>/i);
    const title = strip(a ? a[1] : row).replace(/^(NEW|N)\s+/i, '').replace(/\s+(NEW|N)$/i, '');
    const date = ymd((row.match(/\d{4}[.-]\d{2}[.-]\d{2}/) || [])[0]);
    if (title) out.push({ src: 'SH', id: 'SH-' + seq, title, kind: '', region: '서울특별시', status: '', date, close: null, url: SH_VIEW(seq) });
  }
  return out;
}
async function fetchSH() {
  const html = FIX ? fs.readFileSync(path.join(FIX, 'sh.html'), 'utf8')
    : await (await get(SH_LIST, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; cheongyak-map-bot)' } })).text();
  const items = parseSH(html);
  if (!items.length) throw new Error('SH 게시판에서 공고를 찾지 못함 (페이지 구조가 바뀌었을 수 있음)');
  return items;
}

// SH 행복주택·미리내집 모집공고: 본문 글에 적힌 공고일·접수·서류·당첨자발표 날짜를 읽는다 (첨부 PDF는 안 읽음)
const D = String.raw`(\d{4})\s*\.\s*(\d{1,2})\s*\.\s*(\d{1,2})`;
const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
export const isSHHappyCall = t => /행복주택/.test(t) && /입주자\s*모집\s*공고/.test(t) && !NOISE.test(t);
// 본문에서 일정을 읽을 SH 공고: 행복주택 + 미리내집(장기전세2 · 일반주택형 매입임대Ⅱ) + 청년안심주택 공공임대
export const isSHSchedCall = t => isSHHappyCall(t) || (!!shProgram(t) && !NOISE.test(t));
export function parseSHDetail(html, title = '') {
  const t = strip(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' '));
  const one = re => { const m = t.match(new RegExp(re.source.replace('@', D))); return m ? iso(m[1], m[2], m[3]) : null; };
  const out = { notice: one(/모집\s*공고일\s*:\s*@/), docsAnnounce: one(/서류\s*심사\s*대상자\s*발표\s*:\s*@/), winner: one(/당첨자\s*발표\s*:\s*@/) };
  // 인터넷 접수: 2026. 9. 9.(수) 10:00 ~ 9. 11.(금) 17:00  (끝 날짜는 연·월이 빠질 수 있음. 해를 넘기면 다음 해)
  // 공고마다 표기가 다름: '인터넷 접수 :' · '인터넷접수:' · '[인터넷청약]'
  const range = label => {
    const m = t.match(new RegExp(String.raw`${label}\s*[\])]?\s*:?\s*${D}[^~]{0,40}~\s*(?:(\d{4})\s*\.\s*)?(?:(\d{1,2})\s*\.\s*)?(\d{1,2})\s*\.`));
    if (!m) return null;
    const s = iso(m[1], m[2], m[3]), mm = m[5] || m[2];
    return [s, iso(m[4] || (+mm < +m[2] ? +m[1] + 1 : m[1]), mm, m[6])];
  };
  const a = range(String.raw`인터넷\s*(?:접수|청약)`), d = range(String.raw`서류\s*제출\s*기간`);
  if (a && a[1] >= a[0]) out.apply = a;
  if (d && d[1] >= d[0]) out.docs = d;
  const r = title.match(/(\d{4})년\s*(\d)차\s*행복주택/);
  if (r) out.round = { year: +r[1], n: +r[2] };
  return out.apply ? out : null;
}

// 첨부파일 목록: 페이지 안 JSON {"brdId":"GS0401","seq":"309337","fileSeq":"1","oriFileNm":"…pdf","fileTp":"A"}
export function parseSHFiles(html) {
  return [...html.matchAll(/\{[^{}]*"brdId":"(\w+)"[^{}]*"seq":"(\d+)"[^{}]*"fileSeq":"(\d+)"[^{}]*"oriFileNm":"([^"]+)"[^{}]*"fileTp":"(\w+)"[^{}]*\}/g)]
    .map(m => ({ brdId: m[1], seq: m[2], fileSeq: m[3], name: m[4], fileTp: m[5] }));
}
export const shFileUrl = f => `https://www.i-sh.co.kr/app/com/file/innoFD.do?brdId=${f.brdId}&seq=${f.seq}&fileTp=${f.fileTp}&fileSeq=${f.fileSeq}`;
// 공고문 PDF → 글자 (pdftotext 필요: 워크플로에서 poppler-utils 설치). 없으면 null
async function pdfText(url, modes = ['-layout', '-raw'], parts = false) {
  try { execFileSync('pdftotext', ['-v'], { stdio: 'ignore' }); } catch { return null; }
  const buf = Buffer.from(await (await get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; cheongyak-map-bot)' } })).arrayBuffer());
  if (buf.slice(0, 4).toString() !== '%PDF') throw new Error('PDF가 아님');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shpdf-')), f = path.join(dir, 'a.pdf');
  fs.writeFileSync(f, buf);
  const run = mode => execFileSync('pdftotext', [mode, f, '-'], { maxBuffer: 64 << 20 }).toString();
  const all = modes.map(run), t = parts ? all : all.join('\n');
  fs.rmSync(dir, { recursive: true, force: true });
  return t;
}

// ---------- SH 예비당첨자 게시 → 공급순번 ----------
// 게시판 검색으로 "행복주택 예비당첨자 게시" 글을 찾아, 새 글만 첨부 '공급순번' PDF를 읽는다 (재심사대상자 글은 제외)
const WAIT_OUT = path.join(dataDir, 'wait.json');
// ---------- SH 행복주택 청약 접수 결과(경쟁률) 게시 → data/comp.json ----------
// 회차마다 한 번: 첨부 PDF 표를 읽어 단지·주택형·계층별 모집 세대·경쟁률을 저장 (앱이 과거 경쟁률에 더함)
const COMP_OUT = path.join(dataDir, 'comp.json');
export const compRound = t => { const m = String(t).match(/(\d{4})년\s*(\d)차\s*행복주택/); return m ? `${m[1]}-${m[2]}` : null; };
async function fetchComp(items, prev) {
  const { parseCompPdf } = await import('../src/comphist.js');
  const out = { rounds: {}, ...prev }, ua = { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; cheongyak-map-bot)' } };
  let added = 0;
  for (const x of items.filter(x => x.src === 'SH' && isComp(x) && compRound(x.title) && !out.rounds[compRound(x.title)]).slice(0, 2)) {
    const html = await (await get(x.url, ua)).text();
    const f = parseSHFiles(html).find(f => /\.pdf$/i.test(f.name) && /결과|경쟁률/.test(f.name));
    if (!f) continue;
    const t = await pdfText(shFileUrl(f), ['-raw']); if (!t) continue;
    const rows = parseCompPdf(t); if (!rows.length) continue;
    out.rounds[compRound(x.title)] = { seq: x.id.replace(/^SH-/, ''), title: x.title, url: x.url, rows };
    added++; console.log(`  경쟁률 ${compRound(x.title)}: ${rows.length}줄`);
  }
  return { out, added };
}
export const isWaitPost = t => /^\s*행복주택\s*예비당첨자\s*게시\s*$/.test(t);
async function fetchWait(complexes, now, prev) {
  const { WAIT_POSTS } = await import('../src/waitflow.js');
  const { COMP } = await import('../src/comp.js');
  const alias = waitAliases(complexes, COMP), ua = { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; cheongyak-map-bot)' } };
  const html = await (await get(`${SH_LIST}&srchTp=0&srchWord=${encodeURIComponent('예비당첨자 게시')}`, ua)).text();
  const posts = parseSH(html).filter(x => isWaitPost(x.title));
  if (!posts.length) throw new Error('예비당첨자 게시 글을 못 찾음');
  let added = 0;
  for (const p of posts.slice(0, 4)) {
    const seq = p.id.slice(3);
    if (prev.posts[seq] || WAIT_POSTS[seq]) continue;
    const view = await (await get(p.url, ua)).text();
    const files = parseSHFiles(view).filter(f => /공급순번/.test(f.name) && /\.pdf$/i.test(f.name));
    for (const f of files) {
      const meta = waitMeta(f.name), t = meta && await pdfText(shFileUrl(f), ['-layout']);
      if (!t) continue;
      for (const [id, rows] of Object.entries(waitRows(parseWaitText(t), meta, +seq, complexes, alias))) (prev.rows[id] ||= []).push(...rows);
    }
    prev.posts[seq] = p.date; added++;
    console.log(`  예비 공급순번 ${p.date} seq ${seq}: 파일 ${files.length}개`);
  }
  return { ...prev, at: now, added };
}

// LH는 예비 순번을 공개하지 않아, 단지와 연결된 "예비입주자 모집" 공고 날짜를 계속 쌓아 간격을 본다 (notices.json은 180일만 보관)
export function recordLHWait(items, wait) {
  let n = 0;
  wait.lh ||= {};
  for (const x of items) {
    if (x.src !== 'LH' || !/예비\s*입주자/.test(x.title) || /정정/.test(x.title) || !x.date) continue;
    for (const m of x.match || []) { const a = wait.lh[m.id] ||= []; if (!a.some(e => e[0] === x.date)) { a.push([x.date, x.title.slice(0, 80)]); a.sort((p, q) => p[0].localeCompare(q[0])); n++; } }
  }
  return n;
}

// ---------- 관련성·단지 연결 ----------
const REL = /행복주택|신혼|장기전세|미리내집|매입임대|통합공공|청년안심|국민임대|공공임대/;
// 모집 공고가 아닌 것(결과·발표·계약 안내 등)과 신혼 가구가 못 넣는 전용 공고는 빼고 본다
const NOISE = /결과|경쟁률|당첨|발표|계약대상자|서류|연장|재계약|임시사용|정정공고/;
const OTHER = /청년(?!안심)|대학생|다자녀|고령자|도전숙|사회주택|기숙사/;
export const isCall = t => /모집|공급/.test(t) && !NOISE.test(t) && !(OTHER.test(t) && !/신혼/.test(t));
const norm = s => s.replace(/\s|[()·]/g, '');
export function matchComplexes(n, complexes) {
  const t = norm(n.title), hits = [];
  for (const c of complexes) {
    if (c.pan === '✕' || c.pan === '참고') continue;
    const sup = c.sup || '';
    const own = [c.name, ...(c.kw || [])].some(w => w && [].concat(w).every(x => t.includes(norm(x))));
    if (own) { hits.push({ id: c.id, how: 'name' }); continue; }
    if (sup !== n.src || !isCall(n.title)) continue;
    const ty = c.type || '';
    // SH 정기 행복주택 공고는 SH 행복주택 단지 전부의 "다음 공고" 후보
    if (n.src === 'SH' && /행복주택/.test(ty) && /행복주택/.test(n.title) && /모집/.test(n.title) && !/결과|경쟁률|당첨|발표|서류/.test(n.title)) hits.push({ id: c.id, how: 'program' });
    else if (/장기전세|매입임대|청년안심/.test(ty) && shProgram(n.title) && ty.includes(shProgram(n.title)) && !notInRound(c, n.title)) hits.push({ id: c.id, how: 'program' });
    else if (/통합공공/.test(ty) && /통합공공/.test(n.title) && /모집/.test(n.title)) hits.push({ id: c.id, how: 'program' });
  }
  return hits;
}
const NEAR = /서울|고양|창릉|덕양|행신|삼송|지축|향동|덕은/;
// 공공분양(신혼희망타운 분양 등)은 임대가 아니라 제외. 행복주택·임대가 함께 쓰인 제목은 유지
export const isSale = n => /분양/.test(n.title + ' ' + (n.kind || '')) && !/행복주택|임대/.test(n.title + ' ' + (n.kind || '').replace(/공공분양\(신혼희망\)/, ''));
export const relevant = n => (REL.test(n.title) || REL.test(n.kind || '')) && isCall(n.title) && !isSale(n) && (n.src === 'SH' || /서울/.test(n.region || '') || NEAR.test(n.title));

// ---------- 합치기 ----------
export function merge(prev, fresh, now, complexes) {
  const old = new Map((prev?.items || []).map(x => [x.id, x]));
  const map = new Map(old), added = [];
  for (const x of fresh) {
    const o = old.get(x.id);
    const v = { ...o, ...x, seen: o?.seen || now, match: matchComplexes(x, complexes), rel: relevant(x) };
    if (!o) added.push(v);
    map.set(x.id, v);
  }
  // 규칙이 바뀌어도 예전 항목까지 다시 판정 (제목 앞 NEW 등도 정리)
  for (const [k, v] of map) if (v.src === 'SH' || v.src === 'LH') {
    const title = v.title.replace(/^(NEW|N)\s+/i, '').replace(/\s+(NEW|N)$/i, '');
    map.set(k, { ...v, title, match: matchComplexes({ ...v, title }, complexes), rel: relevant({ ...v, title }) });
  }
  // SH가 모집공고를 지우고 다시 올리면(번호만 바뀜) 예전 글은 빈 페이지가 된다 → 같은 제목·날짜는 번호가 큰 글만
  const last = new Map(), no = v => +v.id.slice(3), same = v => `${v.title}|${v.date}`;
  for (const v of map.values()) if (v.src === 'SH' && isCall(v.title) && !(no(last.get(same(v)) || v) > no(v))) last.set(same(v), v);
  for (const [k, v] of map) if (v.src === 'SH' && last.has(same(v)) && last.get(same(v)) !== v) map.delete(k);
  linkFixes([...map.values()]);
  const cut = new Date(Date.parse(now) - KEEP_DAYS * 864e5).toISOString().slice(0, 10);
  const items = [...map.values()].filter(x => (x.date || x.seen) >= cut)
    .sort((a, b) => (b.date || b.seen).localeCompare(a.date || a.seen)).slice(0, 300);
  return { items, added };
}

// 정정공고 → 원래 공고 찾기: 제목에서 "정정" 표시를 지운 글자가 같은(또는 포함하는) 같은 출처 공고.
// 원래 공고가 관련 공고이거나 단지와 이어져 있으면 그 연결을 정정공고에도 붙인다 (fix = 원래 공고 id)
export const isFix = t => /정정/.test(t);
const unfix = t => norm(t.replace(/\[?\s*정정\s*공고\s*\]?|\(\s*정정\s*\)|정정/g, ''));
export function linkFixes(items) {
  for (const x of items) {
    if (!isFix(x.title)) continue;
    const base = unfix(x.title);
    if (base.length < 8) continue;
    const o = items.find(y => y !== x && y.src === x.src && !isFix(y.title) && (unfix(y.title) === base || unfix(y.title).includes(base) || base.includes(unfix(y.title))));
    if (!o) continue;
    x.fix = o.id;
    if (o.match?.length && !x.match?.length) x.match = o.match;
    if (o.rel) x.fixRel = true;
  }
  return items;
}

export function alertsFor(prev, added) {
  const baseline = new Set(['LH', 'SH'].filter(s => prev?.sources?.[s]?.n == null));
  return { baseline, alert: added.filter(x => !baseline.has(x.src) && (x.rel || x.match?.length)) };
}

// ---------- LH 공급·상세정보 붙이기 ----------
// 관련 공고(또는 관심 단지와 이어진 공고) 중 아직 안 붙였거나 7일 지난 것, 마감 전인 것만. 한 번에 최대 12건
// 지난번에 실패(승인 전 403 등)했으면 다음 날 바로 다시
export function enrichTargets(items, now) {
  const old = x => !x.enrichedAt || (Date.parse(now) - Date.parse(x.enrichedAt)) / 864e5 >= (x.supplyErr || x.detailErr ? 1 : 7);
  return items.filter(x => x.src === 'LH' && x.codes?.PAN_ID && (x.rel || x.match?.length) && (!x.close || x.close >= now) && old(x)).slice(0, 12);
}
async function enrich(items, now) {
  if (FIX) return;
  // 실제 평면도: 공고 페이지에서 바로 (키 필요 없음)
  for (const x of items.filter(x => x.src === 'LH' && x.url && (x.rel || x.match?.length) && !x.plans).slice(0, 12)) {
    try { x.plans = await fetchPlans(x.url); console.log(`  평면도 ${x.title.slice(0, 30)}: ${x.plans.length}장`); }
    catch (e) { console.warn('  평면도 실패', x.title.slice(0, 30), e.message); }
  }
  // SH 행복주택·미리내집 모집공고 본문 일정 (키 필요 없음). 한 번 읽으면 다시 안 읽음
  for (const x of items.filter(x => x.src === 'SH' && isSHSchedCall(x.title) && ((!x.detail && !x.detailErr) || (x.detail?.sec && (!x.detail.units || !x.detail.income) && x.detail.apply?.[1] >= today()))).slice(0, 4)) {
    try {
      const html = await (await get(x.url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; cheongyak-map-bot)' } })).text();
      const d = parseSHDetail(html, x.title);
      if (d) {
        // 첨부 공고문 PDF의 공급 표(임대 대상 및 금액 ~ 신청자격) → 단지 이름 찾기용 글자
        const f = isSHHappyCall(x.title) && parseSHFiles(html).find(f => /공고문/.test(f.name) && /\.pdf$/i.test(f.name));
        if (f) try { const t = await pdfText(shFileUrl(f), ['-layout', '-raw'], true); if (t) { d.sec = shSection(t.join('\n')); d.units = shUnits(t[1]); d.income = shIncome(t[0]); d.pdf = shFileUrl(f); } } catch (e) { d.secErr = e.message; }
        x.detail = d;
      } else x.detailErr = '본문에서 접수 일정을 못 찾음';
      console.log(`  SH 일정 ${x.title.slice(0, 30)}: ${d ? d.apply.join('~') : x.detailErr}`);
    } catch (e) { x.detailErr = e.message; console.warn('  SH 일정 실패', e.message); }
  }
  fillClose(items);
  const key = process.env.LH_API_KEY;
  if (!key) return;
  const stop = { spl: null, dtl: null };
  for (const x of enrichTargets(items, now)) {
    for (const [k, fn, field] of [['spl', fetchSupply, 'supply'], ['dtl', fetchDetail, 'detail']]) {
      if (stop[k]) { x[field + 'Err'] = stop[k]; continue; }
      try { x[field] = await fn(key, x.codes); delete x[field + 'Err']; }
      catch (e) { x[field + 'Err'] = e.message; if (/오류 (20|22|30|31|12)\b/.test(e.message)) stop[k] = e.message; }
    }
    x.enrichedAt = now;
    console.log(`  상세 ${x.title.slice(0, 30)}: 주택형 ${x.supply?.length ?? x.supplyErr} · 일정 ${x.detail?.sched?.length ?? x.detailErr}`);
  }
  if (stop.spl) console.warn('공급정보 API 중단:', stop.spl, '(활용신청·승인 확인)');
  if (stop.dtl) console.warn('상세정보 API 중단:', stop.dtl, '(활용신청·승인 확인)');
}

// SH 게시판 목록에는 마감일이 없어(null) 본문에서 읽은 접수 마지막 날을 마감일로 쓴다 → 마감 표시·3일 전 알림
export const fillClose = items => { for (const x of items) if (x.src === 'SH' && x.detail?.apply) x.close = x.detail.apply[1]; return items; };

// 마감 3일 이내 관련 공고 (한 번만), 경쟁률 게시 (새로 본 것만)
export function dueSoon(items, now) {
  return items.filter(x => (x.rel || x.match?.some(m => m.how === 'name')) && x.close && !x.reminded && (() => { const d = (Date.parse(x.close) - Date.parse(now)) / 864e5; return d >= 0 && d <= 3; })());
}
export const isComp = x => /경쟁률/.test(x.title) && /행복주택|장기전세|미리내집|매입임대|통합공공/.test(x.title);

async function main() {
  const complexes = await loadComplexes();
  const prev = readJSON(OUT, null);
  const now = today();
  const sources = { ...(prev?.sources || {}) }, fresh = [];
  for (const [name, fn] of [['LH', fetchLH], ['SH', fetchSH]]) {
    try { const xs = await fn(); fresh.push(...xs); sources[name] = { ok: true, n: xs.length, at: now }; console.log(name, xs.length, '건'); }
    catch (e) { sources[name] = { ...(prev?.sources?.[name] || {}), ok: false, err: e.message, tried: now }; console.warn(name, '실패:', e.message); }
  }
  const { items, added } = merge(prev, fresh, now, complexes);
  await enrich(items, now);
  // 출처를 처음 성공적으로 읽은 회차는 기존 공고가 전부 "새 공고"라 알림은 보내지 않는다
  const { alert, baseline } = alertsFor(prev, added);
  if (baseline.size) console.log('처음 읽는 출처(알림 없이 기록만):', [...baseline].join(', '));
  const due = dueSoon(items, now), comp = added.filter(x => !baseline.has(x.src) && isComp(x));
  const names = Object.fromEntries(complexes.map(c => [c.id, c.name]));
  const sent = await notify({ new: alert, due, comp }, now, names, { dry: DRY });
  if (sent || !process.env.DISCORD_WEBHOOK_URL) for (const x of due) x.reminded = true;
  let wait = { posts: {}, rows: {}, lh: {}, ...readJSON(WAIT_OUT, {}) }, waitAdded = 0;
  if (!FIX) try { const w = await fetchWait(complexes, now, wait); waitAdded = w.added; delete w.added; wait = w; } catch (e) { console.warn('예비 공급순번 실패:', e.message); }
  waitAdded += recordLHWait(items, wait);
  let compJ = readJSON(COMP_OUT, { rounds: {} }), compAdded = 0;
  if (!FIX) try { const r = await fetchComp(items, compJ); compJ = { ...r.out, updated: r.added ? now : r.out.updated }; compAdded = r.added; } catch (e) { console.warn('경쟁률 결과 실패:', e.message); }
  const out = { updated: now, sources, items };
  if (DRY) { console.log(`items ${items.length}, 새 공고 ${added.length}, 알림 새 ${alert.length} · 마감 ${due.length} · 경쟁률 ${comp.length}`); return; }
  writeJSON(OUT, out);
  if (!FIX) { writeJSON(WAIT_OUT, wait); console.log('저장', WAIT_OUT, '새 기록', waitAdded); }
  if (!FIX && compAdded) { writeJSON(COMP_OUT, compJ); console.log('저장', COMP_OUT, '새 회차', compAdded); }
  console.log('저장', OUT, items.length, '건 (새', added.length + ')');
}
if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error(e); process.exit(1); });
