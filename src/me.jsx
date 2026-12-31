import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { payToggle, lastMonths } from './todof.js';
import { today } from './calc.js';
import { COMPLEXES } from './data.js';
import { ls } from './route.js';
import { won, ym, noticeOf } from './calc.js';
import { PROFILE0, PROG_NAME, checkElig, checkLoan, chance, chanceLabel, cumul, verdict, progOf, ELIG_REFS, SEOUL_GU, score, payPts, kidDiff, oneLine, margins, withIncome, incomeDiff } from './elig.js';
import { Card, Icon, cx, Ico } from './ui.jsx';
import { RecordList } from './record.jsx';
import { IncomeHelper, AssetHelper } from './helpers.jsx';

export const Ref = ({ refs }) => <span className="mt-1.5 flex flex-wrap gap-1">{refs.filter(Boolean).map(([t, u]) =>
  <a key={u + t} href={u} target="_blank" rel="noopener" onClick={e => e.stopPropagation()} className="inline-flex items-center gap-0.5 rounded-full bg-slate-100 px-2 py-0.5 text-[12px] font-medium text-slate-600 hover:bg-brand-50 hover:text-brand-600">{t} <Ico n="external" className="size-3" /></a>)}</span>;

// ---------- 상태 (모두 이 기기 localStorage) ----------
export const MeCtx = createContext(null);
export const useMe = () => useContext(MeCtx);
export function useMeState() {
  const [P, setP0] = useState(() => ({ ...PROFILE0, ...ls.get('profile', {}) }));
  const [extra, setExtra0] = useState(() => ls.get('extra', {}));
  const [plan, setPlan0] = useState(() => ls.get('plan', []));
  const [log, setLog0] = useState(() => ls.get('log', []));
  return {
    log, setLog: v => { setLog0(v); ls.set('log', v); },
    P, setP: v => { setP0(v); ls.set('profile', v); },
    extra, setExtra: (id, v) => setExtra0(e => { const n = { ...e, [id]: { ...(e[id] || {}), ...v } }; ls.set('extra', n); return n; }),
    plan, setPlan: v => { setPlan0(v); ls.set('plan', v); },
  };
}

const Num = ({ label, value, onChange, suffix = '만원', hint }) => (
  <label className="block">
    <span className="text-[14px] font-semibold text-slate-600">{label}</span>
    <div className="mt-1 flex items-center rounded-xl bg-slate-50 px-3 ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-brand-500">
      <input autoComplete="off" type="number" inputMode="numeric" min={0} value={value || ''} placeholder="0" onChange={e => onChange(Math.max(0, +e.target.value || 0))} className="min-w-0 flex-1 bg-transparent py-2.5 text-[15px] font-semibold focus:outline-none" />
      <span className="text-[14px] text-slate-500">{suffix}</span>
    </div>
    {hint && <span className="mt-0.5 block text-[12px] text-slate-500">{hint}</span>}
  </label>);
