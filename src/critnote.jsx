// 자격 기준이 바뀌었을 때 알림: 마지막으로 본 기준판(id)과 판정 결과를 기억해 두고 비교한다 (localStorage 'cy_critseen')
import { useState } from 'react';
import { COMPLEXES } from './data.js';
import { CRIT_VER, PROG_NAME, snapshot, yearStale } from './elig.js';
const word = ok => ok === true ? '가능' : ok === false ? '불가' : '확인 필요';
import { ls } from './route.js';
import { useMe } from './me.jsx';
import { Ico, cx } from './ui.jsx';

export function CritChange() {
  const { P } = useMe();
  const [seen, setSeen0] = useState(() => { const s = ls.get('critseen', null); if (s) return s; const v = { id: CRIT_VER.id, res: snapshot(P, COMPLEXES) }; ls.set('critseen', v); return v; });
  const now = snapshot(P, COMPLEXES);
  const save = () => { const v = { id: CRIT_VER.id, res: now }; setSeen0(v); ls.set('critseen', v); };
  const changed = seen.id !== CRIT_VER.id;
  const diff = changed ? Object.keys(now).filter(k => seen.res?.[k] !== undefined && seen.res[k] !== now[k]) : [];
  if (!changed && !yearStale()) return null;
  return (
    <div className={cx('mt-1 rounded-xl px-3 py-2.5 text-[13.5px] leading-relaxed ring-1', changed ? 'bg-brand-50 text-brand-900 ring-brand-200' : 'bg-amber-50 text-amber-900 ring-amber-200')}>
      {changed ? <>
        <b><Ico n="notice" /> 자격 기준이 바뀌었어요</b> · {CRIT_VER.label}
        {diff.length ? <ul className="mt-1">{diff.map(k => <li key={k}>{PROG_NAME[k]}: {word(seen.res[k])} → <b>{word(now[k])}</b></li>)}</ul> : <div className="mt-0.5">내 판정 결과는 그대로예요.</div>}
        <button onClick={save} className="mt-1.5 rounded-lg bg-brand-600 px-3 py-1 text-[13px] font-bold text-white">확인했어요</button>
      </> : <><b><Ico n="warning" /> {new Date().getFullYear()}년 소득 기준이 나왔을 수 있어요</b><div>앱 판정은 {CRIT_VER.label} 기준이에요. 새 공고문의 소득·자산 표와 맞춰 보세요.</div></>}
    </div>);
}
