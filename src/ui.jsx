import { useEffect } from 'react';
import { PAN, won, fmt, fmt1, ym } from './calc.js';
import { LINES, BUS } from './data.js';

export const cx = (...a) => a.filter(Boolean).join(' ');

export const Icon = {
  home: p => <svg viewBox="0 0 24 24" {...p}><path d="M3.5 11 12 4l8.5 7v8.5a1 1 0 0 1-1 1H15v-6H9v6H4.5a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>,
  map: p => <svg viewBox="0 0 24 24" {...p}><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="9.5" r="2.5" fill="currentColor" /></svg>,
  list: p => <svg viewBox="0 0 24 24" {...p}><path d="M9 6h11M9 12h11M9 18h11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><circle cx="4.5" cy="6" r="1.5" fill="currentColor" /><circle cx="4.5" cy="12" r="1.5" fill="currentColor" /><circle cx="4.5" cy="18" r="1.5" fill="currentColor" /></svg>,
  cal: p => <svg viewBox="0 0 24 24" {...p}><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>,
  won: p => <svg viewBox="0 0 24 24" {...p}><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M7.5 9.5 9.3 15l2.7-5 2.7 5 1.8-5.5M7 12h10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" /></svg>,
  star: p => <svg viewBox="0 0 24 24" {...p}><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" fill="currentColor" /></svg>,
  close: p => <svg viewBox="0 0 24 24" {...p}><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>,
  chev: p => <svg viewBox="0 0 24 24" {...p}><path d="m9 6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  walk: p => <svg viewBox="0 0 24 24" {...p}><circle cx="13" cy="4.5" r="2" fill="currentColor" /><path d="m10 21 2-6 3 3v3M9 11l2-3 3 1 2 3h3M11 8l-1.5 6.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  bus: p => <svg viewBox="0 0 24 24" {...p}><rect x="5" y="3.5" width="14" height="15" rx="3" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M5 11h14M8 18.5V21M16 18.5V21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><circle cx="8.5" cy="14.8" r="1.2" fill="currentColor" /><circle cx="15.5" cy="14.8" r="1.2" fill="currentColor" /></svg>,
  train: p => <svg viewBox="0 0 24 24" {...p}><rect x="5.5" y="3" width="13" height="14" rx="3.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M5.5 10h13M8 21l2-4M16 21l-2-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>,
};

export function PanBadge({ pan, size = 'md' }) {
  const p = PAN[pan];
  return <span className={cx('inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white', size === 'sm' ? 'h-5 min-w-5 px-1.5 text-[11px]' : 'h-6 min-w-6 px-2 text-xs')} style={{ background: p.color }}>{pan}</span>;
}
export function Chip({ tone = 'gray', children, className }) {
  const t = { gray: 'bg-slate-100 text-slate-600', green: 'bg-green-50 text-green-700', red: 'bg-red-50 text-red-600', amber: 'bg-amber-50 text-amber-700', blue: 'bg-blue-50 text-blue-700', yellow: 'bg-asm text-amber-800' }[tone];
  return <span className={cx('inline-flex items-center rounded-full px-2 py-0.5 text-[11.5px] font-semibold', t, className)}>{children}</span>;
}
export function Stat({ k, v, asm, className }) {
  return <div className={cx('rounded-xl bg-slate-50 px-3 py-2', asm && 'asm', className)}><div className="text-[11px] text-slate-500">{k}</div><div className="mt-0.5 text-[15px] font-bold tracking-tight">{v}</div></div>;
}
export const Section = ({ title, right, children }) => (
  <section className="mt-6"><div className="mb-2.5 flex items-end justify-between px-1"><h2 className="text-[17px] font-bold tracking-tight">{title}</h2>{right}</div>{children}</section>
);
export const Card = ({ className, children, ...p }) => <div className={cx('rounded-2xl bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,.06)] ring-1 ring-slate-200/70', className)} {...p}>{children}</div>;

export function FeasChips({ r }) {
  if (!r.hasPrice) return <Chip>가격 없음</Chip>;
  return r.feasible ? <Chip tone="green">가능</Chip> : <><Chip tone="red">패스</Chip><Chip tone="amber">{won(r.savedNeeded)} 모으면 가능</Chip></>;
}

