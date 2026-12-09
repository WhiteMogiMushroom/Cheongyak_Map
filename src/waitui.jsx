// 예비번호 흐름: SH 예비당첨자 게시의 공급순번으로 "몇 달에 몇 번씩 빠지는지" 보여준다
import { waitRate, monthsFor } from './waitflow.js';
export { waitRate, monthsFor };
import { shNoticeUrl } from './plans.js';
import { useMe } from './me.jsx';
import { roundLabel } from './compui.jsx';
import { Ico, Est } from './ui.jsx';

export function WaitCard({ c }) {
  const { extra } = useMe();
  const w = waitRate(c.id), no = extra[c.id]?.waitNo;
  if (!w) return <p className="mt-1 rounded-2xl bg-slate-50 p-3.5 text-[14px] text-slate-600">이 단지·면적은 SH 예비자 공급순번 자료가 없어요{c.sup === 'LH' ? ' (LH는 단지별 공급순번을 게시하지 않아요)' : ''}.</p>;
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
