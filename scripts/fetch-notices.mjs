// 새 공고 수집 → data/notices.json, 새로 보이는 관련 공고는 텔레그램·ntfy로 알림.
//   LH: 공공데이터포털 "한국토지주택공사_분양임대공고문 조회 서비스" (무료, 키: LH_API_KEY)
//   SH: 공식 API가 없어 SH 공고 게시판 첫 페이지를 읽음 (키 불필요)
// 키·알림 설정은 모두 GitHub Secrets. 하나라도 실패하면 그 출처는 직전 결과를 그대로 둔다.
// 테스트: FIXTURE_DIR=test/fixtures node scripts/fetch-notices.mjs --dry
import fs from 'fs'; import path from 'path';
import { dataDir, readJSON, writeJSON, ymd, today, loadComplexes, get } from './lib.mjs';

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
export function parseLH(j) {
  const list = findList(j) || [];
  return list.map(o => {
    const x = Object.fromEntries(Object.entries(o).map(([k, v]) => [k.toLowerCase(), v]));
    return {
      src: 'LH', id: 'LH-' + (x.pan_id || x.pan_nm), title: (x.pan_nm || '').trim(),
      kind: x.ais_tp_cd_nm || x.upp_ais_tp_nm || '', region: x.cnp_cd_nm || '', status: x.pan_ss || '',
      date: ymd(x.pan_nt_st_dt || x.pan_dt), close: ymd(x.clsg_dt), url: x.dtl_url || x.detail_url || LH_LIST,
    };
  }).filter(x => x.title);
}
async function fetchLH() {
  const key = process.env.LH_API_KEY;
  if (FIX) return parseLH(JSON.parse(fs.readFileSync(path.join(FIX, 'lh.json'), 'utf8')));
  if (!key) throw new Error('LH_API_KEY 없음 (건너뜀)');
  const k = key.includes('%') ? key : encodeURIComponent(key);
  const out = [];
  for (const cnp of ['11', '41']) { // 11 서울, 41 경기
    const u = `${LH_API}?serviceKey=${k}&PG_SZ=100&PAGE=1&UPP_AIS_TP_CD=06&CNP_CD=${cnp}`;
    const t = await (await get(u)).text();
    let j; try { j = JSON.parse(t); } catch { throw new Error('LH 응답이 JSON이 아님: ' + t.slice(0, 120).replace(/\s+/g, ' ')); }
    out.push(...parseLH(j));
  }
  return out;
}

// ---------- SH ----------
const strip = s => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
export function parseSH(html) {
  const out = [];
  for (const row of html.split(/<tr[\s>]/i).slice(1)) {
    const seq = (row.match(/seq=(\d{4,})/) || row.match(/(?:fnView|goView|view)\w*\(\s*['"]?(\d{4,})/i) || [])[1];
    if (!seq) continue;
    const a = row.match(/<a[^>]*>([\s\S]*?)<\/a>/i);
    const title = strip(a ? a[1] : row);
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

// ---------- 관련성·단지 연결 ----------
const REL = /행복주택|신혼|장기전세|미리내집|매입임대|통합공공|청년안심|국민임대|공공임대/;
const norm = s => s.replace(/\s|[()·]/g, '');
export function matchComplexes(n, complexes) {
  const t = norm(n.title), hits = [];
  for (const c of complexes) {
    if (c.pan === '✕' || c.pan === '참고') continue;
    const sup = c.sup || '';
    const own = [c.name, ...(c.kw || [])].some(w => w && [].concat(w).every(x => t.includes(norm(x))));
    if (own) { hits.push({ id: c.id, how: 'name' }); continue; }
    if (sup !== n.src) continue;
    const ty = c.type || '';
    // SH 정기 행복주택 공고는 SH 행복주택 단지 전부의 "다음 공고" 후보
    if (n.src === 'SH' && /행복주택/.test(ty) && /행복주택/.test(n.title) && /모집/.test(n.title) && !/결과|경쟁률|당첨|발표|서류/.test(n.title)) hits.push({ id: c.id, how: 'program' });
    else if (/장기전세/.test(ty) && /장기전세|미리내집/.test(n.title) && /모집/.test(n.title)) hits.push({ id: c.id, how: 'program' });
    else if (/매입임대/.test(ty) && /매입임대/.test(n.title) && /모집/.test(n.title)) hits.push({ id: c.id, how: 'program' });
    else if (/통합공공/.test(ty) && /통합공공/.test(n.title) && /모집/.test(n.title)) hits.push({ id: c.id, how: 'program' });
    else if (/공공임대|청년안심/.test(ty) && /청년안심/.test(n.title) && /모집/.test(n.title)) hits.push({ id: c.id, how: 'program' });
  }
  return hits;
}
export const relevant = n => REL.test(n.title) || REL.test(n.kind || '');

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
  const cut = new Date(Date.parse(now) - KEEP_DAYS * 864e5).toISOString().slice(0, 10);
  const items = [...map.values()].filter(x => (x.date || x.seen) >= cut)
    .sort((a, b) => (b.date || b.seen).localeCompare(a.date || a.seen)).slice(0, 300);
  return { items, added };
}

export function alertsFor(prev, added) {
  const baseline = new Set(['LH', 'SH'].filter(s => prev?.sources?.[s]?.n == null));
  return { baseline, alert: added.filter(x => !baseline.has(x.src) && (x.rel || x.match?.length)) };
}

async function notify(list) {
  if (!list.length) return;
  const lines = list.slice(0, 15).map(x => `• [${x.src}] ${x.title}${x.date ? ` (${x.date})` : ''}${x.match?.length ? ` → 관심 단지 ${x.match.length}곳` : ''}\n${x.url}`);
  const text = `🏠 청약맵: 새 공고 ${list.length}건\n\n${lines.join('\n')}${list.length > 15 ? `\n…외 ${list.length - 15}건` : ''}\n\n${process.env.SITE_URL || 'https://whitemogimushroom.github.io/Cheongyak_Map/'}#home`;
  if (DRY) { console.log('--- 알림 (dry) ---\n' + text); return; }
  const tg = process.env.TELEGRAM_BOT_TOKEN, chat = process.env.TELEGRAM_CHAT_ID, topic = process.env.NTFY_TOPIC;
  if (tg && chat) await fetch(`https://api.telegram.org/bot${tg}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }) })
    .then(r => console.log('telegram', r.status)).catch(e => console.warn('telegram 실패', e.message));
  if (topic) await fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, { method: 'POST', headers: { Title: `청약맵 새 공고 ${list.length}건`, Tags: 'house' }, body: text })
    .then(r => console.log('ntfy', r.status)).catch(e => console.warn('ntfy 실패', e.message));
  if (!(tg && chat) && !topic) console.log('알림 설정 없음 (TELEGRAM_BOT_TOKEN+TELEGRAM_CHAT_ID 또는 NTFY_TOPIC)');
}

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
  // 출처를 처음 성공적으로 읽은 회차는 기존 공고가 전부 "새 공고"라 알림은 보내지 않는다
  const { alert, baseline } = alertsFor(prev, added);
  if (baseline.size) console.log('처음 읽는 출처(알림 없이 기록만):', [...baseline].join(', '));
  await notify(alert);
  const out = { updated: now, sources, items };
  if (DRY) { console.log(`items ${items.length}, 새 공고 ${added.length}, 알림 ${alert.length}`); return; }
  writeJSON(OUT, out);
  console.log('저장', OUT, items.length, '건 (새', added.length + ')');
}
if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error(e); process.exit(1); });
