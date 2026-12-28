// 내 청약 기록: 단지별로 언제 신청했고 결과가 어떻게 됐는지 (이 기기 localStorage 'cy_log', 백업·공유에 포함)
import { useState } from 'react';
import { COMPLEXES } from './data.js';
import { useMe } from './me.jsx';
import { Card, Icon, cx, Ico, EmptyState } from './ui.jsx';
import { docsFor, DOCS_SRC } from './docs.js';
import { WinPlan } from './winplan.jsx';
import { logStats } from './todof.js';

export const STAGES = [
  ['applied', '신청함', 'bg-brand-600 text-white ring-brand-600'],
  ['docs', '서류 제출', 'bg-brand-600 text-white ring-brand-600'],
  ['win', '당첨', 'bg-green-500 text-white ring-green-500'],
  ['reserve', '예비', 'bg-amber-500 text-white ring-amber-500'],
  ['lose', '낙첨', 'bg-slate-700 text-white ring-slate-700'],
  ['cancel', '포기·취소', 'bg-slate-400 text-white ring-slate-400'],
];
const ST = Object.fromEntries(STAGES.map(([k, t, c]) => [k, { t, c }]));
const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);

// 계획 탭의 결과(대기·당첨·예비·낙첨)와 맞춘다: 가장 최근 기록 기준
export const planResultOf = stage => ({ win: 'win', reserve: 'reserve', lose: 'lose' })[stage] || 'wait';
export function newEntry(cid, at = today()) { return { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), cid, at, round: '', stage: 'applied', waitNo: 0, note: '' }; }
export function summarize(log) {
  const n = k => log.filter(x => x.stage === k).length;
  return { total: log.length, win: n('win'), reserve: n('reserve'), lose: n('lose'), open: log.filter(x => x.stage === 'applied' || x.stage === 'docs').length };
}

export function useLogOps() {
  const { log, setLog, plan, setPlan, setExtra } = useMe();
  const sync = (e, list) => {
    // 이 단지의 가장 최근 기록으로 계획 결과·예비번호를 맞춘다
    const last = list.filter(x => x.cid === e.cid).sort((a, b) => b.at.localeCompare(a.at))[0];
    if (last && plan.some(p => p.cid === e.cid)) setPlan(plan.map(p => p.cid === e.cid ? { ...p, result: planResultOf(last.stage) } : p));
    if (last?.stage === 'reserve' && last.waitNo > 0) setExtra(e.cid, { waitNo: last.waitNo });
  };
  return {
    log,
    add: cid => { const e = newEntry(cid); const n = [e, ...log]; setLog(n); return e; },
    upd: (id, v) => { const n = log.map(x => x.id === id ? { ...x, ...v } : x); setLog(n); sync(n.find(x => x.id === id), n); },
    del: id => { if (confirm('이 기록을 지울까요?')) setLog(log.filter(x => x.id !== id)); },
  };
}

// 서류 제출·당첨 단계에서 보이는 체크리스트 (체크 상태는 기록에 저장)
function Checklist({ e, c, ops }) {
  const { P } = useMe();
  const groups = docsFor(P, e.stage === 'win' ? null : 'docs');
  const ck = e.checks || {};
  const all = groups.flatMap(g => g.items), done = all.filter(x => ck[x.id]).length;
  return (
    <details open className="mt-2 rounded-lg bg-slate-50 px-3 py-2">
      <summary className="cursor-pointer text-[14px] font-bold text-slate-700">준비 서류 {done}/{all.length}</summary>
      {c?.sup === 'LH' && <p className="mt-1 text-[13px] text-amber-800">LH 공고는 서류 이름·양식이 조금 달라요. 아래는 SH 기준이니 LH 공고문과 맞춰 보세요.</p>}
      {groups.map(g => <div key={g.step} className="mt-2">
        <div className="text-[13px] font-bold text-brand-700">{g.title}</div>
        <p className="text-[12px] text-slate-500">{g.note}</p>
        <ul className="mt-1 space-y-1">{g.items.map(x => <li key={x.id}><label className="flex cursor-pointer gap-2 text-[14px]">
          <input type="checkbox" checked={!!ck[x.id]} onChange={ev => ops.upd(e.id, { checks: { ...ck, [x.id]: ev.target.checked } })} className="mt-0.5 size-4 shrink-0 accent-brand-600" />
          <span className={cx('min-w-0', ck[x.id] && 'text-slate-400 line-through')}>{x.t} <span className="text-[12px] text-slate-500">· {x.from}</span>{x.sub && <span className="block text-[12px] text-slate-500">{x.sub}</span>}</span></label></li>)}</ul>
      </div>)}
      <a href={DOCS_SRC[1]} target="_blank" rel="noopener" className="mt-2 inline-flex items-center gap-1 text-[13px] text-brand-600">{DOCS_SRC[0]} <Ico n="external" /></a>
    </details>);
}

