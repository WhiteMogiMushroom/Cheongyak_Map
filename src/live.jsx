// 자동 수집 데이터 (GitHub Actions가 매일 data/*.json 갱신). 없으면 해당 화면을 숨긴다.
import { createContext, useContext, useEffect, useState } from 'react';
import { COMPLEXES, rollAll } from './data.js';
import { won, fmt1, daysUntil } from './calc.js';
import { estimateMin } from './route.js';
import { useRoute } from './commute.jsx';
import { applyLive, applySHSched, hasNewlywed } from './overlay.js';
import { mergeComp } from './comphist.js';
import { applyIncomeTable } from './elig.js';
// 가장 최근 SH 행복주택 공고문의 소득기준 표를 판정 기준으로 (앱 값과 다르면 바뀐 칸을 알려준다)
function noticeIncome(n) {
  const x = (n?.items || []).filter(x => x.src === 'SH' && x.detail?.income?.['100']).sort((a, b) => b.date.localeCompare(a.date))[0];
  if (!x) return null;
  return { title: x.title, url: x.url, date: x.date, diffs: applyIncomeTable(x.detail.income, x.title) };
}
import { snap, diffSnap, stampChanges, chgText } from './changes.js';
import { ls } from './route.js';
import { today } from './calc.js';
// 접수가 끝난 회차는 화면을 그리기 전에 다음 예상 회차로 넘긴다
rollAll(today());

// 공고를 적용하기 전 값 (빌드에 들어 있는 값). 자동 갱신이 바꾼 값을 여기와 비교한다
const BASE = snap(COMPLEXES);
// 처음 실행 때 이미 바뀌어 있던 값은 날짜 없이('') 남겨 알림이 한꺼번에 뜨지 않게 한다
function trackChanges() { const old = ls.get('chg', null); const r = stampChanges(diffSnap(BASE, snap(COMPLEXES)), old || {}, old ? today() : ''); ls.set('chg', r.store); return r.list; }
import { feedHealth } from './flow.js';
import { applyWait } from './waitflow.js';
import { APPLY_SITES } from './config.js';
import { Card, Section, cx, Ico } from './ui.jsx';

export const LiveCtx = createContext({ notices: null, market: null, candidates: null, ver: 0, failed: [], changes: [], reload: () => { } });
export const useLive = () => useContext(LiveCtx);
// failed: 네트워크 오류로 못 받은 자료 (파일이 없는 404 는 '없음'으로 보고 조용히 숨김). reload() 로 다시 시도
export function useLiveState() {
  const [d, setD] = useState({ notices: null, market: null, candidates: null, ver: 0, failed: [] });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const get = k => fetch(`data/${k}.json`, { cache: 'no-cache' }).then(r => r.ok ? r.json() : null)
      .then(v => { setD(s => ({ ...s, failed: s.failed.filter(x => x !== k) })); return v; })
      .catch(() => { setD(s => ({ ...s, failed: s.failed.includes(k) ? s.failed : [...s.failed, k] })); return null; });
    get('wait').then(v => { if (v && applyWait(v)) setD(s => ({ ...s, ver: s.ver + 1 })); });
    // SH 청약 접수 결과(경쟁률) 자동 수집분 → 과거 경쟁률에 더함
    get('comp').then(v => { if (v && mergeComp(v, COMPLEXES)) setD(s => ({ ...s, ver: s.ver + 1 })); });
    for (const k of ['notices', 'market', 'candidates'])
      get(k).then(v => { if (!v) return; const inc = k === 'notices' ? noticeIncome(v) : null; const n = k === 'notices' ? applyLive(v) + applySHSched(v) : 0; const ch = k === 'notices' ? trackChanges() : null; setD(s => ({ ...s, [k]: v, ver: s.ver + 1, ...(inc ? { income: inc } : {}), applied: k === 'notices' ? n : s.applied, changes: ch || s.changes || [] })); });
  }, [tick]);
  return { ...d, reload: () => setTick(t => t + 1) };
}

