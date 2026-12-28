// 임장 노트: 단지에 직접 가 보고 남기는 점수·메모·사진
//   점수·메모: localStorage 'cy_visit' (백업·배우자 공유에 포함)
//   사진: 이 기기 IndexedDB (용량이 커서 백업·공유에는 안 들어감)
import { useEffect, useState } from 'react';
import { ls } from './route.js';
import { VISIT_ITEMS, visitPair } from './flow.js';
import { encZ, visitPayload } from './share.js';
import { sendLink } from './backup.jsx';
import { cx, Ico } from './ui.jsx';

export const useVisits = () => {
  const [v, set0] = useState(() => ls.get('visit', {}));
  useEffect(() => { const f = () => set0(ls.get('visit', {})); addEventListener('cy-visit', f); return () => removeEventListener('cy-visit', f); }, []);
  return [v, (id, x) => { const n = { ...ls.get('visit', {}), [id]: { ...(ls.get('visit', {})[id] || {}), ...x } }; ls.set('visit', n); set0(n); dispatchEvent(new Event('cy-visit')); }];
};

// ---------- 사진 (IndexedDB) ----------
const db = () => new Promise((res, rej) => { const r = indexedDB.open('cheongyak_map', 1); r.onupgradeneeded = () => r.result.createObjectStore('photos'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const tx = async (mode, f) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('photos', mode); const out = f(t.objectStore('photos')); t.oncomplete = () => res(out?.result ?? out); t.onerror = () => rej(t.error); }); };
async function listPhotos(cid) {
  const d = await db();
  return new Promise(res => { const out = []; const r = d.transaction('photos').objectStore('photos').openCursor(IDBKeyRange.bound(cid + ':', cid + ':￿'));
    r.onsuccess = () => { const c = r.result; if (c) { out.push([c.key, toBlob(c.value)]); c.continue(); } else res(out); }; r.onerror = () => res([]); });
}
// 사파리 개인정보 보호 창은 IndexedDB 에 Blob 을 못 넣어서 { type, buf } 로 저장한다. 전에 Blob 으로 저장한 사진도 그대로 읽는다
const toBlob = v => v instanceof Blob ? v : new Blob([v.buf], { type: v.type });
// 긴 변 1280px JPEG로 줄여서 저장
async function shrink(file) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1280 / Math.max(img.width, img.height));
  const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  return new Promise(r => cv.toBlob(r, 'image/jpeg', 0.8));
}

function Stars({ value, onChange, label }) {
  return <div className="flex items-center justify-between py-1"><span className="text-[14px] text-slate-700">{label}</span>
    <span className="flex">{[1, 2, 3, 4, 5].map(n => <button key={n} type="button" onClick={() => onChange(value === n ? 0 : n)} aria-label={`${label} ${n}점`} className={cx('grid size-11 place-items-center', n <= value ? 'text-amber-400' : 'text-slate-200')}><Ico n="star" className="size-6" /></button>)}</span></div>;
}

