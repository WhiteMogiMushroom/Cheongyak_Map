import { useEffect, useRef, useState } from 'react';
import { COMPLEXES, STATIONS, LINES, BUS } from './data.js';
import { useRoute } from './commute.jsx';
import { routeKey, membersOf } from './route.js';
import { PAN, crit, fmt1 } from './calc.js';
import { Detail } from './pages.jsx';
import { Icon, cx, PanBadge, ComplexCard, ComplexRow, Ico } from './ui.jsx';
import { ls } from './route.js';
import { ICONS } from './icons.js';
import { useIso, IsoPanel } from './iso.jsx';

let leafletP = null;
export function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  return leafletP ||= new Promise((ok, no) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(css);
    const js = document.createElement('script'); js.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    js.onload = () => ok(window.L); js.onerror = e => { leafletP = null; no(e); }; document.head.appendChild(js);
  });
}
export function MapView({ R, selId, setSelId, detailProps, active }) {
  const box = useRef(null), map = useRef(null), mk = useRef(null), rt = useRef(null), dl = useRef(null);
  const { places, cache } = useRoute();
  const [legend, setLegend] = useState(false);
  const [money, setMoney] = useState(true); // 핀 아래 월 주거비
  // 지도 라이브러리(Leaflet)는 지도 탭을 처음 열 때(또는 첫 화면이 뜬 뒤 쉬는 틈에) 받는다
  const [L, setL] = useState(() => window.L);
  useEffect(() => { if (L) return; let off = false; const go = () => loadLeaflet().then(x => !off && setL(() => x)).catch(() => {});
    if (active) go(); else { const t = setTimeout(go, 4000); return () => { off = true; clearTimeout(t); }; }
    return () => { off = true; }; }, [active, L]);
  const iso = useIso(L, map, R, active);

  useEffect(() => {
    if (!L || map.current || !box.current) return;
    try {
    const m = L.map(box.current, { zoomControl: false, attributionControl: true }).setView([37.565, 126.915], 12);
    L.control.zoom({ position: 'topright' }).addTo(m);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m);
    mk.current = L.layerGroup().addTo(m); rt.current = L.layerGroup().addTo(m); dl.current = L.layerGroup().addTo(m);
    m.on('click', () => setSelId(null));
    const zc = () => { box.current?.classList.toggle('zoom-lo', m.getZoom() < 12); box.current?.classList.toggle('zoom-mid', m.getZoom() < 13); }; m.on('zoomend', zc); zc();
    map.current = m;
    } catch (e) { console.error('map init', e); }
  }, [L]);
  // 직장 마커
  useEffect(() => {
    if (!map.current) return;
    dl.current.clearLayers();
    places.forEach((d, i) => membersOf(d).forEach(m => L.marker([m.lat, m.lng], { title: m.name, keyboard: false, icon: L.divIcon({ className: '', html: `<div class="dest">${d.main ? `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" style="color:#fbbf24">${ICONS.star}</svg>` : i + 1}</div>`, iconSize: [26, 26], iconAnchor: [13, 13] }), zIndexOffset: 1000 })
      .bindTooltip(m.name, { permanent: true, direction: 'right', className: 'lbl', offset: [12, 0] }).addTo(dl.current)));
  }, [places, L]);
  useEffect(() => { if (active && map.current) setTimeout(() => map.current.invalidateSize(), 60); }, [active]);

  // 핀
  useEffect(() => {
    if (!map.current) return;
    mk.current.clearLayers();
    COMPLEXES.filter(c => c.lat && c.pan !== '✕').forEach(c => {
      const r = R[c.id], dim = r.hasPrice && !r.feasible;
      L.marker([c.lat, c.lng], { title: `${c.name}${r.rank ? ` · ${r.rank}위` : ''}`, alt: c.name, icon: L.divIcon({ className: '', html: `<div class="pin${dim ? ' dim' : ''}${selId === c.id ? ' sel' : ''}" style="background:${PAN[c.pan].color}"><span>${r.rank ?? ''}</span></div>${money && r.hasPrice ? `<b class="pin-m${dim ? ' dim' : ''}">${fmt1(r.monthly)}만</b>` : ''}`, iconSize: [30, 30], iconAnchor: [15, 30] }), zIndexOffset: selId === c.id ? 900 : 0 })
        .bindTooltip(c.name, { direction: 'top', offset: [0, -28], className: 'lbl' })
        .on('click', e => { L.DomEvent.stopPropagation(e); setSelId(c.id); }).addTo(mk.current);
    });
  }, [R, selId, L, money]);

  // 경로 (상세 시트에서 고른 직장·경로를 이벤트로 받음)
  const [rsel, setRsel] = useState({});
  useEffect(() => {
    if (!map.current) return;
    rt.current.clearLayers();
    const c = COMPLEXES.find(x => x.id === selId);
    if (!c) return;
    const cr = crit(c.size);
    if (cr && c.st && STATIONS[c.st]) L.circle(STATIONS[c.st], { radius: cr.walk * 70, color: '#1f4e78', weight: 1.5, dashArray: '4 5', fillOpacity: .07 }).bindTooltip(`${cr.label} 기준: 역 도보 ${cr.walk}분(약 ${cr.walk * 70}m)`).addTo(rt.current);
    const p = places.find(x => x.id === rsel.pid) || places.find(x => x.main) || places[0];
    const m = p && (membersOf(p).find(x => x.id === rsel.mid) || R[c.id]?.via?.[p.id] || membersOf(p)[0]);
    const opts = m && rsel.cid === c.id ? cache[routeKey(c.id, m)] : null;
    const pts = [[c.lat, c.lng]];
    const fit = () => map.current.fitBounds(L.latLngBounds(pts).pad(0.3), { paddingBottomRight: [0, Math.round(window.innerHeight * 0.45)] });
    const o = opts?.[rsel.opt] || opts?.[0];
    if (o && !rsel.future) {
      o.legs.forEach(l => {
        if (l.t === 'W') L.polyline(l.pts, { color: '#6b7280', weight: 4, dashArray: '1 8', lineCap: 'round' }).addTo(rt.current);
        else {
          L.polyline(l.pts, { color: '#fff', weight: 10, opacity: .9 }).addTo(rt.current);
          L.polyline(l.pts, { color: l.color, weight: l.t === 'S' ? 6 : 5, dashArray: l.t === 'B' ? '12 7' : null }).bindTooltip(`${l.t === 'B' ? l.kind + ' ' : ''}${l.name} ${l.from}→${l.to}`).addTo(rt.current);
          [[l.pts[0], l.from], [l.pts[l.pts.length - 1], l.to]].forEach(([q, n]) => L.circleMarker(q, { radius: 5, color: l.color, fillColor: '#fff', fillOpacity: 1, weight: 3 }).bindTooltip(n, { className: 'lbl' }).addTo(rt.current));
        }
        pts.push(...l.pts);
      });
      return fit();
    }
    const legs = rsel.future && rsel.cid === c.id && m?.id === 'gongdeok' ? c.future : m ? c.routes?.[m.id] : null;
    if (!legs) { if (m) { L.polyline([[c.lat, c.lng], [m.lat, m.lng]], { color: '#94a3b8', weight: 2, dashArray: '4 6' }).bindTooltip('직선 (경로 정보 없음)').addTo(rt.current); pts.push([m.lat, m.lng]); return fit(); } map.current.setView([c.lat, c.lng], 14); return; }
    let cur = [c.lat, c.lng];
    const P = k => STATIONS[k];
    legs.forEach(l => {
      if (l[0] === 'W') { const to = P(l[2]); L.polyline([cur, to], { color: '#6b7280', weight: 4, dashArray: '1 8', lineCap: 'round' }).addTo(rt.current); cur = to; }
      else if (l[0] === 'S') {
        const ln = LINES[l[1]], a = P(l[2]), b = P(l[3]);
        if (cur !== a) L.polyline([cur, a], { color: '#6b7280', weight: 3, dashArray: '1 8', lineCap: 'round' }).addTo(rt.current);
        L.polyline([a, b], { color: '#fff', weight: 10, opacity: .9 }).addTo(rt.current);
        L.polyline([a, b], { color: ln.color, weight: 6, dashArray: ln.planned ? '10 8' : null }).bindTooltip(`${ln.name} ${l[2]}→${l[3]}`).addTo(rt.current);
        [[a, l[2]], [b, l[3]]].forEach(([q, n]) => L.circleMarker(q, { radius: 5, color: ln.color, fillColor: '#fff', fillOpacity: 1, weight: 3 }).bindTooltip(n, { className: 'lbl' }).addTo(rt.current));
        cur = b;
      } else {
        const from = l[3] === '@' ? [c.lat, c.lng] : P(l[3]), to = P(l[4]);
        L.polyline([from, to], { color: BUS[l[1]] || '#3D5BAB', weight: 5, dashArray: '12 7' }).bindTooltip(`${l[1]}버스 · ${l[2]}`).addTo(rt.current); cur = to;
      }
      pts.push(cur);
    });
    fit();
  }, [selId, rsel, places, cache, R, L]);
  useEffect(() => { const f = e => setRsel(e.detail || {}); addEventListener('cy-route', f); return () => removeEventListener('cy-route', f); }, []);

  const sel = COMPLEXES.find(x => x.id === selId);
  const [full, setFull] = useState(false);
  useEffect(() => setFull(false), [selId]);
  // PC: 지도 왼쪽에 순위 목록 (누르면 그 단지로 이동). 접기 상태는 ls ui.mapList
  const [side, setSide0] = useState(() => ls.get('ui', {}).mapList !== false);
  const setSide = v => { setSide0(v); ls.set('ui', { ...ls.get('ui', {}), mapList: v }); setTimeout(() => map.current?.invalidateSize(), 60); };
  const rows = COMPLEXES.filter(c => c.lat && c.pan !== '✕' && c.pan !== '참고').sort((a, b) => (R[a.id].tier - R[b.id].tier) || ((R[a.id].rank ?? 999) - (R[b.id].rank ?? 999)) || R[a.id].score - R[b.id].score);
  const listRef = useRef(null);
  useEffect(() => { if (selId) listRef.current?.querySelector(`[data-id="${selId}"]`)?.scrollIntoView({ block: 'nearest' }); }, [selId]);
  return (
    <div className="-mx-4 -mt-4 flex h-[calc(100dvh-57px-68px)] lg:-mx-8 lg:-mt-6 lg:-mb-12 lg:h-[100dvh]">
      {side && <aside aria-label="지도 단지 목록" className="hidden w-[320px] shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-4"><h2 className="text-[15px] font-bold">단지 {rows.length}곳 <span className="text-[13px] font-normal text-slate-500">순위순</span></h2>
          <button type="button" onClick={() => setSide(false)} className="min-h-[36px] rounded-lg px-2 text-[13px] font-semibold text-slate-600 hover:bg-slate-100">목록 접기</button></div>
        <ul ref={listRef} className="flex-1 divide-y divide-slate-100 overflow-y-auto">{rows.map(c => <li key={c.id} data-id={c.id} className={cx(selId === c.id && 'ring-2 ring-inset ring-brand-500')}>
          <ComplexRow c={c} r={R[c.id]} fav={detailProps(c).fav} onFav={detailProps(c).onFav} onOpen={() => setSelId(c.id)} /></li>)}</ul>
      </aside>}
    <div className="relative min-w-0 flex-1">
      {!side && <button type="button" onClick={() => setSide(true)} className="absolute bottom-4 left-3 z-[500] hidden rounded-xl bg-white/95 px-3 py-2 text-[13px] font-bold shadow ring-1 ring-slate-200 lg:block">목록 보기</button>}
      {!L && <div className="p-6 text-sm text-slate-600">지도를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</div>}
      <div ref={box} className="h-full w-full" />
      <div className="absolute left-3 top-3 z-[500] flex gap-1.5">
        <button onClick={() => { setLegend(v => !v); iso.setOn(false); }} className="rounded-xl bg-white/95 px-3 py-2 text-[13px] font-bold shadow ring-1 ring-slate-200">범례 <Ico n={legend ? 'chevUp' : 'chevDown'} /></button>
        <button onClick={() => setMoney(v => !v)} aria-pressed={money} className={cx('rounded-xl px-3 py-2 text-[13px] font-bold shadow ring-1', money ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white/95 ring-slate-200')}>월 주거비</button>
        <button onClick={() => { iso.setOn(v => !v); setLegend(false); }} aria-pressed={iso.on} className={cx('rounded-xl px-3 py-2 text-[13px] font-bold shadow ring-1', iso.on ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white/95 ring-slate-200')}><Ico n="clock" /> 출퇴근 범위</button>
      </div>
      {iso.on && <IsoPanel iso={iso} />}
      {legend && !iso.on && <div className="absolute left-3 top-12 z-[500] w-52 rounded-2xl bg-white/95 p-3 text-[13px] shadow-lg ring-1 ring-slate-200">
        <div className="mb-1 font-bold">판정</div>
        <div className="flex flex-wrap gap-1">{['◎', '○', '△', '후순위'].map(p => <PanBadge key={p} pan={p} size="sm" />)}</div>
        <div className="flex items-center gap-2 py-0.5 text-slate-600"><span className="size-3 rounded-full bg-slate-300 opacity-50" />흐림 = 패스</div>
        <div className="flex items-center gap-2 py-0.5 text-slate-600"><b className="rounded bg-white px-1 text-[12px] ring-1 ring-slate-300">72만</b>핀 아래 = 월 주거비 (확대할수록 더 많이 보여요)</div>
        <div className="mb-1 mt-2 font-bold">경로</div>
        <div className="flex items-center gap-2 py-0.5"><span className="w-7 border-t-[3px] border-dotted border-slate-500" />도보</div>
        <div className="flex items-center gap-2 py-0.5"><span className="w-7 border-t-[3px] border-dashed" style={{ borderColor: '#3D5BAB' }} />버스 (간선·지선·광역 색)</div>
        <div className="flex items-center gap-2 py-0.5"><span className="w-7 border-t-[5px]" style={{ borderColor: '#996CAC' }} />지하철 (노선 색)</div>
        <div className="flex items-center gap-2 py-0.5"><span className="w-7 border-t-[4px] border-dashed border-slate-400" />개통 예정 노선</div>
        <div className="mt-2 text-slate-600">점선 원 = 평형별 역 도보 기준</div>
      </div>}
      {sel && !full && <div className="map-panel anim-up absolute inset-x-3 bottom-3 z-[600] lg:inset-x-auto lg:right-4 lg:bottom-auto lg:top-4 lg:w-[400px]">
        <div className="relative">
          <ComplexCard c={sel} r={R[sel.id]} fav={detailProps(sel).fav} onFav={detailProps(sel).onFav} onOpen={() => setFull(true)} />
          <button onClick={() => setSelId(null)} className="absolute -top-2 -right-1 rounded-full bg-slate-800 p-1 text-white shadow" aria-label="닫기"><Icon.close className="size-4" /></button>
          <button onClick={() => setFull(true)} className="mt-1.5 w-full rounded-xl bg-brand-600 py-2.5 text-[14px] font-bold text-white shadow-lg">자세히 보기 · 경로</button>
        </div>
      </div>}
      {sel && full && <div className="map-panel anim-up absolute inset-x-0 bottom-0 z-[600] max-h-[70%] overflow-y-auto rounded-t-3xl lg:inset-x-auto lg:right-4 lg:top-4 lg:bottom-4 lg:max-h-none lg:w-[460px] lg:rounded-3xl bg-white px-4 pb-6 pt-2 shadow-[0_-8px_24px_rgba(15,23,42,.15)]">
        <div className="sticky top-0 z-10 -mx-4 flex justify-between bg-white px-4 pb-1 pt-1"><button onClick={() => setFull(false)} className="rounded-full bg-slate-100 px-2.5 py-1 text-[14px] font-bold text-slate-600"><Ico n="chevDown" /> 접기</button><div className="mx-auto h-1.5 w-10 rounded-full bg-slate-200" /><button onClick={() => setSelId(null)} className="rounded-full bg-slate-100 p-1 text-slate-600" aria-label="닫기"><Icon.close className="size-4" /></button></div>
        <Detail key={sel.id} c={sel} r={R[sel.id]} inMap {...detailProps(sel)} />
      </div>}
    </div>
    </div>
  );
}