// 오프라인 · 자료를 못 받았을 때 맨 위 띠
const LIVE_NAME = { notices: '공고', market: '시세', candidates: '후보 단지', wait: '예비번호' };
export function NetBanner() {
  const { failed, reload, notices } = useLive();
  const [on, setOn] = useState(() => typeof navigator === 'undefined' || navigator.onLine !== false);
  useEffect(() => {
    const up = () => { setOn(true); reload(); }, down = () => setOn(false);
    addEventListener('online', up); addEventListener('offline', down);
    return () => { removeEventListener('online', up); removeEventListener('offline', down); };
  }, []);
  if (on && !failed.length) return null;
  return (
    <div role="status" className="mt-3 flex items-center gap-2.5 rounded-2xl bg-slate-800 px-4 py-2.5 text-[14px] text-white">
      <Ico n="warning" className="size-5 shrink-0 text-amber-300" />
      <span className="min-w-0 flex-1 leading-snug">{!on
        ? <>오프라인이에요. 저장해 둔 화면으로 보여요{notices?.updated ? ` · 마지막 공고 확인 ${notices.updated}` : ''}.</>
        : <>{failed.map(k => LIVE_NAME[k] || k).join('·')} 자료를 못 불러왔어요. 인터넷 연결을 확인해 주세요.</>}</span>
      {on && <button type="button" onClick={reload} className="min-h-[40px] shrink-0 rounded-full bg-white px-3 text-[13px] font-bold text-slate-900">다시 불러오기</button>}
    </div>);
}

const ago = ds => -daysUntil(ds);
export const STALE_DAYS = 90;

// 이 단지와 연결된 최근 공고
export function noticesFor(n, id, days = 120) {
  return (n?.items || []).filter(x => x.match?.some(m => m.id === id) && ago(x.date || x.seen) <= days);
}
// 보증금을 월 비용으로 환산한 값 비교 (시세 파일과 같은 환산율)
export function marketCompare(c, m) {
  const s = m?.byComplex?.[c.id];
  if (!s || c.dep == null) return null;
  const own = c.rent + c.dep * m.conv / 100 / 12;
  return { s, own, diff: s.monthly - own, pct: (s.monthly - own) / s.monthly };
}

const SrcBadge = ({ src }) => <span className={cx('shrink-0 rounded px-1.5 py-0.5 text-[12px] font-bold', src === 'LH' ? 'bg-sky-100 text-sky-700' : 'bg-emerald-100 text-emerald-700')}>{src}</span>;

// ---------- 홈: 새 공고 ----------
// 자동 갱신이 며칠째 멈췄거나 출처가 실패하면 홈 맨 위에 알림 (멈추면 새 공고를 놓칠 수 있어서)
export function FeedWarn() {
  const { notices: n } = useLive();
  const h = feedHealth(n);
  if (!h?.bad) return null;
  return (
    <div role="status" className="mt-3 flex gap-2.5 rounded-2xl bg-amber-50 px-4 py-3 text-amber-900 ring-1 ring-amber-200">
      <Ico n="warning" className="mt-0.5 size-5 shrink-0 text-amber-600" />
      <div className="text-[14px] leading-relaxed">
        <b className="block text-[15px]">{h.stale ? `공고 자동 확인이 ${h.age}일째 멈췄어요` : `${h.failed.join('·')} 공고를 못 가져왔어요`}</b>
        마지막 확인 {n.updated}. 그동안 나온 공고는 여기 안 보일 수 있으니 <a href={APPLY_SITES.SH} target="_blank" rel="noopener" className="font-semibold underline">SH</a>·<a href={APPLY_SITES.LH} target="_blank" rel="noopener" className="font-semibold underline">LH 청약센터</a>에서 직접 확인하세요.
        <span className="block text-[13px] text-amber-800">운영자: 저장소 Actions의 update-data 작업 기록을 확인하세요.</span>
      </div>
    </div>);
}

