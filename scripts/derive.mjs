// notices.json 으로 만드는 파생 데이터 (update-data 워크플로에서 fetch-notices 다음에 실행)
//   data/candidates.json : 관심 목록에 없는 서울·고양 단지 공고 → "새 후보 제안" (좌표는 OpenStreetMap에서 찾음)
//   data/calendar.ics    : 관련 공고의 공고일·접수·발표·계약·마감 → 휴대폰 캘린더에서 구독
// 테스트: FIXTURE_DIR 있으면 좌표 검색 없이 만든다
import path from 'path'; import fs from 'fs';
import { dataDir, readJSON, writeJSON, today, loadComplexes, get } from './lib.mjs';

const FIX = process.env.FIXTURE_DIR, DRY = process.argv.includes('--dry');
const norm = s => (s || '').replace(/\s|[()·]/g, '');

// ---------- 후보 이름 뽑기 ----------
const KIND = /행복주택|국민임대|통합공공임대|영구임대|장기전세|신혼희망타운/;
export function namesFromTitle(t) {
  const s = t.replace(/\[[^\]]*\]/g, ' ').replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  const m = s.match(KIND);
  if (!m) return [];
  const head = s.slice(0, m.index).replace(/\d{4}년|\d+차|입주자|예비|추가|모집|공고/g, ' ').trim();
  if (!head) return [];
  const parts = head.split(/[,·、]/).map(x => x.trim().replace(/^LH\s*/, '').trim()).filter(x => x.length >= 2);
  if (!parts.length) return [];                                // 이름 조각이 없는 제목 (예: "LH 행복주택…")
  const region = (parts[0].match(/^(서울|고양|경기)/) || [])[1];
  return parts.map(p => ({ name: p, region: region || null, kind: m[0] }));
}
export function candidateSeeds(items, complexes) {
  const known = complexes.flatMap(c => [c.name, ...(c.kw || []).flat()]).map(norm).filter(Boolean);
  const seeds = new Map();
  for (const x of items) {
    if (!x.rel || x.match?.some(m => m.how === 'name')) continue;
    if (/매입임대|전세임대/.test(x.title)) continue;           // 정해진 단지가 없는 유형
    const fromSupply = [...new Set((x.supply || []).map(u => u.name).filter(Boolean))].map(n => ({ name: n, region: null, kind: x.kind || '' }));
    const fromSites = (x.detail?.sites || []).map(s => ({ name: s.name, addr: s.addr, region: null, kind: x.kind || '' }));
    const list = fromSites.length ? fromSites : fromSupply.length ? fromSupply : namesFromTitle(x.title);
    for (const c of list) {
      const key = norm(c.name);
      if (!key || known.some(k => k.includes(key) || key.includes(k))) continue;
      if (!seeds.has(key)) seeds.set(key, { key, name: c.name, addr: c.addr || null, region: c.region, kind: c.kind || x.kind, notice: { id: x.id, src: x.src, title: x.title, url: x.url, date: x.date, close: x.close } });
    }
  }
  return [...seeds.values()];
}

