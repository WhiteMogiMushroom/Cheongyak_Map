import { useEffect } from 'react';
import { PAN, won, fmt, fmt1, ym, md, noticeOf, py, areaText, supplyText, roomsOf } from './calc.js';
import { PhotoRow, PlanSVG } from './plan.jsx';
import { PAN_ICON } from './panicons.js';
import { LINES, BUS } from './data.js';

export const cx = (...a) => a.filter(Boolean).join(' ');

export const Icon = {
  home: p => <svg viewBox="0 0 24 24" {...p}><path d="M3.5 11 12 4l8.5 7v8.5a1 1 0 0 1-1 1H15v-6H9v6H4.5a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>,
  map: p => <svg viewBox="0 0 24 24" {...p}><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="9.5" r="2.5" fill="currentColor" /></svg>,
  list: p => <svg viewBox="0 0 24 24" {...p}><path d="M9 6h11M9 12h11M9 18h11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><circle cx="4.5" cy="6" r="1.5" fill="currentColor" /><circle cx="4.5" cy="12" r="1.5" fill="currentColor" /><circle cx="4.5" cy="18" r="1.5" fill="currentColor" /></svg>,
  cal: p => <svg viewBox="0 0 24 24" {...p}><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>,
  won: p => <svg viewBox="0 0 24 24" {...p}><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M7.5 9.5 9.3 15l2.7-5 2.7 5 1.8-5.5M7 12h10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" /></svg>,
  star: p => <svg viewBox="0 0 24 24" {...p}><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" fill="currentColor" /></svg>,
  flag: p => <svg viewBox="0 0 24 24" {...p}><path d="M5 21V4m0 0h11l-2 4 2 4H5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /></svg>,
  close: p => <svg viewBox="0 0 24 24" {...p}><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>,
  chev: p => <svg viewBox="0 0 24 24" {...p}><path d="m9 6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  walk: p => <svg viewBox="0 0 24 24" {...p}><circle cx="13" cy="4.5" r="2" fill="currentColor" /><path d="m10 21 2-6 3 3v3M9 11l2-3 3 1 2 3h3M11 8l-1.5 6.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  bus: p => <svg viewBox="0 0 24 24" {...p}><rect x="5" y="3.5" width="14" height="15" rx="3" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M5 11h14M8 18.5V21M16 18.5V21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><circle cx="8.5" cy="14.8" r="1.2" fill="currentColor" /><circle cx="15.5" cy="14.8" r="1.2" fill="currentColor" /></svg>,
  train: p => <svg viewBox="0 0 24 24" {...p}><rect x="5.5" y="3" width="13" height="14" rx="3.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M5.5 10h13M8 21l2-4M16 21l-2-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>,
};

// 판정 배지: 아이콘 + 짧은 글자 (Figma "청약맵 판정 배지"와 같은 모양)
export function PanBadge({ pan, size = 'md' }) {
  const p = PAN[pan];
  return <span className={cx('inline-flex shrink-0 items-center gap-1 rounded-full font-bold text-white', size === 'sm' ? 'h-6 pl-1.5 pr-2 text-[13.5px]' : 'h-7 pl-2 pr-2.5 text-[14.5px]')} style={{ background: p.color }}>
    <svg viewBox="0 0 16 16" className={size === 'sm' ? 'size-3.5' : 'size-4'} aria-hidden="true" dangerouslySetInnerHTML={{ __html: PAN_ICON[pan] }} />{p.label}</span>;
}
export function Chip({ tone = 'gray', children, className }) {
  const t = { gray: 'bg-slate-100 text-slate-600', green: 'bg-green-50 text-green-700', red: 'bg-red-50 text-red-600', amber: 'bg-amber-50 text-amber-700', blue: 'bg-blue-50 text-blue-700', yellow: 'bg-asm text-amber-800' }[tone];
  return <span className={cx('inline-flex items-center rounded-full px-2 py-0.5 text-[12.5px] font-semibold', t, className)}>{children}</span>;
}
export function Stat({ k, v, asm, className }) {
  return <div className={cx('rounded-xl bg-slate-50 px-3 py-2', asm && 'asm', className)}><div className="text-[12px] text-slate-600">{k}</div><div className="mt-0.5 text-[15px] font-bold tracking-tight">{v}</div></div>;
}
export const Section = ({ title, right, children }) => (
  <section className="mt-6"><div className="mb-2.5 flex items-end justify-between px-1"><h2 className="text-[17px] font-bold tracking-tight">{title}</h2>{right}</div>{children}</section>
);
export const Card = ({ className, children, ...p }) => <div className={cx('rounded-2xl bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,.06)] ring-1 ring-slate-200/70', className)} {...p}>{children}</div>;

export function FeasChips({ r }) {
  if (!r.hasPrice) return <Chip>가격 없음</Chip>;
  return r.feasible ? <Chip tone="green">가능</Chip> : <><Chip tone="red">패스</Chip><Chip tone="amber">{won(r.savedNeeded)} 모으면 가능</Chip></>;
}

