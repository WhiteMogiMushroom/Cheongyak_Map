import { waitRate, monthsFor } from './waitflow.js';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { PAN, won, fmt, fmt1, ym, md, noticeOf, py, areaText, supplyText, roomsOf, svcText, svcNote } from './calc.js';
import { PhotoRow, PlanThumb, PlanViewer } from './plan.jsx';
import { PAN_ICON } from './panicons.js';
import { ICONS } from './icons.js';
import { LINES, BUS, STATIONS } from './data.js';
import { VerdictChip } from './me.jsx';

export const cx = (...a) => a.filter(Boolean).join(' ');

// 목록에서 서비스(발코니) 면적 같이 보기 — 이 기기 설정 (기본: 켬)
const svcSubs = new Set();
let svcOn = (() => { try { return JSON.parse(localStorage.getItem('cy_svc') ?? 'true') !== false; } catch { return true; } })();
export function useSvc() {
  const on = useSyncExternalStore(f => { svcSubs.add(f); return () => svcSubs.delete(f); }, () => svcOn, () => svcOn);
  const set = v => { svcOn = v; try { localStorage.setItem('cy_svc', JSON.stringify(v)); } catch { } svcSubs.forEach(f => f()); };
  return [on, set];
}
// 토글 스위치: 켜면 '36형 (+7.2)'
export function SvcSwitch() {
  const [on, set] = useSvc();
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => set(!on)} title="발코니·실외기실 같은 서비스 면적을 면적 옆에 (+㎡)로 보여줘요"
      className={cx('inline-flex shrink-0 items-center gap-2 rounded-full py-1 pl-2.5 pr-1 text-[13px] font-bold ring-1 transition-colors', on ? 'bg-teal-50 text-teal-800 ring-teal-300' : 'bg-white text-slate-600 ring-slate-200')}>
      <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="2" y="2" width="12" height="8.5" rx="1" /><path d="M2 13.5h12M5 10.5v3M11 10.5v3" strokeLinecap="round" /></svg>
      서비스 면적
      <span className={cx('relative h-5 w-9 rounded-full transition-colors', on ? 'bg-teal-500' : 'bg-slate-300')}>
        <span className={cx('absolute top-0.5 size-4 rounded-full bg-white shadow-sm transition-[left] duration-200', on ? 'left-[18px]' : 'left-0.5')} />
      </span>
    </button>);
}
// '(+7.2)' 꼬리표
export const SvcTag = ({ c, className }) => {
  const t = svcText(c);
  return t ? <span className={cx('font-bold text-teal-700', className)}>({t})</span> : <span className={cx('font-semibold text-slate-500', className)}>(+?)</span>;
};

// 아이콘: Figma에서 만든 SVG (src/icons.js)
const mk = k => p => <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...p} dangerouslySetInnerHTML={{ __html: ICONS[k] }} />;
export const Icon = Object.fromEntries(Object.keys(ICONS).map(k => [k, mk(k)]));
// 글자 사이에 넣는 아이콘 (글자 크기에 맞춤)
export const Ico = ({ n, className }) => { const I = Icon[n]; return <I className={cx('inline-block size-[1.15em] shrink-0 align-[-0.2em]', className)} />; };

// 판정 배지: 아이콘 + 짧은 글자 (Figma "청약맵 판정 배지"와 같은 모양)
export function PanBadge({ pan, size = 'md' }) {
  const p = PAN[pan];
  return <span className={cx('inline-flex shrink-0 items-center gap-1 rounded-full font-bold text-white', size === 'sm' ? 'h-6 pl-1.5 pr-2 text-[14px]' : 'h-7 pl-2 pr-2.5 text-[15px]')} style={{ background: p.color }}>
    <svg viewBox="0 0 16 16" className={size === 'sm' ? 'size-3.5' : 'size-4'} aria-hidden="true" dangerouslySetInnerHTML={{ __html: PAN_ICON[pan] }} />{p.label}</span>;
}
export function Chip({ tone = 'gray', children, className }) {
  const t = { gray: 'bg-slate-100 text-slate-600', green: 'bg-green-50 text-green-700', red: 'bg-red-50 text-red-600', amber: 'bg-amber-50 text-amber-700', blue: 'bg-blue-50 text-blue-700', yellow: 'bg-asm text-amber-800' }[tone];
  return <span className={cx('inline-flex items-center rounded-full px-2 py-0.5 text-[13px] font-semibold', t, className)}>{children}</span>;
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
  // 자금 판정 하나로: 가능 / 부족(얼마 더 모으면 되는지)
  return r.feasible ? <Chip tone="green">자금 가능</Chip> : <Chip tone="red">자금 부족 · {won(r.savedNeeded)} 더 모으면 가능</Chip>;
}

