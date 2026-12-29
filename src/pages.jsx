import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { APPLY_SITES } from './config.js';
import { OfflineCard } from './offline.jsx';
import { ChangeNote } from './live.jsx';
import { openMine } from './minesheet.jsx';
import { COMPLEXES, SOURCES, SCHED } from './data.js';
import { PAN, PAN_ORDER, DEFAULTS, routeTotal, daysUntil, won, fmt, fmt1, ym, noticeOf, downloadICS, tenureOf, tenureText, areaOf, areaText, supplyText, roomsOf, svcText, svcNote, realArea, perM2, estList } from './calc.js';
import { CommuteSection, PlacesCard, useRoute } from './commute.jsx';
import { Ref, ProfileCard, DiagnosisCard, ScoreCard, KidScenario, IncomeScenario, VerdictChip, OneLine, MarginCard, useMe } from './me.jsx';
import { verdict } from './elig.js';
import { RecordCard } from './record.jsx';
import { NearbyCard } from './nearbyui.jsx';
import { CompCard, compText, latestComp } from './compui.jsx';
import { KeyNumbers, Fold, RateBox, ReviewLinks } from './detailx.jsx';
import { ls } from './route.js';
import { searchMatch, vsNow, vsText, curMonthly, visitAvg, visitText } from './flow.js';
import { useSettings } from './prefs.js';
import { NowHomeCard } from './nowhome.jsx';
import { ReportButton } from './report.jsx';
import { TextScale, ThemePick } from './scale.jsx';
import { VisitCard, useVisits, PhotoGrid } from './visit.jsx';
import { RoundButton } from './round.jsx';
import { applyFixed } from './overlay.js';
import { ShareButton, QrButton } from './sharex.jsx';
import { compareCanvas, shareCanvas } from './cmpimg.js';
import { WaitCard, WaitNews, waitRate } from './waitui.jsx';
import { SaveLog } from './savelog.jsx';
import { lhWaitInfo } from './waitflow.js';
import { TodoCard } from './todo.jsx';
import { QuickChips, useQuick, qfPass } from './quick.jsx';
import { AptCard, builtText, builtYear, parkText, parkPer } from './aptui.jsx';
import { APT } from './apt.js';
import { IncomeNote, FeedWarn, NewNotices, NoticeBox, MarketBox, StaleNote, STALE_DAYS, CandidateList, CalendarSubscribe, useLive } from './live.jsx';
import { BackupCard } from './backup.jsx';
import { MOVE_ITEMS, moveSum, today } from './calc.js';
import { checkList, ASM_LABEL, MONEY_ASM, homeLayout, homeMove, homeToggle, pushRecent } from './todof.js';
import { PAN_ICON } from './panicons.js';
import { OfferChip, OfferNote, Card, Chip, Sheet, ComplexCard, ComplexRow, useSwipe, Section, Seg, Stat, Leg, PanBadge, AsmLegend, Icon, cx, FeasChips, KeyInfo, Est, Ico, QuickLinks, SvcSwitch, EmptyState } from './ui.jsx';

