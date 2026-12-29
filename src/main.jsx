import { useWarmFav } from './offline.jsx';
import { createRoot } from 'react-dom/client';
import { useEffect, useMemo, useState, useCallback } from 'react';
import { COMPLEXES } from './data.js';
import { DEFAULTS, calcAll } from './calc.js';
import { Home, List, Money, Detail, Compare } from './pages.jsx';
import { Calendar } from './cal.jsx';
import { MapView } from './map.jsx';
import { Icon, Sheet, cx } from './ui.jsx';
import { RouteCtx, useRouteState } from './commute.jsx';
import { MeCtx, useMeState, PlanPage } from './me.jsx';
import { LiveCtx, useLiveState, NetBanner } from './live.jsx';
import { applyShareHash } from './backup.jsx';
import { SettingsCtx } from './prefs.js';
import { SharedSheet } from './sharex.jsx';
import { AlertsButton } from './alerts.jsx';
import { Tour } from './tour.jsx';
import { Onboard, shouldOnboard } from './onboard.jsx';
import { applyScale, applyTheme } from './scale.jsx';

import { ls } from './route.js';
import { syncMine } from './mine.js';
import { MineSheet } from './minesheet.jsx';

// 직접 추가한 단지를 첫 화면부터 단지 목록에 넣는다
syncMine(COMPLEXES, ls.get('mine', []));
const TABS = [['home', '홈', Icon.home], ['list', '목록', Icon.list], ['map', '지도', Icon.map], ['cal', '일정', Icon.cal], ['money', '자금', Icon.won], ['plan', '계획', Icon.flag]];

