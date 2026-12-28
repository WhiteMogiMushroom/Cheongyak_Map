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
  // 앱을 열 때 폰 알림: 켜 두면 아직 안 본 새 알림을 한 번씩 (최대 3개). 계정·서버 없이 기기 안에서만
  const [push, setPush] = useState(() => !!ls.get('ui', {}).push && typeof Notification !== 'undefined' && Notification.permission === 'granted');
  useEffect(() => {
    if (!push) return;
    const done = new Set(ls.get('pushed', [])), fresh = items.filter(x => !seen.has(x.key) && !done.has(x.key)).slice(0, 3);
    if (!fresh.length) return;
    ls.set('pushed', [...done, ...fresh.map(x => x.key)].slice(-200));
    navigator.serviceWorker?.ready.then(r => fresh.forEach(x => r.showNotification(x.title, { body: x.sub || '', tag: x.key, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png' }).catch(() => {}))).catch(() => {});
  }, [push, items.map(x => x.key).join('|')]);
  const askPush = async () => {
    if (typeof Notification === 'undefined') return alert('이 브라우저는 알림을 지원하지 않아요. 아이폰은 홈 화면에 추가한 앱에서만 돼요 (iOS 16.4 이상).');
    const r = push ? 'off' : await Notification.requestPermission();
    const on = r === 'granted'; setPush(on); ls.set('ui', { ...ls.get('ui', {}), push: on });
    if (r === 'denied') alert('알림이 막혀 있어요. 기기 설정에서 이 앱의 알림을 허용해 주세요.');
  };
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
      {unread > 0 && <span aria-hidden="true" className="absolute right-1 top-1 grid min-w-[18px] place-items-center rounded-full bg-red-500 px-1 text-[12px] font-bold leading-[18px] text-white">{unread > 9 ? '9+' : unread}</span>}
    </button>
    <Sheet open={on} onClose={close} title="알림">
      {items.length ? <ul className="divide-y divide-slate-100">{items.map(x =>
        <li key={x.key}><button type="button" onClick={() => act(x)} className="flex w-full items-start gap-3 py-3 text-left">
          <span className={cx('grid size-9 shrink-0 place-items-center rounded-xl', TONE[x.kind])}><Ico n={x.icon} className="size-5" /></span>
          <span className="min-w-0 flex-1"><b className="block text-[15px] leading-snug">{x.title}{!seen.has(x.key) && <span className="ml-1 rounded bg-red-500 px-1 align-[2px] text-[10px] font-bold text-white">N</span>}</b>
            <span className="block text-[13px] text-slate-500">{x.sub}</span></span>
          <Ico n={x.url && x.kind !== 'wait' ? 'external' : x.kind === 'pay' ? 'check' : 'chev'} className="mt-1 text-slate-300" />
        </button></li>)}</ul>
        : <EmptyState icon="bell" title="새 알림이 없어요">관심 단지 공고, 관심 단지 값 변경, 정정공고, 마감 3일 전, 예비번호 게시, 이번 달 납입 체크, 백업 알림이 여기 모여요.</EmptyState>}
      <button type="button" onClick={askPush} aria-pressed={push} className={cx('mt-3 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl text-[14px] font-bold ring-1', push ? 'bg-brand-50 text-brand-700 ring-brand-200' : 'bg-white text-slate-700 ring-slate-200')}><Icon.bell className="size-5" />{push ? '폰 알림 켜짐 (누르면 끄기)' : '앱을 열 때 폰 알림 받기'}</button>
      <p className="mt-2 text-[12px] text-slate-500">앱을 열 때 확인해요(자료 갱신은 매일 아침). 폰 알림을 켜면 새 알림을 폰 알림으로도 띄워요. 앱을 열지 않아도 오는 알림은 구독 캘린더를 쓰세요. 아이폰은 홈 화면에 추가한 앱에서만 돼요.</p>
    </Sheet>
  </>;
}
