// 단지 좌표 다시 찾기 (위치를 가정·근사한 단지만, --all 이면 전부)
//   VWORLD_KEY 가 있으면 브이월드 검색 API(무료), 없으면 OpenStreetMap Nominatim(키 불필요, 1초 1건)
//   기본은 결과만 보여주고, --write 를 붙이면 src/data.js 의 lat/lng 를 바꾼다 (지금 위치에서 3km 이내일 때만).
// 사용: node scripts/geocode.mjs [--all] [--write] [단지id ...]
import fs from 'fs'; import path from 'path';
import { root, loadComplexes, get } from './lib.mjs';

const args = process.argv.slice(2), ALL = args.includes('--all'), WRITE = args.includes('--write');
const ids = args.filter(a => !a.startsWith('--'));
const km = (a, b) => { const R = 6371, t = Math.PI / 180, dLa = (b[0] - a[0]) * t, dLo = (b[1] - a[1]) * t; const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * t) * Math.cos(b[0] * t) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };

async function vworld(q) {
  const u = `https://api.vworld.kr/req/search?service=search&request=search&version=2.0&crs=EPSG:4326&size=5&page=1&type=place&format=json&query=${encodeURIComponent(q)}&key=${process.env.VWORLD_KEY}`;
  const j = await (await get(u)).json();
  return (j.response?.result?.items || []).map(x => ({ name: x.title, addr: x.address?.road || x.address?.parcel || '', lat: +x.point.y, lng: +x.point.x }));
}
async function nominatim(q) {
  await new Promise(r => setTimeout(r, 1100));
  const u = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=kr&limit=5&accept-language=ko&q=${encodeURIComponent(q)}`;
  const j = await (await get(u, { headers: { 'User-Agent': 'cheongyak-map-geocode/1.0' } })).json();
  return j.map(x => ({ name: x.name || x.display_name.split(',')[0], addr: x.display_name.split(',').slice(0, 4).join(','), lat: +x.lat, lng: +x.lon }));
}
export const needsFix = c => !!(c.assumed?.loc || /근사|가정|인근|미정/.test(c.sub || ''));

async function main() {
  const all = await loadComplexes();
  const list = all.filter(c => c.lat && (ids.length ? ids.includes(c.id) : ALL || needsFix(c)));
  const find = process.env.VWORLD_KEY ? vworld : nominatim;
  console.log(`${list.length}곳 · ${process.env.VWORLD_KEY ? '브이월드' : 'Nominatim'}`);
  let src = fs.readFileSync(path.join(root, 'src/data.js'), 'utf8'), changed = 0;
  for (const c of list) {
    const area = c.area.replace(/\(.*\)/, '').trim();
    let hits = [];
    for (const q of [`${c.name} 아파트`, `${area} ${c.name}`, c.name]) {
      try { hits = await find(q); } catch (e) { console.warn(c.id, e.message); }
      if (hits.length) break;
    }
    const best = hits.map(h => ({ ...h, d: km([c.lat, c.lng], [h.lat, h.lng]) })).sort((a, b) => a.d - b.d)[0];
    if (!best) { console.log(`✕ ${c.id} ${c.name}: 결과 없음`); continue; }
    console.log(`${best.d < 3 ? '○' : '?'} ${c.id} ${c.name} → ${best.name} (${best.addr}) ${best.lat.toFixed(4)}, ${best.lng.toFixed(4)} · 지금 위치와 ${(best.d * 1000).toFixed(0)}m`);
    if (WRITE && best.d < 3) {
      const i = src.indexOf(`id: '${c.id}'`), re = /lat: [\d.]+, lng: [\d.]+/g; re.lastIndex = i;
      const m = re.exec(src);
      if (i >= 0 && m) { src = src.slice(0, m.index) + `lat: ${best.lat.toFixed(4)}, lng: ${best.lng.toFixed(4)}` + src.slice(m.index + m[0].length); changed++; }
    }
  }
  if (WRITE && changed) { fs.writeFileSync(path.join(root, 'src/data.js'), src); console.log(`src/data.js 좌표 ${changed}곳 수정. assumed.loc 표시는 직접 확인 후 지우세요.`); }
}
if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error(e); process.exit(1); });
