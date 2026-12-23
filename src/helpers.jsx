// 내 정보 입력 도우미: 소득(건보료·원천징수영수증으로) · 총자산(항목별로)
import { useState } from 'react';
import { won } from './calc.js';
import { NHIS } from './config.js';
import { monthlyFromNhis, monthlyFromPay, ASSET_ITEMS, assetSum } from './flow.js';
import { Ref } from './me.jsx';
import { Sheet, cx } from './ui.jsx';

const Field = ({ label, value, onChange, unit = '만원', hint, step }) => (
  <label className="block"><span className="text-[13px] font-semibold text-slate-600">{label}</span>
    <div className="mt-1 flex items-center rounded-xl bg-slate-50 px-3 ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-brand-500">
      <input type="number" inputMode="decimal" min={0} step={step} value={value || ''} placeholder="0" onChange={e => onChange(Math.max(0, +e.target.value || 0))} className="min-w-0 flex-1 bg-transparent py-2.5 text-[15px] font-semibold focus:outline-none" />
      <span className="text-[13px] text-slate-500">{unit}</span></div>
    {hint && <span className="mt-0.5 block text-[11.5px] text-slate-500">{hint}</span>}</label>);

// 소득: 누구 것인지(본인/배우자) 고르고 → 계산된 월 소득 × 12 를 연봉 칸에 넣는다
export function IncomeHelper({ open, onClose, P, setP }) {
  const [who, setWho] = useState('inc1');
  const [how, setHow] = useState('nhis');
  const [prem, setPrem] = useState(0);   // 원
  const [pay, setPay] = useState(0), [mon, setMon] = useState(12);
  const m = how === 'nhis' ? monthlyFromNhis(prem, NHIS.rate) : monthlyFromPay(pay, mon);
  const apply = () => { setP({ ...P, [who]: m * 12 }); onClose(); };
  return (
    <Sheet open={open} onClose={onClose} title="소득 계산 도우미">
      <p className="text-[13.5px] leading-relaxed text-slate-600">공공임대는 세대 월평균 소득을 공적 자료(국세청·건강보험)로 봐요. 연봉 계약서 금액보다 이 방법이 실제 심사 값에 더 가까워요.</p>
      <div className="mt-3 flex rounded-xl bg-slate-100 p-1">{[['inc1', '본인'], ['inc2', '배우자']].map(([k, t]) =>
        <button key={k} onClick={() => setWho(k)} className={cx('flex-1 rounded-lg py-2 text-[14px] font-semibold', who === k ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-600')}>{t}</button>)}</div>
      <div className="mt-2 flex gap-1.5">{[['nhis', '건강보험료로'], ['pay', '원천징수영수증으로']].map(([k, t]) =>
        <button key={k} onClick={() => setHow(k)} className={cx('flex-1 rounded-xl py-2 text-[13.5px] font-semibold ring-1', how === k ? 'bg-brand-50 text-brand-700 ring-brand-200' : 'bg-white text-slate-600 ring-slate-200')}>{t}</button>)}</div>
      <div className="mt-3">
        {how === 'nhis' ? <>
          <Field label="월 건강보험료 (본인 부담, 장기요양 빼고)" value={prem} onChange={setPrem} unit="원" step={100} hint="급여명세서 '건강보험' 칸. 장기요양보험료는 따로 적힌 금액이라 빼요." />
          <p className="mt-1.5 text-[12.5px] text-slate-500">보수월액 = 보험료 ÷ {(NHIS.rate / 2 * 100).toFixed(3)}% ({NHIS.year}년 보험료율 {(NHIS.rate * 100).toFixed(2)}%의 절반)</p>
          <Ref refs={[NHIS.src]} />
        </> : <div className="grid grid-cols-[1fr_auto] gap-2">
          <Field label="총급여 (비과세 빼고)" value={pay} onChange={setPay} hint="근로소득 원천징수영수증 '총급여' 칸 (홈택스·회사에서 발급)" />
          <Field label="일한 달" value={mon} onChange={v => setMon(Math.min(12, v))} unit="개월" />
        </div>}
      </div>
      <div className="mt-3 flex items-center justify-between rounded-xl bg-brand-50 px-3 py-2.5">
        <span className="text-[13.5px] text-slate-600">월평균 소득</span><b className="text-[17px] text-brand-700">{m ? `월 ${won(m)} · 연 ${won(m * 12)}` : '-'}</b>
      </div>
      <p className="mt-1.5 text-[12px] text-slate-500">상여금·성과급이 보험료에 늦게 반영되면 실제 심사 소득과 달라질 수 있어요. 최종 판정은 공고문 기준이에요.</p>
      <button disabled={!m} onClick={apply} className="mt-3 w-full rounded-xl bg-brand-600 py-3 text-[14.5px] font-bold text-white disabled:opacity-40">{who === 'inc1' ? '본인' : '배우자'} 연봉 칸에 넣기</button>
    </Sheet>);
}

// 총자산: 항목별로 넣으면 합계(부채 빼고)를 총자산 칸에. 항목 값도 기억(P.assetItems)
export function AssetHelper({ open, onClose, P, setP }) {
  const [it, setIt] = useState(() => P.assetItems || {});
  const sum = assetSum(it);
  return (
    <Sheet open={open} onClose={onClose} title="총자산 항목별로 계산">
      <p className="text-[13.5px] leading-relaxed text-slate-600">세대원 모두의 것을 더해요. 총자산 = 부동산 + 자동차 + 금융자산 + 기타자산 − 부채. 자동차는 "자동차 가액" 칸에 따로 넣으면 판정 때 같이 더해요.</p>
      <div className="mt-3 grid grid-cols-2 gap-2.5">{ASSET_ITEMS.map(([k, t, h]) =>
        <Field key={k} label={t} value={it[k]} onChange={v => setIt({ ...it, [k]: v })} hint={h} />)}</div>
      <div className="mt-3 flex items-center justify-between rounded-xl bg-brand-50 px-3 py-2.5"><span className="text-[13.5px] text-slate-600">총자산 (자동차 빼고)</span><b className="text-[17px] text-brand-700">{won(sum)}</b></div>
      {P.car > 0 && <p className="mt-1 text-right text-[12.5px] text-slate-600">자동차 {won(P.car)} 더하면 판정 기준 {won(sum + P.car)}</p>}
      <button onClick={() => { setP({ ...P, assets: sum, assetItems: it }); onClose(); }} className="mt-3 w-full rounded-xl bg-brand-600 py-3 text-[14.5px] font-bold text-white">총자산 칸에 넣기</button>
    </Sheet>);
}
