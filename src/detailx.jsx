// 상세 화면 보조: 핵심 숫자 줄 · 접는 칸 · 금리 바꿔보기 · 후기 바로가기
import { useEffect, useState } from 'react';
import { fmt1 } from './calc.js';
import { RATE_PRESETS, RATE_SRC } from './config.js';
import { useSettings } from './prefs.js';
import { ls } from './route.js';
import { APT } from './apt.js';
import { latestComp } from './compui.jsx';
import { cx, Ico, Est } from './ui.jsx';
import { vsNow, vsShort } from './flow.js';

// 맨 위 큰 숫자 3개: 월 주거비 · 최근 경쟁률 · 직장까지
export function KeyNumbers({ c, r, onTab }) {
  const l = latestComp(c);
  const { S } = useSettings();
  const dv = r.hasPrice ? vsNow(r.monthly, S.cur) : null;
  const cells = [
    ['월 주거비', r.hasPrice ? `${fmt1(r.monthly)}만` : '-', r.hasPrice && (c.assumed?.price || c.mgmtAsm), 'money', dv != null ? vsShort(dv) : null, dv],
    ['최근 경쟁률', l ? `${l.ratio >= 100 ? Math.round(l.ratio) : l.ratio}:1` : '-', false, null, l ? (l.mine ? `신혼 · ${l.round.replace('-', '년 ')}차` : `${l.tier} 참고`) : '자료 없음'],
    [r.mainName ? `${r.mainName}까지` : '직장까지', r.mainTime != null ? `${r.mainTime}분` : '-', r.mainSrc === 'est', 'way'],
  ];
  return <div className="mt-3 grid grid-cols-3 gap-1.5">{cells.map(([k, v, asm, tab, sub, dv]) =>
    <button key={k} type="button" onClick={() => tab && onTab(tab)} className={cx('rounded-xl bg-slate-50 px-2 py-2.5 text-center', tab && 'hover:bg-slate-100')}>
      <div className="truncate text-[12px] text-slate-600">{k}</div>
      <div className="mt-0.5 flex items-center justify-center gap-1 text-[19px] font-bold tracking-tight">{v}{asm && <Est />}</div>
      {sub && <div className={cx('truncate text-[12px]', dv == null ? 'text-slate-500' : dv <= 0 ? 'font-semibold text-emerald-700' : 'font-semibold text-red-600')}>{sub}</div>}
    </button>)}</div>;
}

// 접는 칸: 열림 상태를 기억 (localStorage 'cy_fold')
// 다른 곳에서 펼치기: openFold(id). 이때 연 것은 기억하지 않는다. box = 흰 상자 모양 머리줄 (자금 탭)
export const openFold = id => dispatchEvent(new CustomEvent('cy-fold', { detail: id }));
// 접힌 칸이면 펼치고 그 자리로 옮겨 간다 (화면 요소 id = 접는 칸 id)
export const jumpTo = id => { openFold(id); requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }))); };
export function Fold({ id, title, sum, children, def = true, box }) {
  const [st, set] = useState(() => ls.get('fold', {}));
  const open = st[id] ?? def;
  useEffect(() => { const f = e => { if (e.detail === id) set(s => ({ ...s, [id]: true })); }; addEventListener('cy-fold', f); return () => removeEventListener('cy-fold', f); }, [id]);
  const toggle = () => { const n = { ...ls.get('fold', {}), [id]: !open }; set(n); ls.set('fold', n); };
  return (
    <section className="mt-3">
      <button type="button" onClick={toggle} aria-expanded={open} className={cx('flex w-full items-center gap-2 text-left', box ? 'min-h-[52px] rounded-2xl bg-white px-4 py-2 ring-1 ring-slate-200/70' : 'min-h-[44px] rounded-xl px-1 py-1.5')}>
        <b className="shrink-0 text-[15px]">{title}</b>{!open && sum && <span className="min-w-0 flex-1 truncate text-[13px] text-slate-500">{sum}</span>}
        <Ico n={open ? 'chevUp' : 'chevDown'} className="ml-auto text-slate-400" />
      </button>
      {open && <div className={box ? '[&>*:first-child]:mt-2' : '[&>*:first-child]:mt-1'}>{children}</div>}
    </section>);
}