// 핵심 정보: 위치·방 구조 → 면적·방 구성 / 계약금 → 보증금(계약금·대출·잔액) → 월 주거비 → 공고·입주 날짜
export function KeyInfo({ c, r, big }) {
  const a = k => c.assumed?.[k];
  const pa = a('price');
  const rm = roomsOf(c);
  const Box = ({ k, v, sub, tone, asm, className }) => (
    <div className={cx('rounded-xl px-3.5 py-3', tone || 'bg-slate-50', className)}>
      <div className={cx('flex items-center gap-1 text-[13px]', tone ? 'font-bold text-brand-600' : 'text-slate-600')}>{k}{asm && <Est />}</div>
      <div className={cx('mt-0.5 font-bold tracking-tight', big ? 'text-[19px]' : 'text-[17px]')}>{v}</div>
      {sub && <div className="mt-0.5 text-[13px] leading-snug text-slate-600">{sub}</div>}
    </div>);
  const areaSub = <>공급 {supplyText(c)}<span className="mt-0.5 block font-semibold text-slate-700">{rm.text}</span>
    <span className="mt-1.5 block rounded-lg bg-teal-50 px-2 py-1.5 text-teal-900 ring-1 ring-teal-200/70"><span className="text-[12px]">서비스 면적</span> <b className="text-[14px]">{svcText(c) ? svcText(c) + '㎡' : '확인 전'}</b>{c.svc && <span className="block text-[12px] leading-snug text-teal-800/80">{svcNote(c)}</span>}</span></>;
  const areaBox = <Box k={c.planType ? `전용 면적 · ${c.planType}형` : '전용 면적'} v={`${c.exArea || c.size}㎡`} sub={<><span className="font-semibold text-slate-700">{Math.round(py(c.exArea || c.size))}평</span> · {areaSub}</>} asm={a('size')} />;
  const live = !!(c.liveFrom || c.schedFrom || c.fixed);   // 공고·접수 날짜가 공고문 값
  const when = (
    <div className={cx('flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl px-3.5 py-2.5 text-[14px]', live ? 'bg-emerald-50' : 'bg-slate-50')}>
      <span className="text-slate-600">공고</span><b>{ym(noticeOf(c))}</b><span className="text-slate-500">(접수 {md(c.apply)})</span>
      <span className="mx-1 h-3 w-px bg-slate-300" />
      <span className="text-slate-600">입주</span><b>{ym(c.movein)}</b>
      <span className="ml-auto">{live ? <span className="text-[12px] font-bold text-emerald-700">공고 확정</span> : <Est />}</span>
    </div>);
  if (!r.hasPrice) return <div className="mt-3 space-y-1.5">{big && <PhotoRow c={c} />}<div className="grid grid-cols-2 gap-1.5">{areaBox}<Box k="가격" v="해당 없음" sub={c.memo} /></div>{when}</div>;
  const Row = ({ k, v, sub, strong }) => (
    <div className="flex items-baseline gap-2 border-t border-slate-200 py-1.5 first:border-t-0">
      <span className="text-[14px] text-slate-600">{k}{sub && <span className="block text-[12px] text-slate-500">{sub}</span>}</span>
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
        <div className="flex items-baseline"><span className="flex items-center gap-1 text-[13px] text-slate-600">보증금{(pa || c.depAsm) && <Est />}</span><b className={cx('ml-auto font-bold tracking-tight', big ? 'text-[19px]' : 'text-[17px]')}>{won(c.dep)}</b></div>
        <div className="mt-1">
          <Row k="① 계약금" sub={`계약 때 · 현금 ${Math.round(r.depRatio * 100)}%`} v={won(r.contractCash)} />
          <Row k="② 최대 대출 가능" sub={`입주 때 · 보증금의 ${Math.round(r.loanRatio * 100)}% · 한도 ${won(r.loanLimit ?? r.loanAmt)}`} v={won(r.loanAmt)} />
          {r.deferAmt > 0 && <Row k="나중에 내는 보증금" sub={`30%는 퇴거 때까지 미룸 · 이자 월 ${fmt1(r.deferInt)}만`} v={won(r.deferAmt)} />}
          <Row k="③ 잔액 (내 현금)" sub={r.furn > 0 ? `입주 때 · 가구·이사 ${won(r.furn)} 별도` : '입주 때 · 잔금 중 대출 외'} v={r.balanceCash > 0 ? won(r.balanceCash) : '0원'} strong />
        </div>
      </div>
      <Box k="월 주거비 (이자·관리비 포함)" v={`${fmt1(r.monthly)}만`} sub={`월세 ${fmt1(c.rent)} + 이자 ${fmt1(r.interest + r.deferInt)} + 관리비 ${fmt1(r.mgmt)}만${c.mgmtAsm ? '(추정)' : ''}`} asm={pa} />
      {when}
    </div>
  );
}

