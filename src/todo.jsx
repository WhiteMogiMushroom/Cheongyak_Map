// 홈 "다음 할 일" + 접수 모드 (접수 기간 앞뒤로 필요한 것만 한 화면에)
import { useState } from 'react';
import { COMPLEXES } from './data.js';
import { daysUntil, won, fmt, ym, today, noticeOf } from './calc.js';
import { APPLY_MODE_DAYS, APPLY_SITES } from './config.js';
import { docsFor, DOCS_SRC } from './docs.js';
import { ls } from './route.js';
import { useMe, VerdictChip, ScoreLine, Ref, usePayLog } from './me.jsx';
import { ELIG_REFS } from './elig.js';
import { useLogOps } from './record.jsx';
import { CritChange } from './critnote.jsx';
import { targetsOf, nextApply, noticeTasks, docWarn, afterApply } from './todof.js';
import { winIcs } from './flow.js';
import { applyFixed } from './overlay.js';
export { targetsOf, nextApply };
import { Card, Sheet, cx, Ico, PanBadge } from './ui.jsx';

export function usePrep() {
  const [ck, set0] = useState(() => ls.get('prep', {}));
  return [ck, v => { set0(v); ls.set('prep', v); }];
}

export function TodoCard({ R, fav, open, go, heroDate }) {
  const { P, log } = useMe();
  const [prep] = usePrep();
  const [mode, setMode] = useState(false);
  const T = targetsOf(R, fav), N = nextApply(T.list);
  const docs = docsFor(P, 'docs').flatMap(g => g.items), done = docs.filter(x => prep[x.id]).length;
  const waiting = log.filter(x => x.stage === 'applied' || x.stage === 'docs');
  const ops = useLogOps(), next = afterApply(log, id => COMPLEXES.find(c => c.id === id), today());
  const t1 = T.list.filter(c => R[c.id].hasPrice).sort((a, b) => (R[a.id].rank ?? 99) - (R[b.id].rank ?? 99))[0];
  const soon = N && N.d <= APPLY_MODE_DAYS;
  const pay = usePayLog(), tasks = noticeTasks(T.list, today());
  const md = d => d.slice(5).replace('-', '.');
  const icsAll = () => {
    const ev = tasks.map(x => winIcs(x.c, x.steps.map(s => ({ ...s, sub: `${s.t} ${s.d}${s.sub}` }))).match(/BEGIN:VEVENT[\s\S]*?END:VEVENT\r\n/g).join('')).join('');
    const txt = `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//cheongyak_map//KO\r\nCALSCALE:GREGORIAN\r\n${ev}END:VCALENDAR\r\n`;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })); a.download = '청약맵-확정-일정.ics'; a.click();
  };
  const Row = ({ icon, tone, title, sub, onClick, right }) => (
    <button onClick={onClick} className="flex w-full items-center gap-3 border-t border-slate-100 py-2.5 text-left first:border-t-0">
      <span className={cx('flex size-9 shrink-0 items-center justify-center rounded-xl', tone)}><Ico n={icon} className="size-5" /></span>
      <span className="min-w-0 flex-1"><b className="block truncate text-[15px]">{title}</b>{sub && <span className="block truncate text-[13px] text-slate-500">{sub}</span>}</span>
      {right}<Ico n="chev" className="text-slate-300" />
    </button>);
  return (
    <Card className="mt-3 scroll-mt-20" id="todo">
      <div className="flex items-baseline justify-between"><h2 className="text-[15px] font-bold">다음 할 일</h2><span className="text-[13px] text-slate-500">{T.from === 'fav' ? `관심 ★ ${T.list.length}곳 기준` : '★가 없어 순위 안 단지 기준'}</span></div>
      <div className="mt-1">
        {next.map(x => {
          const md2 = s => s.slice(5).replace('-', '.');
          if (x.kind === 'docsAsk') return <div key={x.e.id} className="border-t border-slate-100 py-2.5 first:border-t-0">
            <b className="block text-[15px]">{x.c.name} · 서류심사 대상자 발표됐어요</b>
            <span className="block text-[13px] text-slate-500">{md2(x.date)} 발표{x.docs ? ` · 대상자면 ${md2(x.docs[0])}~${md2(x.docs[1])} 서류 제출` : ''}. 청약 사이트에서 확인하고 골라 주세요</span>
            <div className="mt-1.5 flex gap-1.5">
              <button type="button" onClick={() => ops.upd(x.e.id, { stage: 'docs' })} className="min-h-[40px] flex-1 rounded-xl bg-brand-600 text-[14px] font-bold text-white">대상자예요</button>
              <button type="button" onClick={() => ops.upd(x.e.id, { stage: 'lose', note: [x.e.note, '서류심사 대상 아님'].filter(Boolean).join(' · ') })} className="min-h-[40px] flex-1 rounded-xl bg-white text-[14px] font-bold text-slate-700 ring-1 ring-slate-200">아니에요</button>
            </div></div>;
          if (x.kind === 'docsDue') return <Row key={x.e.id} icon="check" tone="bg-red-50 text-red-600" onClick={() => setMode(true)} title={`서류 제출 ${x.d > 0 ? `마감 D-${x.d}` : '오늘 마감'} · ${x.c.name}`} sub={`${md2(x.from)}~${md2(x.date)} · 서류 준비 ${done}/${docs.length} · 눌러서 체크리스트`} />;
          return <Row key={x.e.id} icon="clock" tone="bg-slate-100 text-slate-600" onClick={() => open(x.c.id)} title={`${x.kind === 'docsAnnWait' ? '서류 대상자 발표' : '당첨 발표'} D-${x.d} · ${x.c.name}`} sub={`${x.date} · 신청한 단지`} />;
        })}
        {N && !(T.from === 'auto' && N.date === heroDate && N.d > APPLY_MODE_DAYS) && <Row icon="cal" tone={soon ? 'bg-red-50 text-red-600' : 'bg-brand-50 text-brand-600'} onClick={() => soon ? setMode(true) : open(N.list[0].id)}
          title={`${N.d > 0 ? `D-${N.d}` : N.d === 0 ? '오늘' : '접수 중'} · ${N.list[0].name}${N.list.length > 1 ? ` 외 ${N.list.length - 1}곳` : ''} 청약`}
          sub={`${N.date}${N.list.some(c => !applyFixed(c)) ? ' · 예년 기준 추정' : ' · 공고 확정'}${soon ? ' · 눌러서 접수 모드' : ''}`} />}
        {tasks.slice(0, 2).map(x => <Row key={x.c.id} icon="notice" tone="bg-emerald-50 text-emerald-700" onClick={() => open(x.c.id)} title={`공고 확정 · ${x.c.name}`}
          sub={x.steps.map(s => `${s.t.replace('청약 ', '').replace('당첨자 ', '')} ${md(s.d)}${s.sub}`).join(' · ')} />)}
        {tasks.length > 0 && <button type="button" onClick={icsAll} className="mb-1 ml-12 flex min-h-[44px] items-center gap-1 text-[14px] font-semibold text-emerald-700"><Ico n="cal" /> 확정 일정 캘린더에 넣기 (3일 전 알림)</button>}
        {!pay.log.includes(pay.now) && <Row icon="won" tone="bg-sky-50 text-sky-700" onClick={() => pay.toggle(pay.now)} title={`${+pay.now.slice(5)}월 청약통장 납입 체크`} sub={`눌러서 납입했다고 기록 · 배점 납입 횟수 ${P.payCount || 0}회 → ${(P.payCount || 0) + 1}회`} />}
        <Row icon="check" tone="bg-green-50 text-green-600" onClick={() => setMode(true)} title={`신청 서류 미리 준비 ${done}/${docs.length}`} sub={done === docs.length ? '다 챙겼어요' : `다음: ${docs.find(x => !prep[x.id])?.t}`}
          right={<span className="mr-1 h-1.5 w-14 overflow-hidden rounded-full bg-slate-100"><span className="block h-full bg-green-500" style={{ width: `${done / Math.max(1, docs.length) * 100}%` }} /></span>} />
        {t1 && R[t1.id].need > 0 && <Row icon="won" tone="bg-amber-50 text-amber-600" onClick={() => go('money')} title={`매달 ${fmt(R[t1.id].need)}만 원씩 더 모으기`} sub={`${t1.name} 계약·입주 현금 ${won(R[t1.id].cashTotal)} 기준`} />}
        {waiting.length > 0 && <Row icon="clock" tone="bg-slate-100 text-slate-600" onClick={() => go('plan')} title={`결과 기다리는 신청 ${waiting.length}건`} sub={waiting.map(x => COMPLEXES.find(c => c.id === x.cid)?.name).filter(Boolean).slice(0, 2).join(', ')} />}
        <CritChange />
      </div>
      <button onClick={() => setMode(true)} className="mt-2 w-full rounded-xl bg-brand-600 py-2.5 text-[14px] font-bold text-white">접수 모드 열기</button>
      <ApplyMode open={mode} onClose={() => setMode(false)} R={R} list={N?.list || T.list.slice(0, 3)} openC={id => { setMode(false); open(id); }} />
    </Card>);
}

