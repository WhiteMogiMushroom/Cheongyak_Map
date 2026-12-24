// 알림 모아보기: 예비번호·마감 임박·새 공고·공고 확정·이번 달 납입을 종 버튼 하나에
//   본 알림: localStorage 'cy_alertseen' = [key, ...] (안 본 것만 숫자로)
import { useEffect, useRef, useState } from 'react';
import { COMPLEXES } from './data.js';
import { ls } from './route.js';
import { today } from './calc.js';
import { collectAlerts, targetsOf, noticeTasks, backupDue } from './todof.js';
import { waitNews } from './waitflow.js';
import { useMe, usePayLog } from './me.jsx';
import { useLive } from './live.jsx';
import { Sheet, cx, Ico, Icon, EmptyState } from './ui.jsx';

const NAMES = Object.fromEntries(COMPLEXES.map(c => [c.id, c.name]));
const TONE = { due: 'bg-red-50 text-red-600', fix: 'bg-amber-50 text-amber-700', wait: 'bg-violet-50 text-violet-600', task: 'bg-emerald-50 text-emerald-700', new: 'bg-brand-50 text-brand-600', chg: 'bg-teal-50 text-teal-700', pay: 'bg-sky-50 text-sky-700', backup: 'bg-slate-100 text-slate-600' };

export function useAlerts(R, fav) {
  const { extra } = useMe();
  const { notices, changes } = useLive();
  const pay = usePayLog();
  const now = today();
  const items = collectAlerts({
    news: waitNews(extra, ls.get('waitseen', {})), notices: notices?.items || [], tasks: noticeTasks(targetsOf(R, fav).list, now),
    payDue: pay.log.includes(pay.now) ? null : pay.now, now, names: NAMES, changes, watch: fav,
    backup: backupDue(now, ls.get('backupat', ''), ['fav', 'plan', 'log', 'visit', 'savelog', 'profile'].some(k => { const v = ls.get(k, null); return v && (Array.isArray(v) ? v.length : Object.keys(v).length); })),
  });
  return { items, pay };
}

export function AlertsButton({ R, fav, open, go, className }) {
  const { items, pay } = useAlerts(R, fav);
  const [on, setOn] = useState(false);
  const [seen, setSeen] = useState(() => new Set(ls.get('alertseen', [])));
  const unread = items.filter(x => !seen.has(x.key)).length;
  const show = () => { setOn(true); };
  const btn = useRef(null);
  // 바로가기로 열면: 화면에 보이는 종 버튼 하나만 (모바일 위쪽 / PC 왼쪽)
  useEffect(() => { const f = () => btn.current?.offsetParent && setOn(true); addEventListener('cy-alerts', f); return () => removeEventListener('cy-alerts', f); }, []);
  const close = () => { setOn(false); const s = new Set([...seen, ...items.map(x => x.key)]); setSeen(s); ls.set('alertseen', [...s].slice(-200)); };
  const act = x => {
    if (x.kind === 'pay') { pay.toggle(pay.now); return; }
    if (x.kind === 'backup') { close(); go?.('money'); setTimeout(() => document.getElementById('backup')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 250); return; }
    if (x.url && x.kind !== 'wait') { window.open(x.url, '_blank', 'noopener'); return; }
    if (x.id) { close(); open(x.id); }
  };
  return <>
    <button ref={btn} type="button" onClick={show} className={cx('relative grid size-11 place-items-center rounded-full text-slate-600 hover:bg-slate-100', className)}>
      <Icon.bell className="size-6" /><span className="sr-only">{unread ? `알림, 새 알림 ${unread}개` : '알림'}</span>
      {unread > 0 && <span aria-hidden="true" className="absolute right-1 top-1 grid min-w-[18px] place-items-center rounded-full bg-red-500 px-1 text-[11px] font-bold leading-[18px] text-white">{unread > 9 ? '9+' : unread}</span>}
    </button>
    <Sheet open={on} onClose={close} title="알림">
      {items.length ? <ul className="divide-y divide-slate-100">{items.map(x =>
        <li key={x.key}><button type="button" onClick={() => act(x)} className="flex w-full items-start gap-3 py-3 text-left">
          <span className={cx('grid size-9 shrink-0 place-items-center rounded-xl', TONE[x.kind])}><Ico n={x.icon} className="size-5" /></span>
          <span className="min-w-0 flex-1"><b className="block text-[14.5px] leading-snug">{x.title}{!seen.has(x.key) && <span className="ml-1 rounded bg-red-500 px-1 align-[2px] text-[10px] font-bold text-white">N</span>}</b>
            <span className="block text-[12.5px] text-slate-500">{x.sub}</span></span>
          <Ico n={x.url && x.kind !== 'wait' ? 'external' : x.kind === 'pay' ? 'check' : 'chev'} className="mt-1 text-slate-300" />
        </button></li>)}</ul>
        : <EmptyState icon="bell" title="새 알림이 없어요">관심 단지 공고, 관심 단지 값 변경, 정정공고, 마감 3일 전, 예비번호 게시, 이번 달 납입 체크, 백업 알림이 여기 모여요.</EmptyState>}
      <p className="mt-2 text-[12px] text-slate-500">앱을 열 때 확인해요(자동 확인은 매일 아침). 푸시 알림은 보내지 않아요.</p>
    </Sheet>
  </>;
}
