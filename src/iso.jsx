// 지도: 출퇴근 범위. ★ 기준 직장에서 격자 지점까지 ODsay 실제 대중교통 시간을 재서 30·45·60분 색으로 칠한다.
// 결과는 이 기기에 저장 (localStorage 'cy_iso', 직장 좌표별). 키가 없으면 단지별 시간만 원으로 보여준다.
import { useEffect, useRef, useState } from 'react';
import { COMPLEXES } from './data.js';
import { odsayRoutes, membersOf, ls } from './route.js';
import { useRoute } from './commute.jsx';
import { cx } from './ui.jsx';

export const BANDS = [[30, '#16a34a', '30분'], [45, '#84cc16', '45분'], [60, '#f59e0b', '60분'], [999, '#ef4444', '60분+']];
export const bandOf = m => BANDS.find(b => m <= b[0]);
// 단지들이 있는 범위를 덮는 격자 (약 2.5km 간격)
export function gridPoints(dLat = 0.0225, dLng = 0.028) {
  const ll = COMPLEXES.filter(c => c.lat).map(c => [c.lat, c.lng]);
  const la = ll.map(x => x[0]), ln = ll.map(x => x[1]);
  const [a0, a1, b0, b1] = [Math.min(...la) - 0.02, Math.max(...la) + 0.02, Math.min(...ln) - 0.03, Math.max(...ln) + 0.03];
  const pts = [];
  for (let a = a0; a <= a1; a += dLat) for (let b = b0; b <= b1; b += dLng) pts.push([+a.toFixed(4), +b.toFixed(4)]);
  return { pts, dLat, dLng };
}
const keyOf = p => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`;

export function useIso(L, map, R, active) {
  const { places, key } = useRoute();
  const main = places.find(p => p.main) || places[0];
  const dest = main && membersOf(main)[0];
  const [on, setOn] = useState(false);
  const [res, setRes] = useState({});
  const [run, setRun] = useState(null); // {done, total}
  const layer = useRef(null), stop = useRef(false);
  const G = gridPoints();
  useEffect(() => { if (dest) setRes(ls.get('iso', {})[keyOf(dest)] || {}); }, [dest?.lat, dest?.lng]);
  // 그리기
  useEffect(() => {
    if (!L || !map.current) return;
    if (!layer.current) layer.current = L.layerGroup();
    const g = layer.current; g.clearLayers();
    if (!on) { g.remove(); return; }
    g.addTo(map.current);
    for (const [k, m] of Object.entries(res)) {
      const [a, b] = k.split(',').map(Number), band = bandOf(m);
      L.rectangle([[a - G.dLat / 2, b - G.dLng / 2], [a + G.dLat / 2, b + G.dLng / 2]], { stroke: false, fillColor: band[1], fillOpacity: 0.28, interactive: true }).bindTooltip(`대중교통 ${m}분 (ODsay)`).addTo(g);
    }
    COMPLEXES.filter(c => c.lat && c.pan !== '✕').forEach(c => {
      const t = R[c.id]?.mainTime; if (t == null) return;
      const band = bandOf(t), est = R[c.id].mainSrc === 'est';
      L.circle([c.lat, c.lng], { radius: 450, color: band[1], weight: 2, dashArray: est ? '4 4' : null, fillColor: band[1], fillOpacity: 0.18, interactive: false }).addTo(g);
    });
  }, [on, res, R, L, active]);
  const measure = async () => {
    if (!key || !dest) return;
    stop.current = false;
    const todo = G.pts.filter(p => res[`${p[0]},${p[1]}`] == null);
    let done = 0, cur = { ...res };
    setRun({ done, total: todo.length });
    const save = () => { const all = ls.get('iso', {}); all[keyOf(dest)] = cur; ls.set('iso', all); setRes({ ...cur }); };
    for (let i = 0; i < todo.length && !stop.current; i += 3) {
      await Promise.all(todo.slice(i, i + 3).map(async p => {
        try { const o = await odsayRoutes(key, p, [dest.lat, dest.lng]); if (o.length) cur[`${p[0]},${p[1]}`] = Math.min(...o.map(x => x.time)); }
        catch (e) { if (/key|apikey|ApiKey|인증|limit|초과/i.test(e.message)) stop.current = true; }
        done++;
      }));
      setRun({ done, total: todo.length }); save();
    }
    setRun(null);
  };
  return { on, setOn, res, run, measure, cancel: () => { stop.current = true; }, hasKey: !!key, total: G.pts.length, destName: main?.name, clear: () => { const all = ls.get('iso', {}); delete all[keyOf(dest)]; ls.set('iso', all); setRes({}); } };
}

export function IsoPanel({ iso }) {
  const n = Object.keys(iso.res).length;
  return (
    <div className="absolute left-3 top-12 z-[500] w-64 rounded-2xl bg-white/95 p-3 text-[13px] shadow-lg ring-1 ring-slate-200">
      <b className="text-[14px]">{iso.destName}까지 대중교통</b>
      <div className="mt-1.5 flex gap-1">{BANDS.map(([, col, t]) => <span key={t} className="flex flex-1 items-center gap-1"><span className="size-3 rounded-sm" style={{ background: col, opacity: .7 }} />{t}</span>)}</div>
      <p className="mt-1.5 leading-snug text-slate-600">원 = 단지별 시간 (점선은 직선거리 추정). {iso.hasKey ? `칸 = 격자 지점 실제 시간 ${n}/${iso.total}곳 측정됨.` : 'ODsay 키를 넣으면 지역 전체를 실제 시간으로 칠해요 (자금 탭 → 직장).'}</p>
      {iso.hasKey && (iso.run
        ? <div className="mt-2"><div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-brand-500" style={{ width: `${iso.run.done / Math.max(1, iso.run.total) * 100}%` }} /></div><button onClick={iso.cancel} className="mt-1.5 w-full rounded-lg bg-slate-100 py-1.5 font-bold">멈추기 ({iso.run.done}/{iso.run.total})</button></div>
        : <div className="mt-2 flex gap-1.5">{n < iso.total && <button onClick={iso.measure} className="flex-1 rounded-lg bg-brand-600 py-1.5 font-bold text-white">{n ? '이어서 측정' : `측정하기 (ODsay ${iso.total}회)`}</button>}{n > 0 && <button onClick={iso.clear} className={cx('rounded-lg bg-slate-100 px-2.5 py-1.5 font-bold text-slate-600', n >= iso.total && 'flex-1')}>지우기</button>}</div>)}
    </div>);
}
