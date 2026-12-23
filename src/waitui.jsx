// 예비번호 흐름: SH 예비당첨자 게시의 공급순번으로 "몇 달에 몇 번씩 빠지는지" 보여준다
import { useState } from 'react';
import { waitRate, monthsFor, waitNews, lhWaitInfo } from './waitflow.js';
import { COMPLEXES } from './data.js';
import { ls } from './route.js';
import { useLive } from './live.jsx';
export { waitRate, monthsFor };
import { shNoticeUrl } from './plans.js';
import { useMe } from './me.jsx';
import { roundLabel } from './compui.jsx';
import { Ico, Est } from './ui.jsx';

export function WaitCard({ c }) {
  const { extra } = useMe();
  const w = waitRate(c.id), no = extra[c.id]?.waitNo;
  useLive();
  if (!w && c.sup === 'LH') return <LhWait c={c} />;
  if (!w) return <p className="mt-1 rounded-2xl bg-slate-50 p-3.5 text-[14px] text-slate-600">이 단지·면적은 SH 예비자 공급순번 자료가 없어요.</p>;
  const m = no ? monthsFor(no, w) : null;
  return (
    <div className="mt-1 rounded-2xl bg-slate-50 p-3.5">
      <ul className="space-y-1.5 text-[14px]">{w.rows.map(([round, wave, type, n, seq]) =>
        <li key={round + wave} className="flex items-baseline justify-between gap-2">
          <a href={shNoticeUrl(seq)} target="_blank" rel="noopener" className="min-w-0 text-slate-700 underline-offset-2 hover:underline">{roundLabel(round)} 공고 · {type}㎡ · 예비 {wave}차(약 {wave * 2}개월) <Ico n="external" /></a>
          <b className="shrink-0">{n}번까지</b>
        </li>)}</ul>
      <div className="mt-2 rounded-xl bg-white px-3 py-2 text-[14px] ring-1 ring-slate-200">
        한 달에 약 <b>{Math.round(w.perMonth * 10) / 10}번</b>씩 빠졌어요 <Est />
        {no ? <div className="mt-0.5">내 예비 {no}번이면 <b className="text-brand-600">약 {m}개월</b> 뒤 차례 (지난 속도 기준)</div>
          : <div className="mt-0.5 text-[13px] text-slate-500">예비 결과를 '내 청약 기록'에 넣으면 내 번호 차례가 언제쯤인지 계산해요.</div>}
      </div>
      <p className="mt-1.5 text-[12.5px] leading-snug text-slate-500">SH '행복주택 예비당첨자 게시'의 공급순번(계층 구분 없이 주택형별). 예비자 발표는 2개월 단위이고, 빈집이 없으면 그 차수는 건너뛰어요.</p>
    </div>);
}

// 홈: 내 예비번호가 있는 단지에 새 예비당첨자 게시가 올라오면 "N번까지 불렀어요"
export function WaitNews({ open }) {
  const { extra } = useMe();
  useLive(); // data/wait.json이 늦게 오면 다시 그림
  const [seen, setSeen] = useState(() => ls.get('waitseen', {}));
  const news = waitNews(extra, seen);
  if (!news.length) return null;
  const done = x => { const v = { ...seen, [x.id]: x.seq }; setSeen(v); ls.set('waitseen', v); };
  return <div className="mt-3 space-y-2">{news.map(x => {
    const c = COMPLEXES.find(c => c.id === x.id), top = Math.max(...x.rows.map(r => r[3]));
    return (
      <div key={x.id} role="status" className="rounded-2xl bg-violet-50 px-4 py-3 text-violet-950 ring-1 ring-violet-200">
        <div className="flex items-start gap-2.5">
          <Ico n="notice" className="mt-0.5 size-5 shrink-0 text-violet-600" />
          <div className="min-w-0 flex-1 text-[14px] leading-relaxed">
            <b className="block text-[15px]">{c?.name ?? x.id} 예비 {x.rows.map(r => `${r[3]}번`).join('·')}까지 불렀어요</b>
            {x.rows.map(([round, wave, type, n]) => <span key={round + wave + type} className="block text-[13.5px]">{roundLabel(round)} 공고 · {type}㎡ · 예비 {wave}차 → <b>{n}번까지</b></span>)}
            <span className="block font-semibold">{x.no <= top ? `내 예비 ${x.no}번 — 차례가 왔을 수 있어요. SH에서 확인하세요.` : `내 예비 ${x.no}번까지 ${x.no - top}번 남았어요.`}</span>
            <span className="block text-[12.5px] text-violet-800/80">{x.date && `${x.date} 게시 · `}내 번호가 어느 공고 회차인지 맞는지 확인하세요.</span>
            <div className="mt-1.5 flex flex-wrap gap-2">
              <a href={shNoticeUrl(x.seq)} target="_blank" rel="noopener" className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-white px-3 text-[14px] font-semibold ring-1 ring-violet-200">SH 게시글 <Ico n="external" /></a>
              {c && <button onClick={() => open?.(c.id)} className="min-h-[44px] rounded-xl bg-white px-3 text-[14px] font-semibold ring-1 ring-violet-200">단지 보기</button>}
              <button onClick={() => done(x)} className="min-h-[44px] rounded-xl px-3 text-[14px] font-semibold text-violet-700">확인했어요</button>
            </div>
          </div>
        </div>
      </div>);
  })}</div>;
}

// LH 단지: 순번이 공개되지 않아 "예비입주자 모집 공고가 몇 달마다 나왔는지"로 대신 본다
function LhWait({ c }) {
  const x = lhWaitInfo(c.id);
  return (
    <div className="mt-1 rounded-2xl bg-slate-50 p-3.5 text-[14px]">
      {x ? <>
        <ul className="space-y-1">{x.list.slice(-5).reverse().map(([d, t]) => <li key={d} className="flex justify-between gap-2"><span className="min-w-0 truncate text-slate-700">{t}</span><b className="shrink-0">{d.slice(0, 7).replace('-', '.')}</b></li>)}</ul>
        <div className="mt-2 rounded-xl bg-white px-3 py-2 ring-1 ring-slate-200">{x.every ? <>예비입주자 모집이 약 <b>{x.every}개월</b>마다 나왔어요 <Est /></> : <>지금까지 기록된 예비 모집 공고는 {x.list.length}번이에요. 2번 이상 쌓이면 간격을 계산해요.</>}</div>
      </> : <p className="text-slate-600">아직 이 단지와 연결된 LH 예비입주자 모집 공고 기록이 없어요. 매일 갱신 때 새 공고가 나오면 날짜를 쌓아 간격을 계산해요{c.next ? ` · 다음 예상: ${c.next}` : ''}.</p>}
      <p className="mt-1.5 text-[12.5px] leading-snug text-slate-500">LH는 단지별 예비 순번(몇 번까지 불렀는지)을 공개하지 않아요. 예비입주자 모집 공고가 나오는 간격으로 대신 보여 드려요.</p>
    </div>);
}