// ---------- 좌표 (Nominatim, 1초 1건) ----------
const inArea = (la, lo) => la > 37.35 && la < 37.8 && lo > 126.7 && lo < 127.25;
async function geocode(c) {
  const base = c.name.replace(/^(서울|고양|경기)\s*/, '');
  const area = c.region === '고양' ? '고양시' : '서울';
  const qs = [c.addr, `${base} ${c.kind || '행복주택'}`, `${area} ${base}`, `${area} ${base}동`].filter(Boolean);
  for (const q of qs) {
    await new Promise(r => setTimeout(r, 1100));
    try {
      const u = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=kr&limit=3&accept-language=ko&q=${encodeURIComponent(q)}`;
      const j = await (await get(u, { headers: { 'User-Agent': 'cheongyak-map/1.0 (github actions)' } }, 2)).json();
      const hit = j.find(h => inArea(+h.lat, +h.lon));
      if (hit) return { lat: +(+hit.lat).toFixed(4), lng: +(+hit.lon).toFixed(4), q, addr: hit.display_name.split(',').slice(0, 4).join(',') };
    } catch (e) { console.warn('좌표 실패', q, e.message); }
  }
  return null;
}

// ---------- 캘린더 ----------
const esc = s => String(s).replace(/\\/g, '\\\\').replace(/[,;]/g, m => '\\' + m).replace(/\n/g, '\\n');
const d8 = s => s.replace(/-/g, '');
const next = s => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
const fold = l => { const out = []; let s = l; while (Buffer.byteLength(s) > 74) { let i = 74; while (Buffer.byteLength(s.slice(0, i)) > 74) i--; out.push(s.slice(0, i)); s = ' ' + s.slice(i); } out.push(s); return out.join('\r\n'); };
// 알림: 종일 일정의 시작(그날 0시) 기준. 3일 전·전날·당일 모두 아침 9시
export const ALARM = { D14: '2주 전', D3: '3일 전', D1: '하루 전', D0: '오늘' };
const TRIG = { D14: '-P13DT15H', D3: '-P2DT15H', D1: '-PT15H', D0: 'PT9H' };
const valarm = (a, text) => ['BEGIN:VALARM', `TRIGGER:${TRIG[a]}`, 'ACTION:DISPLAY', `DESCRIPTION:${esc(text)}`, 'END:VALARM'];
export function buildICS(items, now = today()) {
  const stamp = now.replace(/-/g, '') + 'T000000Z';
  const ev = [];
  const add = (x, k, start, end, label, alarms = []) => {
    if (!start) return;
    ev.push(['BEGIN:VEVENT', `UID:${x.id}-${k}@cheongyak-map`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${d8(start)}`, `DTEND;VALUE=DATE:${d8(next(end || start))}`,
      `SUMMARY:${esc(`[${label}] ${x.title}`)}`, `URL:${x.url}`, `DESCRIPTION:${esc(`${x.src} 공고 · ${x.url}`)}`,
      ...alarms.flatMap(a => valarm(a, `${label} ${ALARM[a]} · ${x.title}`)), 'END:VEVENT']);
  };
  for (const x of items) {
    if (!(x.rel || x.match?.some(m => m.how === 'name'))) continue;
    add(x, 'notice', x.date, null, '공고', ['D0']);
    const d = x.detail;
    if (d?.apply) {
      add(x, 'apply', d.apply[0], d.apply[1], '접수', ['D3', 'D0']);
      // 여러 날 접수면 마지막 날도 따로 알려준다
      if (d.apply[1] && d.apply[1] !== d.apply[0]) add(x, 'applyend', d.apply[1], null, '접수 마지막 날', ['D0']);
    }
    // 서류: SH 공고는 서류심사 대상자 발표 → 등기우편 제출 기간
    if (d?.docsAnnounce) add(x, 'docsann', d.docsAnnounce, null, '서류 대상자 발표', ['D0']);
    if (d?.docs) { add(x, 'docs', d.docs[0], d.docs[1], '서류 제출', ['D3', 'D0']); if (d.docs[1] && d.docs[1] !== d.docs[0]) add(x, 'docsend', d.docs[1], null, '서류 제출 마지막 날', ['D0']); }
    if (d?.win) add(x, 'win', d.win, null, '발표', ['D0']);
    if (d?.winner && !d.win) add(x, 'win', d.winner, null, '당첨 발표', ['D0']);
    if (d?.contract) add(x, 'contract', d.contract, null, '계약', ['D1', 'D0']);
    if (x.close && x.src !== 'SH') add(x, 'close', x.close, null, '마감', ['D3', 'D0']);
  }
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//cheongyak-map//KO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:청약맵 공고', 'X-WR-TIMEZONE:Asia/Seoul', 'REFRESH-INTERVAL;VALUE=DURATION:PT12H',
    ...ev.flat(), 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}