// ---------- 상세 ----------
const DTABS = [['sum', '요약'], ['money', '돈'], ['way', '출퇴근'], ['near', '주변'], ['info', '정보']];
export function Detail({ c, r, R, fav, onFav, memo, setMemo, onMap, inMap }) {
  const a = k => c.assumed?.[k];
  const [tab, setTab] = useState('sum');
  const step = d => setTab(t => DTABS[Math.max(0, Math.min(DTABS.length - 1, DTABS.findIndex(x => x[0] === t) + d))][0]);
  const swipe = useSwipe(() => step(1), () => step(-1));
  const [visits] = useVisits();
  const [brief, setBrief0] = useState(() => !!ls.get('brief', false));
  const setBrief = v => { setBrief0(v); ls.set('brief', v); };
  return (
    <div>
      <div className="flex min-h-9 items-center gap-1 pr-11">
        <PanBadge pan={c.pan} />
        <span className="flex-1" />
        <ShareButton ids={[c.id]} memo={{ [c.id]: memo }} label="" title="이 단지 보내기" className="hit !rounded-full !p-2" />
        <QrButton ids={[c.id]} memo={{ [c.id]: memo }} className="hit !rounded-full !p-2" />
        <button onClick={onFav} className={cx('hit grid size-9 shrink-0 place-items-center rounded-full bg-white ring-1 ring-slate-200', fav ? 'text-amber-400' : 'text-slate-300')} aria-label={fav ? '관심 빼기' : '관심'} aria-pressed={fav}><Icon.star className="size-5" /></button>
      </div>
      <h2 className="mt-2 break-keep text-xl font-bold tracking-tight [overflow-wrap:anywhere]">{c.name}</h2>
      <p className="break-keep text-[14px] text-slate-600">{c.area} · {c.sub} · {c.type}{a('loc') && <> <Est /></>}</p>
      <p className="mt-0.5 text-[13px] text-slate-500">종합 {r.rank ? `${r.rank}위` : '순위 밖'}<StaleNote c={c} quiet /></p>
      {/* 판정 배지는 세 가지만: 위치 기준 · 자금 · 자격 (오래된 값 경고는 따로) */}
      <div className="mt-2 flex flex-wrap gap-1.5"><Chip tone={r.critPass ? 'green' : 'amber'}>{r.critText}</Chip><FeasChips r={r} /><VerdictChip c={c} r={r} hideMoney /><OfferChip c={c} /><StaleNote c={c} warnOnly /></div>
      <OfferNote c={c} />
      {(() => { const e = estList(c, r); return e.length ? <p className="mt-1 text-[13px] text-slate-500">추정 {e.length}개: {e.join(' · ')}</p> : <p className="mt-1 text-[13px] text-green-700">계산에 쓴 값이 모두 확인값이에요</p>; })()}
      {c.mine && <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-violet-50 px-3 py-2 text-[14px] text-violet-900 ring-1 ring-violet-100"><span>직접 추가한 단지예요. 값은 넣은 그대로 계산해요.</span><button type="button" onClick={() => openMine(c.id)} className="min-h-[40px] shrink-0 rounded-lg bg-white px-3 font-semibold text-violet-800 ring-1 ring-violet-200">고치기</button></div>}
      <OneLine c={c} r={r} />
      <ChangeNote id={c.id} />
      {R && !c.mine && <RoundButton c={c} R={R} />}
      <label className="mt-2 flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 text-[14px] font-semibold text-slate-700">
        <span>핵심만 보기 <span className="font-normal text-slate-500">· 숫자와 판정만</span></span>
        <input type="checkbox" role="switch" checked={brief} onChange={e => setBrief(e.target.checked)} className="peer sr-only" />
        <span aria-hidden="true" className="relative h-6 w-11 shrink-0 rounded-full bg-slate-300 transition peer-checked:bg-brand-600 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500 after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" />
      </label>
      <KeyNumbers c={c} r={r} onTab={t => { setBrief(false); setTab(t); }} />
      {brief ? <>
        <NoticeBox c={c} />
        <KeyInfo c={c} r={r} big />
        {r.hasPrice && <MonthlyBox c={c} r={r} />}
        <button type="button" onClick={() => setBrief(false)} className="mt-3 min-h-[44px] w-full rounded-xl bg-white text-[14px] font-semibold text-brand-600 ring-1 ring-slate-200">자세히 보기 (돈·출퇴근·주변·정보)</button>
      </> : <>
      <div className="sticky -top-3 z-10 -mx-5 mt-3 flex gap-1 border-b border-slate-200 bg-white px-5 pb-2 pt-2">
        {DTABS.map(([k, t]) => <button key={k} onClick={() => setTab(k)} className={cx('hit flex-1 rounded-full py-2 text-[14px] font-bold transition', tab === k ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600')}>{t}</button>)}
      </div>
      <div {...swipe}>
      {tab === 'sum' && <>
        <NoticeBox c={c} />
        <KeyInfo c={c} r={r} big />
        <QuickLinks c={c} />
        <DiagnosisCard c={c} r={r} />
        <Fold id="comp" title="지난 경쟁률" sum={compText(c)}><CompCard c={c} /></Fold>
        <Fold id="visit" title="임장 노트" sum={visitText(visits[c.id]) ? `임장 ${visitText(visits[c.id])}` : '아직 안 가 봄'} def={false}><VisitCard c={c} /></Fold>
        <Fold id="wait" title="예비번호 흐름" sum={waitRate(c.id) ? `월 약 ${Math.round(waitRate(c.id).perMonth * 10) / 10}번씩` : c.sup === 'LH' ? (lhWaitInfo(c.id)?.every ? `약 ${lhWaitInfo(c.id).every}개월마다 모집` : 'LH 예비 모집 기록') : '자료 없음'} def={false}><WaitCard c={c} /></Fold>
        <RecordCard c={c} />
      </>}
      {tab === 'money' && (r.hasPrice ? <>
        <MonthlyBox c={c} r={r} />
        <RateBox c={c} r={r} />
        <MoneyFlow c={c} r={r} />
        <RatioTable c={c} r={r} />
        <MarketBox c={c} />
      </> : <p className="mt-4 text-[14px] text-slate-600">가격 정보가 없는 후보예요.</p>)}
      {tab === 'way' && <CommuteSection c={c} r={r} />}
      {tab === 'near' && <NearbyCard c={c} />}
      {tab === 'info' && <><AptCard c={c} /><ReviewLinks c={c} /></>}
      {tab === 'info' && <div className="mt-4 space-y-2 rounded-2xl bg-slate-50 p-3.5 text-[14px] leading-relaxed text-slate-700">
        {c.schedFrom && !c.liveFrom ? <div className="rounded-xl bg-emerald-50 px-3 py-2.5 ring-1 ring-emerald-100">
          <p><b className="text-emerald-800">일정 (SH 공고 본문)</b> 공고 {c.notice} · 접수 {c.apply}{c.applyEnd && c.applyEnd !== c.apply ? `~${c.applyEnd.slice(5)}` : ''}{c.docsDue && ` · 서류 ${c.docsDue[0].slice(5)}~${c.docsDue[1].slice(5)}`}{c.winner && ` · 당첨 발표 ${c.winner}`}</p>
          {c.inNotice === true && <p className="mt-0.5 font-semibold text-emerald-800"><Ico n="check" /> 공고문 공급 표에 이 단지가 있어요</p>}
          {c.inNotice === false && <p className="mt-0.5 font-semibold text-red-700"><Ico n="warning" /> 공고문 공급 표에서 이 단지를 못 찾았어요 (이번 회차엔 없을 수 있어요)</p>}
          <p className="text-[13px] text-slate-600">계약 {ym(c.contract)} · 입주 {ym(c.movein)} <Est /> · {c.inNotice == null ? '이 단지가 이번 공급 목록에 들어 있는지는 ' : '면적·계층은 '}<a href={c.schedFrom.pdf || c.schedFrom.url} target="_blank" rel="noopener" className="font-semibold text-brand-600 underline">공고문</a>에서 확인하세요.</p>
        </div>
        : <p><b className="text-slate-900">{c.liveFrom ? '일정(공고)' : '일정'}</b> {!c.liveFrom && <Est />} 공고 {noticeOf(c)} · 청약 {c.apply} · 계약 {ym(c.contract)} · 입주 {ym(c.movein)}</p>}
        {SCHED[c.sched] && <div className="rounded-xl bg-white px-3 py-2.5 ring-1 ring-slate-200"><div className="text-[14px] font-bold text-brand-600">추정 근거 · {SCHED[c.sched].label}</div><p className="mt-0.5 text-[15px]">{SCHED[c.sched].basis}</p>{SCHED[c.sched].refs.length > 0 && <Ref refs={SCHED[c.sched].refs} />}</div>}
        <AreaLine c={c} />
        {tenureOf(c) && <p><b className="text-slate-900">최장 거주</b> <Est /> {tenureText(tenureOf(c))} · {tenureOf(c).note}{tenureOf(c).refs.length > 0 && <Ref refs={tenureOf(c).refs} />}</p>}
        <p><b className="text-slate-900">다음 공고</b> {!c.liveFrom && /추정|사례|미정|예정/.test(c.next || '') && <Est />} {c.next}</p>
        <p><b className="text-slate-900">발전 가능성</b> {c.dev}</p>
        <p><b className="text-slate-900">메모</b> {c.memo}</p>
        <p><b className="text-slate-900">가격 출처</b> {['가정', 'SH 평균', '단지 범위', '공고 정리값'].includes(c.priceSrc) && <Est />} {c.priceUrl ? <a href={c.priceUrl} target="_blank" rel="noopener" className="text-brand-600 underline-offset-2 hover:underline">{c.priceSrc} <Ico n="external" /></a> : c.priceSrc}</p>
        {c.refs?.length > 0 && <Ref refs={c.refs} />}
      </div>}
      {tab === 'info' && <ReportButton c={c} />}
      </div>
      </>}
      <textarea value={memo || ''} onChange={e => setMemo(e.target.value)} placeholder="내 메모 (이 기기에만 저장)" className="mt-3 min-h-20 w-full rounded-2xl border-0 bg-white p-3 text-sm ring-1 ring-slate-200 focus:ring-2 focus:ring-brand-500 focus:outline-none" />
      <PhotoGrid prefix={`m:${c.id}`} alt="메모 사진" add="캡처 붙이기" />
      <p className="mt-1 text-[12px] text-slate-500">공고문 캡처·평면도 메모 사진도 단지별로 붙여 둘 수 있어요. 사진은 이 기기에만 있고 백업 파일에는 안 들어가요.</p>
      <div className="mt-2 flex gap-1.5">
        {!inMap && c.lat && <button onClick={onMap} className="flex-1 rounded-xl bg-brand-600 py-3 text-sm font-bold text-white">지도에서 보기</button>}
        <button onClick={() => downloadICS([c])} className="flex-1 rounded-xl bg-white py-3 text-sm font-bold ring-1 ring-slate-200">일정 캘린더에 추가</button>
      </div>
    </div>
  );
}

// 면적: 전용·공급을 ㎡와 평으로
function AreaLine({ c }) {
  const x = areaOf(c);
  return <p><b className="text-slate-800">면적</b> 전용 {x.ex}㎡ = {x.exPy}평 · 공급 {x.supAsm && <Est />} {x.supAsm ? '약 ' : ''}{Math.round(x.sup)}㎡ = {x.supAsm ? '약 ' : ''}{Math.round(x.supPy)}평
    <span className="block text-[13px] text-slate-600">전용 = 집 안 실제 공간, 공급 = 전용 + 계단·복도. "몇 평 아파트"는 보통 공급 기준이에요.{x.supAsm ? ' 공급면적은 전용률 75%로 추정한 값이라 단지마다 ±2평 달라요. 공고문 "주택형별 면적"으로 확인하세요.' : ''}</span>
    <span className="mt-1.5 block"><b className="text-slate-800">서비스 면적</b> {c.svc ? <>{c.svc.real ? '' : '약 '}{c.svc.a}㎡ → 실제로 쓰는 넓이 약 {fmt1(x.ex + c.svc.a)}㎡ {!c.svc.real && <Est />}</> : '확인 전'}</span>
    <span className="block text-[13px] text-slate-600">발코니·실외기실·대피공간처럼 전용면적엔 안 들어가지만 쓸 수 있는 공간이에요. {svcNote(c)}.{c.svc?.ext ? ' 확장형은 일부 발코니가 이미 방으로 넓혀져 전용에 들어가 있어서 숫자가 작게 나와요.' : ''}</span></p>;
}

// 대출 비율별 필요 현금 비교
export function RatioTable({ c, r }) {
  const pa = c.assumed?.price;
  const cur = Math.round(r.loanRatio * 100);
  const rows = r.byRatio.some(x => Math.round(x.ratio * 100) === cur) ? r.byRatio : [...r.byRatio, { ratio: r.loanRatio, ...r }].sort((a, b) => a.ratio - b.ratio);
  return (
    <div className="mt-3 rounded-2xl bg-slate-50 p-3.5">
      <b className="text-[14px]">대출 비율별 필요한 현금</b>
      <table className="mt-2 w-full text-[14px]">
        <thead><tr className="text-slate-600"><th className="py-1 text-left font-medium">대출</th><th className="text-right font-medium">대출액</th><th className="text-right font-medium">필요 현금</th><th className="text-right font-medium">월 비용</th></tr></thead>
        <tbody>{rows.map(x => { const on = Math.round(x.ratio * 100) === cur; return (
          <tr key={x.ratio} className={cx('border-t border-slate-200', on && 'font-bold text-brand-600')}>
            <td className="py-1.5">{Math.round(x.ratio * 100)}%{on && <Ico n="check" className="ml-0.5" />}</td>
            <td className={cx('text-right', pa && 'asm')}>{won(x.loanAmt)}</td>
            <td className={cx('text-right', pa && 'asm')}>{won(x.cashTotal)}</td>
            <td className={cx('text-right', pa && 'asm')}>{fmt1(x.monthly)}만</td></tr>); })}</tbody>
      </table>
      <p className="mt-2 text-[13px] text-slate-600">필요 현금 = 계약금 + 입주 때 잔금 중 대출 외 금액 + 가구·이사 비용({won(r.furn)}, 자금 탭에서 설정). ✓ = 자금 탭에서 고른 비율. 대출은 보증금 80%·한도 {won(r.loanLimit)} 중 작은 값까지만 돼요.</p>
    </div>
  );
}

function NowDiff({ monthly }) {
  const { S } = useSettings();
  const d = vsNow(monthly, S.cur);
  if (d == null) return null;
  return <div className={cx('mt-2 flex items-baseline justify-between rounded-xl px-3 py-2 text-[14px]', d <= 0 ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700')}><span>지금 집({fmt1(curMonthly(S.cur))}만)과 비교</span><b className="text-[15px]">{vsText(d)}{d < 0 && ` · 1년 ${fmt(Math.abs(d) * 12)}만`}</b></div>;
}
// 매달 나가는 돈: 월세 + 대출 이자 + 관리비
export function MonthlyBox({ c, r }) {
  const pa = c.assumed?.price, fa = c.mgmtAsm, f = c.fee || {};
  const parts = [['월세', c.rent, 'bg-brand-500', pa], ['대출 이자', r.interest, 'bg-amber-400', pa], ['관리비', r.mgmt, 'bg-teal-400', fa]];
  const tot = parts.reduce((a, p) => a + (p[1] || 0), 0) || 1;
  return (
    <div className="mt-3 rounded-2xl bg-slate-50 p-3.5">
      <div className="flex items-baseline justify-between"><b className="text-[14px]">입주 후 매달 나가는 돈</b><span className={cx('rounded px-1 text-[18px] font-bold', (pa || fa) && 'asm')}>{fmt1(r.monthly)}만</span></div>
      <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-slate-200">{parts.map(p => <span key={p[0]} className={p[2]} style={{ width: `${(p[1] || 0) / tot * 100}%` }} />)}</div>
      <div className="mt-2 grid grid-cols-3 gap-1.5 text-[14px]">
        {parts.map(p => <div key={p[0]}><div className="flex items-center gap-1.5 whitespace-nowrap text-[13px] text-slate-600"><span className={cx('size-2.5 shrink-0 rounded-full', p[2])} />{p[0]}</div><b className={cx('mt-0.5 inline-block whitespace-nowrap rounded px-1', p[3] && 'asm')}>{fmt1(p[1])}만</b></div>)}
      </div>
      {perM2(c, r) && <div className="mt-2 flex items-baseline justify-between rounded-xl bg-white px-3 py-2 text-[14px] ring-1 ring-slate-200/70"><span className="text-slate-600">실사용 {fmt1(realArea(c))}㎡ 기준 <b className="text-slate-800">㎡당</b></span><b className="text-[15px]">{fmt(perM2(c, r))}원/월</b></div>}
      <NowDiff monthly={r.monthly} />
      <p className="mt-2 text-[13px] text-slate-600">대출 {won(r.loanAmt)} × 금리 {r.rate}% ÷ 12. 버팀목은 이자만 내고 원금은 만기(최장 10년)에 갚아요.</p>
      <p className="mt-1 text-[13px] text-slate-600">관리비 = ㎡당 {fmt(f.per)}원 × 전용 {fmt1(c.exArea || c.size)}㎡{f.asm
        ? <> · <b>추정</b>: K-apt에 이 단지 자료가 없어 {c.fee?.basis || '다른 후보 단지들의 중간값'}을 썼어요.</>
        : <> · K-apt {f.kname} {f.year}년 월평균 (공용 {fmt(f.common)} + 개별사용료 {fmt(f.indiv)}원/㎡). 단지 전체 평균이라 겨울엔 더, 여름엔 덜 나와요.</>}
        {' '}장기수선충당금{f.ltr ? `(${fmt(f.ltr)}원/㎡)` : ''}은 임대주택에선 SH·LH가 내서 뺐어요.</p>
    </div>
  );
}

// 돈 내는 순서: 계약(당첨 직후) → 입주(잔금, 대출 실행)
export function MoneyFlow({ c, r }) {
  const pa = c.assumed?.price, da = c.depAsm;
  const gap = Math.max(0, Math.round((new Date(c.movein) - new Date(c.contract)) / (30.4 * 864e5)));
  const Step = ({ dot, when, title, children }) => (
    <li className="relative pb-4 pl-6 last:pb-0"><span className={cx('absolute left-0 top-1 size-3 rounded-full ring-4 ring-white', dot)} /><span className="absolute left-[5px] top-4 h-full w-0.5 bg-slate-200" />
      <div className="text-[13px] text-slate-600">{when}</div><div className="text-[14px] font-bold">{title}</div><div className="mt-1 space-y-0.5 text-[14px] text-slate-600">{children}</div></li>);
  const L = ({ k, v, asm, b }) => <div className="flex justify-between gap-2"><span className="min-w-0">{k}</span><span className={cx('shrink-0 whitespace-nowrap rounded px-1', asm && 'asm', b && 'font-bold text-slate-900')}>{v}</span></div>;
  return (
    <div className="mt-3 rounded-2xl bg-slate-50 p-3.5">
      <div className="mb-2 flex items-center justify-between"><b className="text-[14px]">돈 내는 순서</b><span className="text-[13px] text-slate-600">보증금 {won(c.dep)}</span></div>
      <ul>
        <Step dot="bg-amber-500" when={`${ym(c.contract)} · 당첨 확정 후 계약`} title={`계약금 ${won(r.contractCash)} (현금)`}>
          <L k={`보증금의 ${Math.round(r.depRatio * 100)}% · ${c.sup === 'LH' ? 'LH 공고 기준' : 'SH 공고 기준'}`} v={won(r.contractCash)} asm={pa || da} />
          <div className="text-[13px] text-slate-600">대출은 아직 안 나와요. 계약금은 모은 돈으로 내야 해요.</div>
        </Step>
        <Step dot="bg-green-500" when={`${ym(c.movein)} · 입주 (계약 후 약 ${gap}개월)`} title={`잔금 ${won(r.balance)}`}>
          <L k={`버팀목 대출 (보증금 ${Math.round(r.loanRatio * 100)}%·한도 중 작은 값)`} v={`− ${won(r.loanAmt)}`} asm={pa} />
          <L k={`  └ 매달 이자 (금리 ${r.rate}%)`} v={`월 ${fmt1(r.interest)}만`} asm={pa} />
          <L k="잔금 중 대출 외 (내 돈)" v={won(r.balanceCash)} asm={pa} />
          <L k="가구·이사 비용 (자금 탭 설정)" v={`+ ${won(r.furn)}`} />
          <L k="입주 때 필요한 현금" v={won(r.moveinCash)} b asm={pa} />
        </Step>
      </ul>
      <div className="mt-3 flex justify-between border-t border-slate-200 pt-2 text-[14px]"><span>필요한 현금 합계 (계약 + 입주)</span><b>{won(r.cashTotal)} <span className="font-normal text-slate-600">(대출 {won(r.loanAmt)})</span></b></div>
    </div>
  );
}

// ---------- 홈 ----------
export function Home({ R, S, fav, cardProps, go, open }) {
  const live = COMPLEXES.filter(c => !R[c.id].excluded);
  // 접수 기간 중인 단지는 마감일까지 '다음 청약'에 남긴다 (첫날이 지나도 사라지지 않게)
  const endOf = c => c.applyEnd || c.apply;
  const upcoming = live.filter(c => daysUntil(endOf(c)) >= 0 && c.pan !== '후순위').sort((a, b) => a.apply.localeCompare(b.apply));
  const next = upcoming[0], openNow = next && daysUntil(next.apply) <= 0;
  const siteOf = c => APPLY_SITES[c.sup] || APPLY_SITES.SH, site = next && siteOf(next);
  // 같은 날 접수가 시작되는 다른 공고 (예: LH 행복주택과 SH 미리내집이 겹칠 때). 공고마다 한 줄씩
  const also = next ? [...new Map(upcoming.filter(c => c.apply === next.apply && c.next !== next.next).map(c => [c.next, c])).values()] : [];
  const top = live.filter(c => R[c.id].rank).sort((a, b) => R[a.id].rank - R[b.id].rank).slice(0, 3);
  const near = live.filter(c => c.pan !== '후순위' && R[c.id].hasPrice && !R[c.id].feasible && R[c.id].critPass)
    .sort((a, b) => (PAN_ORDER[a.pan] - PAN_ORDER[b.pan]) || (R[a.id].savedNeeded - R[b.id].savedNeeded)).slice(0, 3);
  const backup = live.filter(c => c.pan === '후순위' && R[c.id].feasible).length;
  const feas = live.filter(c => R[c.id].feasible).length, pass = live.filter(c => R[c.id].hasPrice && !R[c.id].feasible).length;
  const t1 = top[0] || near[0];
  const [hs, setHs0] = useState(() => ls.get('ui', {}).home || {});
  const setHs = v => { setHs0(v); ls.set('ui', { ...ls.get('ui', {}), home: v }); };
  const lay = homeLayout(hs);
  return (
    <div>
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start lg:gap-6">
      <div className="lg:sticky lg:top-6">
      <div className="hero rounded-3xl bg-brand-600 p-5 text-white shadow-sm">
        {next ? <>
          <div className="text-[14px] text-white/75">{openNow ? '지금 접수 중' : `다음 청약 ${applyFixed(next) ? '(공고 확정)' : '(추정)'}`}</div>
          {openNow
            ? <div className="mt-1 flex items-end gap-2"><span className="text-[44px] font-bold leading-none tracking-tight">{daysUntil(endOf(next)) === 0 ? '오늘 마감' : `마감 D-${daysUntil(endOf(next))}`}</span><span className="pb-1 text-sm text-white/80">{next.apply.slice(5).replace('-', '.')} ~ {endOf(next).slice(5).replace('-', '.')}</span></div>
            : <div className="mt-1 flex items-end gap-2"><span className="text-[44px] font-bold leading-none tracking-tight">D-{daysUntil(next.apply)}</span><span className="pb-1 text-sm text-white/80">{next.apply}{next.applyEnd ? ` ~ ${next.applyEnd.slice(5)}` : ''}</span></div>}
          <div className="mt-2 text-[15px] font-semibold">{next.next}</div>
          <div className="mt-0.5 text-[14px] text-white/75">{upcoming.filter(c => c.apply === next.apply && c.next === next.next).length}곳 해당 · {applyFixed(next) ? '날짜는 공고 본문 기준' : '날짜는 예년 일정 기준 추정'}</div>
          {next.applyHours && <div className="mt-0.5 text-[14px] text-white/75">접수 시간 {next.applyHours}</div>}
          <div className="mt-2 flex flex-wrap gap-2">
            {openNow && <a href={site[1]} target="_blank" rel="noopener" className="inline-flex min-h-[40px] items-center gap-1 rounded-full bg-white px-3.5 text-[14px] font-bold text-brand-700">{site[0]} <Ico n="external" /></a>}
            <RoundButton c={next} R={R} className="min-h-[40px] rounded-full bg-white/15 px-3.5 text-[14px] font-semibold text-white hover:bg-white/25" label="같은 공고 단지 비교하기" />
          </div>
          {also.length > 0 && <div className="-mb-2 mt-3 border-t border-white/20 pt-2.5">
            <div className="text-[13px] text-white/75">{openNow ? '함께 접수 중인 다른 공고' : '같은 날 시작하는 다른 공고'}</div>
            {also.map(c => <div key={c.next} className="flex items-center justify-between gap-2">
              <button type="button" onClick={() => open(c.id)} className="min-h-[44px] min-w-0 flex-1 text-left text-[15px] font-semibold">{c.next}{applyFixed(c) ? '' : ' · 추정'}</button>
              {openNow && <a href={siteOf(c)[1]} target="_blank" rel="noopener" className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-full bg-white px-3.5 text-[14px] font-bold text-brand-700">{siteOf(c)[0]} <Ico n="external" /></a>}
            </div>)}
          </div>}
          {openNow && <p className="mt-2 text-[13px] text-white/80">같은 공고 안에서는 한 곳만 신청하세요. 두 곳 이상 내면 모두 무효예요.</p>}
        </> : <div className="text-xl font-bold">예정된 청약이 없어요</div>}
        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/20 pt-3">
          {[['가능', feas, 'bg-green-400', { feas: '가능' }], ['패스', pass, 'bg-red-400', { feas: '패스' }], ['관심', fav.size, 'bg-amber-300', { fav: true }]].map(([k, v, dot, f]) =>
            <button key={k} type="button" onClick={() => { showList(f); go('list'); }} aria-label={`${k} ${v}곳 목록 보기`} className="min-h-[44px] rounded-xl bg-white/10 px-2 py-1.5 text-center hover:bg-white/15">
              <div className="text-[22px] font-bold leading-tight">{v}</div>
              <div className="flex items-center justify-center gap-1 text-[13px] text-white/80"><span className={cx('size-2 rounded-full', dot)} aria-hidden="true" />{k}</div>
            </button>)}
        </div>
      </div>

      <FeedWarn />
      <IncomeNote />
      {lay.left.filter(x => !x.hidden).map(x => <Fragment key={x.k}>{{
        wait: <WaitNews open={open} />,
        todo: <TodoCard R={R} fav={fav} open={open} go={go} heroDate={next?.apply} />,
        news: <NewNotices open={open} />,
      }[x.k]}</Fragment>)}

      </div>
      <div className="lg:[&>*:first-child]:mt-0">
      {lay.right.filter(x => !x.hidden).map(x => <Fragment key={x.k}>{{
        top: <>
      <Section title="지금 순위 TOP 3" right={<button onClick={() => go('list')} className="hit text-[14px] font-semibold text-brand-600">전체 보기</button>}>
        {top.length ? <div className="space-y-2.5">{top.map(c => <ComplexCard key={c.id} {...cardProps(c)} />)}</div> :
          <Card className="text-[15px] leading-relaxed text-slate-600">지금 조건(모아둔 돈 <b>{won(S.saved)}</b>, 월 추가 저축 상한 <b>{S.cap}만 원</b>)으로는 서울 후보가 모두 <b className="text-red-600">패스</b>예요. <button onClick={() => go('money')} className="font-bold text-brand-600">자금 탭</button>에서 모아둔 돈을 넣으면 다시 계산돼요.</Card>}
      </Section>
      {top.length < 3 && near.length > 0 && <Section title="조금만 더 모으면 가능"><div className="space-y-2.5">{near.map(c => <ComplexCard key={c.id} {...cardProps(c)} />)}</div></Section>}
      {backup > 0 && <p className="mt-3 px-1 text-[14px] text-slate-600">후순위인 창릉 {backup}곳은 지금 조건으로도 가능해요.</p>}
        </>,
        cash: <>
      {t1 && <Section title="필요 현금 준비">
        <Card>
          <div className="flex items-center justify-between text-sm"><b className="truncate">{t1.name}</b><span className="shrink-0 text-slate-600">{won(S.saved)} / {won(R[t1.id].cashTotal)}</span></div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-green-500" style={{ width: `${Math.min(100, S.saved / R[t1.id].cashTotal * 100)}%` }} /></div>
          <p className="mt-2 text-[14px] text-slate-600">계약금 {won(R[t1.id].contractCash)}({ym(t1.contract)}) + 입주 때 {won(R[t1.id].moveinCash)}({ym(t1.movein)}) · 매달 약 <b className="text-slate-800">{fmt(R[t1.id].need)}만 원</b> 추가 저축</p>
        </Card>
      </Section>}

        </>,
        cand: <CandidateList />,
      }[x.k]}</Fragment>)}
      <HomeEdit lay={lay} saved={hs} set={setHs} />

      </div>
      </div>
      <details className="mt-6 rounded-2xl bg-white ring-1 ring-slate-200/70"><summary className="cursor-pointer px-4 py-3 text-[15px] font-bold">보는 법</summary>
        <Card className="!ring-0 !shadow-none !pt-0 space-y-2 text-[14px] leading-relaxed text-slate-600">
          <AsmLegend />
          <p className="flex flex-wrap items-center gap-1">판정 <PanBadge pan="◎" size="sm" /> <PanBadge pan="○" size="sm" /> <PanBadge pan="△" size="sm" /> <PanBadge pan="후순위" size="sm" /> (후순위 = 창릉, 철도 개통 확인 후)</p>
          <p>위치 기준(<Ico n="star" className="text-amber-400" /> 기준 직장): 36㎡ 역 도보 8분·40분 / 44㎡ 12분·50분 / 55㎡ 16분·60분. 직장은 자금 탭에서 검색해 바꿀 수 있어요.</p>
          <p>순위는 판정 → 기준 충족 → 월 주거비 순이에요. 월 추가 저축이 상한을 넘으면 <b className="text-red-600">패스</b>로 순위에서 빠져요.</p>
          <p>일정·시간·좌표는 추정이에요. 입력한 금액과 메모는 이 기기에만 저장돼요.</p>
        </Card>
      </details>
      <details className="mt-2 rounded-2xl bg-white ring-1 ring-slate-200/70"><summary className="cursor-pointer px-4 py-3 text-[15px] font-bold">출처</summary><div className="space-y-1.5 px-4 pb-4 text-[14px]">{SOURCES.map(s => <a key={s.u} href={s.u} target="_blank" rel="noopener" className="block text-brand-600 underline-offset-2 hover:underline">{s.t}</a>)}</div></details>
    </div>
  );
}

// ---------- 목록 ----------
// 홈의 가능·패스·관심 숫자를 누르면 그 조건만 켠 목록을 연다. 목록이 아직 안 그려졌으면 처음 그릴 때 읽는다
const F0 = { pan: '전체', group: '전체', feas: '전체', fav: false };
let listAsk = null;
const showList = f => { listAsk = f; dispatchEvent(new Event('cy-list')); };
export function List({ R, fav, cardProps, cmp, toggleCmp }) {
  const [F, setF] = useState({ ...F0, sort: 'rank' });
  const [qs, setQs] = useState('');
  const [qh, setQh0] = useState(() => ls.get('qhist', [])), [qf, setQf] = useState(false), qt = useRef(0);
  const setQh = v => { setQh0(v); ls.set('qhist', v); };
  const keepQ = () => { if (qs.trim().length >= 2) setQh(pushRecent(qh, qs)); };
  const q = useQuick();
  const [more, setMore] = useState(false);
  const [compact, setCompact0] = useState(() => !!ls.get('ui', {}).compact);
  const setCompact = v => { setCompact0(v); ls.set('ui', { ...ls.get('ui', {}), compact: v }); };
  useEffect(() => {
    const f = () => { if (!listAsk) return; const a = listAsk; listAsk = null; setQs(''); q.clear(); setF(x => ({ ...x, ...F0, ...a })); };
    f(); addEventListener('cy-list', f); return () => removeEventListener('cy-list', f);
  }, []);
  const nMore = (F.pan !== '전체') + (F.group !== '전체') + (F.feas !== '전체');
  const set = (k, v) => setF(f => ({ ...f, [k]: v }));
  const list = useMemo(() => {
    const key = { rank: c => R[c.id].tier * 1e7 + (R[c.id].rank ?? (R[c.id].savedNeeded ?? 0) + R[c.id].score / 1e3), monthly: c => R[c.id].monthly ?? 1e9, gongdeok: c => R[c.id].mainTime ?? 999, apply: c => c.apply, need: c => R[c.id].need ?? 1e9, space: c => -realArea(c), perm2: c => perM2(c, R[c.id]) ?? 1e9, est: c => estList(c, R[c.id]).length * 1e4 + (R[c.id].rank ?? 999) }[F.sort];
    return COMPLEXES.filter(c => (F.pan === '전체' || c.pan === F.pan) && (F.group === '전체' || R[c.id].group === F.group)
      && (F.feas === '전체' || (!R[c.id].excluded && (F.feas === '가능' ? R[c.id].feasible : R[c.id].hasPrice && !R[c.id].feasible))) && (!F.fav || fav.has(c.id)) && qfPass(q.cfg, q.active, c, R[c.id]) && searchMatch(c, qs))
      .sort((a, b) => { const x = key(a), y = key(b); return x < y ? -1 : x > y ? 1 : 0; });
  }, [F, R, fav, q.cfg, q.active, qs]);
  return (
    <div>
      <div className="sticky top-[57px] z-20 -mx-4 space-y-1.5 bg-slate-100/95 px-4 pb-2 pt-1 backdrop-blur lg:top-0 lg:-mx-8 lg:px-8 lg:pt-3">
        <label className="flex items-center gap-2 rounded-full bg-white px-3 ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-brand-500">
          <Ico n="search" className="text-slate-400" />
          <input autoComplete="off" type="search" value={qs} onChange={e => setQs(e.target.value)} onFocus={() => { clearTimeout(qt.current); setQf(true); }} onBlur={() => { keepQ(); qt.current = setTimeout(() => setQf(false), 150); }} onKeyDown={e => e.key === 'Enter' && (keepQ(), e.currentTarget.blur())} placeholder="단지 이름 · 동네 · 역 검색" aria-label="단지 검색" className="min-w-0 flex-1 bg-transparent py-2 text-[15px] focus:outline-none" />
          {qs && <button type="button" onClick={() => setQs('')} aria-label="검색어 지우기" className="hit -mr-1 p-1 text-slate-400"><Icon.close className="size-4" /></button>}
        </label>
        {qf && !qs && qh.length > 0 && <div className="flex flex-wrap items-center gap-1.5 px-1" aria-label="최근 검색">
          <span className="text-[13px] text-slate-500">최근</span>
          {qh.map(t => <button key={t} type="button" onMouseDown={e => e.preventDefault()} onClick={() => { setQs(t); setQh(pushRecent(qh, t)); }} className="min-h-[36px] rounded-full bg-white px-3 text-[14px] font-medium text-slate-700 ring-1 ring-slate-200 hover:ring-brand-300">{t}</button>)}
          <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => setQh([])} className="min-h-[36px] px-2 text-[13px] text-slate-500 underline-offset-2 hover:underline">지우기</button>
        </div>}
        <QuickChips q={q} />
        <div className="flex flex-wrap items-center gap-1.5">
          <button onClick={() => setMore(v => !v)} aria-expanded={more} className={cx('min-h-[44px] shrink-0 rounded-full px-3 py-1.5 text-[14px] font-semibold ring-1', more || nMore ? 'bg-brand-50 text-brand-700 ring-brand-200' : 'bg-white text-slate-600 ring-slate-200')}>판정·면적·가능{nMore ? ` ${nMore}` : ''} <Ico n={more ? 'chevUp' : 'chevDown'} /></button>
          <button onClick={() => set('fav', !F.fav)} aria-label="관심 단지만" aria-pressed={F.fav} className={cx('min-h-[44px] shrink-0 rounded-full px-3 py-1.5 text-[14px] font-semibold ring-1', F.fav ? 'bg-amber-400 text-white ring-amber-400' : 'bg-white text-slate-600 ring-slate-200')}><Ico n="star" /></button>
          <button onClick={() => setCompact(!compact)} aria-pressed={compact} aria-label={compact ? '카드로 보기' : '간단히 보기'} title={compact ? '카드로 보기' : '간단히 보기'} className={cx('grid min-h-[44px] shrink-0 place-items-center rounded-full px-3 ring-1', compact ? 'bg-brand-50 text-brand-700 ring-brand-200' : 'bg-white text-slate-600 ring-slate-200')}><Icon.list className="size-5" /></button>
          <select value={F.sort} onChange={e => set('sort', e.target.value)} aria-label="정렬" className="ml-auto min-h-[44px] min-w-0 max-w-[48%] flex-[1_1_96px] lg:max-w-60 truncate rounded-full bg-white px-3 py-1.5 text-[14px] font-semibold ring-1 ring-slate-200">
            <option value="rank">순위순</option><option value="monthly">월 주거비순</option><option value="gongdeok">직장 시간순</option><option value="apply">청약일순</option><option value="need">월 추가 저축순</option><option value="space">넓은 순 (전용+서비스)</option><option value="perm2">㎡당 월 주거비순</option><option value="est">추정 적은 순</option>
          </select>
        </div>
        {more && <div className="space-y-1.5">
          <Seg items={['전체', '가능', '패스']} value={F.feas} onChange={v => set('feas', v)} />
          <Seg items={['전체', '◎', '○', '△', '후순위', '✕']} label={v => v === '전체' ? v : <span className="inline-flex items-center gap-1"><svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true" dangerouslySetInnerHTML={{ __html: PAN_ICON[v] }} />{PAN[v].label}</span>} value={F.pan} onChange={v => set('pan', v)} />
          <Seg items={['전체', '36~43㎡', '44~54㎡', '55㎡ 이상', '공공임대']} value={F.group} onChange={v => set('group', v)} />
        </div>}
      </div>
      <div className="mb-2 mt-1 flex flex-wrap items-center gap-x-3 gap-y-2 px-1">
        <span className="mr-auto text-[14px] text-slate-600" role="status"><b className="text-slate-900">{list.length}곳</b></span>{F.fav && list.length > 0 && <ShareButton ids={list.map(c => c.id)} memo={ls.get('memo', {})} label="★ 보내기" className="!py-1 !text-[13px]" />}{F.fav && list.length > 0 && <PrintButton list={list} R={R} title="청약맵 관심 단지 요약" className="hit rounded-full bg-white px-2.5 py-1 text-[13px] font-semibold text-slate-700 ring-1 ring-slate-200" />}<CheckSheet fav={fav} open={id => cardProps(COMPLEXES.find(c => c.id === id)).onOpen()} /><SvcSwitch />
      </div>
      {compact && list.length > 0 && <div className="mt-1 divide-y divide-slate-100 overflow-hidden rounded-2xl ring-1 ring-slate-200/70 lg:grid lg:grid-cols-2 lg:divide-y-0 lg:gap-px lg:bg-slate-200/70">{list.map(c => <ComplexRow key={c.id} {...cardProps(c)} compare={cmp.has(c.id)} onCompare={() => toggleCmp(c.id)} />)}</div>}
      <div className={cx('mt-1 space-y-2.5 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0 2xl:grid-cols-3', compact && list.length > 0 && 'hidden')}>{!compact && list.map(c => <ComplexCard key={c.id} {...cardProps(c)} compare={cmp.has(c.id)} onCompare={() => toggleCmp(c.id)} />)}
        {!list.length && <EmptyState className="lg:col-span-2 2xl:col-span-3" icon={F.fav && !qs ? 'star' : 'search'}
          title={qs ? `'${qs}'에 맞는 단지가 없어요` : F.fav && !fav.size ? '아직 관심 단지가 없어요' : '조건에 맞는 후보가 없어요'}
          action={qs || nMore || F.fav || q.active.size ? '필터 모두 끄고 다시 보기' : null}
          onAction={() => { setQs(''); setF(f => ({ ...f, pan: '전체', group: '전체', feas: '전체', fav: false })); q.clear(); }}>
          {F.fav && !fav.size ? '단지 카드의 별을 누르면 여기 모여요.' : '검색어를 줄이거나 켜 둔 필터를 꺼 보세요.'}</EmptyState>}</div>
      <button type="button" onClick={() => openMine()} className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-slate-300 text-[15px] font-semibold text-slate-600 hover:border-brand-300 hover:text-brand-600">+ 앱에 없는 단지 직접 추가</button>
      <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-[13px] text-slate-600"><AsmLegend /><span>카드를 길게 누르면 빠른 메뉴가 열려요.</span></p>
    </div>
  );
}

export function Compare({ ids, R, memo = {} }) {
  const { S } = useSettings();
  const [visits] = useVisits();
  const [imgMsg, setImgMsg] = useState('');
  const { places } = useRoute();
  const cs = ids.map(id => COMPLEXES.find(c => c.id === id));
  const live = c => !!c.liveFrom;
  const fixed = c => applyFixed(c);
  // [이름, 값, 추정 여부, 비교용 숫자(작을수록 좋음)]
  const core = [
    ['위치', c => `${c.area.replace(/^서울 (?!\()/, '')} · ${c.st ? c.st + '역 ' : ''}${c.walk}분`, c => c.assumed?.loc, c => c.walk],
    ...places.map(p => [p.name + '까지', c => (R[c.id].times[p.id] ?? '-') + '분', c => R[c.id].timeSrc[p.id] === 'est', c => R[c.id].times[p.id]]),
    ['면적', c => areaText(c), c => c.assumed?.size, c => -c.size],
    ['서비스 면적', c => svcText(c) ? svcText(c) + '㎡' : '확인 전', c => c.svc && !c.svc.real, c => c.svc ? -c.svc.a : null],
    ['실사용 넓이', c => `${fmt1(realArea(c))}㎡`, c => !c.svc || !c.svc.real, c => -realArea(c)],
    ['㎡당 월 주거비', c => perM2(c, R[c.id]) ? fmt(perM2(c, R[c.id])) + '원' : '-', c => c.assumed?.price || c.mgmtAsm, c => perM2(c, R[c.id])],
    ['최근 경쟁률', c => compText(c), () => false, c => latestComp(c)?.mine ? latestComp(c).ratio : null],
    ['방 구성', c => roomsOf(c).text, () => false],
    ['준공', c => builtText(c), () => false, c => builtYear(c) ? -builtYear(c) : null],
    ['주차', c => parkText(c), () => false, c => parkPer(APT[c.id]) == null ? null : -parkPer(APT[c.id])],
    ['총 보증금', c => R[c.id].hasPrice ? won(c.dep) : '-', c => c.assumed?.price || c.depAsm, c => R[c.id].hasPrice ? c.dep : null],
    ['입주 시기', c => ym(c.movein), c => !live(c), c => +c.movein.replace(/-/g, '')],
    ['월 주거비', c => R[c.id].hasPrice ? fmt1(R[c.id].monthly) + '만' : '-', c => c.assumed?.price || c.mgmtAsm, c => R[c.id].hasPrice ? R[c.id].monthly : null],
    ['금리 +1%p 때', c => R[c.id].hasPrice ? `${fmt1(R[c.id].monthly + R[c.id].loanAmt / 1200)}만 (+${fmt1(R[c.id].loanAmt / 1200)})` : '-', c => c.assumed?.price || c.mgmtAsm, c => R[c.id].hasPrice ? R[c.id].monthly + R[c.id].loanAmt / 1200 : null],
    ...(ids.some(id => visitAvg(visits[id]) != null) ? [['임장 점수', c => visitText(visits[c.id]) ?? '안 가 봄', () => false, c => visitAvg(visits[c.id]) != null ? -visitAvg(visits[c.id]) : null]] : []),
    ...(curMonthly(S.cur) != null ? [['지금 집 대비', c => R[c.id].hasPrice ? vsText(vsNow(R[c.id].monthly, S.cur)) : '-', c => c.assumed?.price || c.mgmtAsm, c => R[c.id].hasPrice ? R[c.id].monthly : null]] : []),
  ];
  const more = [
    ['판정', c => c.pan], ['종합순위', c => R[c.id].rank ?? '패스'], ['기준', c => R[c.id].critText], ['이번 공급', c => c.offer ? (c.offer.now ? `${c.offer.n}호 (입주 ${c.offer.now} · 예비 ${c.offer.wait})` : `예비만 ${c.offer.wait}명`) : '-'], ['공급', c => supplyText(c), c => areaOf(c).supAsm],
    ['월세', c => c.rent == null ? '-' : fmt1(c.rent) + '만'], ['└ 대출 이자', c => fmt1(R[c.id].interest) + '만'], ['└ 관리비', c => fmt1(R[c.id].mgmt) + '만', c => c.mgmtAsm],
    ['필요 현금 합계', c => won(R[c.id].cashTotal)], ['계약금 (계약 때)', c => won(R[c.id].contractCash)], ['대출 (입주 때)', c => won(R[c.id].loanAmt)], ['잔액 (입주 때 현금)', c => won(R[c.id].moveinCash)],
    ['월 추가 저축', c => fmt(R[c.id].need) + '만'], ['현실성', c => R[c.id].hasPrice ? (R[c.id].feasible ? '가능' : '패스') : '-'],
    ['최장 거주', c => tenureText(tenureOf(c)), c => !!tenureOf(c)], ['청약', c => c.apply, c => !fixed(c)], ['계약', c => ym(c.contract), c => !live(c)], ['가격 출처', c => c.priceSrc],
  ];
  const best = f => { if (!f || cs.length < 2) return null; const v = cs.map(c => f(c)).filter(x => x != null && !isNaN(x)); return v.length > 1 && new Set(v).size > 1 ? Math.min(...v) : null; };
  const Rows = ({ rows }) => rows.map(([k, f, asm, num]) => { const b = best(num); return (
    <tr key={k} className="border-t border-slate-100"><th scope="row" className="sticky left-0 z-[1] bg-white py-2 pr-2 text-left text-[14px] font-normal text-slate-600 shadow-[6px_0_6px_-6px_rgba(15,23,42,.15)]">{k}</th>
      {cs.map(c => { const top = b != null && num(c) === b; return <td key={c.id} className={cx('px-1.5 py-2 text-[14px] font-semibold', asm?.(c) && 'asm', top && 'text-emerald-700')}>{top && <Ico n="best" className="mr-0.5" />}{String(f(c))}</td>; })}</tr>); });
  const saveImg = async () => {
    setImgMsg('만드는 중…');
    const rows = core.map(([k, f, asm, num]) => { const b = best(num); return { k, v: cs.map(c => String(f(c))), asm: cs.map(c => !!asm?.(c)), best: cs.map(c => b != null && num(c) === b) }; });
    const r = await shareCanvas(await compareCanvas(cs.map(c => c.name), rows), `청약맵-비교-${cs.length}곳.png`);
    setImgMsg(r === 'saved' ? '그림을 내려받았어요' : ''); setTimeout(() => setImgMsg(''), 2500);
  };
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-end gap-1.5">
        {imgMsg && <span className="mr-auto text-[13px] font-semibold text-green-600">{imgMsg}</span>}
        <button type="button" onClick={saveImg} className="hit inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[14px] font-semibold text-slate-700 ring-1 ring-slate-200"><Ico n="image" />이미지로</button>
        <PrintButton list={cs} R={R} title="청약맵 비교 요약" className="hit inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[14px] font-semibold text-slate-700 ring-1 ring-slate-200" />
        <QrButton ids={ids} memo={memo} />
        <ShareButton ids={ids} memo={memo} label="링크 보내기" />
      </div>
      <div className="overflow-x-auto">
      <table className="w-full" style={{ minWidth: 96 + cs.length * 130 }}>
        <thead><tr><th className="sticky left-0 z-[1] w-24 bg-white" />{cs.map(c => <th key={c.id} className="px-1.5 pb-2 text-left align-bottom text-[14px] font-bold leading-tight">{c.name}</th>)}</tr></thead>
        <tbody>
          <tr><td colSpan={cs.length + 1} className="pb-1 text-[13px] font-bold text-brand-600"><span className="sticky left-0">1차 선정 · 핵심</span></td></tr>
          <Rows rows={core} />
          <tr><td colSpan={cs.length + 1} className="pb-1 pt-4 text-[13px] font-bold text-slate-600"><span className="sticky left-0">2차 선정 · 자세히</span></td></tr>
          <Rows rows={more} />
        </tbody>
      </table>
      </div>
      <p className="mt-3 text-[14px] text-slate-600"><Ico n="best" className="text-emerald-700" /> = 이 줄에서 가장 좋은 값 · 노란 칸 = 추정</p>
    </div>
  );
}

// ---------- 일정 ----------
export function Calendar({ fav, open }) {
  const now = new Date();
  const [[y, m], setYM] = useState([now.getFullYear(), now.getMonth()]);
  const { ver } = useLive();
  const ev = useMemo(() => COMPLEXES.filter(c => c.pan !== '✕').flatMap(c => [['apply', '청약'], ['contract', '계약'], ['movein', '입주']].map(([k, t]) => ({ c, d: c[k], k, t }))), [ver]);
  const start = new Date(y, m, 1 - new Date(y, m, 1).getDay());
  const days = Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  const ds = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const ymk = `${y}-${String(m + 1).padStart(2, '0')}`;
  const monthEv = ev.filter(e => e.d.startsWith(ymk)).sort((a, b) => a.d.localeCompare(b.d));
  const DOT = { apply: 'bg-blue-500', contract: 'bg-amber-500', movein: 'bg-green-500' };
  const live = COMPLEXES.filter(c => c.pan !== '✕' && c.pan !== '참고').sort((a, b) => a.apply.localeCompare(b.apply));
  const t0 = new Date(now.getFullYear(), now.getMonth(), 1), t1 = new Date(2030, 6, 1);
  const x = s => Math.max(0, Math.min(100, (new Date(s) - t0) / (t1 - t0) * 100));
  const shift = n => setYM(([yy, mm]) => { const d = new Date(yy, mm + n, 1); return [d.getFullYear(), d.getMonth()]; });
  return (
    <div>
      <CalendarSubscribe />
      <Card>
        <div className="mb-3 flex items-center justify-between">
          <button onClick={() => shift(-1)} className="rounded-full p-2 hover:bg-slate-100" aria-label="이전 달"><Icon.chev className="size-5 rotate-180" /></button>
          <b className="text-[17px]">{y}년 {m + 1}월</b>
          <button onClick={() => shift(1)} className="rounded-full p-2 hover:bg-slate-100" aria-label="다음 달"><Icon.chev className="size-5" /></button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {'일월화수목금토'.split('').map((d, i) => <div key={d} className={cx('pb-1 text-[12px] font-semibold', i === 0 ? 'text-red-400' : 'text-slate-500')}>{d}</div>)}
          {days.map(d => { const es = ev.filter(e => e.d === ds(d)); const today = d.toDateString() === now.toDateString();
            return <div key={ds(d)} className={cx('flex h-12 flex-col items-center rounded-xl pt-1.5 text-[14px]', d.getMonth() !== m && 'text-slate-500 font-normal', today && 'bg-brand-600 font-bold text-white')}>
              {d.getDate()}<div className="mt-1 flex gap-0.5">{[...new Set(es.map(e => e.k))].map(k => <span key={k} className={cx('size-1.5 rounded-full', DOT[k])} />)}</div></div>; })}
        </div>
        <div className="mt-3 flex justify-center gap-4 text-[13px] text-slate-600">{[['apply', '청약'], ['contract', '계약'], ['movein', '입주']].map(([k, t]) => <span key={k} className="flex items-center gap-1"><span className={cx('size-2 rounded-full', DOT[k])} />{t}</span>)}<span>· 날짜는 추정</span></div>
      </Card>
      <Section title={`${m + 1}월 일정`}>
        {monthEv.length ? <div className="space-y-2">{monthEv.map((e, i) => <Card key={i} className="flex cursor-pointer items-center gap-3 !py-3" onClick={() => open(e.c.id)}>
          <span className={cx('size-2.5 rounded-full', DOT[e.k])} /><b className="w-12 text-sm">{e.d.slice(5).replace('-', '.')}</b><Chip>{e.t}</Chip><span className="min-w-0 flex-1 truncate text-sm">{e.c.name}</span><PanBadge pan={e.c.pan} size="sm" /></Card>)}</div>
          : <p className="px-1 text-sm text-slate-600">이 달에는 일정이 없어요.</p>}
      </Section>
      <Section title="단지별 일정 비교">
        <Card className="!px-3">
          <div className="relative mb-1 ml-24 h-4 text-[12px] text-slate-500">{[2027, 2028, 2029, 2030].map(yy => <span key={yy} className="absolute -translate-x-1/2" style={{ left: `${x(yy + '-01-01')}%` }}>{yy}</span>)}</div>
          {live.map(c => <button key={c.id} onClick={() => open(c.id)} className="flex h-7 w-full items-center">
            <span className="w-24 shrink-0 truncate pr-2 text-left text-[13px] text-slate-600">{c.name}</span>
            <span className="relative h-3 flex-1 rounded-full bg-slate-50">
              <span className="absolute top-0 h-3 rounded-l-full bg-blue-200" style={{ left: `${x(c.apply)}%`, width: `${x(c.contract) - x(c.apply)}%` }} />
              <span className="absolute top-0 h-3 rounded-r-full bg-amber-200" style={{ left: `${x(c.contract)}%`, width: `${Math.max(.8, x(c.movein) - x(c.contract))}%` }} />
              <span className="absolute -top-0.5 h-4 w-[3px] rounded bg-green-500" style={{ left: `${x(c.movein)}%` }} />
            </span></button>)}
          <div className="mt-2 flex gap-3 text-[12px] text-slate-600"><span className="flex items-center gap-1"><span className="h-2 w-4 rounded bg-blue-200" />청약→계약</span><span className="flex items-center gap-1"><span className="h-2 w-4 rounded bg-amber-200" />계약→입주</span><span className="flex items-center gap-1"><span className="h-3 w-[3px] rounded bg-green-500" />입주</span></div>
        </Card>
      </Section>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button onClick={() => downloadICS(live)} className="rounded-xl bg-brand-600 py-3 text-sm font-bold text-white">전체 일정 캘린더에 추가</button>
        <button onClick={() => { const f = live.filter(c => fav.has(c.id)); f.length ? downloadICS(f) : alert('★ 관심 단지가 없어요'); }} className="rounded-xl bg-white py-3 text-sm font-bold ring-1 ring-slate-200">★ 관심 단지만</button>
      </div>
    </div>
  );
}

// ---------- 자금 ----------
// 긴 화면 바로 가기: 누르면 그 묶음으로 옮겨 간다
function JumpBar({ items }) {
  const jump = id => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return (
    <div role="group" aria-label="자금 탭 바로 가기" data-noswipe className="no-scrollbar sticky top-[57px] z-20 -mx-4 mb-2 flex gap-1.5 overflow-x-auto bg-slate-100/95 px-4 py-2 backdrop-blur lg:top-0 lg:-mx-1 lg:flex-wrap lg:px-1">
      {items.map(([id, t]) => <button key={id} type="button" onClick={() => jump(id)} className="hit shrink-0 rounded-full bg-white px-3 py-1.5 text-[14px] font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50">{t}</button>)}
    </div>);
}
const NEED_STEP = 10;
export function Money({ R, S, setS, open }) {
  const [n, setN] = useState(NEED_STEP);
  const live = COMPLEXES.filter(c => !R[c.id].excluded && R[c.id].hasPrice).sort((a, b) => (a.pan === '후순위') - (b.pan === '후순위') || R[a.id].need - R[b.id].need);
  const Num = ({ k, label, step, unit }) => (
    <label className="flex items-center justify-between gap-3 py-2"><span className="text-[14px]">{label}</span>
      <span className="flex items-center gap-1.5"><input autoComplete="off" type="number" inputMode="decimal" step={step} defaultValue={S[k]} key={S[k]} onBlur={e => { const v = parseFloat(e.target.value); if (!isNaN(v)) setS({ ...S, [k]: v }); }}
        onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} className="w-28 rounded-xl border-0 bg-slate-50 px-3 py-2 text-right text-[15px] font-bold ring-1 ring-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500" />
        <span className="w-8 text-[13px] text-slate-600">{unit}</span></span></label>);
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><span className="flex flex-wrap items-center gap-x-3 gap-y-2"><TextScale /><ThemePick /></span><span className="flex gap-3"><button type="button" onClick={() => dispatchEvent(new Event('cy-tour'))} className="hit whitespace-nowrap text-[13px] font-semibold text-brand-600">화면 안내</button><button type="button" onClick={() => dispatchEvent(new Event('cy-onboard'))} className="hit whitespace-nowrap text-[13px] font-semibold text-brand-600">처음 설정 다시</button></span></div>
      <JumpBar items={[['m-me', '내 정보'], ['m-score', '순위·배점'], ['backup', '백업·공유'], ['m-cond', '내 조건'], ['m-save', '저축 기록'], ['m-place', '직장'], ['m-need', '단지별 자금']]} />
      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-5">
      <div className="lg:[&>*:first-child]:mt-0">
      <div id="m-me"><ProfileCard /></div>
      <MarginCard />
      <NowHomeCard />
      <div id="m-score"><ScoreCard /></div>
      <KidScenario R={R} />
      <IncomeScenario />
      <BackupCard />
      <OfflineCard />
      </div>
      <div className="lg:[&>*:first-child]:mt-0">
      <Card className="mt-3" id="m-cond">
        <h2 className="text-[15px] font-bold">내 조건 <span className="text-[13px] font-normal text-slate-600">· 이 기기에만 저장</span></h2>
        <Num k="saved" label="지금 모아둔 돈" step={100} unit="만원" />
        <div className="py-2">
          <div className="flex items-center justify-between text-[14px]"><span>월 추가 저축 상한</span><b className="text-brand-600">{S.cap}만 원</b></div>
          <input type="range" min={50} max={500} step={10} value={S.cap} onChange={e => setS({ ...S, cap: +e.target.value })} className="mt-2 w-full accent-brand-600" aria-label="월 추가 저축 상한" />
          <div className="flex justify-between text-[12px] text-slate-500"><span>50만</span><span>500만</span></div>
        </div>
        <div className="py-2">
          <div className="flex items-center justify-between text-[14px]"><span className="flex items-center gap-1.5">보증금 대출 비율<button type="button" aria-label="대출 조건 안내로 이동" onClick={() => document.getElementById('loan-guide')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="grid size-5 place-items-center rounded-full bg-slate-200 text-[13px] font-bold text-slate-600 hover:bg-brand-100 hover:text-brand-600">?</button></span><b className="text-brand-600">{Math.round(S.loan * 100)}%</b></div>
          <input type="range" min={0} max={0.8} step={0.05} value={S.loan} onChange={e => setS({ ...S, loan: +e.target.value })} className="mt-2 w-full accent-brand-600" aria-label="보증금 대출 비율" />
          <div className="flex justify-between text-[12px] text-slate-500"><span>0% (대출 안 함)</span><span>80% (버팀목 최대)</span></div>
          <p className="mt-1 text-[13px] text-slate-600">비율을 낮추면 필요 현금은 늘고 월 이자는 줄어요. 단지별 금액은 아래 목록과 단지 상세의 "대출 비율별 필요한 현금"에서 볼 수 있어요.</p>
        </div>
        <div className="py-2">
          <div className="flex items-center justify-between text-[14px]"><span>대출 금리 (연)</span><b className="text-brand-600">{S.rate}%</b></div>
          <input type="range" min={1} max={5} step={0.1} value={S.rate} onChange={e => setS({ ...S, rate: Math.round(+e.target.value * 10) / 10 })} className="mt-2 w-full accent-brand-600" aria-label="대출 금리" />
          <div className="flex justify-between text-[12px] text-slate-500"><span>1%</span><span>5%</span></div>
        </div>
        <div className="py-2">
          <div className="flex items-center justify-between text-[14px]"><span>입주 때 가구·이사 비용</span><b className="text-brand-600">{S.furn ? won(S.furn) : '안 넣음'}</b></div>
          <input type="range" min={0} max={3000} step={50} value={S.furn || 0} onChange={e => setS({ ...S, furn: +e.target.value, furnItems: {} })} className="mt-2 w-full accent-brand-600" aria-label="입주 때 가구·이사 비용" />
          <div className="mt-1.5 flex gap-1.5">{[0, 300, 500, 1000, 1500].map(v =>
            <button key={v} type="button" onClick={() => setS({ ...S, furn: v, furnItems: {} })} className={cx('hit flex-1 rounded-full py-1.5 text-[13px] font-semibold ring-1', (S.furn || 0) === v ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-600 ring-slate-200')}>{v ? won(v) : '0'}</button>)}</div>
          <MoveCost S={S} setS={setS} />
          <p className="mt-1.5 text-[13px] text-slate-600">입주 달까지 모을 돈에 더해져요. 행복주택은 기본 옵션(붙박이장·빌트인 가전 등)이 단지마다 달라서 공고문 확인 후 정하는 게 좋아요.</p>
        </div>
        <details className="mt-1 rounded-xl bg-slate-50 px-3 py-2">
          <summary className="cursor-pointer text-[14px] font-semibold text-slate-600">대출·기준 가정 바꾸기</summary>
          
          <Num k="shDep" label="SH 계약금 비율" step={0.05} unit="" /><Num k="lhDep" label="LH 계약금 비율" step={0.01} unit="" /><Num k="loanLimit" label="버팀목 한도" step={1000} unit="만원" />
          <Num k="okLim" label="월 주거비 적정 상한" step={5} unit="만원" /><Num k="maxLim" label="월 주거비 허용 상한" step={5} unit="만원" />
          <button onClick={() => setS({ ...DEFAULTS })} className="hit mt-1 rounded-lg bg-white px-3 py-1.5 text-[13px] font-semibold ring-1 ring-slate-200">기본값으로</button>
        </details>
        <div className="mt-3"><p className="text-[13px] leading-relaxed text-slate-600">계약금은 당첨 직후 계약 때 <b>현금</b>으로 내요(SH 20%, LH 5%). 버팀목 대출(보증금 80%·한도 중 작은 값)은 입주 때 잔금에만 나와요. 월 추가 저축 = 계약금을 계약 달까지, 계약금+입주 때 대출 외 금액을 입주 달까지 모으는 데 필요한 월 금액 중 큰 값 (입주 때 금액엔 위 가구·이사 비용 포함). 상한을 넘으면 <b className="text-red-600">패스</b>.</p>
          <Ref refs={[['SH 계약금 20%·잔금 80%', SOURCES[1].u], ['LH 계약금 5%', SOURCES[0].u], ['버팀목 80%·한도', SOURCES[2].u]]} /></div>
      </Card>
      <div id="m-save"><SaveLog R={R} S={S} setS={setS} list={live} /></div>
      <div id="m-place"><PlacesCard /></div>
      </div>
      </div>
      <div id="m-need"><Section title="후보별 필요 자금" right={<AsmLegend />}>
        <div className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">{live.slice(0, n).map(c => { const r = R[c.id], a = c.assumed?.price;
          const M = ({ k, v, sub, hi }) => <div className={cx('rounded-xl px-3 py-2.5', hi ? 'bg-brand-50 ring-2 ring-brand-500' : 'bg-slate-50', a && 'asm')}><div className={cx('text-[12px]', hi ? 'font-bold text-brand-600' : 'text-slate-600')}>{k}</div><div className="mt-0.5 text-[15px] font-bold tracking-tight">{v}</div>{sub && <div className="text-[12px] text-slate-600">{sub}</div>}</div>;
          return <Card key={c.id} className="cursor-pointer" onClick={() => open(c.id)}>
            <div className="flex items-center gap-2"><PanBadge pan={c.pan} size="sm" /><b className="min-w-0 flex-1 truncate text-[15px]">{c.name}</b><span className="text-[14px] text-slate-600">{c.size}㎡ · {Math.round(c.size / 3.3058)}평</span></div>
            <div className="mt-3 grid grid-cols-3 gap-1.5">
              <M k="① 계약금" v={won(r.contractCash)} sub={ym(c.contract)} hi />
              <M k={`② 입주 때`} v={r.moveinCash > 0 ? won(r.moveinCash) : '0원'} sub={ym(c.movein)} />
              <M k="월 주거비" v={`${fmt1(r.monthly)}만`} sub={`이자 ${fmt1(r.interest)} · 관리비 ${fmt1(r.mgmt)} 포함`} />
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-[14px]">
              <span className="text-slate-600">월 추가 저축 <b className={cx('rounded px-1 text-[15px] text-slate-900', a && 'asm')}>{fmt(r.need)}만</b></span>
              {r.feasible ? <Chip tone="green">가능</Chip> : <span className="flex gap-1"><Chip tone="red">패스</Chip><Chip tone="amber">{won(r.savedNeeded)} 모으면 가능</Chip></span>}
            </div>
          </Card>; })}</div>
        {live.length > n && <button type="button" onClick={() => setN(n + NEED_STEP * 2)} className="mt-3 min-h-[48px] w-full rounded-2xl bg-white text-[15px] font-semibold text-brand-600 ring-1 ring-slate-200 hover:bg-slate-50">{Math.min(NEED_STEP * 2, live.length - n)}곳 더 보기 <span className="font-normal text-slate-500">· 전체 {live.length}곳</span></button>}
      </Section></div>
      <LoanGuide />
    </div>
  );
}

const LS = {
  fund: ['주택도시기금 안내 정리 (2026.10)', 'https://www.make2t.kr/2026/10/2026-newlywed-beotimmok-loan-income-limit.html'],
  d813: ['8·13 대책 (이투데이)', 'https://www.etoday.co.kr/news/view/2614151'],
  bogeum: ['보금자리론 시행 (아시아경제)', 'https://view.asiae.co.kr/article/2026092815412236019'],
  kbNew: ['신혼 버팀목 조건 (KB Think)', 'https://kbthink.com/loan-guide/beotimok-newlyweds.html'],
  kbBaby: ['신생아 특례 (KB Think)', 'https://kbthink.com/loan-guide/beotimok.html'],
  ex1: ['완화 예정설 (TILNOTE)', 'https://tilnote.io/en/pages/6aad6413f1c8b22ee4638563'],
  ex2: ['철회설 (시세.com)', 'https://www.xn--vj4b13a.com/real-estate/newlywed-jeonse-loan/'],
  dsr: ['정책 vs 시중은행 비교 (WikiDocs)', 'https://wikidocs.net/blog/@knarchive/21376/'],
  seoul: ['서울시 이자지원 공고 (서울시)', 'https://news.seoul.go.kr/citybuild/archives/508747'],
  gg: ['신혼 버팀목 80%·한도 (경기도 주거복지)', 'https://housing.gg.go.kr/html/24205.do'],
  asset: ['순자산 3.45억 (뱅크샐러드)', 'https://www.banksalad.com/articles/%EC%8B%A0%ED%98%BC%EB%B6%80%EB%B6%80-%EC%A0%84%EC%84%B8%EB%8C%80%EC%B6%9C-%EB%B2%84%ED%8C%80%EB%AA%A9-%EC%A2%85%EB%A5%98-%EA%B8%88%EB%A6%AC'],
  m3: ['잔금·전입 후 3개월 (houseinfo)', 'https://houseinfo.kr/blog/0429-jeonse-loan-application-guide/'],
};
function LoanGuide() {
  const Item = ({ dot, k, refs, children }) => (
    <li className="flex gap-3 py-3 first:pt-0 last:pb-0">
      <span className={cx('mt-1.5 size-2 shrink-0 rounded-full', dot)} />
      <div className="min-w-0"><div className="text-[15px] font-bold text-slate-800">{k}</div><div className="mt-0.5 text-[14px] leading-relaxed text-slate-600">{children}</div>{refs && <Ref refs={refs} />}</div>
    </li>);
  const top = () => scrollTo({ top: 0, behavior: 'smooth' });
  return (
    <section id="loan-guide" className="mt-8 scroll-mt-20">
      <div className="mb-3 flex items-end justify-between px-1">
        <div><div className="text-[13px] font-semibold text-brand-600">신혼 버팀목 전세대출</div><h2 className="text-[17px] font-bold tracking-tight">대출 조건 안내</h2></div>
        <span className="rounded-full bg-white px-2.5 py-1 text-[12px] font-semibold text-slate-600 ring-1 ring-slate-200">2026.12 확인</span>
      </div>

      <Card className="!p-4">
        <div className="text-[14px] font-bold text-slate-700">소득 기준 · 둘 중 하나만 맞으면 OK</div>
        <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <div className="rounded-2xl bg-brand-50 p-3 text-center ring-1 ring-brand-100"><div className="text-[12px] font-semibold text-brand-600">① 부부 합산</div><div className="mt-1 text-[19px] font-bold tracking-tight text-slate-900">7,500만</div><div className="text-[12px] text-slate-600">이하 (세전)</div></div>
          <span className="rounded-full bg-slate-100 px-2 py-1 text-[12px] font-bold text-slate-600">또는</span>
          <div className="rounded-2xl bg-green-50 p-3 text-center ring-1 ring-green-100"><div className="text-[12px] font-semibold text-green-700">② 신청인 1명</div><div className="mt-1 text-[19px] font-bold tracking-tight text-slate-900">5,000만</div><div className="text-[12px] text-slate-600">이하 · 8·13 대책</div></div>
        </div>
        <Ref refs={[LS.fund, LS.kbNew]} />
        <div className="mt-4 rounded-xl bg-slate-50 p-3">
          <div className="text-[13px] font-semibold text-slate-600">1인 기준은 상품마다 달라요</div>
          <div className="mt-2 grid grid-cols-3 gap-1.5 text-center">
            {[['보금자리론', '7,000만', '집 살 때'], ['디딤돌', '6,000만', '집 살 때'], ['버팀목', '5,000만', '전세 · 우리']].map(([k, v, t], i) =>
              <div key={k} className={cx('rounded-lg px-1 py-2', i === 2 ? 'bg-white shadow-sm ring-2 ring-green-500' : 'bg-white/60')}>
                <div className={cx('text-[13px] font-semibold', i === 2 ? 'text-green-700' : 'text-slate-600')}>{k}</div>
                <div className={cx('text-[14px] font-bold', i === 2 ? 'text-slate-900' : 'text-slate-500')}>{v}</div>
                <div className="text-[12px] text-slate-500">{t}</div></div>)}
          </div>
          <Ref refs={[LS.d813, LS.bogeum]} />
        </div>
      </Card>

      <Card className="mt-3 !p-4">
        <ul className="divide-y divide-slate-100">
          <Item dot="bg-brand-500" k="기본 조건" refs={[LS.kbNew, LS.asset, LS.gg, LS.m3]}>혼인 7년 이내(또는 3개월 내 결혼 예정) 무주택 세대주, 순자산 3.45억 이하. 보증금의 80%까지 빌리고, 잔금·전입 후 3개월 안에 신청해요.</Item>
          <Item dot="bg-slate-400" k="합산 1억 완화설" refs={[LS.ex1, LS.ex2]}>예정이라는 글과 철회됐다는 글이 섞여 있어요. 확정 전까지는 위 두 기준으로 계획하는 게 안전해요.</Item>
          <Item dot="bg-amber-500" k="둘 다 안 되면" refs={[LS.dsr]}>시중은행 전세대출로 가야 해요. 금리는 은행·신용에 따라 다르고 스트레스 DSR이 적용돼요. 위 금리 슬라이더를 4~4.5%로 올려 월 주거비를 확인해 보세요.</Item>
          <Item dot="bg-pink-500" k="아이가 생기면" refs={[LS.kbBaby]}>신생아 특례 버팀목은 부부 합산 1.3억 이하(맞벌이는 2억까지)라 기준이 훨씬 넉넉해요.</Item>
          <Item dot="bg-red-500" k="쓸 수 없는 것" refs={[LS.seoul]}>서울시 신혼부부 이자지원은 LH·SH 공공주택이 빠져 있어서 행복주택에는 못 써요.</Item>
        </ul>
      </Card>

      <div className="mt-3 rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200/70">
        <div className="text-[15px] font-bold text-amber-900">내 경우 체크</div>
        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[14px] leading-relaxed text-amber-900/90">
          <li>합산이 7,500만을 넘으면 연소득 5,000만 이하인 사람이 신청인이 되면 돼요.</li>
          <li>소득을 맞춰도 순자산·무주택·신용 심사는 따로 받아요.</li>
          <li>계약 전에 수탁은행에 "신청인 1인 소득 기준으로 신혼 버팀목 되는지" 꼭 물어보세요.</li>
        </ul>
        <p className="mt-2 text-[12px] text-amber-800">대출 전문가의 조언이 아니라 공개 자료를 정리한 거예요.</p>
      </div>

      <div className="mt-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200/70">
        <div className="text-[14px] font-bold text-slate-600">참고 자료</div>
        <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-[14px] marker:text-slate-500">{Object.values(LS).map(([t, u]) => <li key={u}><a href={u} target="_blank" rel="noopener" className="text-brand-600 underline-offset-2 hover:underline">{t}</a></li>)}</ol>
        <p className="mt-2 text-[12px] text-slate-500">정부 공식 고시는 기금e든든(enhuf.molit.go.kr)에서 최종 확인하세요.</p>
      </div>

      <button type="button" onClick={top} className="mx-auto mb-2 mt-6 flex items-center gap-1.5 rounded-full bg-slate-900 px-5 py-2.5 text-[14px] font-semibold text-white shadow-md">
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg>맨 위로
      </button>
    </section>
  );
}

// 이사 비용 계산기: 항목별로 넣으면 합계가 '가구·이사 비용'(S.furn)이 된다. 값은 S.furnItems 에 (설정·백업에 같이)
function MoveCost({ S, setS }) {
  const it = S.furnItems || {}, sum = moveSum(it);
  const set = (k, v) => { const n = { ...it, [k]: Math.max(0, Math.round(+v || 0)) }; setS({ ...S, furnItems: n, furn: moveSum(n) }); };
  return (
    <details className="mt-2 rounded-xl bg-slate-50 px-3" open={sum > 0 || undefined}>
      <summary className="flex min-h-[44px] cursor-pointer items-center justify-between text-[14px] font-semibold text-slate-700"><span>항목별로 계산하기</span>{sum > 0 && <span className="text-[13px] font-normal text-slate-500">합계 {won(sum)}</span>}</summary>
      <div className="grid grid-cols-2 gap-2 pb-2">{MOVE_ITEMS.map(([k, t]) =>
        <label key={k} className="text-[13px] text-slate-600">{t}
          <span className="mt-0.5 flex items-center gap-1"><input autoComplete="off" type="number" inputMode="numeric" min={0} step={10} value={it[k] || ''} placeholder="0" onChange={e => set(k, e.target.value)} className="min-h-[44px] w-full min-w-0 rounded-lg bg-white px-2 text-right text-[15px] ring-1 ring-slate-200" /><span className="shrink-0 whitespace-nowrap text-[13px]">만</span></span></label>)}</div>
      <p className="pb-2 text-[13px] text-slate-500">값을 넣으면 합계가 위 '가구·이사 비용'에 바로 들어가요. 위 막대를 다시 움직이면 항목 합계 대신 그 값을 써요.</p>
    </details>);
}

// 확인이 필요한 값 모아보기: 추정 항목·오래된 확인일을 단지별로 (관심 단지 먼저)
function CheckSheet({ fav, open }) {
  const [on, setOn] = useState(false);
  const L = useMemo(() => checkList(COMPLEXES, today(), fav, STALE_DAYS), [fav]);
  const [all, setAll] = useState(false);
  const nKey = L.filter(x => x.key).length, shown = all ? L : L.filter(x => x.key || x.fav);
  if (!L.length) return null;
  return <>
    <button type="button" onClick={() => setOn(true)} className="hit whitespace-nowrap text-[13px] font-semibold text-brand-600">{nKey ? `돈 계산 추정 ${nKey}곳` : '추정 값 모아보기'}</button>
    <Sheet open={on} onClose={() => setOn(false)} title="확인이 필요한 값">
      <p className="text-[13px] text-slate-600">공고문으로 아직 확인 못 한 값과, 확인한 지 {STALE_DAYS}일 넘은 단지예요. 기본은 월 주거비·필요 현금에 바로 들어가는 추정(임대조건·보증금·관리비)이 있는 단지와 관심 단지만 보여요.</p>
      <div role="tablist" className="mt-2 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">{[[false, `돈 계산 · 관심 ${L.filter(x => x.key || x.fav).length}`], [true, `전체 ${L.length}`]].map(([v, t]) =>
        <button key={t} type="button" role="tab" aria-selected={all === v} onClick={() => setAll(v)} className={cx('min-h-[40px] rounded-lg text-[14px] font-semibold', all === v ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500')}>{t}</button>)}</div>
      <ul className="mt-2 divide-y divide-slate-100">{shown.map(x =>
        <li key={x.c.id}><button type="button" onClick={() => { setOn(false); open(x.c.id); }} className="flex w-full items-start gap-2 py-2.5 text-left">
          <span className="min-w-0 flex-1"><b className="block text-[15px] leading-snug">{x.fav && <Icon.star className="mr-0.5 inline size-4 align-[-2px] text-amber-400" />}{x.c.name}</b>
            <span className="mt-1 flex flex-wrap gap-1">
              {x.old && <span className="rounded-full bg-red-50 px-2 py-0.5 text-[12px] font-semibold text-red-600">{x.days == null ? '확인일 없음' : `확인 ${x.days}일 지남`}</span>}
              {x.est.map(k => <span key={k} className={cx('rounded-full px-2 py-0.5 text-[12px] text-amber-800', MONEY_ASM.has(k) ? 'bg-asm font-bold ring-1 ring-asm-line' : 'bg-slate-100 font-semibold text-slate-600')}>{ASM_LABEL[k]} 추정</span>)}
            </span></span>
          <Ico n="chev" className="mt-1 text-slate-300" />
        </button></li>)}</ul>
    </Sheet>
  </>;
}

// 홈 꾸미기: 카드 숨기기·순서 바꾸기 (같은 칸 안에서). 저장 = localStorage 'cy_ui'.home
function HomeEdit({ lay, saved, set }) {
  const [on, setOn] = useState(false);
  const hidden = [...lay.left, ...lay.right].filter(x => x.hidden).length;
  const G = ({ list, title }) => <div className="mt-3"><div className="text-[13px] font-semibold text-slate-500">{title}</div>
    <ul className="mt-1 divide-y divide-slate-100 rounded-xl ring-1 ring-slate-200">{list.map((x, i) =>
      <li key={x.k} className="flex items-center gap-1 px-2">
        <label className="flex min-h-[48px] flex-1 cursor-pointer items-center gap-2.5 text-[15px]"><input type="checkbox" checked={!x.hidden} onChange={() => set(homeToggle(saved, x.k))} className="size-5 accent-brand-600" /><span className={cx(x.hidden && 'text-slate-500 line-through')}>{x.t}</span></label>
        <button type="button" disabled={i === 0} onClick={() => set(homeMove(saved, x.k, -1))} aria-label={`${x.t} 위로`} className="grid size-11 place-items-center rounded-lg text-slate-600 disabled:opacity-30"><Icon.chev className="size-5 -rotate-90" /></button>
        <button type="button" disabled={i === list.length - 1} onClick={() => set(homeMove(saved, x.k, 1))} aria-label={`${x.t} 아래로`} className="grid size-11 place-items-center rounded-lg text-slate-600 disabled:opacity-30"><Icon.chev className="size-5 rotate-90" /></button>
      </li>)}</ul></div>;
  return <>
    <button type="button" onClick={() => setOn(true)} className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl text-[14px] font-semibold text-slate-600 ring-1 ring-slate-200 hover:bg-white"><Ico n="settings" /> 홈 꾸미기{hidden ? ` · ${hidden}개 숨김` : ''}</button>
    <Sheet open={on} onClose={() => setOn(false)} title="홈 꾸미기">
      <p className="text-[13px] text-slate-600">체크를 끄면 홈에서 숨겨요. 화살표로 순서를 바꿔요. 맨 위 D-day 카드와 자동 확인 경고는 늘 보여요.</p>
      <G list={lay.left} title="위쪽 (PC에서는 왼쪽)" />
      <G list={lay.right} title="아래쪽 (PC에서는 오른쪽)" />
      <button type="button" onClick={() => set({})} className="mt-3 min-h-[44px] w-full rounded-xl text-[14px] font-semibold text-brand-600 ring-1 ring-slate-200">처음 상태로</button>
    </Sheet>
  </>;
}

// 인쇄·PDF 한 장 요약 버튼 (판정 글자는 지금 내 정보 기준)
function PrintButton({ list, R, title, className }) {
  const { P, extra, S } = { ...useMe(), ...useSettings() };
  const go = () => import('./print.js').then(m => m.openPrint(list, R, { title, saved: S.saved, verdict: c => { const v = verdict(c, R[c.id], P, extra[c.id]); return v.key === 'na' ? '' : v.t + (v.pending ? '?' : ''); } }));
  return <button type="button" onClick={go} className={className}><Ico n="notice" /> 인쇄</button>;
}