// 핵심 정보: 위치·방 구조 → 면적·방 구성 / 계약금 → 보증금(계약금·대출·잔액) → 월 주거비 → 공고·입주 날짜
export function KeyInfo({ c, r, big }) {
  const a = k => c.assumed?.[k];
  const pa = a('price');
  const rm = roomsOf(c);
  const Box = ({ k, v, sub, tone, asm, className }) => (
    <div className={cx('rounded-xl px-3.5 py-3', tone || 'bg-slate-50', className)}>
      <div className={cx('flex items-center gap-1 text-[12.5px]', tone ? 'font-bold text-brand-600' : 'text-slate-600')}>{k}{asm && <Est />}</div>
      <div className={cx('mt-0.5 font-extrabold tracking-tight', big ? 'text-[19px]' : 'text-[17px]')}>{v}</div>
      {sub && <div className="mt-0.5 text-[12.5px] leading-snug text-slate-600">{sub}</div>}
    </div>);
  const areaSub = <>공급 {supplyText(c)}<span className="mt-0.5 block font-semibold text-slate-700">{rm.text}{rm.asm && <> <Est /></>}</span></>;
  const areaBox = <Box k="전용 면적" v={`${c.size}㎡ · ${Math.round(py(c.size))}평`} sub={areaSub} asm={a('size')} />;
  const live = !!c.liveFrom;
  const when = (
    <div className={cx('flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-[13.5px]', live ? 'bg-emerald-50' : 'bg-slate-50')}>
      <span className="text-slate-600">공고</span><b>{ym(noticeOf(c))}</b><span className="text-slate-500">(접수 {md(c.apply)})</span>
      <span className="mx-1 h-3 w-px bg-slate-300" />
      <span className="text-slate-600">입주</span><b>{ym(c.movein)}</b>
      <span className="ml-auto">{live ? <span className="text-[12px] font-bold text-emerald-700">공고 확정</span> : <Est />}</span>
    </div>);
  if (!r.hasPrice) return <div className="mt-3 space-y-1.5">{big && <PhotoRow c={c} />}<div className="grid grid-cols-2 gap-1.5">{areaBox}<Box k="가격" v="해당 없음" sub={c.memo} /></div>{when}</div>;
  const Row = ({ k, v, sub, strong }) => (
    <div className="flex items-baseline gap-2 border-t border-slate-200 py-1.5 first:border-t-0">
      <span className="text-[13.5px] text-slate-600">{k}{sub && <span className="block text-[12px] text-slate-500">{sub}</span>}</span>
      <b className={cx('ml-auto tracking-tight', strong ? 'text-[16px] text-brand-600' : 'text-[15px]')}>{v}</b>
    </div>);
  return (
    <div className="mt-3 space-y-1.5">
      {big && <PhotoRow c={c} />}
      <div className="grid grid-cols-[0.8fr_1.2fr] gap-1.5">
        {areaBox}
        <Box k={`① 계약금 · ${ym(c.contract)}`} v={won(r.contractCash)} sub={`보증금의 ${Math.round(r.depRatio * 100)}% · 현금`} tone="bg-brand-50 ring-2 ring-brand-500" asm={pa || c.depAsm} />
      </div>
      <div className="rounded-xl bg-slate-50 px-3.5 py-3">
        <div className="flex items-baseline"><span className="flex items-center gap-1 text-[12.5px] text-slate-600">보증금{(pa || c.depAsm) && <Est />}</span><b className={cx('ml-auto font-extrabold tracking-tight', big ? 'text-[19px]' : 'text-[17px]')}>{won(c.dep)}</b></div>
        <div className="mt-1">
          <Row k="① 계약금" sub={`계약 때 · 현금 ${Math.round(r.depRatio * 100)}%`} v={won(r.contractCash)} />
          <Row k="② 최대 대출 가능" sub={`입주 때 · 보증금의 ${Math.round(r.loanRatio * 100)}% · 한도 ${won(r.loanLimit ?? r.loanAmt)}`} v={won(r.loanAmt)} />
          <Row k="③ 잔액 (내 현금)" sub={r.furn > 0 ? `입주 때 · 가구·이사 ${won(r.furn)} 별도` : '입주 때 · 잔금 중 대출 외'} v={r.balanceCash > 0 ? won(r.balanceCash) : '0원'} strong />
        </div>
      </div>
      <Box k="월 주거비 (이자 포함)" v={`${fmt1(r.monthly)}만`} sub={`월세 ${fmt1(c.rent)}만 + 이자 ${fmt1(r.interest)}만`} asm={pa} />
      {when}
    </div>
  );
}

