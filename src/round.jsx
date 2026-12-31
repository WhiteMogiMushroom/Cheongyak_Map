// 같은 공고(회차) 단지 함께 보기: 같은 공급처·접수일·제도. 순위대로 한 줄씩, 최대 3곳 골라 비교 표로
import { useState } from 'react';
import { applyFixed } from './overlay.js';
import { fmt1 } from './calc.js';
import { sameRound } from './todof.js';
import { PROG_NAME, progOf } from './elig.js';
import { VerdictChip } from './me.jsx';
import { Sheet, cx } from './ui.jsx';
import { useMe } from './me.jsx';
import { rankFirst } from './firstpick.js';
import { MirinaeButton } from './mirinaeui.jsx';

const key = r => r.tier * 1e7 + (r.rank ?? 1e6 + (r.savedNeeded ?? 0));
export function RoundButton({ c, R, className, label }) {
  const [on, setOn] = useState(false);
  const L = sameRound(c);
  if (L.length < 2) return null;
  return <>
    <button type="button" onClick={() => setOn(true)} className={className || 'mt-2 flex min-h-[44px] w-full items-center justify-between rounded-xl bg-white px-3 text-[14px] font-semibold text-slate-700 ring-1 ring-slate-200'}>
      {label || <><span>같은 공고 단지 {L.length}곳 함께 보기</span><span className="text-[13px] font-normal text-slate-500">{c.apply}{applyFixed(c) ? '' : ' (추정)'}</span></>}
    </button>
    {on && <RoundSheet c={c} L={L} R={R} onClose={() => setOn(false)} />}
  </>;
}

export function RoundSheet({ c, L, R, onClose }) {
  const [pick, setPick] = useState(() => new Set([c.id]));
  const list = [...L].sort((a, b) => key(R[a.id]) - key(R[b.id]));
  const tog = id => setPick(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.size < 3 ? n.add(id) : alert('최대 3곳까지 비교할 수 있어요'); return n; });
  const go = () => { onClose(); dispatchEvent(new CustomEvent('cy-compare', { detail: [...pick] })); };
  return (
    <Sheet open onClose={onClose} title={`같은 공고 · ${c.sup} ${PROG_NAME[progOf(c)] || ''}`}>
      <FirstPick L={L} R={R} />
      <MirinaeButton c={c} />
      <p className="mt-2 text-[13px] text-slate-600">접수 {c.apply}{applyFixed(c) ? ' (공고 기준)' : ' · 예년 일정으로 추정한 날짜라, 실제 공고에 어느 단지가 들어갈지는 공고문에서 확인해야 해요'}. 순위순이에요. 최대 3곳 골라 나란히 비교해요.</p>
      <ul className="mt-2 divide-y divide-slate-100">{list.map(x => { const r = R[x.id], on = pick.has(x.id);
        return <li key={x.id}><label className="flex min-h-[56px] cursor-pointer items-center gap-2.5 py-1.5">
          <input type="checkbox" checked={on} onChange={() => tog(x.id)} className="size-5 shrink-0 accent-brand-600" />
          <span className={cx('w-6 shrink-0 text-center font-bold', r.rank ? 'text-[15px] text-brand-600' : 'text-[12px] text-slate-500')}>{r.rank || '패스'}</span>
          <span className="min-w-0 flex-1"><b className={cx('block truncate text-[15px]', x.id === c.id && 'text-brand-600')}>{x.name}{x.id === c.id ? ' (지금 단지)' : ''}</b>
            <span className="mt-0.5 flex items-center gap-1.5 text-[13px] text-slate-600"><VerdictChip c={x} r={r} />{r.mainName && <span className="truncate">{r.mainName.replace(/역$/, '')} {r.mainTime ?? '-'}분</span>}</span></span>
          <span className="shrink-0 text-right"><b className={cx('block text-[15px] font-bold', (x.assumed?.price || x.depAsm) && 'asm rounded px-1')}>{r.hasPrice ? `${fmt1(r.monthly)}만` : '-'}</b><span className="block text-[12px] text-slate-500">월 주거비</span></span>
        </label></li>; })}</ul>
      <button type="button" disabled={pick.size < 2} onClick={go} className="sticky bottom-0 mt-3 min-h-[48px] w-full rounded-xl bg-brand-600 text-[15px] font-bold text-white disabled:bg-slate-300 disabled:text-slate-600">{pick.size < 2 ? '2곳 이상 고르세요' : `고른 ${pick.size}곳 나란히 비교`}</button>
    </Sheet>);
}

