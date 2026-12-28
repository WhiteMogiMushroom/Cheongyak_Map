// 월별 저축 기록: 달마다 "그 달 말 모아둔 돈"을 적고, 목표 단지의 필요 현금 합계까지 얼마나 왔는지 그래프로 본다
//   localStorage 'cy_savelog' = { months: { 'YYYY-MM': 만원 }, goal: 단지 id } (백업·배우자 공유에 포함)
import { useState } from 'react';
import { ls } from './route.js';
import { won, fmt } from './calc.js';
import { saveSeries, savePace, saveEta, addMonths } from './flow.js';
import { Card, cx, Est } from './ui.jsx';

const nowYm = () => new Date().toISOString().slice(0, 7);
const ymLabel = ym => `${+ym.slice(2, 4)}.${+ym.slice(5)}`;

function Chart({ series, goal }) {
  const [hi, setHi] = useState(null);
  const W = 320, H = 150, L = 8, Rt = 8, T = 18, B = 22;
  const max = Math.max(goal, ...series.map(s => s[1])) * 1.08 || 1;
  const n = series.length, x = i => n === 1 ? (L + W - Rt) / 2 : L + i * (W - L - Rt) / (n - 1), y = v => T + (H - T - B) * (1 - v / max);
  const pts = series.map(([, v], i) => `${x(i)},${y(v)}`).join(' ');
  const pick = e => { const r = e.currentTarget.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * W; let b = 0; series.forEach((_, i) => { if (Math.abs(x(i) - px) < Math.abs(x(b) - px)) b = i; }); setHi(b); };
  const h = hi != null ? series[hi] : null;
  return (
    <div className="relative mt-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full touch-none select-none" role="img" aria-label={`월별 모아둔 돈 그래프, 목표 ${won(goal)}`}
        onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setHi(null)}>
        <line x1={L} x2={W - Rt} y1={y(0)} y2={y(0)} className="stroke-slate-200" strokeWidth="1" />
        <line x1={L} x2={W - Rt} y1={y(goal)} y2={y(goal)} className="stroke-slate-400" strokeWidth="1.5" strokeDasharray="4 4" />
        {h && <line x1={x(hi)} x2={x(hi)} y1={T} y2={y(0)} className="stroke-slate-300" strokeWidth="1" />}
        {n > 1 && <polyline points={pts} fill="none" className="stroke-brand-500" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />}
        {series.map(([m, v], i) => <circle key={m} cx={x(i)} cy={y(v)} r={hi === i ? 5 : 4} className="dot-ring fill-brand-500" strokeWidth="2" />)}
        {series.map(([m], i) => (i === 0 || i === n - 1 || n <= 6) && <text key={m} x={x(i)} y={H - 6} textAnchor={n > 1 && i === 0 ? 'start' : n > 1 && i === n - 1 ? 'end' : 'middle'} className="fill-slate-500 text-[12px]">{ymLabel(m)}</text>)}
      </svg>
      {h && <div className="pointer-events-none absolute top-0 rounded-lg bg-white px-2 py-1 text-[13px] shadow ring-1 ring-slate-200"
        style={{ left: `${Math.min(70, Math.max(0, x(hi) / W * 100 - 12))}%` }}>
        <b>{h[0].replace('-', '년 ')}월</b> · {won(h[1])} <span className="text-slate-500">({Math.round(h[1] / goal * 100)}%)</span></div>}
      <div className="mt-1 flex items-center gap-3 text-[13px] text-slate-600">
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-brand-500" aria-hidden="true" />모아둔 돈</span>
        <span className="flex items-center gap-1.5"><span className="w-4 border-t-[1.5px] border-dashed border-slate-400" aria-hidden="true" />목표 {won(goal)}</span>
      </div>
    </div>);
}

