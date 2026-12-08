import { createRoot } from 'react-dom/client';
import { useEffect, useMemo, useState, useCallback } from 'react';
import { COMPLEXES } from './data.js';
import { DEFAULTS, calcAll } from './calc.js';
import { Home, List, Calendar, Money, Detail, Compare } from './pages.jsx';
import { MapView } from './map.jsx';
import { Icon, Sheet, cx } from './ui.jsx';
import { RouteCtx, useRouteState } from './commute.jsx';
import { MeCtx, useMeState, PlanPage } from './me.jsx';
import { LiveCtx, useLiveState } from './live.jsx';
import { applyShareHash } from './backup.jsx';

import { ls } from './route.js';
const TABS = [['home', '홈', Icon.home], ['list', '목록', Icon.list], ['map', '지도', Icon.map], ['cal', '일정', Icon.cal], ['money', '자금', Icon.won], ['plan', '계획', Icon.flag]];

function App() {
  const init = (location.hash || '').slice(1);
  const [tab, setTab] = useState(TABS.some(t => t[0] === init) ? init : 'home');
  const [S, setS0] = useState(() => ({ ...DEFAULTS, ...ls.get('settings', {}) }));
  const [fav, setFav] = useState(() => new Set(ls.get('fav', [])));
  const [memo, setMemo0] = useState(() => ls.get('memo', {}));
  const [cmp, setCmp] = useState(new Set());
  const [openId, setOpenId] = useState(null);
  const [cmpOpen, setCmpOpen] = useState(false);
  const [selId, setSelId] = useState(null);
  const RS = useRouteState();
  const ME = useMeState();
  const LIVE = useLiveState();
  const R = useMemo(() => calcAll(S, { places: RS.places, cache: RS.cache }), [S, RS.places, RS.cache, LIVE.ver]);

  const setS = v => { setS0(v); ls.set('settings', v); };
  const toggleFav = id => setFav(f => { const n = new Set(f); n.has(id) ? n.delete(id) : n.add(id); ls.set('fav', [...n]); return n; });
  const setMemo = (id, t) => setMemo0(m => { const n = { ...m, [id]: t }; ls.set('memo', n); return n; });
  const toggleCmp = id => setCmp(s => { const n = new Set(s); if (n.has(id)) n.delete(id); else if (n.size < 3) n.add(id); else alert('최대 3곳까지 비교할 수 있어요'); return n; });
  const go = useCallback(t => { setTab(t); scrollTo(0, 0); try { history.replaceState(null, '', '#' + t); } catch { } }, []);

  const cardProps = c => ({ c, r: R[c.id], fav: fav.has(c.id), onFav: () => toggleFav(c.id), onOpen: () => setOpenId(c.id) });
  const detailProps = c => ({ fav: fav.has(c.id), onFav: () => toggleFav(c.id), memo: memo[c.id], setMemo: t => setMemo(c.id, t), onMap: () => { setOpenId(null); go('map'); setSelId(c.id); } });
  const opened = COMPLEXES.find(c => c.id === openId);

  useEffect(() => { if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { }); }, []);

  return (
    <RouteCtx.Provider value={RS}><MeCtx.Provider value={ME}><LiveCtx.Provider value={LIVE}>
    <div className="mx-auto min-h-full max-w-xl">
      <header className="sticky top-0 z-30 flex h-[57px] items-center justify-between border-b border-slate-200/70 bg-white/90 px-4 backdrop-blur">
        <div className="flex items-center gap-2"><img src="icons/icon.svg" alt="" className="size-7 rounded-lg" /><span className="text-[19px] font-extrabold tracking-tight text-brand-600">청약맵</span></div>
        <span className="text-[12.5px] text-slate-500">{TABS.find(t => t[0] === tab)[1]}</span>
      </header>
      <main className="px-4 pb-28 pt-4">
        <div className={tab === 'home' ? '' : 'hidden'}><Home R={R} S={S} fav={fav} cardProps={cardProps} go={go} open={setOpenId} /></div>
        <div className={tab === 'map' ? '' : 'hidden'}><MapView R={R} selId={selId} setSelId={setSelId} detailProps={detailProps} active={tab === 'map'} /></div>
        <div className={tab === 'list' ? '' : 'hidden'}><List R={R} fav={fav} cardProps={cardProps} cmp={cmp} toggleCmp={toggleCmp} /></div>
        <div className={tab === 'plan' ? '' : 'hidden'}><PlanPage R={R} open={setOpenId} /></div>
        <div className={tab === 'cal' ? '' : 'hidden'}><Calendar fav={fav} open={setOpenId} /></div>
        <div className={tab === 'money' ? '' : 'hidden'}><Money R={R} S={S} setS={setS} open={setOpenId} /></div>
      </main>
      {tab === 'list' && cmp.size >= 2 && <button onClick={() => setCmpOpen(true)} className="fixed bottom-24 right-4 z-40 rounded-full bg-brand-600 px-5 py-3.5 text-sm font-bold text-white shadow-xl shadow-brand-600/30">{cmp.size}곳 비교하기</button>}
      <nav className="safe-b fixed inset-x-0 bottom-0 z-[700] border-t border-slate-200/70 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[68px] max-w-xl">{TABS.map(([k, label, I]) =>
          <button key={k} onClick={() => go(k)} className={cx('flex flex-1 flex-col items-center justify-center gap-1 text-[12px] font-semibold transition', tab === k ? 'text-brand-600' : 'text-slate-500')}>
            <span className={cx('flex h-8 w-12 items-center justify-center rounded-full transition', tab === k && 'bg-brand-50')}><I className="size-[22px]" /></span>{label}</button>)}</div>
      </nav>
      <Sheet open={!!opened} onClose={() => setOpenId(null)}>{opened && <Detail key={opened.id} c={opened} r={R[opened.id]} {...detailProps(opened)} />}</Sheet>
      <Sheet open={cmpOpen} onClose={() => setCmpOpen(false)} title="나란히 비교"><Compare ids={[...cmp]} R={R} /></Sheet>
    </div>
    </LiveCtx.Provider></MeCtx.Provider></RouteCtx.Provider>
  );
}
applyShareHash();
createRoot(document.getElementById('root')).render(<App />);
