// 지금 사는 집: 매달 내는 주거비를 넣으면 단지마다 "지금보다 N만 아낌/더"를 보여 준다 (자금 조건 settings.cur 에 저장)
import { useSettings } from './prefs.js';
import { fmt1 } from './calc.js';
import { curMonthly } from './flow.js';
import { Card } from './ui.jsx';

export function NowHomeCard() {
  const { S, setS } = useSettings();
  const cur = S.cur || {};
  const set = (k, v) => setS({ ...S, cur: { ...cur, [k]: Math.max(0, +v || 0) } });
  const tot = curMonthly(cur);
  const F = ({ k, label, hint }) => (
    <label className="block"><span className="text-[13px] font-semibold text-slate-600">{label}</span>
      <div className="mt-1 flex items-center rounded-xl bg-slate-50 px-3 ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-brand-500">
        <input autoComplete="off" type="number" inputMode="decimal" min={0} step={0.5} defaultValue={cur[k] || ''} key={cur[k] || 0} placeholder="0" onBlur={e => set(k, e.target.value)} onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} className="min-w-0 flex-1 bg-transparent py-2.5 text-[15px] font-semibold focus:outline-none" />
        <span className="text-[13px] text-slate-500">만</span></div>
      {hint && <span className="mt-0.5 block text-[12px] text-slate-500">{hint}</span>}</label>);
  return (
    <Card className="mt-3">
      <div className="flex items-baseline justify-between"><h2 className="text-[15px] font-bold">지금 사는 집</h2>{tot != null && <span className="text-[14px]">매달 <b className="text-brand-700">{fmt1(tot)}만</b></span>}</div>
      <p className="mt-1 text-[13px] text-slate-600">넣으면 단지마다 "지금보다 얼마 아끼는지"가 상세·비교 화면에 나와요.</p>
      <div className="mt-2.5 grid grid-cols-3 gap-2">
        <F k="rent" label="월세" />
        <F k="mgmt" label="관리비" />
        <F k="loanInt" label="대출 이자" hint="전세·보증금 대출 월 이자" />
      </div>
    </Card>);
}