// 목록 카드 = 1차 선정용: 위치 · 도면 · 면적 · 총 보증금 · 입주 시기 · 월 주거비. 나머지는 눌러서 상세(2차)에서.
// 길게 누르기(0.5초) · 오른쪽 클릭 → 빠른 메뉴. 움직이면(스크롤) 취소
function useLongPress(fn) {
  const t = useRef(null), at = useRef(null), fired = useRef(false);
  const stop = () => { clearTimeout(t.current); t.current = null; };
  return {
    onPointerDown: e => { if (e.button > 0) return; fired.current = false; at.current = [e.clientX, e.clientY]; stop(); t.current = setTimeout(() => { fired.current = true; navigator.vibrate?.(15); fn(); }, 500); },
    onPointerMove: e => { if (t.current && at.current && Math.hypot(e.clientX - at.current[0], e.clientY - at.current[1]) > 10) stop(); },
    onPointerUp: stop, onPointerCancel: stop, onPointerLeave: stop,
    onContextMenu: e => { e.preventDefault(); stop(); fired.current = true; fn(); },
    onClickCapture: e => { if (fired.current && e.currentTarget.contains(e.target)) { e.stopPropagation(); e.preventDefault(); } fired.current = false; },
  };
}
function QuickMenu({ c, fav, onFav, onOpen, compare, onCompare, onClose }) {
  const [msg, setMsg] = useState('');
  const share = async () => { const { viewLink } = await import('./sharex.jsx'); const { sendLink } = await import('./backup.jsx'); sendLink(`청약맵 · ${c.name}`, await viewLink([c.id]), t => setMsg(t)); };
  const Item = ({ icon, children, onClick }) => <button type="button" onClick={onClick} className="flex min-h-[52px] w-full items-center gap-3 rounded-xl px-3 text-left text-[15px] font-semibold hover:bg-slate-50"><Ico n={icon} className="size-5 text-slate-500" />{children}</button>;
  return (
    <Sheet open onClose={onClose} title={c.name}>
      <div className="-mx-2">
        <Item icon="star" onClick={() => { onFav(); onClose(); }}>{fav ? '관심 빼기' : '관심 단지로'}</Item>
        {compare !== undefined && <Item icon="list" onClick={() => { onCompare(); onClose(); }}>{compare ? '비교에서 빼기' : '비교에 넣기'}</Item>}
        <Item icon="share" onClick={share}>이 단지 보내기</Item>
        <Item icon="chev" onClick={() => { onClose(); onOpen?.(); }}>상세 보기</Item>
      </div>
      {msg && <p className="mt-1 text-center text-[13px] font-semibold text-green-600">{msg}</p>}
    </Sheet>);
}

