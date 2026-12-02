// 직장 검색(Nominatim) + 대중교통 경로(ODsay). 키·직장 위치는 이 기기 localStorage에만 저장.
import { LINES, BUS, STATIONS } from './data.js';

export const ls = {
  get(k, d) { try { const v = localStorage.getItem('cy_' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('cy_' + k, JSON.stringify(v)); } catch { } },
};

// 기본 목적지: 역 묶음. 묶음 안에서 단지마다 가장 빨리 가는 역을 쓴다.
const st = (id, name, k) => ({ id, name, lat: STATIONS[k][0], lng: STATIONS[k][1] });
export const DEFAULT_PLACES = [
  { id: 'g_gm', name: '공덕·마포', main: true, builtin: true, members: [st('gongdeok', '공덕역', '공덕'), st('mapo', '마포역', '마포')] },
  { id: 'g_ymsd', name: '영등포·문래·신도림', builtin: true, members: [st('yeongdeungpo', '영등포역', '영등포'), st('mullae', '문래역', '문래'), st('sindorim', '신도림역', '신도림')] },
].map(p => ({ ...p, lat: p.members[0].lat, lng: p.members[0].lng }));
export const membersOf = p => p.members || [p];

// 장소 검색 (OpenStreetMap Nominatim, 키 불필요)
export async function geocode(q) {
  const u = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=kr&limit=6&accept-language=ko&q=${encodeURIComponent(q)}`;
  const r = await fetch(u, { headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error('검색 실패 (' + r.status + ')');
  const j = await r.json();
  return j.map(x => ({ name: x.name || x.display_name.split(',')[0], addr: x.display_name.split(',').slice(0, 4).join(','), lat: +x.lat, lng: +x.lon }));
}

const km = (a, b) => { const R = 6371, t = Math.PI / 180, dLa = (b[0] - a[0]) * t, dLo = (b[1] - a[1]) * t; const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * t) * Math.cos(b[0] * t) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
// 키가 없을 때: 직선거리 × 1.35 ÷ 평균 25km/h + 역·대기 12분 (추정)
export const estimateMin = (from, to) => Math.round(km(from, to) * 1.35 / 25 * 60 + 12);

const subwayColor = name => {
  const n = String(name || '');
  const hit = Object.values(LINES).find(l => !l.planned && n.includes(l.name.replace('선', '')));
  if (hit) return hit.color;
  if (n.includes('경의')) return LINES.K.color;
  if (n.includes('공항')) return '#0090D2'; if (n.includes('신분당')) return '#D4003B'; if (n.includes('수인') || n.includes('분당')) return '#F5A200';
  if (n.includes('8호선')) return '#E6186C'; if (n.includes('GTX')) return '#9A6292'; if (n.includes('서해')) return '#8FC31F'; if (n.includes('신림')) return '#6789CA';
  return '#64748b';
};
// ODsay 버스 type: 1 일반, 2 좌석, 3 마을, 4 직행좌석, 5 공항, 6 간선급행, 10 외곽, 11 간선, 12 지선, 13 순환, 14 광역, 15 급행
const busKind = t => ({ 11: '간선', 12: '지선', 13: '지선', 3: '마을', 14: '광역', 4: '광역', 15: '광역', 6: '간선' })[t] || '간선';

// ODsay 경로 1개 → 화면용 구조
function parsePath(p, from, to) {
  const legs = []; let cur = from;
  const subs = p.subPath || [];
  subs.forEach((s, i) => {
    if (s.trafficType === 3) {
      const next = subs[i + 1], nxt = next && next.startY ? [+next.startY, +next.startX] : to;
      if (s.sectionTime > 0 || i === 0 || i === subs.length - 1) legs.push({ t: 'W', min: s.sectionTime || 0, m: s.distance || 0, to: next ? next.startName : '도착', pts: [cur, nxt] });
      cur = nxt;
    } else {
      const lane = (s.lane || [])[0] || {};
      const stops = (s.passStopList?.stations || []).map(x => [+x.y, +x.x]);
      const pts = stops.length ? stops : [[+s.startY, +s.startX], [+s.endY, +s.endX]];
      if (s.trafficType === 1) legs.push({ t: 'S', min: s.sectionTime, name: lane.name || '지하철', color: subwayColor(lane.name), from: s.startName, to: s.endName, n: s.stationCount, pts });
      else { const k = busKind(lane.type); legs.push({ t: 'B', min: s.sectionTime, name: (s.lane || []).map(l => l.busNo).filter(Boolean).slice(0, 3).join('·') || '버스', kind: k, color: BUS[k], from: s.startName, to: s.endName, n: s.stationCount, pts }); }
      cur = pts[pts.length - 1];
    }
  });
  const info = p.info || {};
  const rides = legs.filter(l => l.t !== 'W').length;
  return {
    time: info.totalTime, transfers: Math.max(0, rides - 1), walkM: info.totalWalk || 0, fare: info.payment, legs,
    sig: legs.filter(l => l.t !== 'W').map(l => l.name).join('>'), type: p.pathType,
  };
}

// 최단 = 총 시간 최소 / 최적 = 시간 + 환승 1회당 7분 + 도보 100m당 1분 / 대안 = 앞의 둘과 노선 구성이 다른 것 중 가장 빠른 것
export function pick3(opts) {
  if (!opts.length) return [];
  const byTime = [...opts].sort((a, b) => a.time - b.time);
  const cost = o => o.time + o.transfers * 7 + o.walkM / 100;
  const shortest = byTime[0], best = [...opts].sort((a, b) => cost(a) - cost(b))[0];
  const used = new Set([shortest.sig, best.sig]);
  const alt = byTime.find(o => !used.has(o.sig)) || byTime.find(o => o !== shortest && o !== best);
  const out = [];
  if (best === shortest) out.push({ ...best, label: '최단·최적' }); else out.push({ ...shortest, label: '최단' }, { ...best, label: '최적' });
  if (alt) out.push({ ...alt, label: '대안' });
  return out;
}

export async function odsayRoutes(key, from, to) {
  const base = 'https://api.odsay.com/v1/api/searchPubTransPathT';
  const u = `${base}?SX=${from[1]}&SY=${from[0]}&EX=${to[1]}&EY=${to[0]}&OPT=0&SearchPathType=0&apiKey=${encodeURIComponent(key)}`;
  const r = await fetch(u);
  const j = await r.json();
  if (j.error) { const e = Array.isArray(j.error) ? j.error[0] : j.error; throw new Error(e.message || e.msg || 'ODsay 오류'); }
  const paths = j.result?.path || [];
  return pick3(paths.map(p => parsePath(p, from, to)).filter(o => o.time > 0));
}

export const routeKey = (cid, p) => `${cid}|${p.lat.toFixed(4)},${p.lng.toFixed(4)}`;
export { parsePath };