export function NewNotices({ open }) {
  const { notices: n } = useLive();
  if (!n) return null;
  const list = (n.items || []).filter(x => (x.rel || x.match?.length || x.fixRel) && ago(x.date || x.seen) <= 45).slice(0, 6);
  const src = n.sources || {};
  const status = ['LH', 'SH'].map((k, i) => <span key={k}>{i ? ' · ' : ''}{k} {src[k]?.ok ? <Ico n="check" className="text-green-600" /> : src[k] ? <Ico n="close" className="text-red-600" /> : '-'}</span>);
  return (
    <Section title="새 공고" right={<span className="text-[13px] text-slate-500">자동 확인 {n.updated || '-'} · {status}</span>}>
      <Card className="!p-0">
        {list.length ? <ul className="divide-y divide-slate-100">{list.map(x => {
          const cs = (x.match || []).map(m => COMPLEXES.find(c => c.id === m.id)).filter(Boolean);
          const fresh = ago(x.seen) <= 7;
          return <li key={x.id} className="px-4 py-3">
            <a href={x.url} target="_blank" rel="noopener" className="flex items-start gap-2">
              <SrcBadge src={x.src} />
              <span className="min-w-0 flex-1 text-[15px] font-semibold leading-snug">{x.fix && <span className="mr-1 rounded bg-amber-100 px-1 text-[12px] font-bold text-amber-800">정정</span>}{x.title.replace(/^\[?\s*정정\s*공고\s*\]?\s*/, '')}{fresh && <span className="ml-1 rounded bg-red-500 px-1 text-[10px] font-bold text-white">N</span>}</span>
              <span className="shrink-0 text-[13px] text-slate-500">{x.date?.slice(5).replace('-', '.')}</span>
            </a>
            {(x.close || cs.length > 0) && <div className="mt-1.5 flex flex-wrap items-center gap-1 pl-8 text-[13px]">
              {x.close && <span className={cx('rounded-full px-2 py-0.5 font-semibold', daysUntil(x.close) >= 0 ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-500')}>{daysUntil(x.close) >= 0 ? `마감 D-${daysUntil(x.close)}` : '마감'}</span>}
              {cs.slice(0, 4).map(c => <button key={c.id} onClick={() => open(c.id)} className="rounded-full bg-brand-50 px-2 py-0.5 font-semibold text-brand-700">{c.name}</button>)}
              {cs.length > 4 && <span className="text-slate-500">외 {cs.length - 4}곳</span>}
            </div>}
          </li>;
        })}</ul> : <p className="px-4 py-3 text-[14px] text-slate-600">{n.updated ? '최근 45일 동안 관련 공고가 없어요.' : '자동 확인이 아직 한 번도 돌지 않았어요. 저장소의 update-data 작업이 처음 실행되면 채워져요.'}</p>}
        <p className="border-t border-slate-100 px-4 py-2 text-[12px] leading-relaxed text-slate-500">LH 공고 API와 SH 공고 게시판을 매일 아침 확인해요. 단지 연결은 제목 기준이라, 정기 공고에 그 단지가 들어 있는지는 공고문에서 확인하세요.</p>
      </Card>
    </Section>
  );
}

// ---------- 상세: 실제 공고 ----------
export function NoticeBox({ c }) {
  const { notices: n } = useLive();
  const list = noticesFor(n, c.id);
  if (!list.length) return null;
  return (
    <div className="mt-4 rounded-2xl bg-emerald-50 p-3.5 ring-1 ring-emerald-200">
      <b className="text-[14px] text-emerald-900"><Ico n="notice" /> 실제 공고가 올라왔어요</b>
      <ul className="mt-1.5 space-y-1.5">{list.slice(0, 4).map(x => {
        const how = x.match.find(m => m.id === c.id)?.how;
        return <li key={x.id}><a href={x.url} target="_blank" rel="noopener" className="block text-[14px] leading-snug text-emerald-900 underline-offset-2 hover:underline">
          <SrcBadge src={x.src} /> {x.fix && <span className="rounded bg-amber-100 px-1 text-[12px] font-bold text-amber-800">정정</span>} {x.title.replace(/^\[?\s*정정\s*공고\s*\]?\s*/, '')} <span className="text-emerald-700">· {x.date}{x.close ? ` ~ ${x.close}` : ''}</span> <Ico n="external" /></a>
          {x.fix && <span className="mt-0.5 block text-[13px] font-semibold text-amber-800">정정공고예요. 일정·자격·금액이 바뀌었을 수 있으니 공고문을 다시 확인하세요.</span>}
          {how === 'program' && (() => {
            // 공고문 공급 표를 읽었으면 신혼부부 물량이 있는지 바로 알려준다
            const h = x.src === 'SH' ? hasNewlywed(c, x.detail?.sec) : null;
            return <span className={cx('mt-0.5 block text-[13px]', h === false ? 'text-slate-600' : 'text-emerald-800')}>{h === true ? '공고문 공급 표에 이 단지 신혼부부 물량이 있어요.' : h === false ? '공고문 공급 표에 이 단지 신혼부부 물량은 없어요. 다음 회차를 기다려야 해요.' : '같은 유형 정기 공고예요. 이 단지가 포함됐는지 공고문에서 확인하세요.'}</span>;
          })()}
          <NoticeFacts x={x} /></li>;
      })}</ul>
      <p className="mt-1.5 text-[13px] text-emerald-800">{c.liveFrom ? '이 공고의 임대조건·일정을 아래 계산에 자동으로 넣었어요. 그래도 최종 값은 공고문으로 확인하세요.' : '공고가 나오면 아래 추정 일정·가격 대신 공고문 값을 믿으세요.'}</p>
    </div>
  );
}

// ---------- 상세: 주변 시세 ----------
export function MarketBox({ c }) {
  const { market: m } = useLive();
  const x = marketCompare(c, m);
  if (!x) return null;
  const cheaper = x.diff > 0, pct = Math.round(Math.abs(x.pct) * 100);
  return (
    <div className="mt-3 rounded-2xl bg-slate-50 p-3.5">
      <div className="flex items-baseline justify-between"><b className="text-[14px]">주변 전월세 시세와 비교</b><span className={cx('text-[15px] font-bold', cheaper ? 'text-green-600' : 'text-red-600')}>{cheaper ? `${pct}% 저렴` : `${pct}% 비쌈`}</span></div>
      <div className="mt-2 grid grid-cols-2 gap-1.5 text-center">
        <div className="rounded-xl bg-white py-2 ring-1 ring-slate-200"><div className="text-[12px] text-slate-600">이 단지 (월 환산)</div><div className={cx('text-[16px] font-bold', c.assumed?.price && 'asm mx-auto w-fit rounded px-1')}>{fmt1(x.own)}만</div></div>
        <div className="rounded-xl bg-white py-2 ring-1 ring-slate-200"><div className="text-[12px] text-slate-600">주변 중간값 ({x.s.n}건)</div><div className="text-[16px] font-bold">{fmt1(x.s.monthly)}만</div></div>
      </div>
      <div className="mt-2 space-y-0.5 text-[13px] text-slate-600">
        {x.s.jeonse && <p>전세 중간값 <b>{won(x.s.jeonse.dep)}</b> ({x.s.jeonse.n}건)</p>}
        {x.s.wolse && <p>월세 중간값 <b>{won(x.s.wolse.dep)} / {fmt1(x.s.wolse.rent)}만</b> ({x.s.wolse.n}건)</p>}
        <p className="text-slate-600">{x.s.scope}{x.s.newOnly ? ' · 갱신 계약 제외' : ''} · {x.s.apts.join(', ')}</p>
      </div>
      <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600"><span className="asm rounded px-1">월 환산 = 월세 + 보증금 × {m.conv}% ÷ 12</span> 국토부 실거래가 {m.months} 계약 · {m.updated} 갱신. 주변 아파트는 대부분 더 크고 오래 살 수 있어 단순 비교는 참고만 하세요.</p>
    </div>
  );
}

// ---------- 확인일 ----------
// quiet: 오래되지 않았을 때만 조용한 글자 · warnOnly: 오래됐을 때만 빨간 배지
export function StaleNote({ c, quiet, warnOnly }) {
  const d = ago(c.checked);
  if (!c.checked) return null;
  if (d > STALE_DAYS) return quiet ? null : <span className="rounded-full bg-red-50 px-2 py-0.5 text-[13px] font-semibold text-red-600">확인 {d}일 지남 · 다시 확인</span>;
  // 오래되지 않았으면 배지 대신 조용한 글자로
  if (warnOnly) return null;
  return quiet ? <span> · 값 확인 {c.checked.slice(2).replace(/-/g, '.')}</span> : <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[13px] font-semibold text-slate-600">값 확인 {c.checked}</span>;
}

// 공고에 붙은 주택형·일정 요약 (LH 공급·상세정보 API)
export function NoticeFacts({ x }) {
  const units = (x.supply || []).filter(u => u.type || u.area);
  const d = x.detail;
  if (!units.length && !d?.sched?.length) return null;
  return <div className="mt-1.5 rounded-lg bg-white/70 p-2 text-[13px] text-slate-700 ring-1 ring-emerald-100">
    {d?.apply && <p>접수 <b>{d.apply[0]} ~ {d.apply[1]}</b>{d.win && <> · 발표 {d.win}</>}{d.contract && <> · 계약 {d.contract}</>}</p>}
    {units.length > 0 && <table className="mt-1 w-full"><tbody>{units.slice(0, 6).map((u, i) => <tr key={i} className="border-t border-emerald-50">
      <td className="py-0.5 pr-1">{u.name ? `${u.name} ` : ''}{u.type}</td><td className="text-right">{u.area ? `${u.area}㎡` : ''}</td><td className="text-right">{u.count ? `${u.count}세대` : ''}</td>
      <td className="text-right font-semibold">{u.dep != null ? `${won(u.dep)} / ${fmt1(u.rent)}만` : '공고문 참조'}</td></tr>)}</tbody></table>}
    {units.length > 6 && <p className="text-slate-500">외 {units.length - 6}개 주택형</p>}
  </div>;
}

// ---------- 홈: 새 후보 제안 ----------
export function CandidateList() {
  const { candidates: cd } = useLive();
  const { places } = useRoute();
  const main = places.find(p => p.main) || places[0];
  const list = (cd?.items || []).filter(x => !x.notice?.close || daysUntil(x.notice.close) >= -7);
  if (!list.length) return null;
  return (
    <Section title="새 후보 제안" right={<span className="text-[13px] text-slate-500">목록에 없는 단지 공고</span>}>
      <Card className="!p-0"><ul className="divide-y divide-slate-100">{list.slice(0, 8).map(x => {
        const min = x.lat != null && main ? estimateMin([x.lat, x.lng], [main.lat, main.lng]) : null;
        const q = encodeURIComponent(x.geoAddr || `${x.name} ${x.kind || ''}`);
        return <li key={x.key} className="px-4 py-3">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1"><div className="text-[14px] font-bold">{x.name} <span className="text-[13px] font-normal text-slate-600">{x.kind}</span></div>
              <a href={x.notice.url} target="_blank" rel="noopener" className="block truncate text-[13px] text-brand-600">{x.notice.title} <Ico n="external" /></a></div>
            <div className="shrink-0 text-right">{min != null ? <><div className="text-[12px] text-slate-600">{main.name}까지</div><div className="asm rounded px-1 text-[15px] font-bold">약 {min}분</div></> : <span className="text-[13px] text-slate-500">위치 모름</span>}</div>
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1.5 text-[13px]">
            {x.notice.close && <span className={cx('rounded-full px-2 py-0.5 font-semibold', daysUntil(x.notice.close) >= 0 ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-500')}>{daysUntil(x.notice.close) >= 0 ? `마감 D-${daysUntil(x.notice.close)}` : '마감'}</span>}
            <a href={`https://map.kakao.com/?q=${q}`} target="_blank" rel="noopener" className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-600">카카오맵</a>
            {x.lat != null && <span className="text-slate-500">좌표: {x.geoAddr || x.q}</span>}
          </div>
        </li>;
      })}</ul>
      <p className="border-t border-slate-100 px-4 py-2 text-[12px] leading-relaxed text-slate-500">공고 제목·상세정보에서 단지 이름을 뽑고 OpenStreetMap으로 위치를 찾았어요. 시간은 직선거리 기준 추정이에요. 괜찮은 곳이면 src/data.js에 단지로 추가하세요.</p></Card>
    </Section>
  );
}

// ---------- 일정: 캘린더 구독 ----------
// 두 가지 피드: 실제 공고 일정(data/calendar.ics) · 후보 단지 예상 일정(data/schedule.ics). 둘 다 매일 아침 Actions가 갱신
export function CalendarSubscribe() {
  const [msg, setMsg] = useState('');
  const dir = `${location.origin}${location.pathname.replace(/index\.html$/, '')}data/`;
  const feeds = [
    ['calendar.ics', '실제 공고 일정', '관련 공고의 공고일·접수·발표·계약·마감. 접수·마감 3일 전과 당일 아침 9시에 알림'],
    ['schedule.ics', '후보 단지 예상 일정', '목록의 단지들 청약·계약·입주 예정일. 청약 2주 전·3일 전·당일 알림(같은 날 여러 곳이면 한 번만). 공고가 나오면 실제 날짜로 바뀌어요'],
  ];
  const copy = u => navigator.clipboard?.writeText(u).then(() => { setMsg('주소를 복사했어요'); setTimeout(() => setMsg(''), 3000); }).catch(() => prompt('이 주소를 복사하세요', u));
  return (
    <Card className="mb-3">
      <div className="flex items-baseline justify-between"><h2 className="text-[15px] font-bold"><Ico n="cal" className="text-brand-600" /> 캘린더 구독</h2>{msg && <span className="text-[13px] font-semibold text-green-600">{msg}</span>}</div>
      <p className="mt-1 text-[14px] leading-relaxed text-slate-600">한 번 구독하면 휴대폰 캘린더에 자동으로 들어오고, 매일 아침 갱신돼요.</p>
      <div className="mt-2.5 space-y-2">
        {feeds.map(([f, t, d]) => { const u = dir + f; return (
          <div key={f} className="rounded-xl bg-slate-50 p-3">
            <div className="text-[14px] font-bold">{t}</div><div className="mt-0.5 text-[13px] leading-snug text-slate-600">{d}</div>
            <div className="mt-2 flex gap-1.5">
              <a href={u.replace(/^https?:/, 'webcal:')} className="flex-1 rounded-lg bg-brand-600 py-2 text-center text-[14px] font-bold text-white">구독</a>
              <button type="button" onClick={() => copy(u)} className="flex-1 rounded-lg bg-white py-2 text-[14px] font-bold ring-1 ring-slate-200">주소 복사</button>
            </div>
          </div>); })}
      </div>
      <details className="mt-2.5 rounded-xl bg-slate-50 px-3 py-2 text-[13px] leading-relaxed text-slate-600">
        <summary className="cursor-pointer font-semibold text-slate-700">휴대폰에 넣는 방법</summary>
        <ol className="mt-1.5 list-decimal space-y-1 pl-4">
          <li><b>아이폰</b>: "구독"을 누르고 확인 창에서 구독 → 추가. 알림이 안 오면 설정 → 캘린더 → 계정 → 구독한 캘린더에서 "알림 제거"가 꺼져 있는지 확인해요.</li>
          <li><b>안드로이드(구글 캘린더)</b>: 휴대폰에서는 바로 구독이 안 돼요. "주소 복사" 후 PC 브라우저에서 calendar.google.com → 다른 캘린더 + → URL로 추가에 붙여 넣으면 휴대폰 구글 캘린더에도 나타나요. 휴대폰 캘린더 앱의 설정에서 그 캘린더의 "동기화"를 켜 주세요. 구글 캘린더는 구독한 캘린더에 들어 있는 알림을 쓰지 않을 수 있어요. 그럴 땐 PC 구글 캘린더의 그 캘린더 설정에서 종일 일정 알림을 직접 정해 주세요.</li>
          <li><b>삼성 캘린더</b>: 구글 계정 캘린더를 함께 보면 위 방법으로 넣은 일정이 같이 보여요.</li>
        </ol>
        <p className="mt-1.5 text-[13px] text-slate-500">캘린더 앱이 새 일정을 가져오는 주기에 따라 몇 시간에서 하루쯤 늦게 들어올 수 있어요. 계정이나 가입은 필요 없어요.</p>
      </details>
    </Card>
  );
}

// 홈: 공고문 소득기준이 앱에 적힌 값과 달라 공고문 값으로 바꿨을 때
export function IncomeNote() {
  const { income } = useLive();
  if (!income?.diffs?.length) return null;
  return (
    <div role="status" className="mt-3 rounded-2xl bg-amber-50 px-4 py-3 text-[14px] leading-relaxed text-amber-900 ring-1 ring-amber-200">
      <b><Ico n="warning" /> 소득 기준을 최신 공고문 값으로 바꿨어요</b>
      <ul className="mt-1 text-[13px]">{income.diffs.map(d => <li key={d.n}>{d.n}인 100%: 앱 {fmt1(d.app)}만 → 공고문 {fmt1(d.notice)}만</li>)}</ul>
      <a href={income.url} target="_blank" rel="noopener" className="mt-1 inline-block text-[13px] font-semibold underline">{income.title.replace(/\s*\(.*?\)\s*$/, '')}</a>
    </div>);
}

// 상세: 이 단지에서 자동 갱신으로 바뀐 값
export function ChangeNote({ id }) {
  const { changes } = useLive();
  const ds = (changes || []).filter(d => d.id === id);
  if (!ds.length) return null;
  return (
    <div className="mt-2 rounded-xl bg-teal-50 px-3 py-2 text-[14px] text-teal-900 ring-1 ring-teal-100">
      <b>공고 자료로 바뀐 값</b>
      <ul className="mt-0.5 space-y-0.5">{ds.map(d => <li key={d.key}>{chgText(d)}{d.at && <span className="text-[12px] text-teal-700"> · {d.at.slice(5).replace('-', '.')} 확인</span>}</li>)}</ul>
    </div>);
}