export function SaveLog({ R, S, setS, list }) {
  const [d, set0] = useState(() => ls.get('savelog', { months: {} }));
  const set = v => { set0(v); ls.set('savelog', v); };
  // 목표 기본값: 종합 1위 단지 (없으면 필요 저축이 가장 적은 곳)
  const goalC = list.find(c => c.id === d.goal) || [...list].filter(c => R[c.id].rank).sort((a, b) => R[a.id].rank - R[b.id].rank)[0] || list[0];
  const [ym, setYm] = useState(nowYm());
  const [amt, setAmt] = useState('');
  if (!goalC) return null;
  const goal = R[goalC.id].cashTotal, series = saveSeries(d.months), last = series[series.length - 1];
  const pace = savePace(series), eta = last ? saveEta(last[1], goal, pace) : null;
  const add = () => {
    const v = Math.round(+(amt === '' ? S.saved : amt));
    if (!(v >= 0) || !/^\d{4}-\d{2}$/.test(ym)) return;
    set({ ...d, months: { ...d.months, [ym]: v } });
    if (!last || ym >= last[0]) setS({ ...S, saved: v }); // 가장 최근 달이면 '지금 모아둔 돈'도 같이
    setAmt('');
  };
  const del = m => { const months = { ...d.months }; delete months[m]; set({ ...d, months }); };
  return (
    <Card className="mt-3">
      <h2 className="text-[15px] font-bold">월별 저축 기록</h2>
      <label className="mt-2 flex items-center justify-between gap-2 text-[14px]"><span className="shrink-0">목표 단지</span>
        <select value={goalC.id} onChange={e => set({ ...d, goal: e.target.value })} className="min-h-[44px] min-w-0 max-w-[65%] truncate rounded-xl bg-slate-50 px-3 text-[14px] ring-1 ring-slate-200">
          {list.map(c => <option key={c.id} value={c.id}>{c.name} · {won(R[c.id].cashTotal)}</option>)}</select></label>
      {series.length ? <>
        <Chart series={series} goal={goal} />
        <div className="mt-1 grid grid-cols-3 gap-2 text-center">
          {[['지금', won(last[1])], ['목표까지', last[1] >= goal ? '다 모았어요' : won(goal - last[1])], ['한 달 평균', pace == null ? '기록 2개부터' : `${pace >= 0 ? '+' : ''}${fmt(pace)}만`]].map(([k, v]) =>
            <div key={k} className="rounded-xl bg-slate-50 px-2 py-2"><div className="text-[12px] text-slate-600">{k}</div><div className="text-[15px] font-bold tracking-tight">{v}</div></div>)}
        </div>
        {eta != null && eta > 0 && <p className="mt-2 text-[14px] text-slate-600">이 속도면 <b className="text-slate-900">{addMonths(last[0], eta).replace('-', '년 ')}월</b>쯤 목표에 닿아요 (약 {eta}개월) <Est /> · 계약 {goalC.contract?.slice(0, 7).replace('-', '년 ')}월 예정</p>}
        {eta == null && pace != null && <p className="mt-2 text-[14px] text-amber-700">최근 기록으로는 돈이 늘지 않았어요. 이 속도로는 목표에 닿지 않아요.</p>}
      </> : <p className="mt-2 rounded-xl bg-slate-50 p-3 text-[14px] text-slate-600">달마다 그 달 말에 모아둔 돈을 적으면 목표 단지 필요 현금({won(goal)})까지 얼마나 왔는지 그래프로 보여 줘요.</p>}
      <div className="mt-3 flex items-end gap-2">
        <label className="min-w-0 flex-1 text-[13px] text-slate-600">달<input autoComplete="off" type="month" placeholder="YYYY-MM" value={ym} onChange={e => setYm(e.target.value)} className="mt-0.5 block min-h-[44px] w-full rounded-xl bg-slate-50 px-2 text-[14px] text-slate-900 ring-1 ring-slate-200" /></label>
        <label className="min-w-0 flex-1 text-[13px] text-slate-600">모아둔 돈(만원)<input autoComplete="off" type="number" inputMode="numeric" min={0} step={10} value={amt} placeholder={String(S.saved)} onChange={e => setAmt(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} className="mt-0.5 block min-h-[44px] w-full rounded-xl bg-slate-50 px-3 text-right text-[14px] font-bold text-slate-900 ring-1 ring-slate-200" /></label>
        <button type="button" onClick={add} className="min-h-[44px] shrink-0 rounded-xl bg-brand-600 px-4 text-[14px] font-bold text-white">기록</button>
      </div>
      {series.length > 0 && <details className="mt-2"><summary className="flex min-h-[44px] cursor-pointer items-center text-[14px] font-semibold text-slate-600">기록 {series.length}개 보기·지우기</summary>
        <table className="w-full text-[14px]"><tbody>{[...series].reverse().map(([m, v], i, a) => { const prev = a[i + 1]?.[1];
          return <tr key={m} className="border-t border-slate-100"><td className="py-1">{m.replace('-', '년 ')}월</td><td className="text-right font-semibold">{won(v)}</td>
            <td className={cx('w-16 text-right text-[13px]', prev == null ? 'text-slate-400' : v >= prev ? 'text-green-600' : 'text-red-600')}>{prev == null ? '' : `${v >= prev ? '+' : ''}${fmt(v - prev)}만`}</td>
            <td className="w-11 text-right"><button type="button" onClick={() => del(m)} aria-label={`${m} 기록 지우기`} className="size-11 text-slate-400">✕</button></td></tr>; })}</tbody></table>
      </details>}
      <p className="mt-1.5 text-[12px] text-slate-500">가장 최근 달을 기록하면 위 '지금 모아둔 돈'도 같이 바뀌어요.</p>
    </Card>);
}
