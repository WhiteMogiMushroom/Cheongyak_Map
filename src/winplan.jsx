// 당첨 뒤 일정표: 계약 → 이사 알리기 → 대출 → 이사 예약 → 입주·잔금 → 전입신고
import { moneyAt, won, md, daysUntil, tenureOf } from './calc.js';
import { useMe } from './me.jsx';
import { useSettings } from './prefs.js';
import { winSteps, winIcs, renewSteps } from './flow.js';
import { cx, Ico } from './ui.jsx';

export function WinPlan({ c, e, ops }) {
  const { S } = useSettings();
  const { P } = useMe();
  if (!c?.dep) return null;
  const r = moneyAt(c, S, S.loan);
  const steps = winSteps(c, r);
  const after = renewSteps(c, tenureOf(c), (P?.kids || 0) > 0);
  const ck = e.done || {};
  const ics = () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([winIcs(c, [...steps, ...after])], { type: 'text/calendar' }));
    a.download = `청약맵-${c.name}-입주일정.ics`; a.click();
  };
  const next = steps.find(x => !ck[x.k]);
  return (
    <details open className="mt-2 rounded-lg bg-green-50/60 px-3 py-2 ring-1 ring-green-100">
      <summary className="cursor-pointer text-[13.5px] font-bold text-green-800">당첨 뒤 일정 {steps.filter(x => ck[x.k]).length}/{steps.length}{next && <span className="font-normal text-green-700"> · 다음: {next.t}</span>}</summary>
      <ol className="mt-2 space-y-1.5">{steps.map(x => { const d = daysUntil(x.d); return (
        <li key={x.k} className="flex gap-2">
          <input type="checkbox" checked={!!ck[x.k]} onChange={ev => ops.upd(e.id, { done: { ...ck, [x.k]: ev.target.checked } })} className="mt-1 size-4 shrink-0 accent-green-600" aria-label={x.t} />
          <div className={cx('min-w-0 flex-1', ck[x.k] && 'opacity-50')}>
            <div className="flex flex-wrap items-baseline gap-x-1.5">
              <b className={cx('text-[13.5px]', ck[x.k] && 'line-through')}>{x.t}</b>
              <span className={cx('text-[12.5px]', x.est && 'asm rounded px-1')}>{x.d.slice(0, 4)}.{md(x.d)}{x.est ? ' 추정' : ''}</span>
              {!ck[x.k] && d >= 0 && d <= 30 && <span className="rounded-full bg-red-50 px-1.5 text-[12px] font-bold text-red-600">D-{d}</span>}
            </div>
            <p className="text-[12.5px] text-slate-600">{x.sub}{x.law && <span className="text-slate-500"> · {x.law}</span>}</p>
            {x.money > 0 && <p className="text-[12.5px] font-semibold text-slate-700">{x.k === 'loan' ? '대출' : x.k === 'contract' ? '계약금' : '잔금'} {won(x.money)}{x.cash != null && <> · 그중 내 현금 {won(x.cash)}</>}</p>}
          </div>
        </li>); })}</ol>
      {after.length > 0 && <details className="mt-2 rounded-lg bg-white/70 px-2.5 py-1.5 ring-1 ring-green-100">
        <summary className="flex min-h-[40px] cursor-pointer items-center text-[13px] font-semibold text-green-800">입주 뒤 재계약 일정 ({after.filter(x => x.k.startsWith('renew-') && !x.k.includes('prep')).length}번 · 최장 {after.at(-1).t.match(/\d+/)[0]}년)</summary>
        <ol className="space-y-1 pb-1.5">{after.map(x => <li key={x.k} className="text-[12.5px]"><b className="text-[13px]">{x.t}</b> <span className="asm rounded px-1">{x.d.slice(0, 4)}.{md(x.d)} 추정</span><span className="block text-slate-600">{x.sub}</span></li>)}</ol>
        <a href="https://jugeo.co.kr/blog/guide/public-rental-renewal-guide" target="_blank" rel="noopener" className="block pb-1.5 text-[12px] text-slate-500 underline">근거: 공공임대 재계약 정리 (주거나침반) ↗</a>
      </details>}
      <div className="mt-2 flex items-center justify-between gap-2">
        <p className="text-[12px] text-slate-500">노란 날짜는 예년 일정 기준 추정이에요. 공고문·계약서 날짜로 확인하세요.</p>
        <button type="button" onClick={ics} className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[12.5px] font-bold ring-1 ring-slate-200"><Ico n="cal" />캘린더에 넣기</button>
      </div>
    </details>);
}