// 1지망 추천: 같은 공고 안에서는 한 곳만 신청 (두 곳 이상 내면 모두 무효)
function FirstPick({ L, R }) {
  const { P, extra } = useMe();
  const rows = rankFirst(L, R, P, id => extra[id]);
  const good = rows.filter(x => x.ok).slice(0, 3);
  const [msg, setMsg] = useState('');
  // 배우자에게 보내기: 휴대폰 공유 창, 없으면 클립보드
  const shareFirst = (c, list) => {
    const text = [`청약맵 1지망 고르기 · ${String(c.next || '').split(' (')[0]} (접수 ${c.apply}${c.applyEnd ? `~${c.applyEnd.slice(5)}` : ''})`,
      ...list.map((x, i) => `${i + 1}. ${x.c.name} — ${x.why.join(' · ')}${x.warn.length ? ` (주의: ${x.warn.join(' · ')})` : ''}`),
      '같은 공고에서는 한 곳만 신청 · 당첨 가능성은 추정', location.origin + location.pathname].join('\n');
    const done = t => { setMsg(t); setTimeout(() => setMsg(''), 3000); };
    if (navigator.share) navigator.share({ title: '청약맵 1지망 고르기', text }).catch(() => {});
    else navigator.clipboard?.writeText(text).then(() => done('복사했어요. 메신저에 붙여 넣으세요')).catch(() => prompt('이 내용을 복사하세요', text));
  };
  return (
    <div className="mb-3 rounded-2xl bg-brand-50 p-3.5 ring-1 ring-brand-100">
      <b className="text-[15px] text-brand-800">1지망 고르기</b>
      <p className="mt-0.5 text-[13px] text-slate-600">같은 공고에서는 한 곳만 신청할 수 있어요. 내 정보로 자격 → 자금 → 바로 입주할 집 → 위치 기준 → 우선순위 → 당첨 가능성 → 월 주거비 순으로 줄 세웠어요.</p>
      {good.length ? <ol className="mt-2 space-y-1.5">{good.map((x, i) => <li key={x.c.id} className="rounded-xl bg-white px-3 py-2 ring-1 ring-slate-200">
        <div className="flex items-baseline gap-2"><b className="text-[15px] text-brand-700">{i + 1}</b><b className="min-w-0 flex-1 truncate text-[15px]">{x.c.name}</b></div>
        <div className="mt-0.5 text-[13px] text-slate-600">{x.why.join(' · ')}</div>
        {x.warn.length > 0 && <div className="mt-0.5 text-[13px] text-amber-800">주의: {x.warn.join(' · ')}</div>}
      </li>)}</ol>
        : <p className="mt-2 rounded-xl bg-white px-3 py-2 text-[14px] text-slate-700 ring-1 ring-slate-200">지금 정보로는 자격과 자금을 모두 맞추는 단지가 없어요. {rows[0] ? `가장 가까운 곳은 ${rows[0].c.name} (${rows[0].warn.join(' · ')})예요.` : ''}</p>}
      <button type="button" onClick={() => import('./print.js').then(m => m.openPrint(rows.map(x => x.c), R, { title: `같은 공고 ${rows.length}곳 · ${String(L[0].next || '').split(' (')[0]}`, numbered: true, lead: '1지망 고르기 순서(자격 → 자금 → 바로 입주 → 위치 기준 → 우선순위 → 당첨 가능성 → 월 주거비)로 줄 세웠어요. 같은 공고에서는 한 곳만 신청해요.', verdict: x => rows.find(y => y.c === x)?.warn.join(' · ') || '' }))} className="mt-2 min-h-[44px] w-full rounded-xl bg-white text-[14px] font-bold text-slate-700 ring-1 ring-slate-200">{rows.length}곳 비교표 인쇄 · PDF</button>
      {good.length > 0 && <button type="button" onClick={() => shareFirst(L[0], good)} className="mt-2 min-h-[44px] w-full rounded-xl bg-white text-[14px] font-bold text-brand-700 ring-1 ring-brand-200">이 결과 보내기</button>}
      {msg && <p role="status" className="mt-1 text-[13px] font-semibold text-green-700">{msg}</p>}
      <p className="mt-1.5 text-[12px] text-slate-500">당첨 가능성은 지난 경쟁률로 계산한 추정이에요. 내 정보는 자금 탭에서 바꿀 수 있어요.</p>
    </div>);
}