const TITLE = document.title;
function App({ shared0 }) {
  const [shared, setShared] = useState(shared0);
  const [onb, setOnb] = useState(() => !shared0 && shouldOnboard());
  useEffect(() => { const f = () => setOnb(true); addEventListener('cy-onboard', f); return () => removeEventListener('cy-onboard', f); }, []);
  const init = (location.hash || '').slice(1);
  // 홈 화면 바로가기(manifest shortcuts): #todo = 홈의 할 일 카드, #alerts = 알림 창
  const [tab, setTab] = useState(TABS.some(t => t[0] === init) ? init : 'home');
  // 탭은 처음 열 때 그린다 (앱을 열 때 안 보이는 탭까지 그리지 않게). 한 번 연 탭은 상태를 지키려고 계속 둔다
  const [seen, setSeen] = useState(() => new Set([tab]));
  useEffect(() => { if (!seen.has(tab)) setSeen(s => new Set([...s, tab])); }, [tab]);
  useEffect(() => {
    if (init !== 'todo' && init !== 'alerts') return;
    try { history.replaceState(null, '', '#home'); } catch { }
    setTimeout(() => init === 'todo' ? document.getElementById('todo')?.scrollIntoView({ block: 'start' }) : dispatchEvent(new Event('cy-alerts')), 400);
  }, []);
  const [S, setS0] = useState(() => ({ ...DEFAULTS, ...ls.get('settings', {}) }));
  const [fav, setFav] = useState(() => new Set(ls.get('fav', [])));
  const [memo, setMemo0] = useState(() => ls.get('memo', {}));
  const [cmp, setCmp] = useState(new Set());
  const [openId, setOpenId] = useState(null);
  const [cmpOpen, setCmpOpen] = useState(false);
  // 같은 공고 단지 창 등에서 비교 열기
  useEffect(() => { const f = e => { setOpenId(null); setCmp(new Set(e.detail)); setCmpOpen(true); }; addEventListener('cy-compare', f); return () => removeEventListener('cy-compare', f); }, []);
  const [mineVer, setMineVer] = useState(0);
  useEffect(() => {
    const f = e => { syncMine(COMPLEXES, e.detail); setMineVer(v => v + 1); };
    const o = e => { setCmpOpen(false); setOpenId(e.detail); };
    addEventListener('cy-mine', f); addEventListener('cy-open', o);
    return () => { removeEventListener('cy-mine', f); removeEventListener('cy-open', o); };
  }, []);
  const [selId, setSelId] = useState(null);
  const RS = useRouteState();
  const ME = useMeState();
  const LIVE = useLiveState();
  const R = useMemo(() => calcAll(S, { places: RS.places, cache: RS.cache }), [S, RS.places, RS.cache, LIVE.ver, mineVer]);

  const setS = v => { setS0(v); ls.set('settings', v); };
  const toggleFav = id => setFav(f => { const n = new Set(f); n.has(id) ? n.delete(id) : n.add(id); ls.set('fav', [...n]); return n; });
  const setMemo = (id, t) => setMemo0(m => { const n = { ...m, [id]: t }; ls.set('memo', n); return n; });
  const toggleCmp = id => setCmp(s => { const n = new Set(s); if (n.has(id)) n.delete(id); else if (n.size < 3) n.add(id); else setCmpFull(true); return n; });
  const clearCmp = () => setCmp(new Set());
  const [cmpFull, setCmpFull] = useState(false);
  useEffect(() => { if (!cmpFull) return; const t = setTimeout(() => setCmpFull(false), 4000); return () => clearTimeout(t); }, [cmpFull]);
  useEffect(() => { document.title = tab === 'home' ? TITLE : `${TABS.find(t => t[0] === tab)[1]} · 청약맵`; }, [tab]);
  const go = useCallback(t => { setTab(t); scrollTo(0, 0); try { history.replaceState(null, '', '#' + t); } catch { } }, []);

  const cardProps = c => ({ c, r: R[c.id], fav: fav.has(c.id), onFav: () => toggleFav(c.id), onOpen: () => setOpenId(c.id) });
  const detailProps = c => ({ R, fav: fav.has(c.id), onFav: () => toggleFav(c.id), memo: memo[c.id], setMemo: t => setMemo(c.id, t), onMap: () => { setOpenId(null); go('map'); setSelId(c.id); } });
  const opened = COMPLEXES.find(c => c.id === openId);

  useEffect(() => { if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { }); }, []);
  useWarmFav();

  return (
    <SettingsCtx.Provider value={{ S, setS }}><RouteCtx.Provider value={RS}><MeCtx.Provider value={ME}><LiveCtx.Provider value={LIVE}>
    <div className="mx-auto min-h-full max-w-xl lg:max-w-none lg:pl-[208px]">
      <a href="#main" className="skip bg-brand-600 text-white" onClick={e => { e.preventDefault(); document.getElementById('main')?.focus(); }}>본문으로 건너뛰기</a>
      <header className="sticky top-0 z-30 flex h-[57px] items-center justify-between border-b border-slate-200/70 bg-white/90 px-4 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2"><img src="icons/icon.svg" alt="" width="28" height="28" className="size-7 rounded-lg" /><span className="text-[19px] font-bold tracking-tight text-brand-600">청약맵</span></div>
        <span className="flex items-center gap-1"><span className="text-[13px] text-slate-500">{TABS.find(t => t[0] === tab)[1]}</span><AlertsButton R={R} fav={fav} open={setOpenId} go={go} className="-mr-2" /></span>
      </header>
      <main id="main" tabIndex={-1} className={cx('outline-none', 'px-4 pb-28 pt-4 lg:mx-auto lg:px-8 lg:pb-12 lg:pt-6', tab === 'map' ? 'lg:max-w-none' : 'lg:max-w-6xl')}>
        <h1 className="sr-only">청약맵 — 행복주택·공공임대 비교</h1>
        <div className="-mt-3 lg:-mt-3"><NetBanner /></div>
        <div className={tab === 'home' ? '' : 'hidden'}><Home R={R} S={S} fav={fav} cardProps={cardProps} go={go} open={setOpenId} /></div>
        <div className={tab === 'map' ? '' : 'hidden'}>{seen.has('map') && <MapView R={R} selId={selId} setSelId={setSelId} detailProps={detailProps} active={tab === 'map'} />}</div>
        <div className={tab === 'list' ? '' : 'hidden'}>{seen.has('list') && <List R={R} fav={fav} cardProps={cardProps} cmp={cmp} toggleCmp={toggleCmp} />}</div>
        <div className={tab === 'plan' ? 'lg:max-w-3xl' : 'hidden'}>{seen.has('plan') && <PlanPage R={R} open={setOpenId} />}</div>
        <div className={tab === 'cal' ? 'lg:max-w-4xl' : 'hidden'}>{seen.has('cal') && <Calendar R={R} fav={fav} open={setOpenId} />}</div>
        <div className={tab === 'money' ? 'lg:max-w-3xl' : 'hidden'}>{seen.has('money') && <Money R={R} S={S} setS={setS} open={setOpenId} />}</div>
      </main>
      {/* 비교 줄: 한 곳만 골라도 다음에 할 일을 알려 준다 */}
      {tab === 'list' && cmp.size > 0 && <div className="anim-up fixed inset-x-4 bottom-[calc(80px+env(safe-area-inset-bottom,0px))] z-40 mx-auto flex max-w-md items-center gap-2 rounded-2xl bg-white py-2 pl-4 pr-2 shadow-lg shadow-slate-900/15 ring-1 ring-slate-200 lg:inset-x-auto lg:bottom-8 lg:right-8 lg:w-[380px]">
        <span role="status" className="min-w-0 flex-1 text-[14px] leading-snug text-slate-600">{cmpFull ? '비교는 3곳까지예요. 하나를 빼고 골라 주세요.' : cmp.size === 1 ? '한 곳 골랐어요. 더 고르면 비교할 수 있어요.' : <><b className="text-slate-900">{cmp.size}곳</b> 골랐어요</>}</span>
        <button type="button" onClick={clearCmp} className="min-h-[44px] shrink-0 rounded-xl px-3 text-[14px] font-semibold text-slate-600 hover:bg-slate-50">지우기</button>
        {cmp.size >= 2 && <button type="button" onClick={() => setCmpOpen(true)} className="min-h-[44px] shrink-0 rounded-xl bg-brand-600 px-4 text-[14px] font-bold text-white">{cmp.size}곳 비교하기</button>}
      </div>}
      {/* 휴대폰: 아래 탭 / 넓은 화면(lg 이상): 왼쪽 메뉴 */}
      <nav className="safe-b fixed inset-x-0 bottom-0 z-[700] border-t border-slate-200/70 bg-white/95 backdrop-blur lg:inset-x-auto lg:top-0 lg:bottom-0 lg:left-0 lg:w-[208px] lg:border-t-0 lg:border-r">
        <div className="hidden items-center gap-2 px-5 pb-4 pt-6 lg:flex"><img src="icons/icon.svg" alt="" width="32" height="32" className="size-8 rounded-lg" /><span className="text-[21px] font-bold tracking-tight text-brand-600">청약맵</span><AlertsButton R={R} fav={fav} open={setOpenId} go={go} className="ml-auto -mr-2" /></div>
        <div className="mx-auto flex h-[68px] max-w-xl lg:mx-0 lg:h-auto lg:flex-col lg:gap-1 lg:px-3">{TABS.map(([k, label, I]) =>
          <button key={k} onClick={() => go(k)} aria-current={tab === k ? 'page' : undefined} className={cx('flex flex-1 flex-col items-center justify-center gap-1 text-[12px] font-semibold transition lg:flex-none lg:flex-row lg:justify-start lg:gap-3 lg:rounded-xl lg:px-3 lg:py-2.5 lg:text-[15px]', tab === k ? 'text-brand-600 lg:bg-brand-50' : 'text-slate-500 lg:hover:bg-slate-50')}>
            <span className={cx('flex h-8 w-12 items-center justify-center rounded-full transition lg:h-auto lg:w-auto', tab === k && 'bg-brand-50')}><I className="size-[22px]" /></span>{label}</button>)}</div>
      </nav>
      <Sheet wide open={!!opened} onClose={() => setOpenId(null)}>{opened && <Detail key={opened.id} c={opened} r={R[opened.id]} {...detailProps(opened)} />}</Sheet>
      <Sheet wide open={cmpOpen} onClose={() => setCmpOpen(false)} title="나란히 비교"><Compare ids={[...cmp]} R={R} memo={memo} /></Sheet>
      <Onboard open={onb} onClose={() => setOnb(false)} go={go} />
      <MineSheet />
      {!onb && !shared && <Tour go={go} />}
      <SharedSheet shared={shared} onClose={() => setShared(null)} fav={fav} open={id => { setShared(null); setOpenId(id); }}
        addFav={ids => setFav(f => { const n = new Set([...f, ...ids]); ls.set('fav', [...n]); return n; })}
        compare={ids => { setCmp(new Set(ids)); setShared(null); go('list'); setCmpOpen(true); }} />
    </div>
    </LiveCtx.Provider></MeCtx.Provider></RouteCtx.Provider></SettingsCtx.Provider>
  );
}
applyScale();
applyTheme();
applyShareHash().catch(() => null).then(shared0 => (syncMine(COMPLEXES, ls.get('mine', [])), shared0)).then(shared0 => createRoot(document.getElementById('root')).render(<App shared0={shared0} />));