// 금리 바꿔보기: 전역 금리(자금 탭과 같은 값)를 바꾸면 순위·월 주거비가 모두 다시 계산된다
export function RateBox({ c, r }) {
  const { S, setS } = useSettings();
  // 보증금 4억 초과는 버팀목이 안 돼 은행 금리(4.5%)보다 낮게 계산하지 않는다 → 표도 실제로 쓰는 금리(r.rate) 기준
  const now = r.rate, at = rate => c.rent + r.loanAmt * rate / 100 / 12 + r.deferInt + (r.mgmt || 0);
  const rows = [-1, 0, 1, 2].map(d => Math.round((now + d) * 10) / 10).filter(x => x > 0);
  const set = v => setS({ ...S, rate: Math.round(v * 10) / 10 });
  return (
    <div className="mt-3 rounded-2xl bg-slate-50 p-3.5">
      <div className="flex items-baseline justify-between"><b className="text-[15px]">금리 바꿔보기</b><span className="text-[13px] text-slate-500">대출 {fmt1(r.loanAmt / 1e4)}억 기준</span></div>
      <div className="mt-2 flex flex-wrap gap-1.5">{RATE_PRESETS.map(([v, t]) =>
        <button key={v} onClick={() => set(v)} className={cx('rounded-full px-2.5 py-1 text-[13px] font-semibold ring-1', S.rate === v ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-600 ring-slate-200')}>{v}% <span className="font-normal opacity-80">{t}</span></button>)}</div>
      <div className="mt-2 flex items-center gap-2"><input type="range" min={1} max={6} step={0.1} value={S.rate} onChange={e => set(+e.target.value)} className="flex-1 accent-brand-600" aria-label="대출 금리" /><b className="w-12 text-right text-brand-600">{S.rate}%</b></div>
      {now !== S.rate && <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-[13px] text-amber-900">보증금이 4억을 넘어 버팀목이 안 되는 단지예요. {S.rate}% 대신 은행 전세대출 {now}%로 계산해요.</p>}
      <table className="mt-2 w-full text-[14px]"><tbody>{rows.map(x =>
        <tr key={x} className={cx('border-t border-slate-200', x === now && 'font-bold text-brand-700')}><td className="py-1">금리 {x}%</td><td className="text-right">이자 {fmt1(r.loanAmt * x / 1200)}만</td><td className="text-right">월 {fmt1(at(x))}만</td><td className="w-16 text-right text-slate-500">{x === now ? '지금' : `${at(x) > at(now) ? '+' : ''}${fmt1(at(x) - at(now))}`}</td></tr>)}</tbody></table>
      <p className="mt-1.5 text-[13px] text-slate-500">여기서 바꾼 금리는 자금 탭과 같은 값이라 모든 단지의 순위·월 주거비가 같이 바뀌어요.</p>
      <p className="mt-1 text-[12px] text-slate-500">금리 기준: <a href={RATE_SRC[1]} target="_blank" rel="noopener" className="underline">{RATE_SRC[0]}</a>. 자녀가 있으면 0.3~0.7%p 더 낮아져요.</p>
    </div>);
}

// 실거주 후기 바로가기 (검색 결과로 연결: 단지 페이지 주소가 바뀌어도 깨지지 않게)
export function ReviewLinks({ c }) {
  const name = (APT[c.id]?.kname || c.name).replace(/\(.*?\)|아파트$/g, '').trim();
  const dong = (c.sub || '').split('·')[0].trim();
  const q = encodeURIComponent(name);
  const L = [
    ['네이버 부동산', `https://m.land.naver.com/search/result/${q}`, '시세·단지 정보·주민 댓글'],
    ['호갱노노', `https://hogangnono.com/search?q=${q}`, '실거주 리뷰·일조·소음'],
    ['블로그 후기', `https://search.naver.com/search.naver?ssc=tab.blog.all&query=${encodeURIComponent(`${name} ${dong} 행복주택 후기`)}`, '입주·생활 후기 검색'],
    ['유튜브 임장', `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} 임장`)}`, '단지·주변 영상'],
  ];
  return (
    <div className="mt-4 rounded-2xl bg-slate-50 p-3.5">
      <b className="text-[15px]">실거주 후기</b><span className="ml-1.5 text-[13px] text-slate-500">숫자로 안 나오는 소음·관리 상태는 후기가 정확해요</span>
      <div className="mt-2 grid grid-cols-2 gap-1.5">{L.map(([t, u, sub]) =>
        <a key={t} href={u} target="_blank" rel="noopener" className="rounded-xl bg-white px-3 py-2 ring-1 ring-slate-200 hover:bg-slate-50"><b className="flex items-center gap-1 text-[14px]">{t} <Ico n="external" className="text-slate-400" /></b><span className="block truncate text-[12px] text-slate-500">{sub}</span></a>)}</div>
    </div>);
}
