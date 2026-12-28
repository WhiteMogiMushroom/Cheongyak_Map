// 처음 여는 사람 안내: 판정에 꼭 필요한 3가지(혼인·자녀 / 소득 / 직장)만 묻는다. 나머지는 자금 탭에서
import { useState } from 'react';
import { ls } from './route.js';
import { won } from './calc.js';
import { useMe } from './me.jsx';
import { PlacesCard } from './commute.jsx';
import { needsOnboard } from './flow.js';
import { Sheet, cx } from './ui.jsx';

export const shouldOnboard = () => needsOnboard(ls);

const Seg = ({ value, onChange, opts }) => <div className="flex rounded-xl bg-slate-100 p-1">{opts.map(([v, t]) =>
  <button key={String(v)} type="button" onClick={() => onChange(v)} className={cx('flex-1 rounded-lg py-2 text-[15px] font-semibold', value === v ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-600')}>{t}</button>)}</div>;
const Money = ({ label, value, onChange, hint }) => (
  <label className="block"><span className="text-[14px] font-semibold text-slate-600">{label}</span>
    <div className="mt-1 flex items-center rounded-xl bg-slate-50 px-3 ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-brand-500">
      <input autoComplete="off" type="number" inputMode="numeric" min={0} value={value || ''} placeholder="0" onChange={e => onChange(Math.max(0, +e.target.value || 0))} className="min-w-0 flex-1 bg-transparent py-2.5 text-[16px] font-semibold focus:outline-none" />
      <span className="text-[14px] text-slate-500">만원</span></div>
    {hint && <span className="mt-0.5 block text-[12px] text-slate-500">{hint}</span>}</label>);

export function Onboard({ open, onClose, go }) {
  const { P, setP } = useMe();
  const [step, setStep] = useState(0);
  const u = k => v => setP({ ...P, [k]: v });
  const done = () => { ls.set('onboarded', true); onClose(); };
  const steps = [
    ['우리 집 상황', <div key="a" className="space-y-3">
      <div><span className="text-[14px] font-semibold text-slate-600">혼인 상태</span><div className="mt-1"><Seg value={P.status} onChange={u('status')} opts={[['pre', '예비 신혼'], ['married', '혼인신고 함']]} /></div></div>
      {P.status === 'married' && <label className="block"><span className="text-[14px] font-semibold text-slate-600">혼인신고 연월</span><input autoComplete="off" type="month" placeholder="YYYY-MM" value={P.marry} onChange={e => u('marry')(e.target.value)} className="mt-1 w-full rounded-xl bg-slate-50 px-3 py-2.5 text-[15px] ring-1 ring-slate-200" /></label>}
      <div><span className="text-[14px] font-semibold text-slate-600">자녀 수 (태아 포함)</span><div className="mt-1"><Seg value={Math.min(P.kids || 0, 3)} onChange={u('kids')} opts={[[0, '없음'], [1, '1명'], [2, '2명'], [3, '3명 이상']]} /></div></div>
      <p className="text-[13px] text-slate-500">혼인 7년 안·예비 신혼부부 우선공급 판정에 써요.</p>
    </div>],
    ['소득', <div key="b" className="space-y-3">
      <div className="grid grid-cols-2 gap-2.5"><Money label="본인 연봉 (세전)" value={P.inc1} onChange={u('inc1')} /><Money label="배우자 연봉 (세전)" value={P.inc2} onChange={u('inc2')} hint="외벌이면 0" /></div>
      <div className="rounded-xl bg-brand-50 px-3 py-2 text-[14px] text-brand-800">월평균 {won(Math.round(((P.inc1 || 0) + (P.inc2 || 0)) / 12))} · 소득 기준(맞벌이 여부 포함) 판정에 써요</div>
      <p className="text-[13px] text-slate-500">자산·자동차는 나중에 자금 탭 "내 정보"에서 넣으면 더 정확해져요.</p>
    </div>],
    ['직장', <div key="c"><p className="mb-2 text-[14px] text-slate-600">출퇴근 시간을 잴 곳이에요. 기본은 공덕·마포와 영등포·문래·신도림이고, 검색해서 바꿀 수 있어요.</p><PlacesCard /></div>],
  ];
  const [title, body] = steps[step];
  return (
    <Sheet open={open} onClose={done} title={`시작하기 ${step + 1}/3 · ${title}`}>
      <div className="mb-3 flex gap-1">{steps.map((_, i) => <span key={i} className={cx('h-1 flex-1 rounded-full', i <= step ? 'bg-brand-600' : 'bg-slate-200')} />)}</div>
      {step === 0 && <p className="mb-3 text-[14px] leading-relaxed text-slate-700">3가지만 알려 주면 단지마다 신청할 수 있는지, 매달 얼마씩 모아야 하는지 바로 계산해요. 값은 이 기기에만 저장돼요.</p>}
      {body}
      <div className="mt-4 flex gap-1.5">
        {step > 0 ? <button onClick={() => setStep(step - 1)} className="rounded-xl bg-white px-4 py-3 text-[15px] font-bold ring-1 ring-slate-200">이전</button>
          : <button onClick={done} className="rounded-xl px-4 py-3 text-[15px] font-semibold text-slate-500">나중에</button>}
        <button onClick={() => step < 2 ? setStep(step + 1) : (done(), go?.('home'))} className="flex-1 rounded-xl bg-brand-600 py-3 text-[15px] font-bold text-white">{step < 2 ? '다음' : '다 했어요'}</button>
      </div>
    </Sheet>);
}
