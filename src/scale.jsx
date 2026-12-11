// 글자 크기: 화면 전체 배율 (localStorage 'cy_ui'.scale). 지도는 배율을 되돌려 터치 위치가 어긋나지 않게
import { useState } from 'react';
import { ls } from './route.js';
import { TEXT_SCALES } from './config.js';
import { cx } from './ui.jsx';

export function applyScale(k = ls.get('ui', {}).scale || 1) {
  document.documentElement.style.setProperty('--app-zoom', String(k));
  document.documentElement.classList.toggle('zoomed', k !== 1);
}
export function TextScale() {
  const [k, set] = useState(() => ls.get('ui', {}).scale || 1);
  const pick = v => { set(v); ls.set('ui', { ...ls.get('ui', {}), scale: v }); applyScale(v); };
  return <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap"><span className="text-[13px] text-slate-600">글자</span>
    <div className="flex rounded-full bg-white p-0.5 ring-1 ring-slate-200">{TEXT_SCALES.map(([v, t]) =>
      <button key={v} type="button" onClick={() => pick(v)} aria-pressed={k === v} className={cx('rounded-full px-2.5 py-1 text-[12.5px] font-semibold', k === v ? 'bg-brand-600 text-white' : 'text-slate-600')}>{t}</button>)}</div></div>;
}
