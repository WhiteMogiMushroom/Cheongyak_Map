// 단지 공유: 고른 단지(와 내 메모)를 링크로 보낸다. 받는 쪽 값은 덮어쓰지 않고, ★ 추가·비교만 고르게 한다.
import { useState } from 'react';
import { COMPLEXES } from './data.js';
import { encZ } from './share.js';
import { sendLink } from './backup.jsx';
import { QrSheet } from './qr.jsx';
import { Sheet, PanBadge, Ico, cx } from './ui.jsx';

export async function viewLink(ids, memo = {}, from = '') {
  const m = Object.fromEntries(ids.filter(id => memo[id]).map(id => [id, memo[id]]));
  return `${location.origin}${location.pathname}#view=${await encZ({ ids, m, from })}`;
}
export function ShareButton({ ids, memo, label = '공유', className, title }) {
  const [msg, setMsg] = useState('');
  const go = async () => sendLink(`청약맵 단지 ${ids.length}곳`, await viewLink(ids, memo), t => { setMsg(t); setTimeout(() => setMsg(''), 2500); });
  return <button type="button" onClick={go} aria-label={title || label} title={title} className={cx('inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[13.5px] font-semibold text-slate-700 ring-1 ring-slate-200', className)}><Ico n="share" />{msg || label || null}</button>;
}

// 옆에 있는 사람에게: QR을 띄워 그 사람 폰 카메라로 찍게 한다
export function QrButton({ ids, memo, className }) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" onClick={() => setOpen(true)} aria-label="QR 코드로 보내기" title="QR 코드로 보내기" className={cx('inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[13.5px] font-semibold text-slate-700 ring-1 ring-slate-200', className)}><Ico n="qr" /></button>
    <QrSheet open={open} onClose={() => setOpen(false)} make={() => viewLink(ids, memo)} title={`QR로 보내기 · ${ids.length}곳`} note="옆 사람 폰 카메라로 찍으면 이 단지들이 열려요. 받은 사람 값은 바뀌지 않아요." />
  </>;
}

// 받은 쪽: 단지 목록 + 메모 → ★에 추가 / 비교로 보기
export function SharedSheet({ shared, onClose, fav, addFav, compare, open }) {
  const list = (shared?.ids || []).map(id => COMPLEXES.find(c => c.id === id)).filter(Boolean);
  const added = list.every(c => fav.has(c.id));
  return (
    <Sheet open={!!shared} onClose={onClose} title={`공유받은 단지 ${list.length}곳`}>
      <p className="text-[13.5px] text-slate-600">내 값은 바뀌지 않아요. 마음에 들면 ★에 추가하세요.</p>
      <ul className="mt-2 space-y-1.5">{list.map(c => <li key={c.id} className="rounded-xl bg-slate-50 px-3 py-2.5">
        <button onClick={() => open(c.id)} className="flex w-full items-center gap-2 text-left"><PanBadge pan={c.pan} size="sm" /><b className="min-w-0 flex-1 truncate text-[14.5px]">{c.name}</b>{fav.has(c.id) && <Ico n="star" className="text-amber-400" />}</button>
        {shared.m?.[c.id] && <p className="mt-1 whitespace-pre-wrap text-[13px] text-slate-600">“{shared.m[c.id]}”</p>}
      </li>)}</ul>
      <div className="mt-3 grid grid-cols-2 gap-1.5">
        <button onClick={() => addFav(list.map(c => c.id))} disabled={added} className={cx('rounded-xl py-2.5 text-[14px] font-bold', added ? 'bg-green-50 text-green-700' : 'bg-amber-400 text-white')}>{added ? '★에 있어요' : '모두 ★에 추가'}</button>
        <button onClick={() => compare(list.slice(0, 3).map(c => c.id))} disabled={list.length < 2} className="rounded-xl bg-brand-600 py-2.5 text-[14px] font-bold text-white disabled:opacity-40">나란히 비교</button>
      </div>
    </Sheet>);
}
