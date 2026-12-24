// 화면 안내 3장: 처음 설정을 마친 뒤 한 번 (localStorage 'cy_tour'). 자금 탭 "화면 안내 다시"로 다시 볼 수 있음
import { useEffect, useState } from 'react';
import { ls } from './route.js';
import { Sheet, Icon, cx } from './ui.jsx';

const STEPS = [
  { icon: 'home', tab: 'home', title: '홈: 다음 청약과 할 일', text: '맨 위 상자에 다음 청약까지 남은 날과 가능·패스·관심 수가 보여요. 아래 "다음 할 일"에 서류 준비, 이번 달 납입 체크, 공고 확정 일정이 모여요. 오른쪽 위 종을 누르면 알림을 모아 봐요.' },
  { icon: 'list', tab: 'list', title: '목록: 찾고 고르고 비교', text: '이름·동네·역으로 검색하고 빠른 필터로 줄여요. 카드의 별을 누르면 관심 단지, 체크하면 최대 3곳 나란히 비교. 카드를 길게 누르면 관심·비교·보내기 메뉴가 떠요.' },
  { icon: 'flag', tab: null, title: '상세: 숫자와 판정 한눈에', text: '카드를 누르면 상세가 열려요. 위쪽 "핵심만 보기"를 켜면 월 주거비·경쟁률·출퇴근과 판정만 보여요. 노란 칸은 공고로 확인 안 된 추정값이에요.' },
];

export function Tour({ go }) {
  const [on, setOn] = useState(false);
  const [i, setI] = useState(0);
  useEffect(() => {
    const f = () => { setI(0); setOn(true); };
    addEventListener('cy-tour', f);
    if (ls.get('onboarded', false) && !ls.get('tour', false)) f();
    return () => removeEventListener('cy-tour', f);
  }, []);
  if (!on) return null;
  const done = () => { ls.set('tour', true); setOn(false); go?.('home'); };
  const s = STEPS[i], I = Icon[s.icon];
  const next = () => { if (i === STEPS.length - 1) return done(); const n = STEPS[i + 1]; if (n.tab) go?.(n.tab); setI(i + 1); };
  return (
    <Sheet open onClose={done} title={`화면 안내 ${i + 1}/${STEPS.length}`}>
      <div className="flex flex-col items-center text-center">
        <div className="relative my-2 grid size-24 place-items-center" aria-hidden="true">
          <span className="absolute inset-0 rounded-[28px] bg-brand-50" />
          <span className="absolute inset-3 rounded-2xl bg-white ring-1 ring-brand-100" />
          <span className="absolute -right-1 top-1 size-4 rounded-full bg-amber-300" />
          <I className="relative size-10 text-brand-600" />
        </div>
        <b className="text-[17px]">{s.title}</b>
        <p className="mt-1.5 text-[14.5px] leading-relaxed text-slate-600">{s.text}</p>
        <div className="mt-3 flex gap-1.5" aria-hidden="true">{STEPS.map((_, k) => <span key={k} className={cx('h-1.5 rounded-full transition-[width,background-color] duration-200', k === i ? 'w-5 bg-brand-600' : 'w-1.5 bg-slate-300')} />)}</div>
      </div>
      <div className="mt-4 grid grid-cols-[auto_1fr] gap-2">
        <button type="button" onClick={done} className="min-h-[44px] rounded-xl px-4 text-[14px] font-semibold text-slate-500">건너뛰기</button>
        <button type="button" onClick={next} className="min-h-[44px] rounded-xl bg-brand-600 text-[15px] font-bold text-white">{i === STEPS.length - 1 ? '시작하기' : '다음'}</button>
      </div>
    </Sheet>);
}