export function ComplexCard({ c, r, fav, onFav, onOpen, compare, onCompare }) {
  const dim = r.excluded || (r.hasPrice && !r.feasible);
  const [big, setBig] = useState(false);
  const [menu, setMenu] = useState(false);
  const lp = useLongPress(() => setMenu(true));
  const [svcOn] = useSvc();
  const a = k => c.assumed?.[k];
  const rm = roomsOf(c), live = !!c.liveFrom, pa = a('price') || c.depAsm;
  const Stat = ({ k, v, sub, asm, hi }) => (
    <div className="min-w-0">
      <div className="flex items-center gap-1 text-[13px] text-slate-600">{k}{asm && <Est />}</div>
      <div className={cx('truncate font-bold tracking-tight', hi ? 'text-[18px] text-brand-600' : 'text-[16px]')}>{v}</div>
      {sub && <div className="text-[13px] leading-snug text-slate-600">{sub}</div>}
    </div>);
  return (
    <Card className={cx('cursor-pointer select-none transition active:scale-[.99] [-webkit-touch-callout:none]', dim && 'dim-card')} onClick={onOpen} {...lp}>
      {menu && <span onClick={e => e.stopPropagation()} onPointerDown={e => e.stopPropagation()} onContextMenu={e => e.stopPropagation()}><QuickMenu c={c} fav={fav} onFav={onFav} onOpen={onOpen} compare={compare} onCompare={onCompare} onClose={() => setMenu(false)} /></span>}
      <div className="flex items-center gap-2">
        {compare !== undefined && <label onClick={e => e.stopPropagation()} className="-my-2 -ml-2 grid size-11 shrink-0 cursor-pointer place-items-center"><input type="checkbox" checked={compare} onChange={onCompare} className="size-5 accent-brand-600" aria-label="비교에 추가" /></label>}
        {r.rank ? <span className="w-5 shrink-0 text-center text-[17px] font-bold text-brand-600">{r.rank}</span> : <span className="shrink-0 text-[13px] font-bold text-slate-500">{c.pan === '후순위' ? '' : r.excluded ? '제외' : '패스'}</span>}
        <h3 className="min-w-0 flex-1 text-[16px] font-bold leading-snug tracking-tight break-keep line-clamp-2"><button type="button" onClick={e => { e.stopPropagation(); onOpen?.(); }} className="text-left focus-visible:underline">{c.name}</button></h3>
        <button onClick={e => { e.stopPropagation(); onFav(); }} className={cx('-my-2 -mr-2 grid size-11 shrink-0 place-items-center', fav ? 'text-amber-400' : 'text-slate-300')} aria-label={fav ? '관심 빼기' : '관심'} aria-pressed={fav}><Icon.star className="size-6" /></button>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-1.5">
        <PanBadge pan={c.pan} size="sm" />
        <VerdictChip c={c} r={r} />
        <OfferChip c={c} />
        {live && <span className="shrink-0 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[12px] font-bold text-emerald-700">공고 확정</span>}
      </div>
      {/* 위치는 길면 말줄임, 출퇴근 시간은 항상 보이게 (큰 글씨에서도) */}
      <p className="mt-1 flex min-w-0 items-baseline gap-1 text-[14px] text-slate-600">
        <span className="min-w-0 truncate"><Ico n="pin" className="text-brand-600" /> {c.area.replace(/^서울 (?!\()/, '')} · {c.st ? `${c.st}역 ${c.walkMode || '도보'} ${c.walk}분` : `역 ${c.walk}분`}{a('walk') && '(추정)'}</span>
        {r.mainName && <span className="shrink-0 whitespace-nowrap">· {r.mainName.replace(/역$/, '')} <b className="text-slate-800">{r.mainTime ?? '-'}분</b>{r.mainSrc === 'est' ? '(추정)' : ''}</span>}
      </p>
      <div className="mt-2.5 flex gap-3">
        {c.planImg
          ? <button type="button" onClick={e => { e.stopPropagation(); setBig(true); }} className="h-[76px] w-[84px] shrink-0 rounded-lg bg-white p-1 ring-1 ring-slate-200" aria-label="평면도 크게 보기"><PlanThumb c={c} mini /></button>
          : <div className="h-[76px] w-[84px] shrink-0 rounded-lg bg-white p-1 ring-1 ring-slate-200" aria-hidden="true"><PlanThumb c={c} mini /></div>}
        {big && <PlanViewer c={c} onClose={() => setBig(false)} onInfo={() => { setBig(false); onOpen?.(); }} infoLabel="단지 상세" />}
        <div className="grid min-w-0 flex-1 grid-cols-2 gap-x-3 gap-y-1.5">
          {svcOn
            ? <Stat k={`면적 · ${Math.round(py(c.size))}평`} v={<>{c.size}형 <SvcTag c={c} className="text-[0.85em]" /></>} sub={rm.short} asm={a('size')} />
            : <Stat k="면적" v={`${c.size}㎡ · ${Math.round(py(c.size))}평`} sub={rm.short} asm={a('size')} />}
          <Stat hi k="총 보증금" v={r.hasPrice ? won(c.dep) : '-'} asm={r.hasPrice && pa} />
          <Stat k="입주 시기" v={ym(c.movein)} asm={!live} />
          <Stat hi k="월 주거비" v={r.hasPrice ? `${fmt1(r.monthly)}만` : '-'} asm={r.hasPrice && pa} />
        </div>
      </div>
      {r.hasPrice && <p className="tnum mt-2 border-t border-slate-100 pt-2 text-[13px] text-slate-600">월세 {fmt1(c.rent)} + 이자 {fmt1(r.interest + r.deferInt)} + 관리비 {fmt1(r.mgmt)}만</p>}
    </Card>
  );
}

// 좌우로 밀기: 가로로 70px 넘게, 세로보다 2배 넘게 움직였을 때만. 지도·가로 스크롤 표·입력칸 위에서는 무시
export function useSwipe(onLeft, onRight) {
  const st = useRef(null);
  return {
    onTouchStart: e => { const t = e.touches[0]; st.current = e.touches.length === 1 && !e.target.closest?.('.leaflet-container, .overflow-x-auto, .overflow-x-scroll, input, textarea, select, [data-noswipe]') ? [t.clientX, t.clientY] : null; },
    onTouchEnd: e => {
      const s = st.current; st.current = null; if (!s) return;
      const t = e.changedTouches[0], dx = t.clientX - s[0], dy = t.clientY - s[1];
      if (Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy)) (dx < 0 ? onLeft : onRight)();
    },
  };
}