// 접수 모드: 청약 사이트·공고문·내 자격·순위·서류를 한 화면에
export function ApplyMode({ open, onClose, R, list, openC }) {
  const { P } = useMe();
  const [prep, setPrep] = usePrep();
  const ops = useLogOps();
  const groups = docsFor(P, 'docs');
  const now = today(), notice = list.length ? list.map(noticeOf).sort()[0] : null;
  const sameNotice = list.length > 1 && new Set(list.map(c => c.next)).size === 1;
  return (
    <Sheet open={open} onClose={onClose} title="접수 모드" wide>
      {sameNotice && <p className="rounded-xl bg-amber-50 px-3 py-2 text-[14px] leading-relaxed text-amber-900 ring-1 ring-amber-200"><Ico n="warning" /> 같은 공고 안에서 여러 단지를 신청하면 <b>모두 무효</b>예요. 한 곳만 골라 신청하세요.<Ref refs={[ELIG_REFS.dup]} /></p>}
      <ul className="mt-2 space-y-2">{list.map(c => {
        const site = APPLY_SITES[c.sup] || APPLY_SITES.SH, d = daysUntil(c.apply);
        const applied = ops.log.some(x => x.cid === c.id && x.at >= (c.notice || c.apply));
        return <li key={c.id} className="rounded-2xl bg-slate-50 p-3.5">
          <div className="flex items-center gap-2"><PanBadge pan={c.pan} size="sm" /><button onClick={() => openC(c.id)} className="min-w-0 flex-1 truncate text-left text-[15px] font-bold">{c.name}</button><span className={cx('rounded-full px-2 py-0.5 text-[13px] font-bold', d <= 3 ? 'bg-red-500 text-white' : 'bg-slate-200 text-slate-700')}>{d > 0 ? `D-${d}` : d === 0 ? '오늘' : '접수 중'}</span></div>
          {c.inNotice === false && <div className="mt-1 rounded-lg bg-red-50 px-2 py-1 text-[13px] font-semibold text-red-700">이번 공고문 공급 표에 없어요. 신청 전에 공고문을 확인하세요.</div>}
          <div className="mt-1 text-[13px] text-slate-600">접수 {c.apply}{applyFixed(c) ? ' (공고)' : ' (추정)'} · 보증금 {won(c.dep)} · 월 {fmt(R[c.id].monthly)}만 · 계약 {ym(c.contract)}</div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5"><VerdictChip c={c} r={R[c.id]} /></div>
          <ScoreLine c={c} />
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <a href={site[1]} target="_blank" rel="noopener" className="rounded-xl bg-brand-600 py-2.5 text-center text-[14px] font-bold text-white">{site[0]} <Ico n="external" /></a>
            {(c.liveFrom?.url || c.schedFrom?.url || c.priceUrl) ? <a href={c.liveFrom?.url || c.schedFrom?.url || c.priceUrl} target="_blank" rel="noopener" className="rounded-xl bg-white py-2.5 text-center text-[14px] font-bold ring-1 ring-slate-200">공고문 <Ico n="external" /></a> : <span className="rounded-xl bg-white py-2.5 text-center text-[13px] text-slate-400 ring-1 ring-slate-200">공고 전</span>}
          </div>
          <button onClick={() => !applied && ops.add(c.id)} disabled={applied} className={cx('mt-1.5 w-full rounded-xl py-2 text-[14px] font-bold', applied ? 'bg-green-50 text-green-700' : 'bg-white text-slate-700 ring-1 ring-slate-200')}>{applied ? '신청 기록됨 ✓' : '신청했어요 (기록 남기기)'}</button>
        </li>;
      })}</ul>
      <h3 className="mt-4 text-[15px] font-bold">미리 준비할 서류</h3>
      <p className="text-[13px] text-slate-500">당첨자 발표 뒤 서류 제출 기간이 짧아요. 발급처를 미리 확인해 두세요. 공고일 이후 발급분만 인정돼요.</p>
      {notice && <p className="mt-1 text-[13px] text-slate-600">기준 공고일 <b>{notice}</b>{list.some(c => !applyFixed(c)) ? ' (예상)' : ''} · {list[0]?.name}</p>}
      {groups.map(g => <ul key={g.step} className="mt-2 space-y-1">{g.items.map(x => { const w = docWarn(x.id, prep[x.id], notice, now);
        return <li key={x.id}><label className="flex min-h-[44px] cursor-pointer items-start gap-2 py-1 text-[14px]">
        <input type="checkbox" checked={!!prep[x.id]} onChange={e => setPrep({ ...prep, [x.id]: e.target.checked ? now : false })} className="mt-1 size-5 shrink-0 accent-brand-600" />
        <span className="min-w-0"><span className={cx(prep[x.id] && !w && 'text-slate-400 line-through')}>{x.t} <span className="text-[12px] text-slate-500">· {x.from}</span></span>
          {typeof prep[x.id] === 'string' && <span className="block text-[12px] text-slate-500">{prep[x.id]} 준비</span>}
          {w === 'early' && <span className="block text-[13px] font-semibold text-red-600"><Ico n="warning" /> 공고일({notice}) 전에 뗀 서류예요. 공고일 이후에 다시 떼야 인정돼요.</span>}
          {w === 'wait' && <span className="block text-[13px] text-amber-700">공고일({notice}) 이후에 떼세요. 지금 떼면 인정 안 돼요.</span>}
        </span></label></li>; })}</ul>)}
      <a href={DOCS_SRC[1]} target="_blank" rel="noopener" className="mt-2 inline-flex items-center gap-1 text-[13px] text-brand-600">{DOCS_SRC[0]} <Ico n="external" /></a>
    </Sheet>);
}
