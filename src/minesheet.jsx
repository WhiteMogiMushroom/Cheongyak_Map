import { useEffect, useState } from 'react';
import { Sheet, cx } from './ui.jsx';
import { ls, geocode } from './route.js';
import { MINE_TYPES, mineMissing, newMineId } from './mine.js';

// 직접 추가한 단지 목록 저장 → main.jsx 가 'cy-mine' 을 듣고 다시 계산
export const saveMine = list => { ls.set('mine', list); dispatchEvent(new CustomEvent('cy-mine', { detail: list })); };
export const openMine = (id = null) => dispatchEvent(new CustomEvent('cy-mine-edit', { detail: id }));

const EMPTY = { name: '', type: MINE_TYPES[0], size: '', dep: '', rent: '', mgmt: '', apply: '', contract: '', movein: '', area: '', addr: '', st: '', walk: '', lat: '', lng: '', memo: '' };
const inp = 'w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-[15px]';

function F({ k, label, unit, f, set, type = 'text', hint }) {
  return <label className="block">
    <span className="text-[13px] font-semibold text-slate-700">{label}{hint && <span className="font-normal text-slate-500"> · {hint}</span>}</span>
    <span className="mt-1 flex items-center gap-1.5">
      <input autoComplete="off" type={type} placeholder={type === 'date' ? 'YYYY-MM-DD' : undefined} inputMode={unit ? 'decimal' : undefined} value={f[k]} onChange={e => set({ ...f, [k]: unit ? e.target.value.replace(/[^0-9.]/g, '') : e.target.value })} className={inp} />
      {unit && <span className="shrink-0 whitespace-nowrap text-[13px] text-slate-600">{unit}</span>}
    </span>
  </label>;
}

export function MineSheet() {
  const [id, setId] = useState(undefined);   // undefined 닫힘 · null 새로 · 'u_…' 수정
  const [f, set] = useState(EMPTY), [hits, setHits] = useState(null), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  useEffect(() => {
    const h = e => { const x = e.detail; const m = x && ls.get('mine', []).find(y => y.id === x); setId(m ? x : null); set(m ? { ...EMPTY, ...m } : EMPTY); setHits(null); setErr(''); };
    addEventListener('cy-mine-edit', h); return () => removeEventListener('cy-mine-edit', h);
  }, []);
  if (id === undefined) return null;
  const close = () => setId(undefined);
  const miss = mineMissing(f);
  const save = () => {
    if (miss.length) return;
    const list = ls.get('mine', []), nid = id || newMineId(), row = { ...f, id: nid };
    saveMine(id ? list.map(x => x.id === id ? row : x) : [...list, row]);
    close();
    if (!id) setTimeout(() => dispatchEvent(new CustomEvent('cy-open', { detail: nid })), 50);
  };
  const del = () => { if (!confirm(`'${f.name}'을(를) 지울까요?`)) return; saveMine(ls.get('mine', []).filter(x => x.id !== id)); close(); };
  const find = async () => {
    const q = (f.addr || f.name).trim(); if (!q) return;
    setBusy(true); setErr('');
    try { const r = await geocode(q); setHits(r); if (!r.length) setErr('찾은 곳이 없어요. 도로명 주소로 다시 찾아보세요.'); }
    catch { setErr('위치 검색이 안 돼요. 인터넷 연결을 확인하세요.'); }
    setBusy(false);
  };
  return (
    <Sheet open onClose={close} title={id ? '직접 추가한 단지 고치기' : '단지 직접 추가'}>
      <p className="text-[13px] leading-relaxed text-slate-600">앱에 없는 단지를 넣으면 같은 방식으로 월 주거비·필요 현금·자격·순위를 계산해요. 이 기기와 백업 파일에만 저장돼요.</p>
      <div className="mt-3 space-y-3">
        <F k="name" label="단지 이름" f={f} set={set} />
        <label className="block"><span className="text-[13px] font-semibold text-slate-700">유형 <span className="font-normal text-slate-500">· 자격 기준을 고르는 데 써요</span></span>
          <select value={f.type} onChange={e => set({ ...f, type: e.target.value })} className={cx(inp, 'mt-1')}>{MINE_TYPES.map(t => <option key={t}>{t}</option>)}</select></label>
        <div className="grid grid-cols-2 gap-2">
          <F k="size" label="전용면적" unit="㎡" f={f} set={set} />
          <F k="dep" label="보증금" unit="만" f={f} set={set} />
          <F k="rent" label="월세" unit="만" f={f} set={set} />
          <F k="mgmt" label="관리비" unit="만" f={f} set={set} hint="모르면 비움" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <F k="apply" label="접수일" type="date" f={f} set={set} hint="대략도 OK" />
          <F k="contract" label="계약일" type="date" f={f} set={set} hint="비우면 +5개월" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <F k="st" label="가까운 역" f={f} set={set} />
          <F k="walk" label="역까지 도보" unit="분" f={f} set={set} />
        </div>
        <F k="area" label="지역" f={f} set={set} hint="예: 서울 은평" />
        <div>
          <F k="addr" label="주소" f={f} set={set} hint="출퇴근 시간 추정에 써요" />
          <button type="button" onClick={find} disabled={busy} className="mt-1.5 min-h-[40px] rounded-lg bg-slate-100 px-3 text-[14px] font-semibold text-slate-700">{busy ? '찾는 중…' : f.lat ? `위치 저장됨 · 다시 찾기` : '주소로 위치 찾기'}</button>
          {err && <p className="mt-1 text-[13px] text-red-600">{err}</p>}
          {hits?.length > 0 && <ul className="mt-1.5 space-y-1">{hits.map((h, i) => <li key={i}><button type="button" onClick={() => { set({ ...f, lat: h.lat, lng: h.lng, addr: f.addr || h.addr }); setHits(null); }} className="w-full rounded-lg bg-slate-50 px-3 py-2 text-left text-[14px] hover:bg-brand-50"><b>{h.name}</b><span className="block text-[13px] text-slate-500">{h.addr}</span></button></li>)}</ul>}
        </div>
        <label className="block"><span className="text-[13px] font-semibold text-slate-700">메모</span>
          <textarea value={f.memo} onChange={e => set({ ...f, memo: e.target.value })} rows={2} className={cx(inp, 'mt-1')} /></label>
      </div>
      {miss.length > 0 && <p className="mt-3 text-[13px] text-amber-800">필요한 칸: {miss.join(' · ')}</p>}
      <div className="mt-3 flex gap-2">
        {id && <button type="button" onClick={del} className="min-h-[48px] rounded-xl bg-red-50 px-4 text-[15px] font-semibold text-red-700">지우기</button>}
        <button type="button" onClick={save} disabled={miss.length > 0} className="min-h-[48px] flex-1 rounded-xl bg-brand-600 text-[15px] font-bold text-white disabled:bg-slate-300 disabled:text-slate-600">{id ? '저장' : '추가하고 보기'}</button>
      </div>
      <p className="mt-2 text-[13px] text-slate-500">관리비를 비우면 0으로 계산하고 '추정'으로 표시해요.</p>
    </Sheet>);
}
