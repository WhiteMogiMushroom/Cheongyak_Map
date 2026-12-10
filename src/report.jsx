// 틀린 정보 알리기: 단지·항목을 미리 채운 GitHub 이슈 작성 화면을 연다
import { useState } from 'react';
import { REPORT_REPO } from './config.js';
import { REPORT_FIELDS, reportUrl } from './flow.js';
import { Sheet, cx, Ico } from './ui.jsx';

export function ReportButton({ c }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState([]);
  const [t, setT] = useState('');
  const ver = (document.querySelector('script[src*="app.js"]')?.getAttribute('src') || '').split('v=')[1] || '';
  const go = () => { window.open(reportUrl(REPORT_REPO, c, f, t, ver), '_blank', 'noopener'); setOpen(false); setF([]); setT(''); };
  return <>
    <button type="button" onClick={() => setOpen(true)} className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-slate-500 hover:text-brand-600"><Ico n="warning" />틀린 정보 알리기</button>
    <Sheet open={open} onClose={() => setOpen(false)} title={`틀린 정보 알리기 · ${c.name}`}>
      <p className="text-[13.5px] text-slate-600">어떤 값이 다른가요?</p>
      <div className="mt-2 flex flex-wrap gap-1.5">{REPORT_FIELDS.map(x => { const on = f.includes(x); return (
        <button key={x} type="button" onClick={() => setF(on ? f.filter(y => y !== x) : [...f, x])} className={cx('rounded-full px-3 py-1.5 text-[13.5px] font-semibold ring-1', on ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-600 ring-slate-200')}>{x}</button>); })}</div>
      <textarea value={t} onChange={e => setT(e.target.value)} rows={4} placeholder="맞는 값과 근거(공고문 쪽수, 링크 등)" className="mt-3 w-full rounded-xl bg-slate-50 px-3 py-2.5 text-[14px] ring-1 ring-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500" />
      <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-[12.5px] leading-relaxed text-amber-900">GitHub 공개 게시판에 올라가요. 이름·연락처·소득 같은 개인정보는 쓰지 마세요. GitHub 계정이 있어야 올릴 수 있어요.</p>
      <button type="button" disabled={!f.length && !t.trim()} onClick={go} className="mt-3 w-full rounded-xl bg-brand-600 py-3 text-[14.5px] font-bold text-white disabled:opacity-40">GitHub에서 마저 쓰기</button>
    </Sheet>
  </>;
}