function Entry({ e, ops, showName, open }) {
  const c = COMPLEXES.find(x => x.id === e.cid);
  const inp = 'rounded-lg bg-slate-50 px-2.5 py-2 text-[14px] ring-1 ring-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500';
  return (
    <li className="rounded-xl bg-white p-3 ring-1 ring-slate-200">
      <div className="flex items-center gap-2">
        {showName ? <button onClick={() => open?.(e.cid)} className="min-w-0 flex-1 truncate text-left text-[15px] font-bold">{c?.name || e.cid}</button> : <span className="flex-1 text-[14px] font-semibold text-slate-600">신청 기록</span>}
        <span className={cx('rounded-full px-2 py-0.5 text-[13px] font-bold', ST[e.stage]?.c)}>{ST[e.stage]?.t}{e.stage === 'reserve' && e.waitNo > 0 ? ` ${e.waitNo}번` : ''}</span>
        <button onClick={() => ops.del(e.id)} aria-label="기록 지우기" className="-m-1 p-1 text-slate-300 hover:text-slate-500"><Icon.close className="size-4" /></button>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-1.5">
        <label className="block"><span className="text-[12px] text-slate-500">신청일</span><input autoComplete="off" type="date" placeholder="YYYY-MM-DD" value={e.at} onChange={x => ops.upd(e.id, { at: x.target.value })} className={cx(inp, 'mt-0.5 w-full')} /></label>
        <label className="block"><span className="text-[12px] text-slate-500">공고 회차</span><input autoComplete="off" value={e.round} placeholder="예: 2026년 2차" onChange={x => ops.upd(e.id, { round: x.target.value })} className={cx(inp, 'mt-0.5 w-full')} /></label>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-1 sm:grid-cols-6">{STAGES.map(([k, t, cls]) =>
        <button key={k} type="button" onClick={() => ops.upd(e.id, { stage: k })} className={cx('rounded-lg py-1.5 text-[13px] font-semibold ring-1', e.stage === k ? cls : 'bg-white text-slate-600 ring-slate-200')}>{t}</button>)}</div>
      {e.stage === 'reserve' && <label className="mt-2 flex items-center gap-2"><span className="text-[13px] text-slate-600">예비번호</span><input autoComplete="off" type="number" inputMode="numeric" min={0} value={e.waitNo || ''} placeholder="0" onChange={x => ops.upd(e.id, { waitNo: Math.max(0, +x.target.value || 0) })} className={cx(inp, 'w-24')} /><span className="text-[13px] text-slate-500">번</span></label>}
      {e.stage === 'win' && <WinPlan c={c} e={e} ops={ops} />}
      {(e.stage === 'docs' || e.stage === 'win') && <Checklist e={e} c={c} ops={ops} />}
      <input autoComplete="off" value={e.note} placeholder="메모 (접수번호, 서류 마감일 등)" onChange={x => ops.upd(e.id, { note: x.target.value })} className={cx(inp, 'mt-2 w-full')} />
    </li>);
}

