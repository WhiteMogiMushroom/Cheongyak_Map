// 일정 탭: 다가오는 접수(공고별) → 달력(날짜를 누르면 그날 일정) → 공고별 일정 막대 → 캘린더 구독
import { useMemo, useState } from 'react';
import { COMPLEXES } from './data.js';
import { daysUntil, downloadICS, today, ym } from './calc.js';
import { KINDS, eventsIn, eventsOf, mdw, roundsOf, span } from './rounds.js';
import { CalendarSubscribe, useLive } from './live.jsx';
import { useMe } from './me.jsx';
import { RoundSheet } from './round.jsx';
import { Card, Est, Icon, Ico, PanBadge, Seg, cx } from './ui.jsx';

const TONE = { apply: 'bg-blue-500', docsAnn: 'bg-violet-500', docs: 'bg-violet-500', winner: 'bg-red-500', contract: 'bg-amber-500', movein: 'bg-green-500' };
// 달력 칸의 띠 자리: 접수 · 서류 · 나머지. 자리를 정해 두어야 겹쳐도 옆 날과 이어진다
const LANES = [['apply'], ['docs', 'docsAnn'], ['winner', 'contract', 'movein']];
const LEGEND = [['apply', '접수'], ['docs', '서류'], ['winner', '발표'], ['contract', '계약'], ['movein', '입주']];
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const FIRST = 6;