// 목록 간단히 보기: 순위 · 이름 · 판정 · 월 주거비 한 줄 (길게 누르기·비교 체크·관심 별은 그대로)
export function ComplexRow({ c, r, fav, onFav, onOpen, compare, onCompare }) {
  const [menu, setMenu] = useState(false);
  const lp = useLongPress(() => setMenu(true));
  const dim = r.excluded || (r.hasPrice && !r.feasible), pa = c.assumed?.price || c.depAsm;
  return (
    <div onClick={onOpen} {...lp}
      className={cx('flex min-h-[52px] cursor-pointer select-none items-center gap-2 bg-white px-2 [-webkit-touch-callout:none] active:bg-slate-50', dim && 'dim-card')}>
      {menu && <span onClick={e => e.stopPropagation()} onPointerDown={e => e.stopPropagation()} onContextMenu={e => e.stopPropagation()}><QuickMenu c={c} fav={fav} onFav={onFav} onOpen={onOpen} compare={compare} onCompare={onCompare} onClose={() => setMenu(false)} /></span>}
      {compare !== undefined && <label onClick={e => e.stopPropagation()} className="grid size-11 shrink-0 cursor-pointer place-items-center"><input type="checkbox" checked={compare} onChange={onCompare} className="size-5 accent-brand-600" aria-label={`${c.name} 비교에 넣기`} /></label>}
      <span className={cx('w-6 shrink-0 text-center font-bold', r.rank ? 'text-[15px] text-brand-600' : 'text-[12px] text-slate-500')}>{r.rank || (c.pan === '후순위' ? '' : r.excluded ? '제외' : '패스')}</span>
      <span className="min-w-0 flex-1">
        <button type="button" onClick={e => { e.stopPropagation(); onOpen?.(); }} className="block max-w-full truncate text-left text-[15px] font-bold leading-tight focus-visible:underline">{c.name}</button>
        <span className="mt-0.5 flex items-center gap-1 overflow-hidden"><VerdictChip c={c} r={r} /><OfferChip c={c} />{c.liveFrom && <span className="shrink-0 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[12px] font-bold text-emerald-700">공고 확정</span>}</span>
      </span>
      <span className="shrink-0 text-right"><b className={cx('block text-[15px] font-bold text-brand-600', r.hasPrice && pa && 'asm rounded px-1')}>{r.hasPrice ? `${fmt1(r.monthly)}만` : '-'}</b><span className="block text-[12px] text-slate-500">월 주거비</span></span>
      <button onClick={e => { e.stopPropagation(); onFav(); }} className={cx('grid size-11 shrink-0 place-items-center', fav ? 'text-amber-400' : 'text-slate-300')} aria-label={fav ? '관심 빼기' : '관심'} aria-pressed={fav}><Icon.star className="size-5" /></button>
    </div>);
}