export function VisitCard({ c }) {
  const [all, setV] = useVisits();
  const v = all[c.id] || {};
  const [who, setWho] = useState('s');
  const p = visitPair(v), sc = v[who] || {};
  return (
    <div>
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-1.5 whitespace-nowrap text-[14px] text-slate-600">가 본 날 <input autoComplete="off" type="date" placeholder="YYYY-MM-DD" value={v.date || ''} onChange={e => setV(c.id, { date: e.target.value })} className="rounded-lg bg-white px-2 py-1.5 text-[14px] ring-1 ring-slate-200" /></label>
        {p.avg != null && <span className="ml-auto rounded-full bg-amber-50 px-2.5 py-1 text-[14px] font-bold text-amber-700">{p.me != null && p.sp != null ? '둘 평균' : '평균'} {p.avg}점</span>}
      </div>
      <div role="tablist" aria-label="누가 매기나요" className="mt-2 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
        {[['s', '나', p.me], ['s2', '배우자', p.sp]].map(([k, t, a]) =>
          <button key={k} type="button" role="tab" aria-selected={who === k} onClick={() => setWho(k)} className={cx('min-h-[44px] rounded-lg text-[14px] font-semibold', who === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500')}>{t}{a != null ? ` · ${a}점` : ''}</button>)}
      </div>
      <div className="mt-2 divide-y divide-slate-100 rounded-xl bg-white px-3 ring-1 ring-slate-200">{VISIT_ITEMS.map(([k, t]) =>
        <Stars key={k} label={t} value={sc[k] || 0} onChange={n => setV(c.id, { [who]: { ...sc, [k]: n } })} />)}</div>
      {who === 's2' && v.note2 && <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-[14px] text-slate-700"><b className="text-slate-500">배우자 메모</b> {v.note2}</p>}
      <textarea value={v.note || ''} onChange={e => setV(c.id, { note: e.target.value })} rows={3} placeholder="느낀 점 (경사·소음·주변 가게·밤 분위기 등)" className="mt-2 w-full rounded-xl bg-white px-3 py-2.5 text-[14px] ring-1 ring-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500" />
      <PhotoGrid prefix={c.id} alt="임장 사진" />
      <button type="button" onClick={async () => { const p = visitPayload(ls.get('visit', {})); if (!Object.keys(p).length) return alert("'나' 칸에 매긴 점수가 아직 없어요"); sendLink('청약맵 내 임장 점수', `${location.origin}${location.pathname}#visit=${await encZ(p)}`); }}
        className="mt-2 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-white text-[14px] font-semibold text-slate-700 ring-1 ring-slate-200"><Ico n="share" /> 배우자에게 내 점수 보내기</button>
      <p className="mt-1.5 text-[12px] text-slate-500">각자 폰으로 매겼다면 '내 점수 보내기' 링크를 배우자가 열면 배우자 폰의 '배우자' 칸에 들어가요(그쪽 점수는 그대로). 같이 가 봤다면 한 폰에서 '나'·'배우자'를 바꿔 가며 각자 매기세요. 점수·메모는 백업과 배우자 공유에 들어가고, 사진은 이 기기에만 있어요.</p>
    </div>);
}

// 단지별 사진 칸 (IndexedDB 'photos', 키 = prefix:시각). 임장 사진은 prefix = 단지 id, 메모 사진은 'm:' + 단지 id
export function PhotoGrid({ prefix, alt, add: addText = '사진 추가' }) {
  const [photos, setPhotos] = useState([]);
  const [big, setBig] = useState(null);
  const load = () => listPhotos(prefix).then(xs => setPhotos(xs.map(([k, b]) => [k, URL.createObjectURL(b)]))).catch(() => setPhotos([]));
  useEffect(() => { load(); }, [prefix]);
  useEffect(() => () => photos.forEach(([, u]) => URL.revokeObjectURL(u)), [photos]);
  const add = async e => {
    for (const f of [...(e.target.files || [])].slice(0, 6)) { const b = await shrink(f), v = { type: b.type, buf: await b.arrayBuffer() }; await tx('readwrite', s => s.put(v, `${prefix}:${Date.now()}${Math.random().toString(36).slice(2, 5)}`)); }
    e.target.value = ''; load();
  };
  const del = async k => { if (!confirm('이 사진을 지울까요?')) return; await tx('readwrite', s => s.delete(k)); load(); };
  return <>
    <div className="mt-2 grid grid-cols-4 gap-1.5">
      {photos.map(([k, u]) => <button key={k} type="button" onClick={() => setBig([k, u])} className="aspect-square overflow-hidden rounded-lg bg-slate-100"><img src={u} alt={alt} className="size-full object-cover" /></button>)}
      <label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-lg bg-white text-center text-[12px] font-semibold text-slate-500 ring-1 ring-dashed ring-slate-300"><Ico n="image" className="size-6" />{addText}<input type="file" accept="image/*" multiple onChange={add} className="hidden" /></label>
    </div>
    {big && <div className="fixed inset-0 z-[1100] flex flex-col items-center justify-center bg-black/85 p-4" onClick={() => setBig(null)}>
      <img src={big[1]} alt="" className="max-h-[80vh] max-w-full rounded-lg" />
      <button type="button" onClick={e => { e.stopPropagation(); setBig(null); del(big[0]); }} className="mt-3 rounded-full bg-white/15 px-4 py-2 text-[14px] font-semibold text-white">사진 지우기</button>
    </div>}
  </>;
}
