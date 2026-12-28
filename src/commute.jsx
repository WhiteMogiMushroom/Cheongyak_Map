import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { COMPLEXES } from './data.js';
import { routeTotal, timeOne } from './calc.js';
import { ls, DEFAULT_PLACES, geocode, odsayRoutes, routeKey, estimateMin, membersOf } from './route.js';
import { Card, Leg, Icon, cx, Ico } from './ui.jsx';

export const RouteCtx = createContext(null);
export const useRoute = () => useContext(RouteCtx);

// 직장 목록·ODsay 키·경로 캐시 (모두 이 기기 localStorage)
export function useRouteState() {
  const [places, setPlaces0] = useState(() => ls.get('places2', DEFAULT_PLACES));
  const [key, setKey0] = useState(() => ls.get('odsay', ''));
  const [cache, setCache] = useState(() => ls.get('routes', {}));
  const [status, setStatus] = useState({ running: false, done: 0, total: 0, error: '' });
  const cacheRef = useRef(cache); cacheRef.current = cache;
  const setPlaces = v => { const n = v.length && !v.some(p => p.main) ? v.map((p, i) => ({ ...p, main: i === 0 })) : v; setPlaces0(n); ls.set('places2', n); };
  const setKey = v => { setKey0(v); ls.set('odsay', v); };
  const put = (k, v) => setCache(c => { const n = { ...c, [k]: v }; ls.set('routes', n); return n; });

  const fetchOne = useCallback(async (c, p) => {
    const r = await odsayRoutes(key, [c.lat, c.lng], [p.lat, p.lng]);
    put(routeKey(c.id, p), r); return r;
  }, [key]);

  // 키가 있으면 아직 없는 (단지 × 직장) 경로를 차례로 불러옴. 단지 수 × 직장 수만큼 호출.
  const run = useCallback(async (force = false) => {
    if (!key) return;
    const jobs = [];
    for (const c of COMPLEXES) if (c.lat && c.pan !== '✕') for (const p of places) for (const m of membersOf(p)) if (force || !cacheRef.current[routeKey(c.id, m)]) jobs.push([c, m]);
    if (!jobs.length) return;
    setStatus({ running: true, done: 0, total: jobs.length, error: '' });
    let done = 0, err = '';
    const worker = async () => { while (jobs.length && !err) { const [c, p] = jobs.shift(); try { await fetchOne(c, p); } catch (e) { err = e.message; } done++; setStatus(s => ({ ...s, done })); } };
    await Promise.all([worker(), worker()]);
    setStatus(s => ({ ...s, running: false, error: err }));
  }, [key, places, fetchOne]);
  useEffect(() => { run(); }, [key, places]);

  return { places, setPlaces, key, setKey, cache, status, run, fetchOne, clearCache: () => { setCache({}); ls.set('routes', {}); } };
}