// 이번 공고 공급 호수 (공고문 표에서 읽은 값). 바로 입주할 집이 0이면 "예비만"
export function OfferChip({ c }) {
  const o = c.offer; if (!o) return null;
  return o.now === 0
    ? <span className="shrink-0 rounded-full bg-amber-50 px-1.5 py-0.5 text-[12px] font-bold text-amber-800" title={`바로 입주할 집 없음 · 예비입주자 ${o.wait}명`}>예비만 {o.wait}명</span>
    : <span className="shrink-0 rounded-full bg-slate-100 px-1.5 py-0.5 text-[12px] font-bold text-slate-700" title={`바로 입주 ${o.now}${o.wait ? ` · 예비 ${o.wait}` : ''}`}>이번 {o.n}호</span>;
}
export function OfferNote({ c }) {
  const o = c.offer; if (!o) return null;
  return <p className={cx('mt-1.5 text-[13px]', o.now === 0 ? 'text-amber-800' : 'text-slate-600')}>
    이번 공고 신혼부부 {o.n}호: {o.now === 0 ? `바로 입주할 집은 없고 예비입주자 ${o.wait}명을 뽑아요 (빈집이 생기면 순번대로).` : `바로 입주 ${o.now}호${o.wait ? ` · 예비입주자 ${o.wait}명` : ''}.`}
    {(() => { const w = o.wait > 0 && waitRate(c.id), m = w && monthsFor(o.wait, w); return m ? <> 지난 예비자 공급 속도(한 달 약 {Math.round(w.perMonth * 10) / 10}번)면 예비 {o.wait}번까지 약 {m}개월이에요 <Est /></> : null; })()}
  </p>;
}

// 추정값 표시: 작은 "추정" 꼬리표 (배경 전체를 칠하지 않음)
export const Est = () => <span className="rounded bg-asm px-1 text-[12px] font-bold leading-[15px] text-amber-800 ring-1 ring-asm-line/60">추정</span>;