export function Calendar({ R, fav, open }) {
  const { log } = useMe(), { ver } = useLive();
  const now = today();
  const [mine, setMine] = useState(false);
  const [more, setMore] = useState(false);
  const [round, setRound] = useState(null);
  const [[y, m], setYM] = useState([+now.slice(0, 4), +now.slice(5, 7) - 1]);
  const [day, setDay] = useState(null);
  const mineIds = useMemo(() => new Set([...fav, ...log.filter(e => e.stage !== 'lose').map(e => e.cid)]), [fav, log]);
  // R 은 공고 자료·직접 추가한 단지가 바뀔 때마다 새로 계산되므로 함께 본다 (COMPLEXES 는 제자리에서 바뀐다)
  const { rounds, ev } = useMemo(() => {
    const L = mine ? COMPLEXES.filter(c => mineIds.has(c.id)) : COMPLEXES;
    return { rounds: roundsOf(L, now), ev: eventsOf(L, log) };
  }, [mine, mineIds, log, ver, R, now]);

  const openRound = r => r.list.length > 1 ? setRound(r) : open(r.c.id);
  const move = (yy, mm) => { const d = new Date(yy, mm, 1); setYM([d.getFullYear(), d.getMonth()]); setDay(null); };
  const jump = d => { setYM([+d.slice(0, 4), +d.slice(5, 7) - 1]); setDay(d); };
  const start = new Date(y, m, 1 - new Date(y, m, 1).getDay());
  const weeks = Math.ceil((new Date(y, m, 1).getDay() + new Date(y, m + 1, 0).getDate()) / 7);
  const days = Array.from({ length: weeks * 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  const m0 = iso(new Date(y, m, 1)), m1 = iso(new Date(y, m + 1, 0));
  const list = day ? eventsIn(ev, day) : eventsIn(ev, m0, m1);
  const after = day || m1, nextEv = list.length ? null : ev.find(e => e.d > after && e.d >= now);
  const all = COMPLEXES.filter(c => c.pan !== '✕' && c.pan !== '참고' && (!mine || mineIds.has(c.id)));

  return (
    <div>
      <Seg items={['전체', '관심·신청한 곳']} value={mine ? '관심·신청한 곳' : '전체'} onChange={v => { setMine(v !== '전체'); setDay(null); }} />

      <Card className="mt-3">
        <h2 className="text-[17px] font-bold tracking-tight">다가오는 접수</h2>
        {rounds.length ? <ul className="mt-1 divide-y divide-slate-100">{(more ? rounds : rounds.slice(0, FIRST)).map(r => { const d = daysUntil(r.apply), left = daysUntil(r.end);
          return <li key={r.key}><button type="button" onClick={() => openRound(r)} className="flex min-h-[60px] w-full items-center gap-3 py-2.5 text-left">
            <span className={cx('w-[68px] shrink-0 rounded-xl py-1.5 text-center text-[14px] font-bold', d <= 0 ? 'bg-red-600 text-white' : d <= 7 ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-700')}>{d > 0 ? `D-${d}` : left > 0 ? '접수 중' : '오늘 마감'}</span>
            <span className="min-w-0 flex-1"><b className="block text-[15px] leading-snug">{r.title}</b>
              <span className="mt-0.5 block text-[13px] text-slate-600">{r.fixed ? span(r.apply, r.end) : <>{ym(r.apply)}쯤 <Est /></>} · {r.list.length > 1 ? `${r.list.length}곳` : r.c.name === r.title ? r.c.area : r.c.name}</span></span>
            <Ico n="chev" className="text-slate-300" />
          </button></li>; })}</ul>
          : <p className="mt-2 text-[14px] text-slate-600">{mine ? '관심 ★이나 신청 기록이 있는 단지 중 예정된 접수가 없어요. 단지 카드의 별을 누르면 여기 모여요.' : '예정된 접수가 없어요.'}</p>}
        {rounds.length > FIRST && <button type="button" onClick={() => setMore(!more)} aria-expanded={more} className="mt-1 min-h-[44px] w-full rounded-xl bg-slate-50 text-[14px] font-semibold text-slate-700">{more ? '접기' : `${rounds.length - FIRST}개 공고 더 보기`} <Ico n={more ? 'chevUp' : 'chevDown'} /></button>}
      </Card>

      <Card className="mt-3 !px-3">
        <div className="mb-2 flex items-center justify-between">
          <button type="button" onClick={() => move(y, m - 1)} className="grid size-11 place-items-center rounded-full hover:bg-slate-100" aria-label="이전 달"><Icon.chev className="size-5 rotate-180" /></button>
          <h2 className="text-[17px] font-bold" aria-live="polite">{y}년 {m + 1}월</h2>
          <button type="button" onClick={() => move(y, m + 1)} className="grid size-11 place-items-center rounded-full hover:bg-slate-100" aria-label="다음 달"><Icon.chev className="size-5" /></button>
        </div>
        <div className="grid grid-cols-7 text-center">
          {'일월화수목금토'.split('').map((d, i) => <div key={d} className={cx('pb-1 text-[12px] font-semibold', i === 0 ? 'text-red-600' : 'text-slate-500')}>{d}</div>)}
          {days.map(d => { const s = iso(d), es = eventsIn(ev, s), out = d.getMonth() !== m, on = s === day;
            const lanes = LANES.map(ks => { const of = es.filter(e => ks.includes(e.k)); return of.length ? { k: of[0].k, est: of.every(e => e.est), pre: of.some(e => e.d < s), post: of.some(e => e.end > s) } : null; });
            return <button key={s} type="button" onClick={() => on ? setDay(null) : out ? jump(s) : setDay(s)} aria-pressed={on} aria-current={s === now ? 'date' : undefined}
              aria-label={`${d.getMonth() + 1}월 ${d.getDate()}일${es.length ? ` · ${[...new Set(es.map(e => KINDS[e.k]))].join(', ')}` : ''}`}
              className="flex h-[52px] flex-col items-center pt-1">
              <span className={cx('grid size-7 place-items-center rounded-full text-[14px]', on ? 'bg-brand-600 font-bold text-white' : s === now ? 'font-bold text-brand-600 ring-2 ring-brand-500' : out ? 'text-slate-400' : es.length ? 'font-bold' : '')}>{d.getDate()}</span>
              {/* 기간은 옆 날과 이어지는 띠, 하루짜리는 짧은 띠. 추정은 흐리게 */}
              <span className="mt-1 w-full space-y-0.5">{lanes.map((x, i) => <span key={i} className={cx('block h-1', x && TONE[x.k], x?.est && 'opacity-35', x && !x.pre && 'ml-[30%] rounded-l-full', x && !x.post && 'mr-[30%] rounded-r-full')} />)}</span>
            </button>; })}
        </div>
        <div className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1 text-[13px] text-slate-600">{LEGEND.map(([k, t]) => <span key={k} className="flex items-center gap-1"><span className={cx('h-1 w-3 rounded-full', TONE[k])} />{t}</span>)}<span>흐린 색은 추정</span></div>

        <div className="mt-3 border-t border-slate-100 px-2 pt-3">
          <div className="flex items-center justify-between"><h3 className="text-[15px] font-bold" aria-live="polite">{day ? `${mdw(day)} 일정` : `${m + 1}월 일정`}</h3>
            {day && <button type="button" onClick={() => setDay(null)} className="hit text-[14px] font-semibold text-brand-600">{m + 1}월 전체 보기</button>}</div>
          {list.length ? <ul className="mt-1 divide-y divide-slate-100">{list.map(e => <EventRow key={e.id} e={e} open={open} />)}</ul>
            : <div className="py-2 text-[14px] text-slate-600">{day ? '이 날에는' : '이 달에는'} 일정이 없어요.
              {nextEv && <button type="button" onClick={() => jump(nextEv.d)} className="mt-2 block min-h-[44px] w-full rounded-xl bg-slate-50 px-3 text-left text-[14px] font-semibold text-brand-600">다음 일정 보기: {mdw(nextEv.d)} {KINDS[nextEv.k]}</button>}</div>}
        </div>
      </Card>

      {rounds.length > 0 && <Timeline rounds={rounds} now={now} openRound={openRound} />}

      <button type="button" onClick={() => downloadICS(all)} disabled={!all.length} className="my-3 w-full rounded-xl bg-brand-600 py-3 text-sm font-bold text-white disabled:bg-slate-300 disabled:text-slate-600">{mine ? '관심·신청한 곳 일정을 캘린더에 추가' : '전체 일정을 캘린더에 추가'}</button>
      <CalendarSubscribe />
      {round && <RoundSheet c={round.c} L={round.list} R={R} onClose={() => setRound(null)} />}
    </div>
  );
}

// 한 줄 = 한 공고의 한 가지 일. 단지가 여럿이면 눌러서 펼친다
function EventRow({ e, open }) {
  const [on, setOn] = useState(false), many = e.list.length > 1;
  return (
    <li>
      <button type="button" onClick={() => many ? setOn(!on) : open(e.list[0].id)} aria-expanded={many ? on : undefined} className="flex min-h-[56px] w-full items-center gap-2.5 py-2 text-left">
        <span className={cx('h-9 w-1 shrink-0 rounded-full', TONE[e.k], e.est && 'opacity-35')} />
        <span className="min-w-0 flex-1"><b className="block text-[15px]">{KINDS[e.k]} <span className="font-semibold text-slate-600">{span(e.d, e.end)}</span> {e.est && <Est />}</b>
          <span className="block truncate text-[13px] text-slate-600">{many ? `${e.title} · ${e.list.length}곳` : e.list[0].name}</span></span>
        <Ico n={many ? on ? 'chevUp' : 'chevDown' : 'chev'} className="text-slate-300" />
      </button>
      {on && <ul className="mb-2 ml-3.5">{e.list.map(c => <li key={c.id}><button type="button" onClick={() => open(c.id)} className="flex min-h-[44px] w-full items-center gap-2 text-left text-[14px]"><PanBadge pan={c.pan} size="sm" /><span className="min-w-0 flex-1 truncate">{c.name}</span></button></li>)}</ul>}
    </li>);
}

// 공고별 접수 → 계약 → 입주 막대
function Timeline({ rounds, now, openRound }) {
  const t0 = new Date(now.slice(0, 7) + '-01'), last = rounds.map(r => r.c.movein).sort().at(-1);
  const t1 = new Date(+last.slice(0, 4) + 1, 0, 1), y0 = t0.getFullYear() + 1, y1 = t1.getFullYear();
  const x = s => Math.max(0, Math.min(100, (new Date(s) - t0) / (t1 - t0) * 100));
  return (
    <Card className="mt-3">
      <h2 className="text-[17px] font-bold tracking-tight">접수부터 입주까지</h2>
      <div className="relative mt-2 h-4 text-[12px] text-slate-500" aria-hidden="true">{Array.from({ length: y1 - y0 }, (_, i) => y0 + i).map(yy => <span key={yy} className="absolute -translate-x-1/2" style={{ left: `${x(yy + '-01-01')}%` }}>{yy}</span>)}</div>
      {rounds.map(({ key, title, c, list }, i) => <button key={key} type="button" onClick={() => openRound(rounds[i])} className="block min-h-[48px] w-full py-1.5 text-left">
        <span className="flex justify-between gap-2 text-[13px]"><span className="min-w-0 truncate font-semibold text-slate-700">{list.length > 1 ? `${title} · ${list.length}곳` : c.name}</span><span className="shrink-0 text-slate-500">입주 {ym(c.movein)}</span></span>
        <span className="relative mt-1 block h-2.5 rounded-full bg-slate-100">
          <span className="absolute top-0 h-full rounded-l-full bg-blue-500" style={{ left: `${x(c.apply)}%`, width: `${x(c.contract) - x(c.apply)}%` }} />
          <span className="absolute top-0 h-full rounded-r-full bg-amber-500" style={{ left: `${x(c.contract)}%`, width: `${Math.max(.8, x(c.movein) - x(c.contract))}%` }} />
        </span></button>)}
      <div className="mt-2 flex flex-wrap gap-3 text-[13px] text-slate-600"><span className="flex items-center gap-1"><span className="h-2 w-4 rounded bg-blue-500" />접수→계약</span><span className="flex items-center gap-1"><span className="h-2 w-4 rounded bg-amber-500" />계약→입주</span><span>계약·입주는 대부분 추정</span></div>
    </Card>);
}