// ---------- 자금 탭: 내 직장 설정 ----------
export function PlacesCard() {
  const { places, setPlaces, key, setKey, status, run, clearCache } = useRoute();
  const [q, setQ] = useState(''), [res, setRes] = useState(null), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const search = async e => {
    e?.preventDefault(); if (!q.trim()) return;
    setBusy(true); setErr('');
    try { const r = await geocode(q.trim()); setRes(r); if (!r.length) setErr('검색 결과가 없어요. 역 이름이나 도로명 주소로 다시 찾아보세요.'); }
    catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const add = x => { if (places.length >= 4) return setErr('최대 4곳까지예요. 쓰지 않는 곳(기본 예시 등)을 지운 뒤 추가하세요.'); setPlaces([...places, { id: 'p' + Date.now().toString(36), name: x.name, lat: x.lat, lng: x.lng, main: !places.length }]); setRes(null); setQ(''); };
  return (
    <Card className="mt-3">
      <h2 className="text-[15px] font-bold">내 직장 <span className="text-[13px] font-normal text-slate-600">· 최대 4곳 · 이 기기에만 저장</span></h2>
      <ul className="mt-3 space-y-1.5">
        {places.map((p, i) => <li key={p.id} className={cx('flex items-center gap-2 rounded-xl px-3 py-2.5 ring-1', p.main ? 'bg-brand-50 ring-brand-500' : 'bg-white ring-slate-200')}>
          <span className={cx('grid size-6 shrink-0 place-items-center rounded-full text-[13px] font-bold', p.main ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600')}>{i + 1}</span>
          <div className="min-w-0 flex-1"><div className="truncate text-[14px] font-semibold">{p.name}</div>{p.members && <div className="truncate text-[12px] text-slate-500">가장 가까운 역 자동: {p.members.map(m => m.name.replace('역', '')).join('·')}</div>}</div>
          <button onClick={() => setPlaces(places.map(x => ({ ...x, main: x.id === p.id })))} className={cx('rounded-full px-2.5 py-1 text-[13px] font-semibold', p.main ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600')}>{p.main ? '기준' : '기준으로'}</button>
          <button onClick={() => setPlaces(places.filter(x => x.id !== p.id))} aria-label="삭제" className="rounded-full p-1 text-slate-500 hover:bg-slate-100"><Icon.close className="size-4" /></button>
        </li>)}
        {!places.length && <li className="rounded-xl bg-slate-50 px-3 py-3 text-[14px] text-slate-600">직장을 검색해서 추가해 주세요.</li>}
      </ul>
      {JSON.stringify(places.map(p => p.id)) !== JSON.stringify(DEFAULT_PLACES.map(p => p.id)) && <button onClick={() => setPlaces(DEFAULT_PLACES)} className="mt-2 text-[13px] font-semibold text-brand-600">기본 직장(공덕·마포 / 영등포·문래·신도림)으로 되돌리기</button>}
      <form onSubmit={search} className="mt-3 flex gap-1.5">
        <input autoComplete="off" value={q} onChange={e => setQ(e.target.value)} placeholder="회사 주소, 건물, 역 이름" className="min-w-0 flex-1 rounded-xl bg-slate-50 px-3 py-2.5 text-[14px] ring-1 ring-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500" />
        <button disabled={busy} className="shrink-0 rounded-xl bg-brand-600 px-4 text-[14px] font-bold text-white disabled:opacity-50">{busy ? '찾는 중' : '검색'}</button>
      </form>
      {err && <p className="mt-2 text-[14px] text-red-600">{err}</p>}
      {res?.length > 0 && <ul className="mt-2 divide-y divide-slate-100 overflow-hidden rounded-xl ring-1 ring-slate-200">{res.map((x, i) =>
        <li key={i}><button onClick={() => add(x)} className="flex w-full items-center gap-2 px-3 py-2.5 text-left hover:bg-slate-50">
          <Icon.map className="size-4 shrink-0 text-brand-600" /><span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{x.name}</span><span className="block truncate text-[13px] text-slate-500">{x.addr}</span></span><span className="text-[13px] font-bold text-brand-600">추가</span></button></li>)}</ul>}
      <p className="mt-2 text-[13px] leading-relaxed text-slate-600">"기준" 직장까지 시간으로 평형별 위치 기준(36㎡ 40분 / 44㎡ 50분 / 55㎡ 60분)을 판단해요. 검색은 OpenStreetMap을 써서 회사 이름보다 <b>도로명 주소나 역 이름</b>이 잘 찾아져요.</p>

      <details className="mt-3 rounded-xl bg-slate-50 px-3 py-2">
        <summary className="cursor-pointer text-[14px] font-semibold text-slate-600">실제 경로 3가지 보기 (ODsay 키) {key ? '· 연결됨' : ''}</summary>
        <div className="mt-2 space-y-2 text-[14px] leading-relaxed text-slate-600">
          <p>키가 없으면 직선거리로 시간을 <span className="asm rounded px-1">추정</span>해요. <a href="https://lab.odsay.com" target="_blank" rel="noopener" className="font-semibold text-brand-600 underline">ODsay LAB</a>에서 무료 키를 받아 넣으면 단지마다 <b>최단·최적·대안</b> 경로를 불러와요.</p>
          <ol className="list-decimal space-y-0.5 pl-4"><li>ODsay LAB 가입 → 애플리케이션 등록</li><li>플랫폼 <b>Web</b>, URI에 <code className="rounded bg-white px-1">{location.origin}</code> 등록</li><li>발급된 키를 아래에 붙여넣기</li></ol>
          <input autoComplete="off" defaultValue={key} key={key} onBlur={e => setKey(e.target.value.trim())} placeholder="ODsay API 키" className="w-full rounded-lg bg-white px-3 py-2 text-[14px] ring-1 ring-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500" />
          {status.running && <p className="font-semibold text-brand-600">경로 불러오는 중 {status.done}/{status.total}</p>}
          {status.error && <p className="text-red-600">오류: {status.error} (키·등록 URI를 확인하세요)</p>}
          {key && !status.running && <div className="flex gap-1.5"><button onClick={() => run(false)} className="rounded-lg bg-white px-3 py-1.5 font-semibold ring-1 ring-slate-200">빠진 경로 불러오기</button><button onClick={() => { clearCache(); setTimeout(() => run(true), 0); }} className="rounded-lg bg-white px-3 py-1.5 font-semibold ring-1 ring-slate-200">전부 새로</button></div>}
          <p className="text-[13px] text-slate-500">단지 {COMPLEXES.filter(c => c.lat && c.pan !== '✕').length}곳 × 역 {places.reduce((a, p) => a + membersOf(p).length, 0)}곳 = 약 {COMPLEXES.filter(c => c.lat && c.pan !== '✕').length * places.reduce((a, p) => a + membersOf(p).length, 0)}회 호출. 한 번 불러온 경로는 이 기기에 저장돼서 다시 호출하지 않아요.</p>
        </div>
      </details>
    </Card>
  );
}

// ---------- 상세: 출퇴근 경로 ----------
function OLeg({ l }) {
  if (l.t === 'W') return <Row color="#9ca3af" dashed="dotted" icon={<Icon.walk className="size-4" />} tag="도보" title={`${l.to === '도착' ? '도착지' : l.to}까지 걷기`} sub={l.m ? `${l.m}m` : ''} min={l.min} />;
  if (l.t === 'S') return <Row color={l.color} icon={<Icon.train className="size-4" />} tag={l.name.replace('수도권 ', '')} title={`${l.from} → ${l.to}`} sub={`${l.n}정거장`} min={l.min} />;
  return <Row color={l.color} dashed="dashed" icon={<Icon.bus className="size-4" />} tag={`${l.kind} ${l.name}`} title={`${l.from} → ${l.to}`} sub={`${l.n}정거장`} min={l.min} />;
}
function Row({ color, dashed, icon, tag, title, sub, min }) {
  return (
    <li className="relative flex items-center gap-3 py-2 pl-7">
      <span className="absolute left-[11px] top-0 h-full" style={{ borderLeft: `4px ${dashed || 'solid'} ${color}` }} />
      <span className="absolute left-0 flex size-[26px] items-center justify-center rounded-full text-white ring-2 ring-white" style={{ background: color }}>{icon}</span>
      <span className="max-w-[45%] shrink-0 truncate rounded-md px-1.5 py-0.5 text-[12px] font-bold text-white" style={{ background: color }}>{tag}</span>
      <span className="min-w-0 flex-1 text-[15px]">{title}{sub && <span className="ml-1 text-[13px] text-slate-500">{sub}</span>}</span>
      <span className="text-sm font-bold">{min}분</span>
    </li>);
}

export function CommuteSection({ c, r }) {
  const { places, cache, key, fetchOne } = useRoute();
  const [pid, setPid] = useState(() => (places.find(p => p.main) || places[0])?.id);
  const [mid, setMid] = useState(null);
  const [oi, setOi] = useState(0);
  const [future, setFuture] = useState(false);
  const [loading, setLoading] = useState(false), [err, setErr] = useState('');
  const p = places.find(x => x.id === pid) || places[0];
  const mem = p ? membersOf(p) : [];
  const m = mem.find(x => x.id === mid) || r.via?.[p?.id] || mem[0];
  const opts = m ? cache[routeKey(c.id, m)] : null;
  const manual = c.routes?.[m?.id];
  useEffect(() => { dispatchEvent(new CustomEvent('cy-route', { detail: { cid: c.id, pid: p?.id, mid: m?.id, opt: oi, future } })); }, [pid, mid, oi, future, opts, m?.id]);
  if (!p) return <p className="mt-5 text-[14px] text-slate-600">자금 탭에서 직장을 추가하면 출퇴근 경로가 보여요.</p>;
  const sel = opts?.[oi] || opts?.[0];
  const links = c.lat ? {
    kakao: `https://map.kakao.com/link/from/${encodeURIComponent(c.name)},${c.lat},${c.lng}/to/${encodeURIComponent(m.name)},${m.lat},${m.lng}`,
    naver: `nmap://route/public?slat=${c.lat}&slng=${c.lng}&sname=${encodeURIComponent(c.name)}&dlat=${m.lat}&dlng=${m.lng}&dname=${encodeURIComponent(m.name)}&appname=cheongyak_map`,
    naverWeb: `https://map.naver.com/index.nhn?slng=${c.lng}&slat=${c.lat}&stext=${encodeURIComponent(c.name)}&elng=${m.lng}&elat=${m.lat}&etext=${encodeURIComponent(m.name)}&menu=route&pathType=1`,
  } : null;
  // PC(마우스)에서는 nmap:// 앱 링크가 안 열려서 네이버지도 웹 길찾기로
  const desktop = typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches;
  const load = async () => { setLoading(true); setErr(''); try { await fetchOne(c, m); } catch (e) { setErr(e.message); } finally { setLoading(false); } };
  const isFut = future && c.future && m.id === 'gongdeok';
  return (
    <>
      <h3 className="mt-5 text-[15px] font-bold">출퇴근 경로</h3>
      <div className={cx('mt-2 grid gap-1.5', places.length === 1 ? 'grid-cols-1' : places.length === 3 ? 'grid-cols-3' : 'grid-cols-2')}>
        {places.map(x => { const on = x.id === p.id, src = r.timeSrc[x.id], v = r.via?.[x.id]; return (
          <button key={x.id} onClick={() => { setPid(x.id); setMid(null); setOi(0); setFuture(false); }} className={cx('rounded-xl px-2.5 py-2 text-left ring-1 transition', on ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white ring-slate-200')}>
            <div className={cx('truncate text-[12px]', on ? 'text-white' : 'text-slate-600')}>{x.main && <Ico n="star" className="mr-0.5 text-amber-400" />}{x.name}</div>
            <div className="text-base font-bold"><span className={cx('rounded', src === 'est' && !on && 'asm px-1')}>{r.times[x.id] ?? '-'}분</span>{src === 'est' && <span className="ml-1 text-[12px] font-medium opacity-70">추정</span>}</div>
            {x.members && v && <div className={cx('truncate text-[12px]', on ? 'text-white' : 'text-slate-600')}>→ {v.name}</div>}</button>); })}
      </div>
      {(() => {
        // ODsay 길찾기 결과가 있으면 손으로 넣은 경로 시간과 비교 (차이가 크면 data.js 경로를 고칠 때 참고)
        const api = timeOne(c, m, cache), man = c.routes?.[m.id] ? routeTotal(c.routes[m.id]) : null;
        if (api.src !== 'api' || man == null) return null;
        const d = api.min - man;
        return <p className={cx('mt-2 rounded-lg px-3 py-1.5 text-[13px]', Math.abs(d) >= 10 ? 'bg-amber-50 text-amber-900' : 'bg-slate-50 text-slate-600')}>
          {m.name} 실제 길찾기 {api.min}분 · 앱에 넣어 둔 경로 {man}분{d === 0 ? ' (같아요)' : ` (${d > 0 ? `${d}분 더 걸려요` : `${-d}분 덜 걸려요`})`} · 계산에는 실제 길찾기 값을 써요
        </p>;
      })()}
      {mem.length > 1 && <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[13px]">
        <span className="text-slate-600">역별</span>
        {mem.map(x => { const t = timeOne(c, x, cache), on = x.id === m.id, best = x.id === r.via?.[p.id]?.id; return (
          <button key={x.id} onClick={() => { setMid(x.id); setOi(0); setFuture(false); }} className={cx('rounded-full px-2.5 py-1 font-semibold ring-1', on ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white text-slate-600 ring-slate-200')}>
            {x.name.replace('역', '')} {t.min ?? '-'}분{t.src === 'est' ? '(추정)' : ''}{best && <Ico n="check" className="ml-0.5" />}</button>); })}
        <span className="text-[12px] text-slate-500"><Ico n="check" /> 가장 빠름</span>
      </div>}

      {opts?.length > 0 && !isFut && <>
        <div className="mt-3 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${opts.length}, 1fr)` }}>
          {opts.map((o, i) => <button key={i} onClick={() => setOi(i)} className={cx('rounded-xl px-2.5 py-2 text-left ring-1', i === oi ? 'bg-slate-900 text-white ring-slate-900' : 'bg-slate-50 ring-slate-200')}>
            <div className={cx('text-[13px] font-bold', i === oi ? 'text-amber-300' : 'text-brand-600')}>{o.label}</div>
            <div className="text-[17px] font-bold">{o.time}분</div>
            <div className={cx('text-[12px]', i === oi ? 'text-white/70' : 'text-slate-600')}>환승 {o.transfers} · 도보 {Math.round(o.walkM / 70)}분</div></button>)}
        </div>
        <div className="mt-2 rounded-2xl bg-slate-50 px-3 py-2">
          <ul>{sel.legs.map((l, i) => <OLeg key={i} l={l} />)}</ul>
          <div className="mt-1 flex justify-between border-t border-slate-200 pt-2 text-[14px]"><b>{sel.time}분</b><span className="text-slate-600">환승 {sel.transfers}회 · 요금 {sel.fare ? sel.fare.toLocaleString('ko-KR') + '원' : '-'} · ODsay</span></div>
        </div>
        <p className="mt-1.5 px-1 text-[13px] text-slate-500">최단 = 총 시간 최소 · 최적 = 시간 + 환승 1회당 7분 + 도보 100m당 1분이 가장 적은 경로 · 대안 = 앞과 노선 구성이 다른 경로</p>
      </>}

      {(!opts?.length || isFut) && (manual || isFut) && <div className="mt-3 rounded-2xl bg-slate-50 px-3 py-2">
        <ul>{(isFut ? c.future : manual).map((l, i) => <Leg key={i} l={l} />)}</ul>
        <div className="mt-1 flex justify-between border-t border-slate-200 pt-2 text-[14px]"><b>예상 {routeTotal(isFut ? c.future : manual)}분</b><span className="text-slate-600">{m.name}까지 · 노선 구조 기반 추정</span></div>
      </div>}
      {c.future && m.id === 'gongdeok' && <button onClick={() => setFuture(f => !f)} className={cx('mt-1.5 w-full rounded-xl px-3 py-2 text-[14px] font-semibold ring-1', isFut ? 'bg-slate-800 text-white ring-slate-800' : 'bg-white text-slate-600 ring-slate-200')}>고양은평선 개통 후 공덕 경로 보기 ({routeTotal(c.future)}분)</button>}
      {!opts?.length && !manual && c.lat && <div className="asm mt-3 rounded-2xl px-3.5 py-3 text-[14px] text-slate-700">{m.name}까지 직선거리 기준 약 <b>{estimateMin([c.lat, c.lng], [m.lat, m.lng])}분</b> 추정이에요.</div>}
      {!opts?.length && key && <div className="mt-2 flex items-center gap-2 text-[14px]">
        <button onClick={load} disabled={loading} className="rounded-lg bg-brand-600 px-3 py-1.5 font-bold text-white disabled:opacity-50">{loading ? '불러오는 중' : '최단·최적·대안 경로 불러오기'}</button>
        {err && <span className="text-red-600">{err}</span>}
      </div>}
      {links && <div className="mt-2 grid grid-cols-2 gap-1.5">
        <a href={links.kakao} target="_blank" rel="noopener" className="rounded-xl bg-[#FEE500] py-2.5 text-center text-[15px] font-bold text-[#191919]">카카오맵 길찾기</a>
        <a href={desktop ? links.naverWeb : links.naver} target={desktop ? '_blank' : undefined} rel="noopener" className="rounded-xl bg-[#03C75A] py-2.5 text-center text-[15px] font-bold text-white">{desktop ? '네이버지도 길찾기' : '네이버지도 앱'}</a>
      </div>}
    </>
  );
}
