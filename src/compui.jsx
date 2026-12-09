import { COMP_HIST as COMP, COMP_HIST_SEQ as COMP_SEQ } from './comphist.js';
import { shNoticeUrl } from './plans.js';
import { cx, Ico } from './ui.jsx';

// '2025-2' → '2025년 2차', '2024-1R' → '2024년 서울리츠'
export const roundLabel = k => { const [y, n] = k.split('-'); return n.endsWith('R') ? `${y}년 서울리츠` : `${y}년 ${n}차`; };
const ratio = v => v >= 100 ? Math.round(v) : Math.round(v * 10) / 10;

// 최근 신혼 경쟁률 (없으면 다른 계층 최근값) — 비교·카드에서 씀
export function latestComp(c) {
  const rows = COMP[c.id];
  if (!rows?.length) return null;
  const mine = rows.filter(r => r[2] === '신혼');
  const r = (mine.length ? mine : rows).at(-1);
  return { round: r[0], type: r[1], tier: r[2], hh: r[3], ratio: r[4], mine: mine.length > 0 };
}
export const compText = c => { const l = latestComp(c); return l ? `${ratio(l.ratio)} : 1${l.mine ? '' : ` (${l.tier})`}` : '자료 없음'; };

// 상세 · 요약: SH 회차별 최종 청약 경쟁률
export function CompCard({ c }) {
  const rows = COMP[c.id];
  if (!rows?.length) return (
    <div className="mt-3 rounded-2xl bg-slate-50 p-3.5 text-[14px] text-slate-600">
      <b className="text-slate-900">지난 경쟁률</b> · {c.sup === 'LH' ? 'LH 단지는 회차별 경쟁률 표가 공개되지 않아 아직 없어요.' : '이 단지·면적은 지난 공고 경쟁률 자료가 없어요 (처음 나오거나 이번 면적이 공급된 적 없음).'}
    </div>);
  const max = Math.max(...rows.map(r => r[4]), 1);
  const sorted = [...rows].sort((a, b) => (a[2] === '신혼' ? 0 : 1) - (b[2] === '신혼' ? 0 : 1));
  return (
    <div className="mt-3 rounded-2xl bg-slate-50 p-3.5">
      <div className="flex items-baseline justify-between"><b className="text-[14.5px] text-slate-900">지난 경쟁률</b><span className="text-[13px] text-slate-500">SH 최종 청약 경쟁률 · 단지 전체</span></div>
      <ul className="mt-2 space-y-1.5">
        {sorted.map(([round, type, tier, hh, v]) => (
          <li key={round + tier + type} className={cx('text-[14px]', tier !== '신혼' && 'opacity-60')}>
            <div className="flex items-baseline justify-between gap-2">
              <a href={shNoticeUrl(COMP_SEQ[round])} target="_blank" rel="noopener" className="text-slate-700 underline-offset-2 hover:underline">{roundLabel(round)} · {type}㎡ · {tier} {hh}세대 <Ico n="external" /></a>
              <b className={cx('shrink-0 tabular-nums', tier === '신혼' ? 'text-slate-900' : 'text-slate-500')}>{ratio(v)} : 1</b>
            </div>
            <div className="mt-0.5 h-1.5 rounded-full bg-slate-200"><div className={cx('h-full rounded-full', tier === '신혼' ? 'bg-brand-500' : 'bg-slate-400')} style={{ width: `${Math.max(2, v / max * 100)}%` }} /></div>
          </li>))}
      </ul>
      <p className="mt-2 text-[13px] leading-snug text-slate-500">모집 세대가 적으면 해마다 크게 바뀌어요. 흐린 줄은 다른 계층(청년·고령) 참고값. 우선·일반 공급을 합친 단지 전체 값이라 내 순위의 실제 당첨 가능성과는 달라요.</p>
    </div>);
}