export function ComplexCard({ c, r, fav, onFav, onOpen, compare, onCompare }) {
  const dim = r.excluded || (r.hasPrice && !r.feasible);
  const a = k => c.assumed?.[k];
  return (
    <Card className={cx('cursor-pointer transition active:scale-[.99]', dim && 'opacity-60')} onClick={onOpen}>
      <div className="flex items-start gap-3">
        {compare !== undefined && <input type="checkbox" checked={compare} onClick={e => e.stopPropagation()} onChange={onCompare} className="mt-1.5 size-5 accent-brand-600" aria-label="비교에 추가" />}
        <div className="flex w-7 shrink-0 flex-col items-center pt-0.5">{r.rank ? <><span className="text-lg font-extrabold leading-none text-brand-600">{r.rank}</span><span className="mt-0.5 text-[10px] text-slate-400">순위</span></> : <span className="mt-1 text-[10.5px] font-bold leading-tight text-slate-400">{c.pan === '후순위' ? '후순위' : r.excluded ? '제외' : '패스'}</span>}</div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5"><PanBadge pan={c.pan} size="sm" /><h3 className="truncate text-[15.5px] font-bold tracking-tight">{c.name}</h3></div>
          <p className={cx('mt-0.5 inline-block rounded text-[12.5px] text-slate-500', a('loc') && 'asm px-1')}>{c.area} · {c.sub}</p>
        </div>
        <button onClick={e => { e.stopPropagation(); onFav(); }} className={cx('-m-1 p-1', fav ? 'text-amber-400' : 'text-slate-200')} aria-label="관심"><Icon.star className="size-6" /></button>
      </div>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        <Chip tone={r.critPass ? 'green' : 'amber'}>{r.critText}</Chip><FeasChips r={r} />
        {r.priceJudge && <Chip tone={r.priceJudge === '초과' ? 'red' : r.priceJudge === '허용' ? 'amber' : 'blue'}>주거비 {r.priceJudge}</Chip>}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-1.5">
        <Stat k="전용" v={`${c.size}㎡`} asm={a('size')} />
        <Stat k={`${c.st ? c.st + '역' : '역'}까지`} v={`${c.walkMode || '도보'} ${c.walk}분`} asm={a('walk')} />
        <Stat k="공덕까지" v={`${r.times.gongdeok}분`} asm={a('time')} />
        <Stat k={`필요 현금(${Math.round((r.loanRatio ?? 0) * 100)}%)`} v={r.hasPrice ? won(r.cashTotal) : '-'} asm={a('price')} />
        <Stat k="월세+대출이자" v={r.hasPrice ? `${fmt1(r.monthly)}만` : "-"} asm={a("price")} />
        <Stat k="월 추가 저축" v={r.hasPrice ? `${fmt(r.need)}만` : '-'} asm={a('price')} />
      </div>
    </Card>
  );
}

export function Leg({ l }) {
  if (l[0] === 'W') return <Row color="#9ca3af" dashed="dotted" icon={<Icon.walk className="size-4" />} tag="도보" title={`${l[2]}${l[2].endsWith(')') ? '' : '역'}까지 걷기`} min={l[1]} />;
  if (l[0] === 'S') { const L = LINES[l[1]]; return <Row color={L.color} dashed={L.planned ? 'dashed' : null} icon={<Icon.train className="size-4" />} tag={L.name.replace('(2031 개통 예정)', '')} title={`${l[2]} → ${l[3]}`} sub={`${l[5]}정거장${L.planned ? ' · 개통 예정' : ''}`} min={l[4]} />; }
  const col = BUS[l[1]] || '#3D5BAB';
  return <Row color={col} dashed="dashed" icon={<Icon.bus className="size-4" />} tag={`${l[1]}버스`} title={`${l[3] === '@' ? '단지 앞' : l[3] + '역'} → ${l[4]}역`} sub={l[2]} min={l[5]} />;
}
function Row({ color, dashed, icon, tag, title, sub, min }) {
  return (
    <li className="relative flex items-center gap-3 py-2 pl-7">
      <span className="absolute left-[11px] top-0 h-full" style={{ borderLeft: `4px ${dashed || 'solid'} ${color}` }} />
      <span className="absolute left-0 flex size-[26px] items-center justify-center rounded-full text-white ring-2 ring-white" style={{ background: color }}>{icon}</span>
      <span className="shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-bold text-white" style={{ background: color }}>{tag}</span>
      <span className="min-w-0 flex-1 text-[13.5px]">{title}{sub && <span className="ml-1 text-[11.5px] text-slate-400">{sub}</span>}</span>
      <span className="text-sm font-bold">{min}분</span>
    </li>
  );
}

export function Sheet({ open, onClose, children, title }) {
  useEffect(() => { if (!open) return; const f = e => e.key === 'Escape' && onClose(); addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[1000] flex items-end justify-center bg-slate-900/40" onClick={onClose}>
      <div className="anim-up max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white px-4 pb-8 pt-3" onClick={e => e.stopPropagation()}>
        <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-slate-200" />
        <div className="mb-1 flex items-center justify-between">{title ? <h2 className="text-lg font-bold">{title}</h2> : <span />}<button onClick={onClose} className="rounded-full bg-slate-100 p-1.5 text-slate-500" aria-label="닫기"><Icon.close className="size-5" /></button></div>
        {children}
      </div>
    </div>
  );
}

export const Seg = ({ items, value, onChange }) => (
  <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
    {items.map(v => <button key={v} onClick={() => onChange(v)} className={cx('shrink-0 rounded-full px-3 py-1.5 text-[13px] font-semibold ring-1 transition', value === v ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-600 ring-slate-200')}>{v}</button>)}
  </div>
);

export const AsmLegend = () => <span className="inline-flex items-center gap-1.5 text-[12px] text-slate-500"><span className="asm inline-block size-3.5 rounded" />노란색 = 가정·평균값</span>;
export { ym };