const Seg2 = ({ value, onChange, opts }) => <div className="flex rounded-xl bg-slate-100 p-1">{opts.map(([v, t]) =>
  <button key={String(v)} type="button" onClick={() => onChange(v)} className={cx('flex-1 rounded-lg py-1.5 text-[14px] font-semibold', value === v ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-600')}>{t}</button>)}</div>;

// ---------- 자금 탭: 내 정보 ----------
export function ProfileCard() {
  const { P, setP } = useMe();
  const u = k => v => setP({ ...P, [k]: v });
  const sum = (P.inc1 || 0) + (P.inc2 || 0), loan = checkLoan(P);
  const [help, setHelp] = useState(null);
  return (
    <Card>
      <div className="flex items-baseline justify-between"><h2 className="shrink-0 text-[15px] font-bold">내 정보</h2><span className="text-right text-[13px] text-slate-500">이 기기에만 저장 · 저장소에 안 올라감</span></div>
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <Num label="본인 연봉 (세전)" value={P.inc1} onChange={u('inc1')} />
        <Num label="배우자 연봉 (세전)" value={P.inc2} onChange={u('inc2')} hint="외벌이면 0" />
      </div>
      <button type="button" onClick={() => setHelp('inc')} className="mt-1.5 text-[13px] font-semibold text-brand-600">건보료·원천징수영수증으로 정확히 계산 →</button>
      <div className="mt-2 flex items-center justify-between rounded-xl bg-brand-50 px-3 py-2 text-[14px]"><span className="text-slate-600">연봉 합 · 월평균</span><b className="text-brand-700">{won(sum)} · 월 {won(Math.round(sum / 12))}</b></div>
      <div className="mt-3 space-y-2.5">
        <div><span className="text-[14px] font-semibold text-slate-600">혼인 상태</span><div className="mt-1"><Seg2 value={P.status} onChange={u('status')} opts={[['pre', '예비 신혼'], ['married', '혼인신고 함']]} /></div></div>
        {P.status === 'married' && <label className="block"><span className="text-[14px] font-semibold text-slate-600">혼인신고 연월</span><input autoComplete="off" type="month" placeholder="YYYY-MM" value={P.marry} onChange={e => u('marry')(e.target.value)} className="mt-1 w-full rounded-xl bg-slate-50 px-3 py-2.5 text-[15px] ring-1 ring-slate-200" /></label>}
        <div className="grid grid-cols-2 gap-2.5">
          <div><Num label="자녀 수 (태아 포함)" value={P.kids} onChange={u('kids')} suffix="명" />
            {P.kids > 0 && <Num label="그중 2023.3.28 이후 출생 (태아 포함)" value={Math.min(P.kids, P.nb ?? (P.newborn ? 1 : 0))} onChange={v => u('nb')(Math.min(v, P.kids))} suffix="명" hint="소득·자산 기준이 올라가요" />}</div>
          {P.kids > 0 && <label className="col-span-2 flex min-h-[44px] cursor-pointer items-center gap-2 text-[14px] text-slate-700"><input type="checkbox" checked={!!P.under2} onChange={e => u('under2')(e.target.checked)} className="size-5 accent-brand-600" />공고일 기준 2세 미만 자녀가 있어요 (태아 포함) <span className="text-[13px] text-slate-500">· SH 우선공급에서 먼저 선정</span></label>}
          <div><Num label="총자산 (차 빼고)" value={P.assets} onChange={u('assets')} hint="부채는 빼고" />
            <button type="button" onClick={() => setHelp('asset')} className="mt-0.5 text-[13px] font-semibold text-brand-600">항목별로 계산 →</button></div>
        </div>
        <Num label="자동차 가액" value={P.car} onChange={u('car')} hint="없으면 0" />
        <div className="grid grid-cols-2 gap-2.5">
          <div><span className="text-[14px] font-semibold text-slate-600">서울 거주</span><div className="mt-1"><Seg2 value={P.seoul} onChange={u('seoul')} opts={[[true, '예'], [false, '아니오']]} /></div></div>
          <div><span className="text-[14px] font-semibold text-slate-600">세대 무주택</span><div className="mt-1"><Seg2 value={P.homeless} onChange={u('homeless')} opts={[[true, '예'], [false, '아니오']]} /></div></div>
        </div>
      </div>
      <div className={cx('mt-3 rounded-xl px-3 py-2.5 text-[14px]', loan.ok === false ? 'bg-red-50 text-red-700' : loan.ok ? 'bg-green-50 text-green-800' : 'bg-slate-50 text-slate-600')}>
        <b>버팀목 신혼 대출</b> · {loan.text}<Ref refs={loan.refs} />
      </div>
      <IncomeHelper open={help === 'inc'} onClose={() => setHelp(null)} P={P} setP={setP} />
      <AssetHelper open={help === 'asset'} onClose={() => setHelp(null)} P={P} setP={setP} />
      <p className="mt-2 text-[13px] leading-relaxed text-slate-500">공공임대 소득은 세대 전체의 월평균 소득으로 봐요. 여기선 연봉 합 ÷ 12로 근사해요. 각 단지 상세의 "가능성 진단"에서 항목별 결과와 근거를 볼 수 있어요.</p>
    </Card>
  );
}

// ---------- 청약통장 납입 기록 (localStorage 'cy_paylog' = 납입한 달 목록) ----------
export function usePayLog() {
  const { P, setP } = useMe();
  const [log, set0] = useState(() => ls.get('paylog', []));
  useEffect(() => { const f = () => set0(ls.get('paylog', [])); addEventListener('cy-pay', f); return () => removeEventListener('cy-pay', f); }, []);
  const toggle = ym => { const r = payToggle(ls.get('paylog', []), P.payCount, ym); ls.set('paylog', r.paylog); set0(r.paylog); setP({ ...P, payCount: r.count }); dispatchEvent(new Event('cy-pay')); };
  return { log, toggle, now: today().slice(0, 7) };
}
function PayMonths() {
  const { log, toggle, now } = usePayLog();
  const ms = lastMonths(now, 12);
  return (
    <details className="mt-2 rounded-xl bg-slate-50 px-3" open={!log.length ? undefined : true}>
      <summary className="flex min-h-[44px] cursor-pointer items-center justify-between text-[14px] font-semibold text-slate-700">
        <span>달마다 납입 체크</span><span className={cx('text-[13px]', log.includes(now) ? 'text-green-600' : 'text-amber-700')}>{log.includes(now) ? '이번 달 납입 ✓' : '이번 달 아직'}</span></summary>
      <div className="grid grid-cols-6 gap-1.5 pb-3">{ms.map(m => { const on = log.includes(m);
        return <button key={m} type="button" onClick={() => toggle(m)} aria-pressed={on} aria-label={`${m.replace('-', '년 ')}월 납입${on ? ' 취소' : ''}`}
          className={cx('min-h-[44px] rounded-lg text-[13px] font-semibold ring-1', on ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-500 ring-slate-200', m === now && !on && 'ring-2 ring-amber-400')}>
          {+m.slice(5)}월{on && <span className="block text-[12px] font-normal">✓</span>}</button>; })}</div>
      <p className="pb-2 text-[12px] text-slate-500">체크하면 위 납입 횟수가 1회 늘고, 풀면 1회 줄어요. 처음엔 지금까지 횟수를 위에 직접 넣어 두세요.</p>
    </details>);
}

// ---------- 자금 탭: 우선공급 순위·배점 ----------
export function ScoreCard() {
  const { P, setP } = useMe();
  const u = k => v => setP({ ...P, [k]: v });
  const happy = COMPLEXES.filter(c => progOf(c) === 'happy' && !['✕', '참고'].includes(c.pan));
  const ss = happy.map(c => ({ c, s: score(c, P) })).filter(x => x.s);
  const first = ss.filter(x => x.s.rank === 1), mine = ss.find(x => x.c.sup === 'SH')?.s;
  return (
    <Card className="mt-3">
      <div className="flex items-baseline justify-between"><h2 className="text-[15px] font-bold">행복주택 순위·배점</h2><span className="asm rounded px-1 text-[13px] text-amber-800">추정 · 공고문 확인</span></div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <label className="block"><span className="text-[14px] font-semibold text-slate-600">사는 자치구</span>
          <select value={P.gu || ''} onChange={e => u('gu')(e.target.value)} className="mt-1 w-full rounded-xl bg-slate-50 px-2 py-2.5 text-[14px] font-semibold ring-1 ring-slate-200"><option value="">서울 밖/모름</option>{SEOUL_GU.map(g => <option key={g} value={g}>{g}</option>)}</select></label>
        <Num label="서울 연속 거주" value={P.liveYears} onChange={u('liveYears')} suffix="년" />
        <Num label="청약통장 납입" value={P.payCount} onChange={u('payCount')} suffix="회" />
      </div>
      <PayMonths />
      {mine && <div className="mt-3 grid grid-cols-3 gap-1.5 text-center">
        {[['거주기간', `${mine.live}점`, P.liveYears >= 3 ? '3년 이상' : '3년 미만'], ['납입 횟수', `${mine.pay}점`, `${P.payCount || 0}회`], ['SH 배점 합계', `${mine.total} / ${mine.max}`, '동점이면 추첨']].map(([k, v, sub]) =>
          <div key={k} className="rounded-xl bg-slate-50 py-2"><div className="text-[12px] text-slate-600">{k}</div><div className="text-[17px] font-bold">{v}</div><div className="text-[12px] text-slate-500">{sub}</div></div>)}
      </div>}
      <p className="mt-2 text-[14px] text-slate-600">{P.seoul ? <>우선공급 <b className="text-brand-600">1순위</b>(같은 자치구) 후보 {first.length}곳{first.length > 0 && `: ${first.slice(0, 4).map(x => x.c.name).join(', ')}${first.length > 4 ? ' 외' : ''}`}. 나머지 서울 단지는 2순위예요.</> : '서울에 살지 않으면 SH 우선공급 순위에 들지 못하고 일반공급 추첨으로 가요.'}</p>
      <p className="mt-1 text-[13px] leading-relaxed text-slate-500">SH 공고 예시: 거주 3년 이상 3점·미만 1점, 납입 24회↑ 3점 · 12~23회 2점 · 6~11회 1점. 같은 순위 안에서 점수순, 동점이면 추첨이에요. 회차마다 바뀔 수 있어요.</p>
      <Ref refs={[ELIG_REFS.score, ELIG_REFS.scoreLH]} />
    </Card>
  );
}
export function ScoreLine({ c }) {
  const { P } = useMe();
  const s = score(c, P);
  if (!s) return null;
  return <div className="mt-2 flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2 text-[14px]">
    {s.rank && <span className={cx('rounded-full px-2 py-0.5 text-[13px] font-bold', s.rank === 1 ? 'bg-brand-600 text-white' : s.rank === 2 ? 'bg-brand-100 text-brand-700' : 'bg-slate-200 text-slate-600')}>{s.rank <= 2 ? `우선 ${s.rank}순위` : '일반공급'}</span>}
    <span className="asm rounded px-1 text-slate-700">배점 {s.total}/{s.max} · {s.why}</span>
  </div>;
}

// ---------- 자금 탭: 아이가 생기면 ----------
export function KidScenario() {
  const { P } = useMe();
  const [on, setOn] = useState(false);
  const d = useMemo(() => on ? kidDiff(COMPLEXES, P) : null, [on, P]);
  const t = ok => ok === true ? '가능' : ok === false ? '미달' : '미정';
  return (
    <Card className="mt-3">
      <button type="button" onClick={() => setOn(!on)} className="flex w-full items-center justify-between text-left"><h2 className="text-[15px] font-bold"><Ico n="baby" className="text-brand-600" /> 아이가 생기면?</h2><span className="text-[14px] font-semibold text-brand-600">{on ? '접기' : '비교해 보기'}</span></button>
      {on && d && <div className="mt-2 space-y-2 text-[14px]">
        <p className="text-slate-600">지금 정보에서 자녀 {P.kids || 0}명 → {d.P2.kids}명(신생아)으로 바꿔 계산했어요.</p>
        <div className="grid grid-cols-2 gap-1.5">
          <div className="rounded-xl bg-slate-50 px-3 py-2"><div className="text-[12px] text-slate-600">지금 버팀목</div><div className="mt-0.5 text-[14px]">{d.loanNow.text}</div></div>
          <div className="rounded-xl bg-green-50 px-3 py-2"><div className="text-[12px] text-green-700">아이 생긴 뒤</div><div className="asm mt-0.5 rounded px-1 text-[14px]">{d.loanKid.text}</div></div>
        </div>
        {d.rows.length ? <ul className="space-y-1">{d.rows.map(x => <li key={x.c.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5"><span className="min-w-0 truncate">{x.c.name}</span><span className="shrink-0 font-semibold">{t(x.before)} → <span className={x.after ? 'text-green-600' : 'text-red-600'}>{t(x.after)}</span></span></li>)}</ul>
          : <p className="rounded-lg bg-slate-50 px-3 py-2 text-slate-600">자격 판정이 달라지는 단지는 없어요.</p>}
        <ul className="list-disc space-y-0.5 pl-4 text-[13px] text-slate-600">
          <li>3인 이상 가구는 소득 상한이 3인 기준으로 올라가요. 행복주택 맞벌이 3인 완화 금액은 아직 확인하지 못해 보수적으로 계산했어요.</li>
          <li>신생아 가구 우선공급, 매입임대Ⅱ 신생아 1순위처럼 순위가 오르는 효과는 이 비교에 빠져 있어요. 공고문에서 확인하세요.</li>
        </ul>
      </div>}
    </Card>
  );
}

// ---------- 자금 탭: 소득이 바뀌면 ----------
// 한 사람 연봉만 바꿔 자격·버팀목을 지금과 나란히. 휴직·이직·연봉 인상 등
export function IncomeScenario() {
  const { P } = useMe();
  const [on, setOn] = useState(false), [who, setWho] = useState(1), [inc, setInc] = useState('');
  const cur = who === 2 ? P.inc2 || 0 : P.inc1 || 0;
  const n = inc === '' ? cur : Math.max(0, +inc || 0);
  const d = useMemo(() => on && (P.inc1 || P.inc2) ? incomeDiff(COMPLEXES, P, withIncome(P, who, n)) : null, [on, P, who, n]);
  const t = ok => ok === true ? '가능' : ok === false ? '미달' : '미정';
  const pick = v => setInc(String(Math.max(0, Math.round(v))));
  const chip = 'rounded-full bg-slate-100 px-3 py-1.5 text-[13px] font-semibold text-slate-700 hover:bg-brand-50';
  return (
    <Card className="mt-3">
      <button type="button" onClick={() => setOn(!on)} className="flex w-full items-center justify-between text-left"><h2 className="text-[15px] font-bold"><Ico n="won" className="text-brand-600" /> 소득이 바뀌면?</h2><span className="text-[14px] font-semibold text-brand-600">{on ? '접기' : '비교해 보기'}</span></button>
      {on && (!(P.inc1 || P.inc2) ? <p className="mt-2 text-[14px] text-slate-600">위 내 정보에 연봉을 먼저 넣어 주세요.</p> : <div className="mt-2 space-y-2 text-[14px]">
        <div className="flex gap-1.5" role="radiogroup" aria-label="누구 연봉">
          {[1, 2].map(k => <button key={k} type="button" role="radio" aria-checked={who === k} onClick={() => { setWho(k); setInc(''); }} className={cx('flex-1 whitespace-nowrap rounded-xl px-2 py-2 text-[14px] font-semibold', who === k ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700')}>{k === 1 ? '본인' : '배우자'} {won(k === 2 ? P.inc2 || 0 : P.inc1 || 0)}</button>)}
        </div>
        <label className="flex items-center gap-2"><span className="shrink-0 text-slate-600">바뀐 연봉</span>
          <input autoComplete="off" inputMode="numeric" value={inc} placeholder={String(cur)} onChange={e => setInc(e.target.value.replace(/[^0-9]/g, ''))} className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-right" aria-label="바뀐 연봉 (만원)" /><span className="shrink-0 whitespace-nowrap text-slate-600">만</span></label>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className={chip} onClick={() => pick(0)}>0원 (휴직·퇴사)</button>
          <button type="button" className={chip} onClick={() => pick(cur * 1.1)}>10% 오르면</button>
          <button type="button" className={chip} onClick={() => pick(cur * 1.2)}>20% 오르면</button>
          <button type="button" className={chip} onClick={() => pick(cur * 0.8)}>20% 줄면</button>
        </div>
        {d && <>
          <p className="text-slate-600">세대 월소득 {won(Math.round(d.monNow))} → <b>{won(Math.round(d.monNew))}</b></p>
          <div className="grid grid-cols-2 gap-1.5">
            <div className="rounded-xl bg-slate-50 px-3 py-2"><div className="text-[12px] text-slate-600">지금 버팀목</div><div className="mt-0.5 text-[14px]">{d.loanNow.text}</div></div>
            <div className="rounded-xl bg-brand-50 px-3 py-2"><div className="text-[12px] text-brand-700">바뀐 뒤</div><div className="mt-0.5 text-[14px]">{d.loanNew.text}</div></div>
          </div>
          {d.progs.length ? <ul className="space-y-1">{d.progs.map(x => <li key={x.prog} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-1.5"><span className="min-w-0 truncate">{x.name} <span className="text-[13px] text-slate-500">{x.n}곳</span></span><span className="shrink-0 font-semibold">{t(x.before)} → <span className={x.after ? 'text-green-600' : 'text-red-600'}>{t(x.after)}</span></span></li>)}</ul>
            : <p className="rounded-lg bg-slate-50 px-3 py-2 text-slate-600">자격 판정이 달라지는 단지는 없어요.</p>}
          <ul className="list-disc space-y-0.5 pl-4 text-[13px] text-slate-600">
            <li>공고는 보통 공고일 기준 소득(전년도 또는 최근 소득)을 봐요. 언제 소득으로 보는지, 휴직 중 급여를 어떻게 세는지는 공고문에서 확인하세요.</li>
            <li>자산·자동차는 그대로 두고 소득만 바꿨어요.</li>
          </ul>
        </>}
      </div>)}
    </Card>
  );
}

// ---------- 목록 카드 칩 ----------
export function VerdictChip({ c, r, hideMoney }) {
  const { P, extra } = useMe();
  const v = verdict(c, r, P, extra[c.id]);
  if (v.key === 'na' || (hideMoney && v.key === 'money')) return null;   // 상세 맨 위는 자금 배지가 따로 있어 겹치지 않게
  return <span className={cx('rounded-full px-2 py-0.5 text-[13px] font-bold', v.cls)}>{v.t}{v.pending ? '?' : ''}</span>;
}

// ---------- 상세 맨 위: 당첨 가능성 한 줄 ----------
const TONE = { ok: 'text-green-700', warn: 'text-amber-700', bad: 'text-red-600', info: 'text-slate-700' };
export function OneLine({ c, r }) {
  const { P, extra } = useMe();
  const o = oneLine(c, r, P, extra[c.id]);
  if (!o) return null;
  return (
    <div className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-[14px] leading-relaxed ring-1 ring-slate-200/70">
      {o.parts.map((x, i) => <span key={i}>{i > 0 && <span className="text-slate-400"> · </span>}<span className={cx('font-semibold', TONE[x.tone])}>{x.t}</span></span>)}
      <span className="text-slate-400"> → </span><b className={cx('rounded px-1', TONE[o.result.tone], o.est && 'asm')}>{o.result.t}</b>
      {o.est && <span className="ml-1 text-[12px] text-slate-500">(추정 포함)</span>}
    </div>);
}

// ---------- 자금 탭: 기준까지 여유 ----------
export function MarginCard() {
  const { P } = useMe();
  const m = margins(P);
  if (!m) return null;
  const Bar = ({ k, x, unit }) => {
    if (!x) return null;
    const over = x.left < 0, pct = Math.min(100, x.now / x.lim * 100);
    return <div className="py-1">
      <div className="flex items-baseline justify-between gap-2 text-[13px]"><span className="text-slate-600">{k}</span>
        <span className={cx('font-semibold', over ? 'text-red-600' : x.left / x.lim < 0.1 ? 'text-amber-700' : 'text-green-700', x.est && 'asm rounded px-1')}>{over ? `${won(Math.round(-x.left))} 초과` : `${won(Math.round(x.left))} 여유`}{unit}</span></div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${k} 기준의 ${Math.round(pct)}%`}><div className={cx('h-full rounded-full', over ? 'bg-red-500' : pct > 90 ? 'bg-amber-500' : 'bg-green-500')} style={{ width: `${pct}%` }} /></div>
    </div>;
  };
  return (
    <Card className="mt-3">
      <h2 className="text-[15px] font-bold">기준까지 남은 여유</h2>
      <p className="text-[13px] text-slate-500">소득은 세대 월평균, 자산은 자동차 포함 총자산 기준이에요.</p>
      <div className="mt-2 space-y-2.5">{m.map(x => {
        const yr = x.inc && x.inc.left > 0 ? Math.floor(x.inc.left * 12 / 10) * 10 : null;
        return <div key={x.prog} className="rounded-xl bg-slate-50 px-3 py-2">
          <b className="text-[14px]">{x.name}</b>
          <Bar k={`소득 (월 상한 ${won(Math.round(x.inc?.lim || 0))})`} x={x.inc} unit="/월" />
          {yr != null && <p className="text-[13px] text-slate-500">두 사람 연봉 합이 약 {won(yr)} 더 오르면 넘어요.</p>}
          <Bar k={`총자산 (상한 ${won(x.asset?.lim || 0)})`} x={x.asset} />
          <Bar k={`자동차 (상한 ${won(x.car?.lim || 0)})`} x={x.car} />
          {!x.inc && <p className="text-[13px] text-slate-500">소득 상한은 공고마다 달라 공고문 확인이 필요해요.</p>}
        </div>; })}</div>
      <Ref refs={[ELIG_REFS.base, ELIG_REFS.asset]} />
    </Card>);
}

// ---------- 상세: 가능성 진단 ----------
export function DiagnosisCard({ c, r }) {
  const { P, extra, setExtra, plan, setPlan } = useMe();
  const ex = extra[c.id] || {};
  const v = verdict(c, r, P, ex), loan = checkLoan(P, c);
  const inPlan = plan.some(x => x.cid === c.id);
  const p = v.ch.p, L = chanceLabel(p);
  const Mark = ({ ok }) => <span className={cx('grid size-5 shrink-0 place-items-center rounded-full text-[12px] font-bold', ok === true ? 'bg-green-500 text-white' : ok === false ? 'bg-red-500 text-white' : 'bg-slate-200 text-slate-600')}>{ok === true ? '✓' : ok === false ? '✕' : '?'}</span>;
  return (
    <div className="mt-4 rounded-2xl bg-white p-4 ring-1 ring-slate-200">
      <div className="flex items-center justify-between"><h3 className="text-[15px] font-bold">가능성 진단</h3><span className={cx('rounded-full px-2.5 py-1 text-[14px] font-bold', v.cls)}>{v.t}{v.pending ? ' (정보 부족)' : ''}</span></div>
      <p className="mt-0.5 text-[13px] text-slate-600">{PROG_NAME[v.e.prog]} 기준 · 자금 탭의 내 정보로 계산</p>
      {v.e.prog !== 'sale' && <>
        <ScoreLine c={c} />
        <ul className="mt-3 space-y-2">{v.e.checks.map((x, i) => <li key={i} className="flex gap-2"><Mark ok={x.ok} /><div className="min-w-0 flex-1 text-[14px]"><b className="text-slate-800">{x.k}</b> <span className={cx('text-slate-600', x.est && 'asm rounded px-1')}>{x.text}</span>{x.refs && <Ref refs={x.refs} />}</div></li>)}
          <li className="flex gap-2"><Mark ok={r.hasPrice ? r.feasible : null} /><div className="text-[14px]"><b className="text-slate-800">자금</b> <span className="text-slate-600">{r.hasPrice ? `월 ${won(r.need)}씩 모으면 돼요${r.feasible ? ' (월 저축 상한 안)' : ' → 월 저축 상한 초과'}` : '가격 정보 없음'}</span></div></li>
          {r.loanAmt > 0 && <li className="flex gap-2"><Mark ok={loan.ok} /><div className="text-[14px]"><b className="text-slate-800">보증금 대출</b> <span className="text-slate-600">{loan.text}</span></div></li>}
        </ul>
        <div className="mt-3 rounded-xl bg-slate-50 p-3">
          <div className="flex items-center justify-between text-[14px]"><b>당첨(예비 포함) 가능성</b><span className={cx('rounded-full px-2 py-0.5 text-[13px] font-bold', L.cls)}>{L.t}</span></div>
          {p != null && <div className="mt-1.5 grid grid-cols-3 gap-1.5 text-center">
            {[['한 번 신청', p], ['2번 (1년)', cumul(p, 2)], ['4번 (2년)', cumul(p, 4)]].map(([k, q]) => <div key={k} className="rounded-lg bg-white py-1.5 ring-1 ring-slate-200"><div className="text-[12px] text-slate-600">{k}</div><div className="text-[15px] font-bold">{(q * 100).toFixed(q < 0.1 ? 1 : 0)}%</div></div>)}
          </div>}
          <p className={cx('mt-1.5 text-[13px] leading-relaxed text-slate-600', v.ch.est && 'asm rounded px-1')}>{v.ch.ratio ? `약 ${v.ch.ratio.toFixed(1)}대 1 · ` : ''}{v.ch.why}</p>
          {v.ch.refs && <Ref refs={v.ch.refs} />}
          {v.ch.rows?.length > 0 && <details className="mt-1.5"><summary className="cursor-pointer text-[13px] font-semibold text-slate-600">근거 경쟁률 {v.ch.rows.length}건 보기</summary>
            <table className="mt-1 w-full text-[13px]"><tbody>{v.ch.rows.slice(0, 12).map((x, i) => <tr key={i} className="border-t border-slate-200"><td className="py-0.5 pr-1 text-slate-500">{x.round.replace('-', '년 ')}차</td><td className="py-0.5 pr-1">{x.name}</td><td className="py-0.5 pr-1 text-right text-slate-600">{x.size}㎡{x.wait ? ' 예비' : ''}</td><td className="py-0.5 text-right font-semibold">{x.ratio}:1</td></tr>)}</tbody></table></details>}
          <p className="mt-1.5 rounded-lg bg-amber-50 px-2 py-1.5 text-[13px] leading-relaxed text-amber-900"><Ico n="dice" /> {v.e.prog === 'jeonse' ? '미리내집은 배점 높은 순이고 동점이면 추첨이에요.' : <>행복주택은 우선공급은 순위·가점, 떨어지면 일반공급 <b>추첨</b>으로 넘어가서 결국 운이 커요.</>} 이 숫자는 "지난번에 몇 명이 몰렸나"를 보여주는 참고값일 뿐이니, 자격만 되면 일단 넣어보는 게 답이에요. 경쟁률엔 예비입주자 모집도 섞여 있어서 "당첨 또는 예비번호" 확률에 가까워요.</p>
        </div>
        <details className="mt-3 rounded-xl bg-slate-50 px-3 py-2">
          <summary className="cursor-pointer text-[14px] font-semibold text-slate-600">공고를 보고 정보 더 넣기 {ex.ratio || ex.units || ex.waitNo ? '· 입력됨' : ''}</summary>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <Num label="작년 경쟁률" value={ex.ratio} onChange={x => setExtra(c.id, { ratio: x })} suffix=": 1" />
            <Num label="신혼 공급 호수" value={ex.units} onChange={x => setExtra(c.id, { units: x })} suffix="호" />
            <Num label="내 예비번호" value={ex.waitNo} onChange={x => setExtra(c.id, { waitNo: x })} suffix="번" />
          </div>
          {ex.waitNo > 0 && <p className="mt-2 text-[14px] text-slate-600">예비 {ex.waitNo}번{ex.units ? ` · 신혼 ${ex.units}호 단지` : ''}: {ex.units ? (ex.waitNo <= ex.units * 0.1 ? '빈 집 몇 개면 차례가 와요 → 가능성 있음' : ex.waitNo <= ex.units * 0.3 ? '1~2년 안에 올 수도 있어요 → 보통' : '순번이 길어요 → 희박') : '공급 호수를 넣으면 순번이 짧은지 길은지 봐요'} <span className="asm rounded px-1">추정</span></p>}
          <p className="mt-1 text-[12px] text-slate-500">경쟁률을 넣으면 위 확률이 그 값으로 바뀌어요.</p>
        </details>
      </>}
      <button onClick={() => setPlan(inPlan ? plan.filter(x => x.cid !== c.id) : [...plan, { cid: c.id, result: 'wait', onWin: 'stop' }])} className={cx('mt-3 w-full rounded-xl py-3 text-[14px] font-bold', inPlan ? 'bg-slate-100 text-slate-600' : 'bg-brand-600 text-white')}>{inPlan ? '계획에서 빼기' : '계획에 예약하기'}</button>
    </div>
  );
}

// ---------- 계획 탭: 시나리오 ----------
const RES = [['wait', '대기'], ['win', '당첨'], ['reserve', '예비'], ['lose', '낙첨'], ['skip', '안 함']];
export function buildScenario(plan, R, P, extra) {
  const steps = plan.map(x => ({ ...x, c: COMPLEXES.find(c => c.id === x.cid) })).filter(x => x.c)
    .sort((a, b) => (a.c.apply || '').localeCompare(b.c.apply || ''));
  let housedBy = null, reserveBy = null; const out = [];
  for (const s of steps) {
    const c = s.c, r = R[c.id], v = verdict(c, r, P, extra[c.id]);
    const warns = [];
    const same = steps.filter(o => o !== s && o.result !== 'skip' && o.c.sup === c.sup && noticeOf(o.c) === noticeOf(c) && progOf(o.c) === progOf(c));
    if (same.length) warns.push({ t: `같은 공고(${same.map(o => o.c.name).join(', ')})와 겹쳐요. 한 곳만 신청하세요 — 중복이면 전부 무효예요.`, refs: [ELIG_REFS.dup] });
    if (reserveBy && progOf(c) === 'happy' && progOf(reserveBy.c) === 'happy') warns.push({ t: `${reserveBy.c.name} 예비번호가 있어요. 새 행복주택에 신청하면 그 예비 명부에서 빠질 수 있어요.`, refs: [ELIG_REFS.wait] });
    let state = s.result;
    if (housedBy && s.result !== 'win') state = 'blocked';
    if (s.result !== 'skip' && v.key === 'no') warns.push({ t: '자격 미달이라 신청해도 탈락해요.' });
    out.push({ ...s, r, v, warns, state, p: v.key === 'no' || state === 'blocked' || s.result === 'skip' ? 0 : (v.ch.p ?? 0) });
    if (s.result === 'win' && s.onWin === 'stop' && !housedBy) housedBy = s;
    if (s.result === 'reserve') reserveBy = s;
  }
  // 아직 결과가 없는 단계들로 "최소 한 곳 성공" 확률
  const open = out.filter(x => x.state === 'wait');
  const pAny = 1 - open.reduce((a, x) => a * (1 - x.p), 1);
  return { steps: out, housedBy, pAny, open };
}

export function PlanPage({ R, open }) {
  const { P, extra, plan, setPlan } = useMe();
  const [pick, setPick] = useState('');
  const sc = useMemo(() => buildScenario(plan, R, P, extra), [plan, R, P, extra]);
  const upd = (cid, v) => setPlan(plan.map(x => x.cid === cid ? { ...x, ...v } : x));
  const cand = COMPLEXES.filter(c => !plan.some(x => x.cid === c.id) && c.pan !== '✕' && c.pan !== '참고');
  const ics = () => {
    const d8 = s => s.replace(/-/g, ''), stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    let s = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//cheongyak_map//KO\r\n';
    sc.steps.filter(x => x.state === 'wait').forEach(x => [['notice', noticeOf(x.c), '공고'], ['apply', x.c.apply, '접수'], ['contract', x.c.contract, '계약금']].forEach(([k, d, t]) => {
      if (!d) return; s += `BEGIN:VEVENT\r\nUID:plan-${x.cid}-${k}@cheongyak_map\r\nDTSTAMP:${stamp}\r\nDTSTART;VALUE=DATE:${d8(d)}\r\nSUMMARY:[계획 ${t}] ${x.c.name}\r\nDESCRIPTION:추정 일정 · 공고 확인\r\nBEGIN:VALARM\r\nTRIGGER:-P7D\r\nACTION:DISPLAY\r\nDESCRIPTION:일주일 전\r\nEND:VALARM\r\nEND:VEVENT\r\n`;
    }));
    s += 'END:VCALENDAR\r\n';
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], { type: 'text/calendar' })); a.download = '청약계획.ics'; a.click();
  };
  const firstWin = sc.housedBy;
  return (
    <div>
      <div className="hero rounded-3xl bg-brand-600 p-5 text-white shadow-sm">
        <div className="text-[14px] font-semibold text-white/70">내 청약 시나리오</div>
        {firstWin ? <div className="mt-1 text-[20px] font-bold">{firstWin.c.name} 당첨 → 입주 {ym(firstWin.c.movein)}</div>
          : <div className="mt-1 text-[20px] font-bold">{sc.open.length ? <>남은 {sc.open.length}곳 중 한 곳 이상 <span className="text-amber-300">{(sc.pAny * 100).toFixed(sc.pAny < 0.1 ? 1 : 0)}%</span></> : '단지를 예약해 보세요'}</div>}
        <p className="mt-1 text-[13px] leading-relaxed text-white/75">접수일 순서대로 세웠어요. 결과를 누르면 그다음 할 일이 바뀌어요. 확률은 SH 공식 경쟁률 기반 참고값이에요. 추첨이라 결국 운이니, 자격 되는 곳은 일단 넣어보세요.</p>
        {sc.steps.length > 0 && <button onClick={ics} className="mt-3 rounded-full bg-white/15 px-3.5 py-1.5 text-[14px] font-semibold ring-1 ring-white/30">남은 일정 캘린더로 받기 (.ics)</button>}
      </div>

      <div className="mt-3 flex gap-1.5">
        <select aria-label="계획에 넣을 단지 고르기" value={pick} onChange={e => setPick(e.target.value)} className="min-w-0 flex-1 rounded-xl bg-white px-3 py-2.5 text-[14px] ring-1 ring-slate-200">
          <option value="">단지 골라서 예약 추가…</option>
          {cand.map(c => <option key={c.id} value={c.id}>{c.pan} {c.name} · 접수 {c.apply}</option>)}
        </select>
        <button disabled={!pick} onClick={() => { setPlan([...plan, { cid: pick, result: 'wait', onWin: 'stop' }]); setPick(''); }} className="rounded-xl bg-brand-600 px-4 text-[14px] font-bold text-white disabled:opacity-40">추가</button>
      </div>

      {!sc.steps.length && <Card className="mt-3 text-[15px] leading-relaxed text-slate-600">단지 상세의 <b>계획에 예약하기</b>나 위 목록으로 단지를 넣으면, 접수일 순서로 "여기 붙으면 → 계약·입주, 떨어지면 → 다음 단지"를 자동으로 이어줘요.</Card>}

      <ol className="relative mt-4 space-y-3">
        {sc.steps.map((x, i) => {
          const next = sc.steps.slice(i + 1).find(o => o.state === 'wait' || o.state === 'lose' || o.state === 'reserve');
          const L = chanceLabel(x.p || null), blocked = x.state === 'blocked' || x.result === 'skip';
          return (
            <li key={x.cid} className={cx('rounded-2xl bg-white p-4 ring-1', x.result === 'win' ? 'ring-2 ring-green-500' : 'ring-slate-200', blocked && 'opacity-55')}>
              <div className="flex items-start gap-3">
                <span className={cx('grid size-7 shrink-0 place-items-center rounded-full text-[14px] font-bold', x.result === 'win' ? 'bg-green-500 text-white' : blocked ? 'bg-slate-200 text-slate-600' : 'bg-brand-600 text-white')}>{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <button onClick={() => open(x.cid)} className="block max-w-full truncate text-left text-[15px] font-bold">{x.c.name}</button>
                  <div className="text-[13px] text-slate-600">공고 {noticeOf(x.c)} · 접수 {x.c.apply} · 계약 {ym(x.c.contract)} · 입주 {ym(x.c.movein)}</div>
                </div>
                <button onClick={() => setPlan(plan.filter(o => o.cid !== x.cid))} aria-label="빼기" className="p-1 text-slate-300"><Icon.close className="size-4" /></button>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className={cx('rounded-full px-2 py-0.5 text-[13px] font-bold', x.v.cls)}>{x.v.t}</span>
                {x.p > 0 && <span className={cx('rounded-full px-2 py-0.5 text-[13px] font-bold', L.cls)}>{(x.p * 100).toFixed(x.p < 0.1 ? 1 : 0)}% / 회</span>}
                {x.r.hasPrice && <span className="text-[13px] text-slate-600">계약금 {won(x.r.contractCash)} · 입주 때 {won(x.r.moveinCash)}</span>}
              </div>
              {x.state === 'blocked' && <p className="mt-2 rounded-lg bg-slate-100 px-2.5 py-1.5 text-[14px] text-slate-600">앞 단계({sc.housedBy.c.name}) 당첨으로 신청하지 않아요. 계속 보려면 그 단계의 "당첨 후"를 "계속 신청"으로 바꾸세요.</p>}
              {x.warns.map((w, j) => <p key={j} className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[14px] text-amber-900"><Ico n="warning" /> {w.t}{w.refs && <Ref refs={w.refs} />}</p>)}
              <div className="mt-3 flex gap-1">{RES.map(([k, t]) =>
                <button key={k} onClick={() => upd(x.cid, { result: k })} className={cx('flex-1 rounded-lg py-1.5 text-[14px] font-semibold ring-1', x.result === k ? (k === 'win' ? 'bg-green-500 text-white ring-green-500' : k === 'lose' ? 'bg-slate-700 text-white ring-slate-700' : 'bg-brand-600 text-white ring-brand-600') : 'bg-white text-slate-600 ring-slate-200')}>{t}</button>)}</div>
              {!blocked && <div className="mt-3 grid gap-1.5 text-[14px]">
                <div className="rounded-lg bg-green-50 px-2.5 py-2 text-green-900"><b>붙으면 →</b> {ym(x.c.contract)} 계약금 {x.r.hasPrice ? won(x.r.contractCash) : '-'} 준비, {ym(x.c.movein)} 입주{x.r.hasPrice ? ` (입주 때 ${won(x.r.moveinCash)})` : ''}. 이후 단계는
                  <span className="ml-1 inline-flex rounded-md bg-white p-0.5 ring-1 ring-green-200">{[['stop', '중단'], ['continue', '계속 신청']].map(([k, t]) => <button key={k} onClick={() => upd(x.cid, { onWin: k })} className={cx('rounded px-1.5 py-0.5 text-[13px] font-bold', x.onWin === k ? 'bg-green-600 text-white' : 'text-green-700')}>{t}</button>)}</span>
                  {x.onWin === 'continue' && <span className="mt-1 block text-[13px] text-green-800/80">입주하면 모든 예비 명부에서 빠져요. 더 좋은 곳을 노릴 때만 계속하세요.</span>}
                </div>
                <div className="rounded-lg bg-slate-50 px-2.5 py-2 text-slate-700"><b>예비번호면 →</b> 순번을 상세의 "내 예비번호"에 넣어 두세요. 다음 행복주택 신청 시 명부에서 빠질 수 있어요.</div>
                <div className="rounded-lg bg-slate-50 px-2.5 py-2 text-slate-700"><b>떨어지면 →</b> {next ? <>다음 {next.c.name} (접수 {next.c.apply})</> : '남은 계획 없음 · 단지를 더 예약하세요'}</div>
              </div>}
            </li>);
        })}
      </ol>
      <RecordList open={open} />
    </div>
  );
}
