// 자동 수집 데이터 (GitHub Actions가 매일 data/*.json 갱신). 없으면 해당 화면을 숨긴다.
import { createContext, useContext, useEffect, useState } from 'react';
import { COMPLEXES } from './data.js';
import { won, fmt1, daysUntil } from './calc.js';
import { Card, Section, cx } from './ui.jsx';

export const LiveCtx = createContext({ notices: null, market: null });
export const useLive = () => useContext(LiveCtx);
export function useLiveState() {
  const [d, setD] = useState({ notices: null, market: null });
  useEffect(() => {
    for (const k of ['notices', 'market'])
      fetch(`data/${k}.json`, { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null)
        .then(v => v && setD(s => ({ ...s, [k]: v })));
  }, []);
  return d;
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

const SrcBadge = ({ src }) => <span className={cx('shrink-0 rounded px-1.5 py-0.5 text-[10.5px] font-bold', src === 'LH' ? 'bg-sky-100 text-sky-700' : 'bg-emerald-100 text-emerald-700')}>{src}</span>;

// ---------- 홈: 새 공고 ----------
export function NewNotices({ open }) {
  const { notices: n } = useLive();
  if (!n) return null;
  const list = (n.items || []).filter(x => (x.rel || x.match?.length) && ago(x.date || x.seen) <= 45).slice(0, 6);
  const src = n.sources || {};
  const status = ['LH', 'SH'].map(k => `${k} ${src[k]?.ok ? '✓' : src[k] ? '✕' : '-'}`).join(' · ');
  return (
    <Section title="새 공고" right={<span className="text-[11.5px] text-slate-400">자동 확인 {n.updated || '-'} · {status}</span>}>
      <Card className="!p-0">
        {list.length ? <ul className="divide-y divide-slate-100">{list.map(x => {
          const cs = (x.match || []).map(m => COMPLEXES.find(c => c.id === m.id)).filter(Boolean);
          const fresh = ago(x.seen) <= 7;
          return <li key={x.id} className="px-4 py-3">
            <a href={x.url} target="_blank" rel="noopener" className="flex items-start gap-2">
              <SrcBadge src={x.src} />
              <span className="min-w-0 flex-1 text-[13.5px] font-semibold leading-snug">{x.title}{fresh && <span className="ml-1 rounded bg-red-500 px-1 text-[10px] font-bold text-white">N</span>}</span>
              <span className="shrink-0 text-[11.5px] text-slate-400">{x.date?.slice(5).replace('-', '.')}</span>
            </a>
            {(x.close || cs.length > 0) && <div className="mt-1.5 flex flex-wrap items-center gap-1 pl-8 text-[11.5px]">
              {x.close && <span className={cx('rounded-full px-2 py-0.5 font-semibold', daysUntil(x.close) >= 0 ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-400')}>{daysUntil(x.close) >= 0 ? `마감 D-${daysUntil(x.close)}` : '마감'}</span>}
              {cs.slice(0, 4).map(c => <button key={c.id} onClick={() => open(c.id)} className="rounded-full bg-brand-50 px-2 py-0.5 font-semibold text-brand-700">{c.name}</button>)}
              {cs.length > 4 && <span className="text-slate-400">외 {cs.length - 4}곳</span>}
            </div>}
          </li>;
        })}</ul> : <p className="px-4 py-3 text-[13px] text-slate-500">{n.updated ? '최근 45일 동안 관련 공고가 없어요.' : '자동 확인이 아직 한 번도 돌지 않았어요. 저장소의 update-data 작업이 처음 실행되면 채워져요.'}</p>}
        <p className="border-t border-slate-100 px-4 py-2 text-[11px] leading-relaxed text-slate-400">LH 공고 API와 SH 공고 게시판을 매일 아침 확인해요. 단지 연결은 제목 기준이라, 정기 공고에 그 단지가 들어 있는지는 공고문에서 확인하세요.</p>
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
      <b className="text-[14px] text-emerald-900">📢 실제 공고가 올라왔어요</b>
      <ul className="mt-1.5 space-y-1.5">{list.slice(0, 4).map(x => {
        const how = x.match.find(m => m.id === c.id)?.how;
        return <li key={x.id}><a href={x.url} target="_blank" rel="noopener" className="block text-[13px] leading-snug text-emerald-900 underline-offset-2 hover:underline">
          <SrcBadge src={x.src} /> {x.title} <span className="text-emerald-700/70">· {x.date}{x.close ? ` ~ ${x.close}` : ''}</span> ↗</a>
          {how === 'program' && <span className="mt-0.5 block text-[11.5px] text-emerald-800/70">같은 유형 정기 공고예요. 이 단지가 포함됐는지 공고문에서 확인하세요.</span>}</li>;
      })}</ul>
      <p className="mt-1.5 text-[11.5px] text-emerald-800/70">공고가 나오면 아래 추정 일정·가격 대신 공고문 값을 믿으세요.</p>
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
      <div className="flex items-baseline justify-between"><b className="text-[14px]">주변 전월세 시세와 비교</b><span className={cx('text-[15px] font-extrabold', cheaper ? 'text-green-600' : 'text-red-500')}>{cheaper ? `${pct}% 저렴` : `${pct}% 비쌈`}</span></div>
      <div className="mt-2 grid grid-cols-2 gap-1.5 text-center">
        <div className="rounded-xl bg-white py-2 ring-1 ring-slate-200"><div className="text-[11px] text-slate-500">이 단지 (월 환산)</div><div className={cx('text-[16px] font-extrabold', c.assumed?.price && 'asm mx-auto w-fit rounded px-1')}>{fmt1(x.own)}만</div></div>
        <div className="rounded-xl bg-white py-2 ring-1 ring-slate-200"><div className="text-[11px] text-slate-500">주변 중간값 ({x.s.n}건)</div><div className="text-[16px] font-extrabold">{fmt1(x.s.monthly)}만</div></div>
      </div>
      <div className="mt-2 space-y-0.5 text-[12px] text-slate-600">
        {x.s.jeonse && <p>전세 중간값 <b>{won(x.s.jeonse.dep)}</b> ({x.s.jeonse.n}건)</p>}
        {x.s.wolse && <p>월세 중간값 <b>{won(x.s.wolse.dep)} / {fmt1(x.s.wolse.rent)}만</b> ({x.s.wolse.n}건)</p>}
        <p className="text-slate-500">{x.s.scope}{x.s.newOnly ? ' · 갱신 계약 제외' : ''} · {x.s.apts.join(', ')}</p>
      </div>
      <p className="mt-1.5 text-[11.5px] leading-relaxed text-slate-500"><span className="asm rounded px-1">월 환산 = 월세 + 보증금 × {m.conv}% ÷ 12</span> 국토부 실거래가 {m.months} 계약 · {m.updated} 갱신. 주변 아파트는 대부분 더 크고 오래 살 수 있어 단순 비교는 참고만 하세요.</p>
    </div>
  );
}

// ---------- 확인일 ----------
export function StaleNote({ c }) {
  const d = ago(c.checked);
  if (!c.checked) return null;
  return d > STALE_DAYS
    ? <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11.5px] font-semibold text-red-600">확인 {d}일 지남 · 다시 확인</span>
    : <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11.5px] font-semibold text-slate-500">값 확인 {c.checked}</span>;
}
