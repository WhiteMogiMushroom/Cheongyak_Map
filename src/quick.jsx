// 목록 빠른 필터: 기본값은 config.js(운용자), 사용자는 ⚙에서 기준값·보이기를 바꾼다 (localStorage 'cy_qf')
import { useState } from 'react';
import { ls } from './route.js';
import { qfConfig, qfPass } from './quickf.js';
export { qfConfig, qfPass };
import { cx, Sheet, Ico } from './ui.jsx';

export function useQuick() {
  const [user, setUser0] = useState(() => ls.get('qf', {}));
  const [active, setActive] = useState(() => new Set());
  const cfg = qfConfig(user);
  const setUser = u => { setUser0(u); ls.set('qf', u); };
  const toggle = id => setActive(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  return { cfg, active, toggle, clear: () => setActive(new Set()), setOne: (id, v) => setUser({ ...user, [id]: { ...user[id], ...v } }), reset: () => setUser({}) };
}

export function QuickChips({ q }) {
  const [edit, setEdit] = useState(false);
  const shown = q.cfg.filter(f => f.on || q.active.has(f.id));
  return (
    <>
      <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-0.5 lg:mx-0 lg:flex-wrap lg:px-0 [scrollbar-width:none]">
        {shown.map(f => <button key={f.id} onClick={() => q.toggle(f.id)} aria-pressed={q.active.has(f.id)} className={cx('hit shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[14px] font-semibold ring-1 transition', q.active.has(f.id) ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-600 ring-slate-200')}>{f.label(f.v)}</button>)}
        {q.active.size > 0 && <button onClick={q.clear} className="hit shrink-0 rounded-full px-2.5 py-1.5 text-[13px] font-semibold text-slate-500">초기화</button>}
        <button onClick={() => setEdit(true)} aria-label="빠른 필터 설정" className="hit shrink-0 rounded-full bg-white px-2.5 py-1.5 text-[14px] text-slate-500 ring-1 ring-slate-200"><Ico n="settings" /></button>
      </div>
      <Sheet open={edit} onClose={() => setEdit(false)} title="빠른 필터 설정">
        <p className="text-[14px] text-slate-600">기준값을 바꾸고, 목록 위에 보일 버튼을 고르세요. 이 기기에만 저장돼요.</p>
        <ul className="mt-3 divide-y divide-slate-100">
          {q.cfg.map(f => <li key={f.id} className="flex items-center gap-3 py-2.5">
            <input type="checkbox" checked={f.on} onChange={e => q.setOne(f.id, { on: e.target.checked })} className="size-5 shrink-0 accent-brand-600" aria-label={`${f.label(f.v)} 보이기`} />
            <div className="min-w-0 flex-1"><div className="text-[15px] font-semibold">{f.label(f.v)}</div><div className="text-[13px] text-slate-500">{f.hint}</div></div>
            {f.v != null && (f.id === 'movein'
              ? <input autoComplete="off" type="month" placeholder="YYYY-MM" value={f.v} onChange={e => e.target.value && q.setOne(f.id, { v: e.target.value })} className="w-36 rounded-xl bg-slate-50 px-2 py-1.5 text-[14px] ring-1 ring-slate-200" />
              : <span className="flex items-center gap-1"><input autoComplete="off" type="number" inputMode="decimal" step={f.step} value={f.v} onChange={e => { const v = parseFloat(e.target.value); if (!isNaN(v)) q.setOne(f.id, { v }); }} className="w-20 rounded-xl bg-slate-50 px-2 py-1.5 text-right text-[14px] font-bold ring-1 ring-slate-200" /><span className="w-6 text-[13px] text-slate-500">{f.unit}</span></span>)}
          </li>)}
        </ul>
        <button onClick={q.reset} className="mt-3 w-full rounded-xl bg-slate-100 py-2.5 text-[14px] font-bold text-slate-600">기본값으로 되돌리기</button>
      </Sheet>
    </>);
}
