import { useEffect, useRef, useState } from 'react';
import { COMPLEXES, DESTS, STATIONS, LINES, BUS } from './data.js';
import { PAN, crit } from './calc.js';
import { Detail } from './pages.jsx';
import { Icon, cx } from './ui.jsx';

export function MapView({ R, selId, setSelId, detailProps, active }) {
  const box = useRef(null), map = useRef(null), mk = useRef(null), rt = useRef(null);
  const [dest] = useState('gongdeok');
  const [legend, setLegend] = useState(false);
  const L = window.L;

  useEffect(() => {
    if (!L || map.current || !box.current) return;
    try {
    const m = L.map(box.current, { zoomControl: false, attributionControl: true }).setView([37.565, 126.915], 12);
    L.control.zoom({ position: 'topright' }).addTo(m);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', { maxZoom: 19, attribution: '© OpenStreetMap © CARTO' }).addTo(m);
    mk.current = L.layerGroup().addTo(m); rt.current = L.layerGroup().addTo(m);
    DESTS.forEach(d => L.marker(STATIONS[d.st], { icon: L.divIcon({ className: '', html: `<div class="dest">${d.name[0]}</div>`, iconSize: [26, 26], iconAnchor: [13, 13] }), zIndexOffset: 1000 })
      .bindTooltip(d.name, { permanent: true, direction: 'right', className: 'lbl', offset: [12, 0] }).addTo(m));
    m.on('click', () => setSelId(null));
    map.current = m;
    } catch (e) { console.error('map init', e); }
  }, [L]);
  useEffect(() => { if (active && map.current) setTimeout(() => map.current.invalidateSize(), 60); }, [active]);

  // 핀
  useEffect(() => {
    if (!map.current) return;
    mk.current.clearLayers();
    COMPLEXES.filter(c => c.lat && c.pan !== '✕').forEach(c => {
      const r = R[c.id], dim = r.hasPrice && !r.feasible;
      L.marker([c.lat, c.lng], { icon: L.divIcon({ className: '', html: `<div class="pin${dim ? ' dim' : ''}${selId === c.id ? ' sel' : ''}" style="background:${PAN[c.pan].color}"><span>${r.rank ?? ''}</span></div>`, iconSize: [30, 30], iconAnchor: [15, 30] }), zIndexOffset: selId === c.id ? 900 : 0 })
        .bindTooltip(c.name, { direction: 'top', offset: [0, -28], className: 'lbl' })
        .on('click', e => { L.DomEvent.stopPropagation(e); setSelId(c.id); }).addTo(mk.current);
    });
  }, [R, selId, L]);

  // 경로 (상세 시트에서 고른 목적지를 이벤트로 받음)
  const [routeKey, setRouteKey] = useState('gongdeok');
  useEffect(() => {
    if (!map.current) return;
    rt.current.clearLayers();
    const c = COMPLEXES.find(x => x.id === selId);
    if (!c) return;
    const legs = routeKey === 'future' ? c.future : c.routes?.[routeKey];
    const cr = crit(c.size);
    if (cr && c.st && STATIONS[c.st]) L.circle(STATIONS[c.st], { radius: cr.walk * 70, color: '#1f4e78', weight: 1.5, dashArray: '4 5', fillOpacity: .07 }).bindTooltip(`${cr.label} 기준: 역 도보 ${cr.walk}분(약 ${cr.walk * 70}m)`).addTo(rt.current);
    if (!legs) { map.current.setView([c.lat, c.lng], 14); return; }
    let cur = [c.lat, c.lng]; const pts = [cur];
    const P = k => STATIONS[k];
    legs.forEach(l => {
      if (l[0] === 'W') { const to = P(l[2]); L.polyline([cur, to], { color: '#6b7280', weight: 4, dashArray: '1 8', lineCap: 'round' }).addTo(rt.current); cur = to; }
      else if (l[0] === 'S') {
        const ln = LINES[l[1]], a = P(l[2]), b = P(l[3]);
        if (cur !== a) L.polyline([cur, a], { color: '#6b7280', weight: 3, dashArray: '1 8', lineCap: 'round' }).addTo(rt.current);
        L.polyline([a, b], { color: '#fff', weight: 10, opacity: .9 }).addTo(rt.current);
        L.polyline([a, b], { color: ln.color, weight: 6, dashArray: ln.planned ? '10 8' : null }).bindTooltip(`${ln.name} ${l[2]}→${l[3]}`).addTo(rt.current);
        [[a, l[2]], [b, l[3]]].forEach(([p, n]) => L.circleMarker(p, { radius: 5, color: ln.color, fillColor: '#fff', fillOpacity: 1, weight: 3 }).bindTooltip(n, { className: 'lbl' }).addTo(rt.current));
        cur = b;
      } else {
        const from = l[3] === '@' ? [c.lat, c.lng] : P(l[3]), to = P(l[4]);
        L.polyline([from, to], { color: BUS[l[1]] || '#3D5BAB', weight: 5, dashArray: '12 7' }).bindTooltip(`${l[1]}버스 · ${l[2]}`).addTo(rt.current); cur = to;
      }
      pts.push(cur);
    });
    map.current.fitBounds(L.latLngBounds(pts).pad(0.3), { paddingBottomRight: [0, Math.round(window.innerHeight * 0.45)] });
  }, [selId, routeKey, L]);
  useEffect(() => { const f = e => setRouteKey(e.detail); addEventListener('cy-route', f); return () => removeEventListener('cy-route', f); }, []);
  useEffect(() => { setRouteKey('gongdeok'); }, [selId]);

  const sel = COMPLEXES.find(x => x.id === selId);
  return (
    <div className="relative -mx-4 -mt-4 h-[calc(100dvh-57px-68px)]">
      {!L && <div className="p-6 text-sm text-slate-500">지도를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</div>}
      <div ref={box} className="h-full w-full" />
      <button onClick={() => setLegend(v => !v)} className="absolute left-3 top-3 z-[500] rounded-xl bg-white/95 px-3 py-2 text-[12px] font-bold shadow ring-1 ring-slate-200">범례 {legend ? '▲' : '▼'}</button>
      {legend && <div className="absolute left-3 top-12 z-[500] w-52 rounded-2xl bg-white/95 p-3 text-[12px] shadow-lg ring-1 ring-slate-200">
        <div className="mb-1 font-bold">판정</div>
        {['◎', '○', '△', '후순위'].map(p => <div key={p} className="flex items-center gap-2 py-0.5"><span className="size-3 rounded-full" style={{ background: PAN[p].color }} />{p} {PAN[p].label}</div>)}
        <div className="flex items-center gap-2 py-0.5 text-slate-500"><span className="size-3 rounded-full bg-slate-300 opacity-50" />흐림 = 패스</div>
        <div className="mb-1 mt-2 font-bold">경로</div>
        <div className="flex items-center gap-2 py-0.5"><span className="w-7 border-t-[3px] border-dotted border-slate-500" />도보</div>
        <div className="flex items-center gap-2 py-0.5"><span className="w-7 border-t-[3px] border-dashed" style={{ borderColor: '#3D5BAB' }} />버스 (간선·지선·광역 색)</div>
        <div className="flex items-center gap-2 py-0.5"><span className="w-7 border-t-[5px]" style={{ borderColor: '#996CAC' }} />지하철 (노선 색)</div>
        <div className="flex items-center gap-2 py-0.5"><span className="w-7 border-t-[4px] border-dashed border-slate-400" />개통 예정 노선</div>
        <div className="mt-2 text-slate-500">점선 원 = 평형별 역 도보 기준</div>
      </div>}
      {sel && <div className="anim-up absolute inset-x-0 bottom-0 z-[600] max-h-[58%] overflow-y-auto rounded-t-3xl bg-white px-4 pb-6 pt-2 shadow-[0_-8px_24px_rgba(15,23,42,.15)]">
        <div className="sticky top-0 -mx-4 flex justify-between bg-white px-4 pb-1 pt-1"><div className="mx-auto h-1.5 w-10 rounded-full bg-slate-200" /><button onClick={() => setSelId(null)} className="absolute right-3 top-0 rounded-full bg-slate-100 p-1 text-slate-500" aria-label="닫기"><Icon.close className="size-4" /></button></div>
        <Detail key={sel.id} c={sel} r={R[sel.id]} inMap {...detailProps(sel)} />
      </div>}
    </div>
  );
}
