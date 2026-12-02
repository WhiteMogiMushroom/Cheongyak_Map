import { useMemo, useState } from 'react';
import { COMPLEXES, DESTS, STATIONS, SOURCES } from './data.js';
import { PAN_ORDER, DEFAULTS, routeTotal, daysUntil, won, fmt, fmt1, ym, downloadICS } from './calc.js';
import { Card, Chip, ComplexCard, Section, Seg, Stat, Leg, PanBadge, AsmLegend, Icon, cx, FeasChips } from './ui.jsx';

// ---------- 상세 ----------
export function Detail({ c, r, fav, onFav, memo, setMemo, onMap, inMap }) {
  const [dest, setDest0] = useState('gongdeok');
  const setDest = k => { setDest0(k); dispatchEvent(new CustomEvent('cy-route', { detail: k })); };
  const legs = dest === 'future' ? c.future : c.routes?.[dest];
  const d = DESTS.find(x => x.key === dest);
  const boards = legs ? legs.filter(l => l[0] !== 'W').length : 0;
  const a = k => c.assumed?.[k];
  const links = c.lat && d ? (() => {
    const [dl, dg] = STATIONS[d.st];
    return {
      kakao: `https://map.kakao.com/link/from/${encodeURIComponent(c.name)},${c.lat},${c.lng}/to/${encodeURIComponent(d.name)},${dl},${dg}`,
      naver: `nmap://route/public?slat=${c.lat}&slng=${c.lng}&sname=${encodeURIComponent(c.name)}&dlat=${dl}&dlng=${dg}&dname=${encodeURIComponent(d.name)}&appname=cheongyak_map`,
    };
  })() : null;
  return (
    <div>
      <div className="flex items-start gap-2">
        <PanBadge pan={c.pan} />
        <div className="min-w-0 flex-1"><h2 className="text-xl font-bold tracking-tight">{c.name}</h2><p className={cx('inline-block rounded text-[13px] text-slate-500', a('loc') && 'asm px-1')}>{c.area} · {c.sub} · {c.type}</p></div>
        <button onClick={onFav} className={fav ? 'text-amber-400' : 'text-slate-200'} aria-label="관심"><Icon.star className="size-7" /></button>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5"><Chip tone="blue">종합 {r.rank ? `${r.rank}위` : '순위 밖'}</Chip><Chip tone={r.critPass ? 'green' : 'amber'}>{r.critText}</Chip><FeasChips r={r} /></div>
      <div className="mt-3 grid grid-cols-3 gap-1.5">
        <Stat k="전용" v={`${c.size}㎡`} asm={a('size')} /><Stat k="보증금" v={r.hasPrice ? won(c.dep) : '-'} asm={a('price')} /><Stat k="월세" v={c.rent == null ? '-' : `${fmt1(c.rent)}만`} asm={a('price')} />
        <Stat k="월 주거비" v={r.hasPrice ? `${fmt1(r.monthly)}만` : '-'} asm={a('price')} /><Stat k="버팀목 대출" v={r.hasPrice ? won(r.loanAmt) : '-'} asm={a('price')} /><Stat k="월 추가 저축" v={r.hasPrice ? `${fmt(r.need)}만` : '-'} asm={a('price')} />
      </div>
      {r.hasPrice && <MonthlyBox c={c} r={r} />}
      {r.hasPrice && <MoneyFlow c={c} r={r} />}
      {r.hasPrice && <RatioTable c={c} r={r} />}

      {c.routes && <>
        <h3 className="mt-5 text-[15px] font-bold">출퇴근 경로</h3>
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          {DESTS.map(x => <button key={x.key} onClick={() => setDest(x.key)} className={cx('rounded-xl px-2 py-2 text-left ring-1 transition', dest === x.key ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white ring-slate-200')}>
            <div className={cx('text-[11px]', dest === x.key ? 'text-white/80' : 'text-slate-500')}>{x.name}</div><div className="text-base font-bold">{routeTotal(c.routes[x.key])}분</div></button>)}
        </div>
        {c.future && <button onClick={() => setDest(dest === 'future' ? 'gongdeok' : 'future')} className={cx('mt-1.5 w-full rounded-xl px-3 py-2 text-[13px] font-semibold ring-1', dest === 'future' ? 'bg-slate-800 text-white ring-slate-800' : 'bg-white text-slate-600 ring-slate-200')}>고양은평선 개통 후 공덕 경로 보기 ({routeTotal(c.future)}분)</button>}
        {legs && <div className="mt-3 rounded-2xl bg-slate-50 px-3 py-2">
          <ul>{legs.map((l, i) => <Leg key={i} l={l} />)}</ul>
          <div className="mt-1 flex justify-between border-t border-slate-200 pt-2 text-[13px]"><b>예상 {routeTotal(legs)}분</b><span className="text-slate-500">환승 {Math.max(0, boards - 1)}회 · 대기 포함 추정</span></div>
        </div>}
        {links && dest !== 'future' && <div className="mt-2 grid grid-cols-2 gap-1.5">
          <a href={links.kakao} target="_blank" rel="noopener" className="rounded-xl bg-[#FEE500] py-2.5 text-center text-[13.5px] font-bold text-[#191919]">카카오맵 길찾기</a>
          <a href={links.naver} className="rounded-xl bg-[#03C75A] py-2.5 text-center text-[13.5px] font-bold text-white">네이버지도 앱</a>
        </div>}
      </>}

      <div className="mt-5 space-y-1.5 rounded-2xl bg-slate-50 p-3.5 text-[13px] leading-relaxed text-slate-600">
        <p><b className="text-slate-800">일정(추정)</b> 청약 {c.apply} · 계약 {ym(c.contract)} · 입주 {ym(c.movein)}</p>
        <p><b className="text-slate-800">다음 공고</b> {c.next}</p>
        <p><b className="text-slate-800">발전 가능성</b> {c.dev}</p>
        <p><b className="text-slate-800">메모</b> {c.memo}</p>
        <p><b className="text-slate-800">가격 출처</b> <span className={cx('rounded px-1', ['가정', 'SH 평균', '단지 범위'].includes(c.priceSrc) && 'asm')}>{c.priceSrc}</span></p>
      </div>
      <textarea value={memo || ''} onChange={e => setMemo(e.target.value)} placeholder="내 메모 (이 기기에만 저장)" className="mt-3 min-h-20 w-full rounded-2xl border-0 bg-white p-3 text-sm ring-1 ring-slate-200 focus:ring-2 focus:ring-brand-500 focus:outline-none" />
      <div className="mt-2 flex gap-1.5">
        {!inMap && c.lat && <button onClick={onMap} className="flex-1 rounded-xl bg-brand-600 py-3 text-sm font-bold text-white">지도에서 보기</button>}
        <button onClick={() => downloadICS([c])} className="flex-1 rounded-xl bg-white py-3 text-sm font-bold ring-1 ring-slate-200">일정 캘린더에 추가</button>
      </div>
    </div>
  );
}

// 대출 비율별 필요 현금 비교
export function RatioTable({ c, r }) {
  const pa = c.assumed?.price;
  const cur = Math.round(r.loanRatio * 100);
  const rows = r.byRatio.some(x => Math.round(x.ratio * 100) === cur) ? r.byRatio : [...r.byRatio, { ratio: r.loanRatio, ...r }].sort((a, b) => a.ratio - b.ratio);
  return (
    <div className="mt-3 rounded-2xl bg-slate-50 p-3.5">
      <b className="text-[14px]">대출 비율별 필요한 현금</b>
      <table className="mt-2 w-full text-[12.5px]">
        <thead><tr className="text-slate-500"><th className="py-1 text-left font-medium">대출</th><th className="text-right font-medium">대출액</th><th className="text-right font-medium">필요 현금</th><th className="text-right font-medium">월 비용</th></tr></thead>
        <tbody>{rows.map(x => { const on = Math.round(x.ratio * 100) === cur; return (
          <tr key={x.ratio} className={cx('border-t border-slate-200', on && 'font-bold text-brand-600')}>
            <td className="py-1.5">{Math.round(x.ratio * 100)}%{on && ' ✓'}</td>
            <td className={cx('text-right', pa && 'asm')}>{won(x.loanAmt)}</td>
            <td className={cx('text-right', pa && 'asm')}>{won(x.cashTotal)}</td>
            <td className={cx('text-right', pa && 'asm')}>{fmt1(x.monthly)}만</td></tr>); })}</tbody>
      </table>
      <p className="mt-2 text-[11.5px] text-slate-500">필요 현금 = 계약금 + 입주 때 잔금 중 대출 외 금액 (이사·가구 비용 제외). ✓ = 자금 탭에서 고른 비율. 대출은 보증금 80%·한도 {won(r.loanLimit)} 중 작은 값까지만 돼요.</p>
    </div>
  );
}

// 매달 나가는 돈: 월세 + 대출 이자
export function MonthlyBox({ c, r }) {
  const pa = c.assumed?.price;
  const pct = Math.round(r.monthly > 0 ? r.interest / r.monthly * 100 : 0);
  return (
    <div className="mt-3 rounded-2xl bg-slate-50 p-3.5">
      <div className="flex items-baseline justify-between"><b className="text-[14px]">입주 후 매달 나가는 돈</b><span className={cx('rounded px-1 text-[18px] font-extrabold', pa && 'asm')}>{fmt1(r.monthly)}만</span></div>
      <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-slate-200"><span className="bg-brand-500" style={{ width: `${100 - pct}%` }} /><span className="bg-amber-400" style={{ width: `${pct}%` }} /></div>
      <div className="mt-2 grid grid-cols-2 gap-1.5 text-[13px]">
        <div className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-brand-500" />월세 <b className={cx('ml-auto rounded px-1', pa && 'asm')}>{fmt1(c.rent)}만</b></div>
        <div className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-amber-400" />대출 이자 <b className={cx('ml-auto rounded px-1', pa && 'asm')}>{fmt1(r.interest)}만</b></div>
      </div>
      <p className="mt-2 text-[12px] text-slate-500">대출 {won(r.loanAmt)} × 금리 {r.rate}% ÷ 12. 버팀목은 이자만 내고 원금은 만기(최장 10년)에 갚아요. 관리비는 빠져 있어요.</p>
    </div>
  );
}

// 돈 내는 순서: 계약(당첨 직후) → 입주(잔금, 대출 실행)
export function MoneyFlow({ c, r }) {
  const pa = c.assumed?.price, da = c.depAsm;
  const gap = Math.max(0, Math.round((new Date(c.movein) - new Date(c.contract)) / (30.4 * 864e5)));
  const Step = ({ dot, when, title, children }) => (
    <li className="relative pb-4 pl-6 last:pb-0"><span className={cx('absolute left-0 top-1 size-3 rounded-full ring-4 ring-white', dot)} /><span className="absolute left-[5px] top-4 h-full w-0.5 bg-slate-200" />
      <div className="text-[12px] text-slate-500">{when}</div><div className="text-[14px] font-bold">{title}</div><div className="mt-1 space-y-0.5 text-[13px] text-slate-600">{children}</div></li>);
  const L = ({ k, v, asm, b }) => <div className="flex justify-between gap-2"><span className="min-w-0">{k}</span><span className={cx('shrink-0 whitespace-nowrap rounded px-1', asm && 'asm', b && 'font-bold text-slate-900')}>{v}</span></div>;
  return (
    <div className="mt-3 rounded-2xl bg-slate-50 p-3.5">
      <div className="mb-2 flex items-center justify-between"><b className="text-[14px]">돈 내는 순서</b><span className="text-[12px] text-slate-500">보증금 {won(c.dep)}</span></div>
      <ul>
        <Step dot="bg-amber-500" when={`${ym(c.contract)} · 당첨 확정 후 계약`} title={`계약금 ${won(r.contractCash)} (현금)`}>
          <L k={`보증금의 ${Math.round(r.depRatio * 100)}% · ${c.sup === 'LH' ? 'LH 공고 기준' : 'SH 공고 기준'}`} v={won(r.contractCash)} asm={pa || da} />
          <div className="text-[12px] text-slate-500">대출은 아직 안 나와요. 계약금은 모은 돈으로 내야 해요.</div>
        </Step>
        <Step dot="bg-green-500" when={`${ym(c.movein)} · 입주 (계약 후 약 ${gap}개월)`} title={`잔금 ${won(r.balance)}`}>
          <L k={`버팀목 대출 (보증금 ${Math.round(r.loanRatio * 100)}%·한도 중 작은 값)`} v={`− ${won(r.loanAmt)}`} asm={pa} />
          <L k={`  └ 매달 이자 (금리 ${r.rate}%)`} v={`월 ${fmt1(r.interest)}만`} asm={pa} />
          <L k="입주 때 필요한 현금 (대출 외)" v={won(r.moveinCash)} b asm={pa} />
          <div className="text-[12px] text-slate-500">이사·가구 비용은 따로예요(계산에 안 넣음).</div>
        </Step>
      </ul>
      <div className="mt-3 flex justify-between border-t border-slate-200 pt-2 text-[13px]"><span>필요한 현금 합계 (계약 + 입주)</span><b>{won(r.cashTotal)} <span className="font-normal text-slate-500">(대출 {won(r.loanAmt)})</span></b></div>
    </div>
  );
}

// ---------- 홈 ----------
export function Home({ R, S, fav, cardProps, go }) {
  const live = COMPLEXES.filter(c => !R[c.id].excluded);
  const upcoming = live.filter(c => daysUntil(c.apply) >= 0 && c.pan !== '후순위').sort((a, b) => a.apply.localeCompare(b.apply));
  const next = upcoming[0];
  const top = live.filter(c => R[c.id].rank).sort((a, b) => R[a.id].rank - R[b.id].rank).slice(0, 3);
  const near = live.filter(c => c.pan !== '후순위' && R[c.id].hasPrice && !R[c.id].feasible && R[c.id].critPass)
    .sort((a, b) => (PAN_ORDER[a.pan] - PAN_ORDER[b.pan]) || (R[a.id].savedNeeded - R[b.id].savedNeeded)).slice(0, 3);
  const backup = live.filter(c => c.pan === '후순위' && R[c.id].feasible).length;
  const feas = live.filter(c => R[c.id].feasible).length, pass = live.filter(c => R[c.id].hasPrice && !R[c.id].feasible).length;
  const t1 = top[0] || near[0];
  return (
    <div>
      <div className="rounded-3xl bg-gradient-to-br from-brand-600 to-brand-500 p-5 text-white shadow-lg shadow-brand-600/20">
        {next ? <>
          <div className="text-[13px] text-white/75">다음 청약 (추정)</div>
          <div className="mt-1 flex items-end gap-2"><span className="text-[44px] font-extrabold leading-none tracking-tight">D-{daysUntil(next.apply)}</span><span className="pb-1 text-sm text-white/80">{next.apply}</span></div>
          <div className="mt-2 text-[15px] font-semibold">{next.next}</div>
          <div className="mt-0.5 text-[13px] text-white/75">{upcoming.filter(c => c.apply === next.apply).length}곳 해당 · 날짜는 예년 일정 기준 추정</div>
        </> : <div className="text-xl font-bold">예정된 청약이 없어요</div>}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {[['가능', feas, 'text-green-600'], ['패스', pass, 'text-red-500'], ['관심 ★', fav.size, 'text-amber-500']].map(([k, v, c]) =>
          <Card key={k} className="!p-3 text-center"><div className={cx('text-2xl font-extrabold', c)}>{v}</div><div className="text-[12px] text-slate-500">{k}</div></Card>)}
      </div>

      <Section title="지금 순위 TOP 3" right={<button onClick={() => go('list')} className="text-[13px] font-semibold text-brand-600">전체 보기</button>}>
        {top.length ? <div className="space-y-2.5">{top.map(c => <ComplexCard key={c.id} {...cardProps(c)} />)}</div> :
          <Card className="text-[13.5px] leading-relaxed text-slate-600">지금 조건(모아둔 돈 <b>{won(S.saved)}</b>, 월 추가 저축 상한 <b>{S.cap}만 원</b>)으로는 서울 후보가 모두 <b className="text-red-500">패스</b>예요. <button onClick={() => go('money')} className="font-bold text-brand-600">자금 탭</button>에서 모아둔 돈을 넣으면 다시 계산돼요.</Card>}
      </Section>
      {top.length < 3 && near.length > 0 && <Section title="조금만 더 모으면 가능"><div className="space-y-2.5">{near.map(c => <ComplexCard key={c.id} {...cardProps(c)} />)}</div></Section>}
      {backup > 0 && <p className="mt-3 px-1 text-[12.5px] text-slate-500">후순위인 창릉 {backup}곳은 지금 조건으로도 가능해요.</p>}

      {t1 && <Section title="필요 현금 준비">
        <Card>
          <div className="flex items-center justify-between text-sm"><b className="truncate">{t1.name}</b><span className="shrink-0 text-slate-500">{won(S.saved)} / {won(R[t1.id].cashTotal)}</span></div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-green-500" style={{ width: `${Math.min(100, S.saved / R[t1.id].cashTotal * 100)}%` }} /></div>
          <p className="mt-2 text-[12.5px] text-slate-500">계약금 {won(R[t1.id].contractCash)}({ym(t1.contract)}) + 입주 때 대출 외 {won(R[t1.id].moveinCash)}({ym(t1.movein)}) · 매달 약 <b className="text-slate-800">{fmt(R[t1.id].need)}만 원</b> 추가 저축</p>
        </Card>
      </Section>}

      <Section title="보는 법">
        <Card className="space-y-2 text-[13px] leading-relaxed text-slate-600">
          <AsmLegend />
          <p>판정 <PanBadge pan="◎" size="sm" /> 최우선 <PanBadge pan="○" size="sm" /> 지원 <PanBadge pan="△" size="sm" /> 조건부 <PanBadge pan="후순위" size="sm" /> 창릉(철도 개통 확인 후)</p>
          <p>위치 기준(공덕): 36㎡ 역 도보 8분·40분 / 44㎡ 12분·50분 / 55㎡ 16분·60분</p>
          <p>순위는 판정 → 기준 충족 → 월 주거비 순이에요. 월 추가 저축이 상한을 넘으면 <b className="text-red-500">패스</b>로 순위에서 빠져요.</p>
          <p>일정·시간·좌표는 추정이에요. 입력한 금액과 메모는 이 기기에만 저장돼요.</p>
        </Card>
      </Section>
      <Section title="출처"><Card className="space-y-1.5 text-[12.5px]">{SOURCES.map(s => <a key={s.u} href={s.u} target="_blank" rel="noopener" className="block text-brand-600 underline-offset-2 hover:underline">{s.t}</a>)}</Card></Section>
    </div>
  );
}

// ---------- 목록 ----------
export function List({ R, fav, cardProps, cmp, toggleCmp }) {
  const [F, setF] = useState({ pan: '전체', group: '전체', feas: '전체', fav: false, sort: 'rank' });
  const set = (k, v) => setF(f => ({ ...f, [k]: v }));
  const list = useMemo(() => {
    const key = { rank: c => R[c.id].tier * 1e7 + (R[c.id].rank ?? (R[c.id].savedNeeded ?? 0) + R[c.id].score / 1e3), monthly: c => R[c.id].monthly ?? 1e9, gongdeok: c => R[c.id].times.gongdeok ?? 999, apply: c => c.apply, need: c => R[c.id].need ?? 1e9 }[F.sort];
    return COMPLEXES.filter(c => (F.pan === '전체' || c.pan === F.pan) && (F.group === '전체' || R[c.id].group === F.group)
      && (F.feas === '전체' || (F.feas === '가능' ? R[c.id].feasible : R[c.id].hasPrice && !R[c.id].feasible)) && (!F.fav || fav.has(c.id)))
      .sort((a, b) => { const x = key(a), y = key(b); return x < y ? -1 : x > y ? 1 : 0; });
  }, [F, R, fav]);
  return (
    <div>
      <div className="sticky top-[57px] z-20 -mx-4 space-y-1.5 bg-slate-100/95 px-4 pb-2 pt-1 backdrop-blur">
        <Seg items={['전체', '◎', '○', '△', '후순위', '✕']} value={F.pan} onChange={v => set('pan', v)} />
        <Seg items={['전체', '36~43㎡', '44~54㎡', '55㎡ 이상', '공공임대']} value={F.group} onChange={v => set('group', v)} />
        <div className="flex items-center gap-1.5">
          <Seg items={['전체', '가능', '패스']} value={F.feas} onChange={v => set('feas', v)} />
          <button onClick={() => set('fav', !F.fav)} className={cx('shrink-0 rounded-full px-3 py-1.5 text-[13px] font-semibold ring-1', F.fav ? 'bg-amber-400 text-white ring-amber-400' : 'bg-white text-slate-600 ring-slate-200')}>★</button>
          <select value={F.sort} onChange={e => set('sort', e.target.value)} className="ml-auto rounded-full bg-white px-3 py-1.5 text-[13px] font-semibold ring-1 ring-slate-200">
            <option value="rank">순위순</option><option value="monthly">월 주거비순</option><option value="gongdeok">공덕 시간순</option><option value="apply">청약일순</option><option value="need">월 추가 저축순</option>
          </select>
        </div>
        <div className="flex justify-between px-1"><span className="text-[12px] text-slate-500">{list.length}곳 · 체크해서 최대 3곳 비교</span><AsmLegend /></div>
      </div>
      <div className="mt-1 space-y-2.5">{list.map(c => <ComplexCard key={c.id} {...cardProps(c)} compare={cmp.has(c.id)} onCompare={() => toggleCmp(c.id)} />)}
        {!list.length && <p className="py-10 text-center text-sm text-slate-500">조건에 맞는 후보가 없어요.</p>}</div>
    </div>
  );
}

export function Compare({ ids, R }) {
  const cs = ids.map(id => COMPLEXES.find(c => c.id === id));
  const rows = [
    ['판정', c => c.pan], ['종합순위', c => R[c.id].rank ?? '패스'], ['전용', c => c.size + '㎡', 'size'], ['역까지', c => `${c.walkMode || '도보'} ${c.walk}분`, 'walk'],
    ['공덕', c => R[c.id].times.gongdeok + '분', 'time'], ['마포', c => R[c.id].times.mapo + '분', 'time'], ['신도림', c => R[c.id].times.sindorim + '분', 'time'], ['기준', c => R[c.id].critText],
    ['보증금', c => won(c.dep), 'price'], ['월세', c => c.rent == null ? '-' : fmt1(c.rent) + '만', 'price'], ['월 주거비', c => fmt1(R[c.id].monthly) + '만', 'price'], ['└ 대출 이자', c => fmt1(R[c.id].interest) + '만', 'price'],
    ['필요 현금 합계', c => won(R[c.id].cashTotal), 'price'], ['계약금 (계약 때)', c => won(R[c.id].contractCash), 'price'], ['대출 (입주 때)', c => won(R[c.id].loanAmt), 'price'], ['입주 때 현금 (대출 외)', c => won(R[c.id].moveinCash), 'price'], ['월 추가 저축', c => fmt(R[c.id].need) + '만', 'price'], ['현실성', c => R[c.id].hasPrice ? (R[c.id].feasible ? '가능' : '패스') : '-'],
    ['청약', c => c.apply], ['계약', c => ym(c.contract)], ['입주', c => ym(c.movein)], ['가격 출처', c => c.priceSrc],
  ];
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[13px]">
        <thead><tr><th className="w-20" />{cs.map(c => <th key={c.id} className="px-1.5 pb-2 text-left align-bottom font-bold leading-tight">{c.name}</th>)}</tr></thead>
        <tbody>{rows.map(([k, f, a]) => <tr key={k} className="border-t border-slate-100"><td className="py-2 pr-2 text-slate-500">{k}</td>{cs.map(c => <td key={c.id} className={cx('px-1.5 py-2 font-semibold', a && c.assumed?.[a] && 'asm')}>{String(f(c))}</td>)}</tr>)}</tbody>
      </table>
      <div className="mt-3"><AsmLegend /></div>
    </div>
  );
}

// ---------- 일정 ----------
export function Calendar({ fav, open }) {
  const now = new Date();
  const [[y, m], setYM] = useState([now.getFullYear(), now.getMonth()]);
  const ev = useMemo(() => COMPLEXES.filter(c => c.pan !== '✕').flatMap(c => [['apply', '청약'], ['contract', '계약'], ['movein', '입주']].map(([k, t]) => ({ c, d: c[k], k, t }))), []);
  const start = new Date(y, m, 1 - new Date(y, m, 1).getDay());
  const days = Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  const ds = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const ymk = `${y}-${String(m + 1).padStart(2, '0')}`;
  const monthEv = ev.filter(e => e.d.startsWith(ymk)).sort((a, b) => a.d.localeCompare(b.d));
  const DOT = { apply: 'bg-blue-500', contract: 'bg-amber-500', movein: 'bg-green-500' };
  const live = COMPLEXES.filter(c => c.pan !== '✕' && c.pan !== '참고').sort((a, b) => a.apply.localeCompare(b.apply));
  const t0 = new Date(now.getFullYear(), now.getMonth(), 1), t1 = new Date(2030, 6, 1);
  const x = s => Math.max(0, Math.min(100, (new Date(s) - t0) / (t1 - t0) * 100));
  const shift = n => setYM(([yy, mm]) => { const d = new Date(yy, mm + n, 1); return [d.getFullYear(), d.getMonth()]; });
  return (
    <div>
      <Card>
        <div className="mb-3 flex items-center justify-between">
          <button onClick={() => shift(-1)} className="rounded-full p-2 hover:bg-slate-100" aria-label="이전 달"><Icon.chev className="size-5 rotate-180" /></button>
          <b className="text-[17px]">{y}년 {m + 1}월</b>
          <button onClick={() => shift(1)} className="rounded-full p-2 hover:bg-slate-100" aria-label="다음 달"><Icon.chev className="size-5" /></button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {'일월화수목금토'.split('').map((d, i) => <div key={d} className={cx('pb-1 text-[11px] font-semibold', i === 0 ? 'text-red-400' : 'text-slate-400')}>{d}</div>)}
          {days.map(d => { const es = ev.filter(e => e.d === ds(d)); const today = d.toDateString() === now.toDateString();
            return <div key={ds(d)} className={cx('flex h-12 flex-col items-center rounded-xl pt-1.5 text-[13px]', d.getMonth() !== m && 'text-slate-300', today && 'bg-brand-600 font-bold text-white')}>
              {d.getDate()}<div className="mt-1 flex gap-0.5">{[...new Set(es.map(e => e.k))].map(k => <span key={k} className={cx('size-1.5 rounded-full', DOT[k])} />)}</div></div>; })}
        </div>
        <div className="mt-3 flex justify-center gap-4 text-[12px] text-slate-500">{[['apply', '청약'], ['contract', '계약'], ['movein', '입주']].map(([k, t]) => <span key={k} className="flex items-center gap-1"><span className={cx('size-2 rounded-full', DOT[k])} />{t}</span>)}<span>· 날짜는 추정</span></div>
      </Card>
      <Section title={`${m + 1}월 일정`}>
        {monthEv.length ? <div className="space-y-2">{monthEv.map((e, i) => <Card key={i} className="flex cursor-pointer items-center gap-3 !py-3" onClick={() => open(e.c.id)}>
          <span className={cx('size-2.5 rounded-full', DOT[e.k])} /><b className="w-12 text-sm">{e.d.slice(5).replace('-', '.')}</b><Chip>{e.t}</Chip><span className="min-w-0 flex-1 truncate text-sm">{e.c.name}</span><PanBadge pan={e.c.pan} size="sm" /></Card>)}</div>
          : <p className="px-1 text-sm text-slate-500">이 달에는 일정이 없어요.</p>}
      </Section>
      <Section title="단지별 일정 비교">
        <Card className="!px-3">
          <div className="relative mb-1 ml-24 h-4 text-[10px] text-slate-400">{[2027, 2028, 2029, 2030].map(yy => <span key={yy} className="absolute -translate-x-1/2" style={{ left: `${x(yy + '-01-01')}%` }}>{yy}</span>)}</div>
          {live.map(c => <button key={c.id} onClick={() => open(c.id)} className="flex h-7 w-full items-center">
            <span className="w-24 shrink-0 truncate pr-2 text-left text-[11.5px] text-slate-600">{c.name}</span>
            <span className="relative h-3 flex-1 rounded-full bg-slate-50">
              <span className="absolute top-0 h-3 rounded-l-full bg-blue-200" style={{ left: `${x(c.apply)}%`, width: `${x(c.contract) - x(c.apply)}%` }} />
              <span className="absolute top-0 h-3 rounded-r-full bg-amber-200" style={{ left: `${x(c.contract)}%`, width: `${Math.max(.8, x(c.movein) - x(c.contract))}%` }} />
              <span className="absolute -top-0.5 h-4 w-[3px] rounded bg-green-500" style={{ left: `${x(c.movein)}%` }} />
            </span></button>)}
          <div className="mt-2 flex gap-3 text-[11px] text-slate-500"><span className="flex items-center gap-1"><span className="h-2 w-4 rounded bg-blue-200" />청약→계약</span><span className="flex items-center gap-1"><span className="h-2 w-4 rounded bg-amber-200" />계약→입주</span><span className="flex items-center gap-1"><span className="h-3 w-[3px] rounded bg-green-500" />입주</span></div>
        </Card>
      </Section>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button onClick={() => downloadICS(live)} className="rounded-xl bg-brand-600 py-3 text-sm font-bold text-white">전체 일정 캘린더에 추가</button>
        <button onClick={() => { const f = live.filter(c => fav.has(c.id)); f.length ? downloadICS(f) : alert('★ 관심 단지가 없어요'); }} className="rounded-xl bg-white py-3 text-sm font-bold ring-1 ring-slate-200">★ 관심 단지만</button>
      </div>
    </div>
  );
}

// ---------- 자금 ----------
export function Money({ R, S, setS, open }) {
  const live = COMPLEXES.filter(c => !R[c.id].excluded && R[c.id].hasPrice).sort((a, b) => (a.pan === '후순위') - (b.pan === '후순위') || R[a.id].need - R[b.id].need);
  const Num = ({ k, label, step, unit }) => (
    <label className="flex items-center justify-between gap-3 py-2"><span className="text-[14px]">{label}</span>
      <span className="flex items-center gap-1.5"><input type="number" inputMode="decimal" step={step} defaultValue={S[k]} key={S[k]} onBlur={e => { const v = parseFloat(e.target.value); if (!isNaN(v)) setS({ ...S, [k]: v }); }}
        onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} className="w-28 rounded-xl border-0 bg-slate-50 px-3 py-2 text-right text-[15px] font-bold ring-1 ring-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500" />
        <span className="w-8 text-[12px] text-slate-500">{unit}</span></span></label>);
  return (
    <div>
      <Card>
        <h2 className="text-[15px] font-bold">내 조건 <span className="text-[12px] font-normal text-slate-500">· 이 기기에만 저장</span></h2>
        <Num k="saved" label="지금 모아둔 돈" step={100} unit="만원" />
        <div className="py-2">
          <div className="flex items-center justify-between text-[14px]"><span>월 추가 저축 상한</span><b className="text-brand-600">{S.cap}만 원</b></div>
          <input type="range" min={50} max={500} step={10} value={S.cap} onChange={e => setS({ ...S, cap: +e.target.value })} className="mt-2 w-full accent-brand-600" aria-label="월 추가 저축 상한" />
          <div className="flex justify-between text-[11px] text-slate-400"><span>50만</span><span>500만</span></div>
        </div>
        <div className="py-2">
          <div className="flex items-center justify-between text-[14px]"><span>보증금 대출 비율</span><b className="text-brand-600">{Math.round(S.loan * 100)}%</b></div>
          <input type="range" min={0} max={0.8} step={0.05} value={S.loan} onChange={e => setS({ ...S, loan: +e.target.value })} className="mt-2 w-full accent-brand-600" aria-label="보증금 대출 비율" />
          <div className="flex justify-between text-[11px] text-slate-400"><span>0% (대출 안 함)</span><span>80% (버팀목 최대)</span></div>
          <p className="mt-1 text-[12px] text-slate-500">비율을 낮추면 필요 현금은 늘고 월 이자는 줄어요. 단지별 금액은 아래 목록과 단지 상세의 "대출 비율별 필요한 현금"에서 볼 수 있어요.</p>
        </div>
        <div className="py-2">
          <div className="flex items-center justify-between text-[14px]"><span>대출 금리 (연)</span><b className="text-brand-600">{S.rate}%</b></div>
          <input type="range" min={1} max={5} step={0.1} value={S.rate} onChange={e => setS({ ...S, rate: Math.round(+e.target.value * 10) / 10 })} className="mt-2 w-full accent-brand-600" aria-label="대출 금리" />
          <div className="flex justify-between text-[11px] text-slate-400"><span>1%</span><span>5%</span></div>
        </div>
        <details className="mt-1 rounded-xl bg-slate-50 px-3 py-2">
          <summary className="cursor-pointer text-[13px] font-semibold text-slate-600">대출·기준 가정 바꾸기</summary>
          
          <Num k="shDep" label="SH 계약금 비율" step={0.05} unit="" /><Num k="lhDep" label="LH 계약금 비율" step={0.01} unit="" /><Num k="loanLimit" label="버팀목 한도" step={1000} unit="만원" />
          <Num k="okLim" label="월 주거비 적정 상한" step={5} unit="만원" /><Num k="maxLim" label="월 주거비 허용 상한" step={5} unit="만원" />
          <button onClick={() => setS({ ...DEFAULTS })} className="mt-1 rounded-lg bg-white px-3 py-1.5 text-[12px] font-semibold ring-1 ring-slate-200">기본값으로</button>
        </details>
        <p className="mt-3 text-[12px] leading-relaxed text-slate-500">계약금은 당첨 직후 계약 때 <b>현금</b>으로 내요(SH 20%, LH 5%). 버팀목 대출(보증금 80%·한도 중 작은 값)은 입주 때 잔금에만 나와요. 월 추가 저축 = 계약금을 계약 달까지, 계약금+입주 때 대출 외 금액을 입주 달까지 모으는 데 필요한 월 금액 중 큰 값 (이사·가구 비용 제외). 상한을 넘으면 <b className="text-red-500">패스</b>.</p>
      </Card>
      <Section title="후보별 필요 자금" right={<AsmLegend />}>
        <div className="space-y-2">{live.map(c => { const r = R[c.id], a = c.assumed?.price;
          return <Card key={c.id} className="flex cursor-pointer items-center gap-3 !py-3" onClick={() => open(c.id)}>
            <PanBadge pan={c.pan} size="sm" />
            <div className="min-w-0 flex-1"><div className="truncate text-[14px] font-bold">{c.name}</div><div className="text-[12.5px] text-slate-700">필요 현금 <b className={cx('rounded px-0.5', a && 'asm')}>{won(r.cashTotal)}</b> <span className="text-slate-400">(대출 {Math.round(r.loanRatio * 100)}% · {won(r.loanAmt)})</span></div>
              <div className="text-[12px] text-slate-500">계약 때 <span className={cx('rounded px-0.5', a && 'asm')}>{won(r.contractCash)}</span> {ym(c.contract)} · 입주 때 <span className={cx('rounded px-0.5', a && 'asm')}>{won(r.moveinCash)}</span> {ym(c.movein)}</div>
              <div className="text-[12px] text-slate-500">입주 후 월 <b className="text-slate-700">{fmt1(r.monthly)}만</b> = 월세 {fmt1(c.rent)}만 + 이자 {fmt1(r.interest)}만</div></div>
            <div className="text-right"><div className={cx('rounded px-1 text-[15px] font-extrabold', a && 'asm')}>월 {fmt(r.need)}만</div>
              {r.feasible ? <div className="text-[12px] font-bold text-green-600">가능</div> : <div className="text-[11.5px] font-semibold text-red-500">패스 · {won(r.savedNeeded)} 모으면</div>}</div>
          </Card>; })}</div>
      </Section>
    </div>
  );
}
