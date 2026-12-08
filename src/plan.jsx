import { useState } from 'react';
import { roomsOf, planRooms, areaOf } from './calc.js';
import { Sheet, cx, Ico } from './ui.jsx';

// 직접 그린 예시 배치도 (실제 평면도 아님). 방 넓이 비율만 맞춘 도식.
const FILL = { bed: '#dbeafe', live: '#fef3c7', bath: '#ccfbf1', entry: '#e2e8f0' };
export function PlanSVG({ c, small, mini }) {
  const { top, bottom } = planRooms(c);
  const W = 300, H = 200, sum = r => r.reduce((t, x) => t + x.a, 0);
  const tA = sum(top), bA = sum(bottom), hTop = H * tA / (tA + bA);
  const row = (rs, y, h) => { let x = 0; const tot = sum(rs); return rs.map(r => { const w = W * r.a / tot, el = { ...r, x, y, w, h }; x += w; return el; }); };
  const cells = [...row(top, 0, hTop), ...row(bottom, hTop, H - hTop)];
  return (
    <svg viewBox={`-4 -4 ${W + 8} ${H + 8}`} className="h-full w-full" role="img" aria-label="예시 배치도">
      {cells.map((r, i) => <g key={i}>
        <rect x={r.x} y={r.y} width={r.w} height={r.h} fill={FILL[r.k]} stroke="#334155" strokeWidth={mini ? 5 : small ? 3 : 2} />
        {!mini && (!small || r.w > 40) && <text x={r.x + r.w / 2} y={r.y + r.h / 2 - (small ? 0 : 4)} textAnchor="middle" dominantBaseline="middle" fontSize={small ? 20 : r.w < 55 ? 11 : 14} fontWeight="700" fill="#1e293b">{r.n}</text>}
        {!small && !mini && <text x={r.x + r.w / 2} y={r.y + r.h / 2 + 13} textAnchor="middle" fontSize="11" fill="#475569">약 {Math.round(r.a)}㎡</text>}
      </g>)}
    </svg>
  );
}

// OpenStreetMap 타일 3×3을 이어 붙인 위치 미리보기 (가운데 = 단지)
function LocTile({ c }) {
  const z = 16, n = 2 ** z, la = c.lat * Math.PI / 180;
  const fx = (c.lng + 180) / 360 * n, fy = (1 - Math.log(Math.tan(la) + 1 / Math.cos(la)) / Math.PI) / 2 * n;
  const tx = Math.floor(fx), ty = Math.floor(fy), tiles = [];
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) tiles.push([tx + dx, ty + dy]);
  return (
    <a href={`https://map.kakao.com/link/roadview/${c.lat},${c.lng}`} target="_blank" rel="noopener" className="relative block h-full overflow-hidden rounded-xl bg-slate-100" aria-label="로드뷰로 실제 모습 보기">
      {tiles.map(([x, y]) => <img key={`${x}-${y}`} src={`https://tile.openstreetmap.org/${z}/${x}/${y}.png`} alt="" loading="lazy" draggable="false"
        className="osm-tile absolute max-w-none" style={{ width: 256, height: 256, left: `calc(50% + ${Math.round((x - fx) * 256)}px)`, top: `calc(50% + ${Math.round((y - fy) * 256)}px)` }} />)}
      <span className="absolute left-1/2 top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-600 ring-4 ring-white" />
      <span className="absolute bottom-1 left-1 rounded bg-white/90 px-1.5 py-0.5 text-[12px] font-bold">위치 · 로드뷰 <Ico n="external" /></span>
      <span className="absolute bottom-0 right-0 bg-white/80 px-1 text-[10px] text-slate-600">© OpenStreetMap</span>
    </a>
  );
}

// 상세 위쪽: 위치 + 방 구조 (누르면 크게)
export function PhotoRow({ c }) {
  const [open, setOpen] = useState(false);
  const rm = roomsOf(c), ar = areaOf(c);
  const q = encodeURIComponent(`${c.name.replace(/\s*\(.*?\)/g, '')} ${c.size}㎡ 평면도`);
  return (
    <>
      <div className="mt-3 grid h-32 grid-cols-2 gap-1.5">
        {c.lat ? <LocTile c={c} /> : <div className="grid place-items-center rounded-xl bg-slate-100 text-[13px] text-slate-500">위치 미정</div>}
        <button onClick={() => setOpen(true)} className={cx('relative overflow-hidden rounded-xl p-2 ring-1 ring-slate-200', rm.asm ? 'asm' : 'bg-white')} aria-label="방 구조 크게 보기">
          <PlanSVG c={c} small />
          <span className="absolute bottom-1 left-1 rounded bg-white/90 px-1.5 py-0.5 text-[12px] font-bold">방 구조{rm.asm ? ' (예시)' : ''} · 크게</span>
        </button>
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title={`방 구조 · ${c.size}㎡ (${Math.round(ar.exPy)}평)`}>
        <div className={cx('rounded-2xl p-3 ring-1 ring-slate-200', rm.asm && 'asm')}><PlanSVG c={c} /></div>
        <p className="mt-3 text-[14px] font-bold">{rm.text}</p>
        <p className="mt-1 text-[13.5px] leading-relaxed text-slate-600">
          {rm.asm ? '이 단지의 실제 평면도가 아니라, 전용면적으로 흔한 방 구성을 추정해 그린 예시예요. 방 크기 비율만 대략 맞췄어요.' : '방 개수는 확인된 값이고, 그림은 넓이 비율만 맞춘 도식이에요.'} 실제 구조는 공고문의 주택형별 평면도로 확인하세요.
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5 text-[14px] font-bold">
          {c.planUrl && <a href={c.planUrl} target="_blank" rel="noopener" className="rounded-xl bg-brand-600 px-3 py-2 text-white">공고문 평면도 <Ico n="external" /></a>}
          <a href={`https://search.naver.com/search.naver?where=image&query=${q}`} target="_blank" rel="noopener" className="rounded-xl bg-white px-3 py-2 ring-1 ring-slate-200">실제 평면도 찾아보기 <Ico n="external" /></a>
          {c.lat && <a href={`https://map.kakao.com/link/roadview/${c.lat},${c.lng}`} target="_blank" rel="noopener" className="rounded-xl bg-white px-3 py-2 ring-1 ring-slate-200">로드뷰 <Ico n="external" /></a>}
        </div>
      </Sheet>
    </>
  );
}