// 후보 단지 예상 일정 (청약·계약·입주). 공고가 붙은 단지는 실제 날짜, 나머지는 예년 일정 기준 추정
export function buildScheduleICS(complexes, now = today()) {
  const stamp = now.replace(/-/g, '') + 'T000000Z';
  const from = new Date(Date.parse(now) - 30 * 864e5).toISOString().slice(0, 10);
  const ev = [], rows = [];
  const KINDS = [['apply', '청약', ['D14', 'D3', 'D0']], ['docsAnn', '서류 대상자 발표', ['D0']], ['docs', '서류 제출', ['D3', 'D0']], ['winner', '당첨 발표', ['D0']], ['contract', '계약', ['D3', 'D0']], ['movein', '입주', ['D14']]];
  for (const c of complexes) {
    if (c.pan === '✕' || c.pan === '참고') continue;
    for (const [k, t, alarms] of KINDS) {
      const d = k === 'docs' ? c.docsDue?.[0] : c[k]; if (!d || d < from) continue;
      // SH 정기공고 본문으로 접수·발표일만 확정된 단지는 계약·입주가 여전히 추정
      const est = c.liveFrom || ((c.schedFrom || c.fixed) && ['apply', 'winner', 'docsAnn', 'docs'].includes(k)) || (c.fixed && c.sched === 'SH3' && k !== 'movein') ? '' : ' (추정)';
      rows.push({ c, k, t, alarms, d, est });
    }
    // 접수가 끝나 다음 회차로 넘어간 단지: 지난 회차의 서류·발표·계약 일정 (신청한 사람용)
    const pr = c.pastRound;
    if (pr) for (const [k, t, alarms] of KINDS.filter(([k]) => k !== 'apply' && k !== 'movein')) {
      const d = k === 'docs' ? pr.docsDue?.[0] : pr[k]; if (!d || d < now) continue;
      rows.push({ c: { ...c, docsDue: pr.docsDue, next: pr.next, id: c.id + '-prev' }, k, t: `${t} · ${String(pr.next || '').split(' (')[0]}`, alarms, d, est: (pr.fixed && !(pr.sched !== 'SH3' && k === 'contract')) || (pr.schedFrom && k !== 'contract') ? '' : ' (추정)', past: true });
    }
  }
  // 같은 날 같은 일정(예: 정기공고 한 회차에 30곳)이면 알림은 첫 단지에만 한 번 "○○ 외 N곳"으로
  const group = new Map();
  for (const r of rows) { const g = `${r.k}|${r.d}`; group.set(g, [...(group.get(g) || []), r]); }
  for (const r of rows) {
    const { c, k, t, d, est } = r, same = group.get(`${k}|${d}`), lead = same[0] === r;
    const who = same.length > 1 ? `${c.name} 외 ${same.length - 1}곳` : c.name;
    ev.push(['BEGIN:VEVENT', `UID:${c.id}-${k}@cheongyak-map-plan`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${d8(d)}`, `DTEND;VALUE=DATE:${d8(next(k === 'docs' ? c.docsDue[1] || d : d))}`,
      `SUMMARY:${esc(`[${t}${est}] ${c.name}`)}`, `DESCRIPTION:${esc(`${c.type || ''} · ${c.next || ''}${est ? ' · 예년 일정 기준 추정이라 실제 공고일을 확인하세요' : ''}`)}`,
      ...(lead ? r.alarms.flatMap(a => valarm(a, `${who} ${t}${est} ${ALARM[a]}`)) : []), 'END:VEVENT']);
  }
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//cheongyak-map//KO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:청약맵 후보 단지 일정', 'X-WR-TIMEZONE:Asia/Seoul', 'REFRESH-INTERVAL;VALUE=DURATION:PT12H',
    ...ev.flat(), 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}

async function main() {
  const n = readJSON(path.join(dataDir, 'notices.json'), { items: [] });
  const complexes = await loadComplexes();
  const now = today();
  // 후보: 예전에 찾은 좌표는 재사용, 공고가 목록에서 빠지면 후보도 뺌
  const prev = new Map((readJSON(path.join(dataDir, 'candidates.json'), { items: [] }).items || []).map(c => [c.key, c]));
  const items = [];
  for (const s of candidateSeeds(n.items || [], complexes)) {
    const p = prev.get(s.key);
    let geo = p?.lat != null ? { lat: p.lat, lng: p.lng, q: p.q, addr: p.geoAddr } : null;
    const retry = !p?.triedAt || (Date.parse(now) - Date.parse(p.triedAt)) / 864e5 >= 7;   // 못 찾았으면 1주일 뒤 다시
    let triedAt = p?.triedAt || null;
    if (!geo && retry && !FIX) { geo = await geocode(s); triedAt = now; }
    items.push({ ...s, first: p?.first || now, triedAt, lat: geo?.lat ?? null, lng: geo?.lng ?? null, q: geo?.q ?? null, geoAddr: geo?.addr ?? null });
    console.log(`후보 ${s.name}: ${geo ? `${geo.lat}, ${geo.lng}` : '좌표 없음'}`);
  }
  const cand = { updated: now, items };
  const ics = buildICS(n.items || [], now);
  const { rollAll } = await import('../src/data.js'); rollAll(now, complexes);
  const { applyLive, applySHSched } = await import('../src/overlay.js'); applyLive(n, complexes); applySHSched(n, complexes);
  const plan = buildScheduleICS(complexes, now);
  if (DRY) { console.log(JSON.stringify(cand, null, 1).slice(0, 1500)); console.log(ics.slice(0, 600)); return; }
  writeJSON(path.join(dataDir, 'candidates.json'), cand);
  fs.writeFileSync(path.join(dataDir, 'calendar.ics'), ics);
  fs.writeFileSync(path.join(dataDir, 'schedule.ics'), plan);
  console.log('후보', items.length, '곳 · 캘린더 일정', (ics.match(/BEGIN:VEVENT/g) || []).length, '개');
}
if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error(e); process.exit(1); });