export function Leg({ l }) {
  if (l[0] === 'W') return <Row color="#9ca3af" dashed="dotted" icon={<Icon.walk className="size-4" />} tag="도보" title={`${l[2]}${l[2].endsWith(')') ? '' : '역'}까지 걷기`} min={l[1]} />;
  if (l[0] === 'S') { const L = LINES[l[1]]; return <Row color={L.color} dashed={L.planned ? 'dashed' : null} icon={<Icon.train className="size-4" />} tag={L.name.replace('(2031 개통 예정)', '')} title={`${l[2]} → ${l[3]}`} sub={`${l[5]}정거장${L.planned ? ' · 개통 예정' : ''}`} min={l[4]} />; }
  const col = BUS[l[1]] || '#3D5BAB';
  return <Row color={col} dashed="dashed" icon={<Icon.bus className="size-4" />} tag={`${l[1]}버스`} title={`${l[3] === '@' ? '단지 앞' : l[3] + '역'} → ${l[4]}역`} sub={l[2]} min={l[5]} />;
}
// 노선 색 바탕 위 글자: 흰 글씨 대비가 4.5:1 안 되면 검은 글씨 (노선 색은 공식 색 그대로)
export function inkOn(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return '#fff';
  const L = [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const lum = 0.2126 * L[0] + 0.7152 * L[1] + 0.0722 * L[2];
  return 1.05 / (lum + 0.05) >= 4.5 ? '#fff' : '#111827';
}
function Row({ color, dashed, icon, tag, title, sub, min }) {
  return (
    <li className="relative flex items-center gap-3 py-2 pl-7">
      <span className="absolute left-[11px] top-0 h-full" style={{ borderLeft: `4px ${dashed || 'solid'} ${color}` }} />
      <span className="absolute left-0 flex size-[26px] items-center justify-center rounded-full ring-2 ring-white" style={{ background: color, color: inkOn(color) }}>{icon}</span>
      <span className="shrink-0 rounded-md px-1.5 py-0.5 text-[12px] font-bold" style={{ background: color, color: inkOn(color) }}>{tag}</span>
      <span className="min-w-0 flex-1 text-[15px]">{title}{sub && <span className="ml-1 text-[13px] text-slate-500">{sub}</span>}</span>
      <span className="text-sm font-bold">{min}분</span>
    </li>
  );
}

// 손잡이를 아래로 끌어 닫기: 90px 넘게 내리거나 빠르게 튕기면 닫고, 아니면 제자리로. 위로는 끌리지 않는다
function useSheetDrag(panel, onClose) {
  const s = useRef(null);
  const end = close => e => {
    const a = s.current, el = panel.current; if (!a || !el || e.pointerId !== a.id) return;
    s.current = null;
    const dy = Math.max(0, e.clientY - a.y);
    if (close && dy > 12 && (dy > 90 || dy / Math.max(1, e.timeStamp - a.t) > 0.5)) return onClose();
    el.style.transition = 'transform 200ms var(--ease-out)'; el.style.transform = '';
  };
  return {
    onPointerDown: e => { if (s.current || e.button > 0) return; s.current = { id: e.pointerId, y: e.clientY, t: e.timeStamp }; e.currentTarget.setPointerCapture?.(e.pointerId); const el = panel.current; el.style.animation = 'none'; el.style.transition = 'none'; },
    onPointerMove: e => { const a = s.current; if (a && e.pointerId === a.id) panel.current.style.transform = `translateY(${Math.max(0, e.clientY - a.y)}px)`; },
    onPointerUp: end(true), onPointerCancel: end(false),
  };
}

export function Sheet({ open, onClose, children, title, wide }) {
  useEffect(() => { if (!open) return; const f = e => e.key === 'Escape' && onClose(); addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [open, onClose]);
  // 열리면 시트로 초점을 옮기고, 닫히면 연 버튼으로 돌려준다
  const panel = useRef(null);
  useEffect(() => { if (!open) return; const back = document.activeElement; panel.current?.focus({ preventScroll: true }); return () => back?.focus?.({ preventScroll: true }); }, [open]);
  const drag = useSheetDrag(panel, onClose);
  if (!open) return null;
  // body 로 띄운다: 부모에 backdrop-blur·transform 이 있으면 fixed 가 그 안에 갇혀 잘리기 때문
  return createPortal(
    <div className="fixed inset-0 z-[1000] flex items-end justify-center anim-fade bg-slate-900/40 lg:items-center lg:p-6" onClick={onClose}>
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined} className={cx('anim-up sheet-scroll outline-none max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white px-5 pb-10 pt-3 lg:max-h-[88vh] lg:rounded-3xl lg:px-7 lg:pb-8', wide && 'lg:max-w-3xl')} onClick={e => e.stopPropagation()}>
        {/* 손잡이: 잡고 아래로 끌면 닫힌다 (누르는 닫기 버튼은 따로 있다) */}
        <div {...drag} aria-hidden="true" className="-mx-5 -mt-3 flex h-7 cursor-grab touch-none items-center justify-center lg:hidden"><span className="h-1.5 w-10 rounded-full bg-slate-300" /></div>
        {/* 제목이 없으면(단지 상세) 닫기를 첫 줄 오른쪽에 겹쳐 빈 줄을 없앤다 */}
        <div className={title ? 'mb-1 flex items-center justify-between gap-3' : 'relative z-20 flex h-0 justify-end'}>{title && <h2 className="min-w-0 text-lg font-bold">{title}</h2>}<button onClick={onClose} className="hit grid size-9 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200" aria-label="닫기"><Icon.close className="size-5" /></button></div>
        {children}
      </div>
    </div>
  , document.body);
}

export const Seg = ({ items, value, onChange, label = v => v }) => (
  <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
    {items.map(v => <button key={v} onClick={() => onChange(v)} className={cx('shrink-0 rounded-full px-3 py-1.5 text-[14px] font-semibold ring-1 transition', value === v ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-600 ring-slate-200')}>{label(v)}</button>)}
  </div>
);

export const AsmLegend = () => <span className="inline-flex items-center gap-1.5 text-[13px] text-slate-600"><Est /> = 공고로 확인 안 된 값</span>;
export { ym };

// 확인 링크: 공고문 원문, 역까지 도보 경로(카카오맵), 단지 위치
export const walkUrl = c => { const s = STATIONS[c.st]; return c.lat && s ? `https://map.kakao.com/link/by/walk/${encodeURIComponent(c.name)},${c.lat},${c.lng}/${encodeURIComponent(c.st + '역')},${s[0]},${s[1]}` : null; };
export function QuickLinks({ c }) {
  const L = [
    c.priceUrl && ['공고문 원문', c.priceUrl, c.priceSrc],
    walkUrl(c) && [`${c.st}역까지 도보 경로`, walkUrl(c), c.assumed?.walk ? '앱의 도보 시간은 추정 · 지도로 확인' : '카카오맵'],
  ].filter(Boolean);
  if (!L.length) return null;
  return <div className="mt-2 grid gap-1.5 sm:grid-cols-2">{L.map(([t, u, sub]) =>
    <a key={u} href={u} target="_blank" rel="noopener" className="flex min-w-0 items-center gap-2 rounded-xl bg-white px-3.5 py-2.5 ring-1 ring-slate-200 hover:bg-slate-50">
      <span className="min-w-0 flex-1"><b className="block text-[14px] text-slate-800">{t}</b><span className="block truncate text-[13px] text-slate-500">{sub}</span></span><Ico n="external" className="text-slate-400" /></a>)}</div>;
}

// 빈 화면: 동그란 바탕 위 아이콘 + 제목·설명 + "시작하기" 버튼 (그림은 코드로 그린 선 아이콘)
export function EmptyState({ icon = 'search', title, children, action, onAction, className }) {
  return (
    <div className={cx('flex flex-col items-center px-4 py-8 text-center', className)}>
      <div className="relative grid size-20 place-items-center" aria-hidden="true">
        <span className="absolute inset-0 rounded-full bg-brand-50" />
        <span className="absolute inset-2 rounded-full bg-white ring-1 ring-brand-100" />
        <span className="absolute -right-0.5 top-2 size-3 rounded-full bg-amber-300" />
        <span className="absolute bottom-3 left-0 size-2 rounded-full bg-brand-500/40" />
        {(() => { const I = Icon[icon]; return <I className="relative size-8 text-brand-600" />; })()}
      </div>
      <b className="mt-3 text-[15px] text-slate-800">{title}</b>
      {children && <p className="mt-1 max-w-xs text-[14px] leading-relaxed text-slate-600">{children}</p>}
      {action && <button type="button" onClick={onAction} className="mt-3 min-h-[44px] rounded-xl bg-brand-600 px-5 text-[14px] font-bold text-white">{action}</button>}
    </div>);
}