// 단지 상세: 이 단지 기록
export function RecordCard({ c }) {
  const ops = useLogOps();
  const mine = ops.log.filter(x => x.cid === c.id).sort((a, b) => b.at.localeCompare(a.at));
  return (
    <div className="mt-4 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
      <div className="flex items-center justify-between"><h3 className="text-[15px] font-bold">내 청약 기록</h3><button onClick={() => ops.add(c.id)} className="rounded-full bg-brand-600 px-3 py-1.5 text-[13px] font-bold text-white">+ 신청 기록</button></div>
      {mine.length ? <ul className="mt-2.5 space-y-2">{mine.map(e => <Entry key={e.id} e={e} ops={ops} />)}</ul>
        : <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600">신청하면 기록해 두세요. 결과(당첨·예비·낙첨)를 고르면 계획 탭의 결과와 예비번호도 같이 바뀌어요.</p>}
    </div>);
}

// 계획 탭: 전체 기록
export function RecordList({ open }) {
  const ops = useLogOps();
  const [pick, setPick] = useState('');
  const s = summarize(ops.log);
  const list = [...ops.log].sort((a, b) => b.at.localeCompare(a.at));
  return (
    <Card className="mt-6">
      <div className="flex items-baseline justify-between"><h2 className="text-[16px] font-bold">내 청약 기록</h2><span className="text-[13px] text-slate-500">이 기기에만 저장 · 백업에 포함</span></div>
      {s.total > 0 && <div className="mt-2.5 grid grid-cols-4 gap-1.5 text-center">
        {[['신청', s.total, 'text-slate-800'], ['결과 대기', s.open, 'text-brand-600'], ['당첨', s.win, 'text-green-600'], ['예비', s.reserve, 'text-amber-600']].map(([k, v, cls]) =>
          <div key={k} className="rounded-xl bg-slate-50 py-2"><div className="text-[12px] text-slate-600">{k}</div><div className={cx('text-[18px] font-bold', cls)}>{v}</div></div>)}
      </div>}
      <div className="mt-3 flex gap-1.5">
        <select id="rec-pick" aria-label="기록할 단지 고르기" value={pick} onChange={e => setPick(e.target.value)} className="min-h-[44px] min-w-0 flex-1 rounded-xl bg-white px-3 py-2.5 text-[14px] ring-1 ring-slate-200">
          <option value="">신청한 단지 고르기…</option>
          {COMPLEXES.filter(c => c.pan !== '참고').map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button disabled={!pick} onClick={() => { ops.add(pick); setPick(''); }} className="rounded-xl bg-brand-600 px-4 text-[14px] font-bold text-white disabled:opacity-40">기록</button>
      </div>
      {s.total > 1 && <LogStats log={ops.log} />}
      {list.length ? <ul className="mt-3 space-y-2">{list.map(e => <Entry key={e.id} e={e} ops={ops} showName open={open} />)}</ul>
        : <EmptyState icon="flag" title="아직 청약 기록이 없어요" action="첫 기록 시작하기" onAction={() => { const el = document.getElementById('rec-pick'); el?.focus(); try { el?.showPicker?.(); } catch { } }}>
          신청할 때마다 남겨 두면 몇 번 넣었는지, 예비번호가 몇 번인지 한눈에 볼 수 있어요.</EmptyState>}
    </Card>);
}

// 결과 통계: 반기별 신청·결과, 결과 나온 것 중 당첨·예비 비율, 단지별 예비번호 변화
function LogStats({ log }) {
  const st = logStats(log), names = Object.fromEntries(COMPLEXES.map(c => [c.id, c.name]));
  const waits = Object.entries(st.waits).filter(([, w]) => w.length > 0);
  return (
    <details className="mt-3 rounded-xl bg-slate-50 px-3">
      <summary className="flex min-h-[44px] cursor-pointer items-center justify-between text-[14px] font-semibold text-slate-700">
        <span>결과 통계</span><span className="text-[13px] font-normal text-slate-500">{st.hit == null ? '결과 기다리는 중' : `결과 ${st.done}건 중 당첨·예비 ${st.win + st.reserve}건 (${Math.round(st.hit * 100)}%)`}</span></summary>
      <table className="mb-2 w-full text-[14px]">
        <thead><tr className="text-[12px] text-slate-500"><th className="py-1 text-left font-medium">기간</th><th className="text-right font-medium">신청</th><th className="text-right font-medium">당첨</th><th className="text-right font-medium">예비</th><th className="text-right font-medium">낙첨</th><th className="text-right font-medium">대기</th></tr></thead>
        <tbody>{st.rows.map(r => <tr key={r.k} className="border-t border-slate-200/70"><td className="py-1.5">{r.k}</td><td className="text-right font-semibold">{r.n}</td><td className="text-right text-green-700">{r.win || '-'}</td><td className="text-right text-amber-700">{r.reserve || '-'}</td><td className="text-right text-slate-500">{r.lose || '-'}</td><td className="text-right text-brand-600">{r.open || '-'}</td></tr>)}</tbody>
      </table>
      {waits.length > 0 && <div className="pb-2">
        <div className="text-[13px] font-semibold text-slate-600">예비번호 변화</div>
        <ul className="mt-1 space-y-1">{waits.map(([cid, w]) => <li key={cid} className="text-[14px]"><span className="text-slate-600">{names[cid] || cid}</span> {w.map(([at, n, round], i) => <span key={at}>{i > 0 && <span className="text-slate-400"> → </span>}<b>{n}번</b><span className="text-[12px] text-slate-500">({round || at.slice(0, 7).replace('-', '.')})</span></span>)}</li>)}</ul>
      </div>}
      <p className="pb-2 text-[12px] text-slate-500">각 기록의 마지막 결과로 세요.</p>
    </details>);
}
