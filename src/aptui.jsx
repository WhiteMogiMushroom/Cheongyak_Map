import { APT, APT_SRC, SITE } from './apt.js';
import { cx, Ico } from './ui.jsx';

const age = (built, now = new Date()) => built ? Math.max(0, now.getFullYear() - +built.slice(0, 4)) : null;
export const parkPer = a => a?.park && a?.hh ? Math.round(a.park / a.hh * 100) / 100 : null;
// K-apt에 사용승인일이 0000-00-00으로 비어 있는 단지가 있어 연도가 진짜일 때만 쓴다
export const builtYear = c => { const y = +(APT[c.id]?.built || '').slice(0, 4); return y >= 1950 ? y : null; };
export const builtText = c => { const a = APT[c.id]; return builtYear(c) ? `${a.built.slice(0, 4)}년 (${age(a.built)}년차)` : '-'; };
export const parkText = c => { const p = parkPer(APT[c.id]); return p == null ? '-' : `세대당 ${p}대`; };

// 상세 · 정보: 단지 기본 정보 (K-apt 공동주택관리정보시스템) + 단지 배치도 (SH·LH 팸플릿)
export function AptCard({ c }) {
  const a = APT[c.id], s = SITE[c.id];
  if (!a && !s) return null;
  const Item = ({ k, v }) => v == null || v === '' ? null : <div className="flex items-baseline justify-between gap-2 border-t border-slate-200 py-1.5 first:border-t-0"><span className="text-slate-600">{k}</span><b className="text-right text-slate-900">{v}</b></div>;
  return (
    <div className="mt-4 rounded-2xl bg-slate-50 p-3.5 text-[14px]">
      <div className="flex items-baseline justify-between"><b className="text-[14.5px] text-slate-900">단지 정보</b>{a && <a href={APT_SRC.url} target="_blank" rel="noopener" className="text-[13px] text-brand-600 underline-offset-2 hover:underline">K-apt {a.kname} <Ico n="external" /></a>}</div>
      {a && <div className="mt-1.5">
        <Item k="사용승인" v={builtText(c)} />
        <Item k="규모" v={[a.dong && `${a.dong}개 동`, a.hh && `${a.hh.toLocaleString()}세대`].filter(Boolean).join(' · ')} />
        <Item k="난방 · 복도" v={[a.heat, a.hall && a.hall !== '기타' && a.hall].filter(Boolean).join(' · ')} />
        <Item k="주차" v={a.park ? `${a.park.toLocaleString()}대 · ${parkText(c)}${a.parkUnder === a.park ? ' (전부 지하)' : ''}` : null} />
        <Item k="승강기" v={a.elev ? `${a.elev}대` : null} />
        <Item k="시공사" v={a.builder} />
      </div>}
      {s && <figure className={cx(a && 'mt-3')}>
        <a href={s.url} target="_blank" rel="noopener"><img src={s.img} alt={`${c.name} 단지 배치도`} loading="lazy" className="w-full rounded-xl bg-white ring-1 ring-slate-200" /></a>
        <figcaption className="mt-1 text-[13px] leading-snug text-slate-500">단지 배치도{s.hh ? ` · 행복주택 ${s.hh}세대` : ''} · {s.lh ? '단지 전체가 임대, 동·호 배치와 방위(N)는 그림 참고' : '색칠된 동이 행복주택 세대 위치, N 표시가 북쪽'} · <a href={s.url} target="_blank" rel="noopener" className="text-brand-600 underline-offset-2 hover:underline">{s.label} p.{s.page} <Ico n="external" /></a></figcaption>
      </figure>}
    </div>);
}
