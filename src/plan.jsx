import { useState } from 'react';
import { roomsOf, areaOf } from './calc.js';
import { Sheet, Ico } from './ui.jsx';

// 실제 평면도만 보여 줌. c.planImg = 평면도 이미지 주소, c.plans = [{ label, url }] 출처 링크. 없으면 '도면 확인 전'.
const cleanName = c => c.name.replace(/\s*\(.*?\)/g, '');
export const planSearch = c => `https://search.naver.com/search.naver?where=image&query=${encodeURIComponent(`${cleanName(c)} ${c.size}㎡ 평면도`)}`;
export function PlanThumb({ c, mini }) {
  if (c.planImg) return <img src={c.planImg} alt={`${c.name} ${c.size}㎡ 평면도`} loading="lazy" referrerPolicy="no-referrer" className="plan-img h-full w-full object-contain" />;
  return (
    <div className="grid h-full w-full place-items-center rounded-md bg-slate-50 text-center text-slate-500">
      <span className={mini ? 'text-[11px] font-bold leading-tight' : 'text-[13px] font-bold'}>도면<br />확인 전</span>
    </div>);
}
// 카카오맵: 단지 위치에 핀을 꽂은 지도로 열기 (로드뷰는 지도 화면에서 직접 켬)
export const kakaoMapUrl = c => `https://map.kakao.com/link/map/${encodeURIComponent(c.name.replace(/,/g, ' '))},${c.lat},${c.lng}`;

// OpenStreetMap 타일 3×3을 이어 붙인 위치 미리보기 (가운데 = 단지)
function LocTile({ c }) {
  const z = 16, n = 2 ** z, la = c.lat * Math.PI / 180;
  const fx = (c.lng + 180) / 360 * n, fy = (1 - Math.log(Math.tan(la) + 1 / Math.cos(la)) / Math.PI) / 2 * n;
  const tx = Math.floor(fx), ty = Math.floor(fy), tiles = [];
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) tiles.push([tx + dx, ty + dy]);
  return (
    <a href={kakaoMapUrl(c)} target="_blank" rel="noopener" className="relative block h-full overflow-hidden rounded-xl bg-slate-100" aria-label="카카오맵에서 위치 보기 (로드뷰는 지도에서 켜기)">
      {tiles.map(([x, y]) => <img key={`${x}-${y}`} src={`https://tile.openstreetmap.org/${z}/${x}/${y}.png`} alt="" loading="lazy" draggable="false"
        className="osm-tile absolute max-w-none" style={{ width: 256, height: 256, left: `calc(50% + ${Math.round((x - fx) * 256)}px)`, top: `calc(50% + ${Math.round((y - fy) * 256)}px)` }} />)}
      <span className="absolute left-1/2 top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-600 ring-4 ring-white" />
      <span className="absolute bottom-1 left-1 rounded bg-white/90 px-1.5 py-0.5 text-[12px] font-bold">위치 · 지도 <Ico n="external" /></span>
      <span className="absolute bottom-0 right-0 bg-white/80 px-1 text-[10px] text-slate-600">© OpenStreetMap</span>
    </a>
  );
}

// 상세 위쪽: 위치 + 실제 평면도 (누르면 크게)
export function PhotoRow({ c }) {
  const [open, setOpen] = useState(false);
  const rm = roomsOf(c), ar = areaOf(c), has = !!c.planImg;
  return (
    <>
      <div className="mt-3 grid h-32 grid-cols-2 gap-1.5 lg:h-44">
        {c.lat ? <LocTile c={c} /> : <div className="grid place-items-center rounded-xl bg-slate-100 text-[13px] text-slate-500">위치 미정</div>}
        <button onClick={() => setOpen(true)} className="relative overflow-hidden rounded-xl bg-white p-1.5 ring-1 ring-slate-200" aria-label="평면도 크게 보기">
          <PlanThumb c={c} />
          <span className="absolute bottom-1 left-1 rounded bg-white/90 px-1.5 py-0.5 text-[12px] font-bold">{has ? '평면도 · 크게' : `평면도 찾기${c.plans?.length ? ` · 출처 ${c.plans.length}` : ''}`}</span>
        </button>
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title={`평면도 · ${c.planType ? c.planType + '형 · ' : ''}${ar.ex}㎡ (${Math.round(ar.exPy)}평)`} wide>
        {has
          ? <a href={c.planImg} target="_blank" rel="noopener" className="block rounded-2xl bg-white p-2 ring-1 ring-slate-200"><img src={c.planImg} alt={`${c.name} ${c.size}㎡ 평면도`} referrerPolicy="no-referrer" className="plan-img mx-auto max-h-[60vh] w-full object-contain" /></a>
          : <div className="rounded-2xl bg-slate-50 p-4 text-[14px] leading-relaxed text-slate-600">이 주택형의 실제 평면도 이미지를 아직 못 찾았어요. 아래 출처에서 확인할 수 있어요. 예상으로 그린 그림은 넣지 않았어요.</div>}
        <p className="mt-3 text-[15px] font-bold">{rm.text}</p>
        {has && <p className="mt-1 text-[13.5px] text-slate-600">공급 {ar.sup}㎡ (전용 + 주거공용). 그림을 누르면 원본 크기로 열려요. 동·호에 따라 좌우 반전될 수 있어요.</p>}
        {c.plans?.length > 0 && <div className="mt-3 space-y-1.5">
          {c.plans.map((p, i) => <a key={i} href={p.url} target="_blank" rel="noopener" className="flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 text-[14px] font-bold ring-1 ring-slate-200"><span className="min-w-0 flex-1 truncate">{p.label}</span><Ico n="external" /></a>)}
        </div>}
        <div className="mt-3 flex flex-wrap gap-1.5 text-[14px] font-bold">
          {c.planUrl && <a href={c.planUrl} target="_blank" rel="noopener" className="rounded-xl bg-brand-600 px-3 py-2 text-white">공고문 평면도 <Ico n="external" /></a>}
          <a href={planSearch(c)} target="_blank" rel="noopener" className="rounded-xl bg-white px-3 py-2 ring-1 ring-slate-200">평면도 이미지 검색 <Ico n="external" /></a>
          {c.lat && <a href={`https://map.kakao.com/link/roadview/${c.lat},${c.lng}`} target="_blank" rel="noopener" className="rounded-xl bg-white px-3 py-2 ring-1 ring-slate-200">로드뷰 <Ico n="external" /></a>}
        </div>
      </Sheet>
    </>
  );
}
