// 같은 공고(회차) 단지 함께 보기: 같은 공급처·접수일·제도. 순위대로 한 줄씩, 최대 3곳 골라 비교 표로
import { useState } from 'react';
import { applyFixed } from './overlay.js';
import { fmt1 } from './calc.js';
import { sameRound } from './todof.js';
import { PROG_NAME, progOf } from './elig.js';
import { VerdictChip } from './me.jsx';
import { Sheet, cx } from './ui.jsx';

const key = r => r.tier * 1e7 + (r.rank ?? 1e6 + (r.savedNeeded ?? 0));
export function RoundButton({ c, R, className, label }) {
  const [on, setOn] = useState(false);
  const L = sameRound(c);
  if (L.length < 2) return null;
  return <>
    <button type="button" onClick={() => setOn(true)} className={className || 'mt-2 flex min-h-[44px] w-full items-center justify-between rounded-xl bg-white px-3 text-[14px] font-semibold text-slate-700 ring-1 ring-slate-200'}>
      {label || <><span>같은 공고 단지 {L.length}곳 함께 보기</span><span className="text-[12.5px] font-normal text-slate-500">{c.apply}{applyFixed(c) ? '' : ' (추정)'}</span></>}
    </button>
    {on && <RoundSheet c={c} L={L} R={R} onClose={() => setOn(false)} />}
  </>;
}

function RoundSheet({ c, L, R, onClose }) {
  const [pick, setPick] = useState(() => new Set([c.id]));
  const list = [...L].sort((a, b) => key(R[a.id]) - key(R[b.id]));
  const tog = id => setPick(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.size < 3 ? n.add(id) : alert('최대 3곳까지 비교할 수 있어요'); return n; });
  const go = () => { onClose(); dispatchEvent(new CustomEvent('cy-compare', { detail: [...pick] })); };
  return (
    <Sheet open onClose={onClose} title={`같은 공고 · ${c.sup} ${PROG_NAME[progOf(c)] || ''}`}>
      <p className="text-[13px] text-slate-600">접수 {c.apply}{applyFixed(c) ? ' (공고 기준)' : ' · 예년 일정으로 추정한 날짜라, 실제 공고에 어느 단지가 들어갈지는 공고문에서 확인해야 해요'}. 순위순이에요. 최대 3곳 골라 나란히 비교해요.</p>
      <ul className="mt-2 divide-y divide-slate-100">{list.map(x => { const r = R[x.id], on = pick.has(x.id);
        return <li key={x.id}><label className="flex min-h-[56px] cursor-pointer items-center gap-2.5 py-1.5">
          <input type="checkbox" checked={on} onChange={() => tog(x.id)} className="size-5 shrink-0 accent-brand-600" />
          <span className={cx('w-6 shrink-0 text-center font-extrabold', r.rank ? 'text-[15px] text-brand-600' : 'text-[11.5px] text-slate-500')}>{r.rank || '패스'}</span>
          <span className="min-w-0 flex-1"><b className={cx('block truncate text-[14.5px]', x.id === c.id && 'text-brand-600')}>{x.name}{x.id === c.id ? ' (지금 단지)' : ''}</b>
            <span className="mt-0.5 flex items-center gap-1.5 text-[12.5px] text-slate-600"><VerdictChip c={x} r={r} />{r.mainName && <span className="truncate">{r.mainName.replace(/역$/, '')} {r.mainTime ?? '-'}분</span>}</span></span>
          <span className="shrink-0 text-right"><b className={cx('block text-[15px] font-extrabold', (x.assumed?.price || x.depAsm) && 'asm rounded px-1')}>{r.hasPrice ? `${fmt1(r.monthly)}만` : '-'}</b><span className="block text-[11.5px] text-slate-500">월 주거비</span></span>
        </label></li>; })}</ul>
      <button type="button" disabled={pick.size < 2} onClick={go} className="sticky bottom-0 mt-3 min-h-[48px] w-full rounded-xl bg-brand-600 text-[15px] font-bold text-white disabled:bg-slate-300 disabled:text-slate-600">{pick.size < 2 ? '2곳 이상 고르세요' : `고른 ${pick.size}곳 나란히 비교`}</button>
    </Sheet>);
}
