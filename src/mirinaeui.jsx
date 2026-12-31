// 제9차 미리내집 전체 87개 단지 표: 내 자금 조건으로 필요한 현금을 계산해 적은 순으로. 자료는 처음 열 때 받는다
import { useEffect, useMemo, useState } from 'react';
import { DEFER, MR9_SRC } from './defer.js';
import { moneyAt, today, won, fmt1, BTM_DEP_MAX } from './calc.js';
import { checkElig, progOf } from './elig.js';
import { useMe, Ref } from './me.jsx';
import { useSettings } from './prefs.js';
import { Sheet, cx } from './ui.jsx';

const SORTS = [['cash', '내 돈 적은 순'], ['dep', '전세금 낮은 순'], ['n', '세대수 많은 순']];

export function MirinaeButton({ c }) {
  const [on, setOn] = useState(false);
  // 이 카드가 제9차로 잡혀 있고 접수가 안 끝났을 때만
  if (progOf(c) !== 'jeonse' || c.mine || !/^제9차/.test(c.next || '') || c.applyEnd < today()) return null;
  return <>
    <button type="button" onClick={() => setOn(true)} className="mt-2 flex min-h-[44px] w-full items-center justify-between rounded-xl bg-white px-3 text-[14px] font-semibold text-slate-700 ring-1 ring-slate-200">
      <span>제9차 미리내집 87개 단지 모두 보기</span><span className="text-[13px] font-normal text-slate-500">전세금 · 필요한 돈</span>
    </button>
    {on && <MirinaeSheet c={c} onClose={() => setOn(false)} />}
  </>;
}

function MirinaeSheet({ c, onClose }) {
  const { P } = useMe();
  const { S } = useSettings();
  const [rows, setRows] = useState(null), [err, setErr] = useState(false);
  const [gu, setGu] = useState(''), [sort, setSort] = useState('cash'), [min, setMin] = useState(0);
  useEffect(() => { import('./mirinae9.js').then(m => setRows(m.MR9_ALL)).catch(() => setErr(true)); }, []);
  const gus = useMemo(() => [...new Set((rows || []).map(x => x.gu))].sort((a, b) => a.localeCompare(b, 'ko')), [rows]);
  const list = useMemo(() => (rows || []).filter(x => (!gu || x.gu === gu) && x.size >= min)
    .map(x => ({ ...x, m: moneyAt({ dep: x.dep, rent: 0, sup: 'SH', depRatio: c.depRatio, defer: DEFER }, S, S.loan) }))
    .sort((a, b) => sort === 'n' ? b.n - a.n : sort === 'dep' ? a.dep - b.dep : a.m.cashTotal - b.m.cashTotal || a.dep - b.dep), [rows, gu, min, sort, S]);
  // 소득 기준은 60㎡ 이하와 초과 두 가지뿐
  const over = useMemo(() => [59, 84].map(size => checkElig({ ...c, size }, P).checks.find(x => x.k === '소득')?.ok === false), [P]);
  const sel = 'min-h-[44px] rounded-xl bg-slate-50 px-2 text-[14px] font-semibold ring-1 ring-slate-200';
  return (
    <Sheet open onClose={onClose} title="제9차 미리내집 전체 단지">
      <p className="text-[14px] text-slate-600">접수 1.4 10:00 ~ 1.6 17:00 · 한 세대가 단지와 면적을 <b>한 곳만</b> 골라 신청해요.</p>
      <div className="mt-2 grid grid-cols-3 gap-1.5">
        <select aria-label="자치구" value={gu} onChange={e => setGu(e.target.value)} className={sel}><option value="">서울 전체</option>{gus.map(g => <option key={g}>{g}</option>)}</select>
        <select aria-label="면적" value={min} onChange={e => setMin(+e.target.value)} className={sel}><option value={0}>모든 면적</option><option value={44}>44㎡ 이상</option><option value={59}>59㎡ 이상</option><option value={73}>73㎡ 이상</option></select>
        <select aria-label="정렬" value={sort} onChange={e => setSort(e.target.value)} className={sel}>{SORTS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
      </div>
      {err ? <p role="alert" className="mt-4 text-[14px] text-red-700">목록을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 열어 주세요.</p>
        : !rows ? <p className="mt-4 text-[14px] text-slate-500">불러오는 중…</p>
        : <>
          <p className="mt-2 text-[13px] text-slate-500" aria-live="polite">{list.length ? `${new Set(list.map(x => x.gu + x.name)).size}개 단지 · ${list.reduce((a, x) => a + x.n, 0)}세대` : '조건에 맞는 단지가 없어요. 면적이나 자치구를 바꿔 보세요.'}</p>
          <ul className="mt-1 divide-y divide-slate-100">{list.map(x => (
            <li key={x.gu + x.name + x.size} className="flex items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <b className="block break-keep text-[15px]">{x.name}</b>
                <span className="text-[13px] text-slate-600">{x.gu} · {x.size}㎡ · {x.n}세대{x.fresh ? <b className="text-brand-700"> · 신규</b> : ''}{x.dep <= BTM_DEP_MAX ? <b className="text-green-700"> · 버팀목 되는 전세금</b> : ''}</span>
                {over[x.size > 60 ? 1 : 0] && <span className="block text-[13px] text-red-700">소득 기준 초과</span>}
              </div>
              <div className="shrink-0 text-right"><b className="block text-[15px]">전세 {won(x.dep)}</b>
                <span className={cx('text-[13px]', x.m.cashTotal <= S.saved ? 'font-bold text-green-700' : 'text-slate-600')}>내 돈 {won(x.m.cashTotal)}</span>
                <span className="block text-[12px] text-slate-500">이자 월 {fmt1(x.m.interest + x.m.deferInt)}만</span></div>
            </li>))}</ul>
        </>}
      <div className="mt-3 space-y-1 rounded-xl bg-slate-50 px-3 py-2.5 text-[13px] leading-relaxed text-slate-600">
        <p><b>내 돈</b>은 입주할 때까지 필요한 현금이에요. 보증금 30%는 퇴거 때까지 미루고, 대출은 자금 탭에서 정한 비율과 한도({won(S.loanLimit)})까지 받는 걸로 계산한 추정이에요. 모아둔 돈으로 되면 초록색이에요.</p>
        <p>전세금 4억이 넘으면 신혼 버팀목이 안 돼서 은행 전세대출 금리로 계산했어요.</p>
        <p><b>신규</b>가 아닌 단지는 빈집이 나야 들어가는 재공급이에요.</p>
        <Ref refs={[MR9_SRC]} />
      </div>
    </Sheet>);
}