// 목록 카드 = 1차 선정용: 위치 · 도면 · 면적 · 총 보증금 · 입주 시기 · 월 주거비. 나머지는 눌러서 상세(2차)에서.
export function ComplexCard({ c, r, fav, onFav, onOpen, compare, onCompare }) {
  const dim = r.excluded || (r.hasPrice && !r.feasible);
  const a = k => c.assumed?.[k];
  const rm = roomsOf(c), live = !!c.liveFrom, pa = a('price') || c.depAsm;
  const Stat = ({ k, v, sub, asm, hi }) => (
    <div className="min-w-0">
      <div className="flex items-center gap-1 text-[13px] text-slate-600">{k}{asm && <Est />}</div>
      <div className={cx('truncate font-extrabold tracking-tight', hi ? 'text-[18px] text-brand-600' : 'text-[16px]')}>{v}</div>
      {sub && <div className="truncate text-[13px] text-slate-600">{sub}</div>}
    </div>);
  return (
    <Card className={cx('cursor-pointer transition active:scale-[.99]', dim && 'opacity-70')} onClick={onOpen}>
      <div className="flex items-center gap-2">
        {compare !== undefined && <input type="checkbox" checked={compare} onClick={e => e.stopPropagation()} onChange={onCompare} className="size-5 shrink-0 accent-brand-600" aria-label="비교에 추가" />}
        {r.rank ? <span className="w-5 shrink-0 text-center text-[17px] font-extrabold text-brand-600">{r.rank}</span> : <span className="shrink-0 text-[12.5px] font-bold text-slate-500">{c.pan === '후순위' ? '' : r.excluded ? '제외' : '패스'}</span>}
        <PanBadge pan={c.pan} size="sm" />
        <h3 className="min-w-0 flex-1 truncate text-[16px] font-bold tracking-tight">{c.name}</h3>
        {live && <span className="shrink-0 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[12px] font-bold text-emerald-700">공고 확정</span>}
        <button onClick={e => { e.stopPropagation(); onFav(); }} className={cx('-m-1 shrink-0 p-1', fav ? 'text-amber-400' : 'text-slate-200')} aria-label="관심"><Icon.star className="size-6" /></button>
      </div>
      <p className="mt-1 truncate text-[14px] text-slate-600">
        📍 {c.area.replace(/^서울 (?!\()/, '')} · {c.st ? `${c.st}역 ${c.walkMode || '도보'} ${c.walk}분` : `역 ${c.walk}분`}
        {r.mainName && <> · {r.mainName.replace(/역$/, '')} <b className="text-slate-800">{r.mainTime ?? '-'}분</b>{r.mainSrc === 'est' ? '(추정)' : ''}</>}
      </p>
      <div className="mt-2.5 flex gap-3">
        <div className={cx('h-[76px] w-[84px] shrink-0 rounded-lg bg-white p-1 ring-1 ring-slate-200')} aria-hidden="true"><PlanSVG c={c} mini /></div>
        <div className="grid min-w-0 flex-1 grid-cols-2 gap-x-3 gap-y-1.5">
          <Stat k="면적" v={`${c.size}㎡ · ${Math.round(py(c.size))}평`} sub={rm.beds ? `방 ${rm.beds} · 화장실 ${rm.baths}` : `원룸 · 화장실 ${rm.baths}`} asm={a('size') || rm.asm} />
          <Stat hi k="총 보증금" v={r.hasPrice ? won(c.dep) : '-'} asm={r.hasPrice && pa} />
          <Stat k="입주 시기" v={ym(c.movein)} asm={!live} />
          <Stat hi k="월 주거비" v={r.hasPrice ? `${fmt1(r.monthly)}만` : '-'} sub={r.hasPrice ? `월세 ${fmt1(c.rent)} + 이자 ${fmt1(r.interest)}` : null} asm={r.hasPrice && pa} />
        </div>
      </div>
    </Card>
  );
}

// 추정값 표시: 작은 "추정" 꼬리표 (배경 전체를 칠하지 않음)
export const Est = () => <span className="rounded bg-asm px-1 text-[11.5px] font-bold leading-[15px] text-amber-800 ring-1 ring-asm-line/60">추정</span>;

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
      <span className="shrink-0 rounded-md px-1.5 py-0.5 text-[12px] font-bold text-white" style={{ background: color }}>{tag}</span>
      <span className="min-w-0 flex-1 text-[14.5px]">{title}{sub && <span className="ml-1 text-[12.5px] text-slate-500">{sub}</span>}</span>
      <span className="text-sm font-bold">{min}분</span>
    </li>
  );
}

export function Sheet({ open, onClose, children, title }) {
  useEffect(() => { if (!open) return; const f = e => e.key === 'Escape' && onClose(); addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[1000] flex items-end justify-center bg-slate-900/40" onClick={onClose}>
      <div className="anim-up max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white px-5 pb-10 pt-3" onClick={e => e.stopPropagation()}>
        <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-slate-200" />
        <div className="mb-1 flex items-center justify-between">{title ? <h2 className="text-lg font-bold">{title}</h2> : <span />}<button onClick={onClose} className="rounded-full bg-slate-100 p-1.5 text-slate-600" aria-label="닫기"><Icon.close className="size-5" /></button></div>
        {children}
      </div>
    </div>
  );
}

export const Seg = ({ items, value, onChange, label = v => v }) => (
  <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
    {items.map(v => <button key={v} onClick={() => onChange(v)} className={cx('shrink-0 rounded-full px-3 py-1.5 text-[14px] font-semibold ring-1 transition', value === v ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-600 ring-slate-200')}>{label(v)}</button>)}
  </div>
);

export const AsmLegend = () => <span className="inline-flex items-center gap-1.5 text-[13px] text-slate-600"><Est /> = 공고로 확인 안 된 값</span>;
export { ym };
