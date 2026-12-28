import { COMPLEXES } from './data.js';
import { daysUntil } from './calc.js';
import { progOf } from './elig.js';
import { chgText } from './changes.js';

// 관심(★) 단지 → 없으면 순위 안 단지·최우선(◎)
export function targetsOf(R, fav) {
  const ok = c => !R[c.id].excluded && !['✕', '참고'].includes(c.pan);
  const f = COMPLEXES.filter(c => fav.has(c.id) && ok(c));
  return f.length ? { list: f, from: 'fav' } : { list: COMPLEXES.filter(c => ok(c) && (R[c.id].rank || c.pan === '◎')), from: 'auto' };
}
// 접수일이 가장 가까운 묶음 (같은 날 접수하는 단지들)
export function nextApply(list) {
  const up = list.filter(c => c.apply && daysUntil(c.apply) >= -3).sort((a, b) => a.apply.localeCompare(b.apply));
  if (!up.length) return null;
  return { date: up[0].apply, d: daysUntil(up[0].apply), list: up.filter(c => c.apply === up[0].apply) };
}


// ---------- 청약통장 납입 기록 ----------
// paylog = ['YYYY-MM', ...] 납입한 달. 체크하면 배점의 납입 횟수(P.payCount)도 +1, 풀면 -1
export function payToggle(paylog, count, ym) {
  const on = paylog.includes(ym);
  return { paylog: on ? paylog.filter(x => x !== ym) : [...paylog, ym].sort(), count: Math.max(0, (count || 0) + (on ? -1 : 1)) };
}
// 최근 n개월 (오래된 달 → 이번 달)
export function lastMonths(now, n = 12) {
  const [y, m] = now.slice(0, 7).split('-').map(Number), out = [];
  for (let i = n - 1; i >= 0; i--) { const k = y * 12 + m - 1 - i; out.push(`${Math.floor(k / 12)}-${String(k % 12 + 1).padStart(2, '0')}`); }
  return out;
}

// ---------- 공고가 확정되면 할 일 ----------
// 관심 단지 중 공고 일정이 확정(LH 공고 · SH 공고 본문)된 곳 → 아직 안 지난 일정들
import { applyFixed } from './overlay.js';
export function noticeTasks(list, today) {
  const out = [];
  for (const c of list) {
    if (!applyFixed(c)) continue;
    const steps = [
      ['apply', '청약 접수', c.apply, c.applyEnd && c.applyEnd !== c.apply ? `~${c.applyEnd.slice(5)}` : ''],
      ['docs', '서류 제출', c.docsDue?.[0], c.docsDue?.[1] ? `~${c.docsDue[1].slice(5)}` : ''],
      ['winner', '당첨자 발표', c.winner, ''],
    ].filter(([, , d, ], i) => d && (i === 0 ? (c.applyEnd || d) : d) >= today).map(([k, t, d, sub]) => ({ k, t, d, sub }));
    if (steps.length) out.push({ c, steps });
  }
  return out.sort((a, b) => a.steps[0].d.localeCompare(b.steps[0].d));
}

// ---------- 서류 발급일 ----------
// 발급받는 서류는 공고일 이후 발급분만 인정. prep[id] = 'YYYY-MM-DD'(준비한 날) 또는 true(예전 기록, 날짜 모름)
export const ISSUED = new Set(['family', 'resident', 'abstract', 'marriage', 'marriage2', 'seal', 'preg']);
export function docWarn(id, val, notice, today) {
  if (!ISSUED.has(id) || !notice) return null;
  if (!val) return today < notice ? 'wait' : null;
  if (typeof val === 'string' && val < notice) return 'early';
  return null;
}

// ---------- 알림 모아보기 ----------
// 여러 곳에서 오는 알림을 한 목록으로. key가 같으면 같은 알림 (본 것 표시용)
// news: waitNews 결과, notices: data/notices.json items, tasks: noticeTasks 결과, payDue: 이번 달 납입 체크 안 함
export function collectAlerts({ news = [], notices = [], tasks = [], payDue = null, backup = null, changes = [], watch = null, now, names = {} }) {
  const out = [], ago = d => (Date.parse(now) - Date.parse(d)) / 864e5, left = d => (Date.parse(d) - Date.parse(now)) / 864e5;
  for (const x of news) out.push({ key: `wait:${x.id}:${x.seq}`, kind: 'wait', icon: 'notice', title: `${names[x.id] || x.id} 예비 ${x.rows.map(r => r[3] + '번').join('·')}까지 불렀어요`, sub: `내 예비 ${x.no}번 · ${x.date || ''} 게시`, id: x.id, seq: x.seq, d: x.date || now });
  for (const n of notices) {
    if (n.fix && (n.fixRel || n.match?.length)) {
      if (ago(n.seen || n.date) <= 14) out.push({ key: `fix:${n.id}`, kind: 'fix', icon: 'warning', title: `정정공고가 나왔어요 · ${n.title.replace(/^\[?\s*정정\s*공고\s*\]?\s*/, '')}`, sub: `${n.src} · ${n.date || ''} · 일정·자격이 바뀌었을 수 있어요`, url: n.url, id: n.match?.[0]?.id, d: n.seen || n.date });
      continue;
    }
    const rel = n.rel || n.match?.length;
    if (!rel) continue;
    if (n.close && left(n.close) >= 0 && left(n.close) <= 3) out.push({ key: `due:${n.id}`, kind: 'due', icon: 'clock', title: `마감 ${Math.round(left(n.close)) ? `D-${Math.round(left(n.close))}` : '오늘'} · ${n.title}`, sub: `${n.src} · 마감 ${n.close}`, url: n.url, d: n.close });
    else if (ago(n.seen || n.date) <= 7) out.push({ key: `new:${n.id}`, kind: 'new', icon: 'notice', title: n.title, sub: `${n.src} 새 공고 · ${n.date || ''}`, url: n.url, id: n.match?.[0]?.id, d: n.seen || n.date });
  }
  for (const t of tasks) out.push({ key: `task:${t.c.id}:${t.steps[0].k}:${t.steps[0].d}`, kind: 'task', icon: 'cal', title: `공고 확정 · ${t.c.name}`, sub: t.steps.map(s => `${s.t} ${s.d.slice(5).replace('-', '.')}${s.sub}`).join(' · '), id: t.c.id, d: t.steps[0].d });
  // 자동 갱신으로 바뀐 값: 관심 단지(watch)만, 14일 안에 처음 본 것. 단지·날짜별로 한 줄
  const byC = new Map();
  for (const d of changes) if (d.at && ago(d.at) <= 14 && (!watch || watch.has(d.id))) { const k = d.id + '|' + d.at; byC.set(k, [...(byC.get(k) || []), d]); }
  for (const [k, ds] of byC) out.push({ key: `chg:${k}:${ds.map(d => d.k + d.to).join(',')}`, kind: 'chg', icon: 'notice', title: `값이 바뀌었어요 · ${names[ds[0].id] || ds[0].id}`, sub: ds.map(chgText).join(' · '), id: ds[0].id, d: ds[0].at });
  if (payDue) out.push({ key: `pay:${payDue}`, kind: 'pay', icon: 'won', title: `${+payDue.slice(5)}월 청약통장 납입 체크`, sub: '납입했으면 눌러서 기록', d: now });
  if (backup) out.push({ key: `backup:${now.slice(0, 7)}`, kind: 'backup', icon: 'download', title: backup.at ? `마지막 백업 뒤 ${backup.days}일 지났어요` : '아직 백업한 적이 없어요', sub: '폰을 바꾸거나 브라우저 데이터를 지우면 기록이 사라져요 · 눌러서 백업', d: now });
  const rank = { due: 0, fix: 1, wait: 2, task: 3, chg: 4, new: 5, pay: 6, backup: 7 };
  return out.sort((a, b) => rank[a.kind] - rank[b.kind] || String(b.d).localeCompare(String(a.d)));
}

// ---------- 청약 결과 통계 ----------
// log: [{cid, at, round, stage, waitNo}]. 반기(상·하반기)별 묶음 + 결과 나온 것 중 당첨·예비 비율 + 단지별 예비번호 변화
export function logStats(log) {
  const half = d => `${d.slice(0, 4)} ${+d.slice(5, 7) <= 6 ? '상반기' : '하반기'}`;
  const by = {};
  for (const e of log || []) {
    const k = half(e.at || '0000-01'), g = by[k] ||= { k, n: 0, win: 0, reserve: 0, lose: 0, open: 0, cancel: 0 };
    g.n++;
    if (e.stage === 'win') g.win++; else if (e.stage === 'reserve') g.reserve++; else if (e.stage === 'lose') g.lose++;
    else if (e.stage === 'cancel') g.cancel++; else g.open++;
  }
  const rows = Object.values(by).sort((a, b) => b.k.localeCompare(a.k));
  const sum = f => rows.reduce((a, r) => a + r[f], 0);
  const done = sum('win') + sum('reserve') + sum('lose');
  const waits = {};
  for (const e of [...(log || [])].filter(e => e.stage === 'reserve' && e.waitNo > 0).sort((a, b) => a.at.localeCompare(b.at))) (waits[e.cid] ||= []).push([e.at, e.waitNo, e.round || '']);
  return { rows, total: sum('n'), done, hit: done ? (sum('win') + sum('reserve')) / done : null, win: sum('win'), reserve: sum('reserve'), waits };
}

// 백업 알림: 남길 기록(관심·계획·청약 기록·임장·저축·내 정보)이 있는데 백업한 지 30일 넘었거나 한 번도 안 했을 때
export function backupDue(now, at, hasData, days = 30) {
  if (!hasData) return null;
  if (!at) return { at: null };
  const d = Math.floor((Date.parse(now) - Date.parse(at.slice(0, 10))) / 864e5);
  return d >= days ? { at, days: d } : null;
}

// ---------- 확인이 필요한 값 모아보기 ----------
// 단지마다: 확인한 지 오래된 값(stale일 넘음) + 아직 추정인 항목. 관심 단지 먼저, 그다음 항목 많은 순
export const ASM_LABEL = { price: '임대조건', depAsm: '보증금', mgmtAsm: '관리비', loc: '위치', walk: '역까지 도보', time: '출퇴근 시간', size: '면적', svc: '서비스 면적' };
// 돈 계산에 바로 들어가는 추정 (월 주거비·필요 현금이 달라짐)
export const MONEY_ASM = new Set(['price', 'depAsm', 'mgmtAsm']);
export function checkList(complexes, now, fav = new Set(), stale = 90) {
  const out = [];
  for (const c of complexes) {
    if (c.pan === '✕' || c.pan === '참고') continue;
    const est = [...Object.keys(c.assumed || {}).filter(k => c.assumed[k]), ...(c.depAsm ? ['depAsm'] : []), ...(c.mgmtAsm ? ['mgmtAsm'] : []), ...(c.svc && !c.svc.real ? ['svc'] : [])]
      .filter((k, i, a) => ASM_LABEL[k] && a.indexOf(k) === i);
    const days = c.checked ? Math.floor((Date.parse(now) - Date.parse(c.checked)) / 864e5) : null;
    const old = days == null || days > stale;
    const key = old || est.some(k => MONEY_ASM.has(k));
    if (est.length || old) out.push({ c, est, days, old, key, fav: fav.has(c.id) });
  }
  return out.sort((a, b) => b.fav - a.fav || b.key - a.key || b.old - a.old || b.est.length - a.est.length || a.c.name.localeCompare(b.c.name));
}

// ---------- 홈 꾸미기 ----------
// 카드 묶음 둘 (PC에서 왼쪽·오른쪽 칸). 저장값 {order:[key], hide:[key]} 에 없는 새 카드는 기본 자리 끝에 붙인다
export const HOME_CARDS = { left: [['wait', '예비번호 새 소식'], ['todo', '다음 할 일'], ['news', '새 공고']], right: [['top', '순위 TOP 3'], ['cash', '필요 현금 준비'], ['cand', '후보 제안']] };
export function homeLayout(saved = {}) {
  const hide = new Set(saved.hide || []), order = saved.order || [];
  const pick = g => {
    const keys = HOME_CARDS[g].map(x => x[0]);
    return [...order.filter(k => keys.includes(k)), ...keys.filter(k => !order.includes(k))].map(k => ({ k, t: HOME_CARDS[g].find(x => x[0] === k)[1], hidden: hide.has(k) }));
  };
  return { left: pick('left'), right: pick('right') };
}
// 한 칸 위(-1)·아래(+1)로. 같은 묶음 안에서만 움직인다
export function homeMove(saved = {}, key, d) {
  const L = homeLayout(saved), g = L.left.some(x => x.k === key) ? 'left' : 'right';
  const keys = L[g].map(x => x.k), i = keys.indexOf(key), j = i + d;
  if (i < 0 || j < 0 || j >= keys.length) return saved;
  [keys[i], keys[j]] = [keys[j], keys[i]];
  const other = L[g === 'left' ? 'right' : 'left'].map(x => x.k);
  return { ...saved, order: g === 'left' ? [...keys, ...other] : [...other, ...keys] };
}
export const homeToggle = (saved = {}, key) => { const h = new Set(saved.hide || []); h.has(key) ? h.delete(key) : h.add(key); return { ...saved, hide: [...h] }; };

// ---------- 같은 공고(회차) 단지 ----------
// 같은 공급처 · 같은 접수일 · 같은 제도 = 한 공고로 본다 (접수일이 추정이면 묶음도 추정)
export function sameRound(c, list = COMPLEXES) {
  if (!c?.apply || c.pan === '✕' || c.pan === '참고') return [];
  const p = progOf(c);
  return list.filter(x => x.pan !== '✕' && x.pan !== '참고' && x.sup === c.sup && x.apply === c.apply && progOf(x) === p);
}

// ---------- 검색 최근 기록 ----------
// 맨 앞에 넣고 같은 말은 하나만, 최대 n개. 2글자 미만은 남기지 않음
export function pushRecent(list, q, n = 5) {
  const t = (q || '').trim();
  if (t.length < 2) return list || [];
  return [t, ...(list || []).filter(x => x !== t)].slice(0, n);
}

// ---------- 신청 뒤 흐름 ----------
// 신청(applied)·서류 제출(docs) 단계인 기록마다 다음에 할 일: 서류 대상자 발표 기다림 → 대상자인지 묻기 → 서류 제출 마감 → 당첨 발표
// 접수가 끝나 다음 회차로 넘어간 단지는 지난 회차 일정(pastRound)을 쓴다
export function afterApply(log, find, now) {
  const last = {};
  for (const e of log) if ((e.stage === 'applied' || e.stage === 'docs') && (!last[e.cid] || e.at > last[e.cid].at)) last[e.cid] = e;
  const out = [];
  for (const e of Object.values(last)) {
    const c = find(e.cid); if (!c) continue;
    const pr = c.pastRound, rd = pr && e.at <= (pr.applyEnd || pr.apply) ? pr : c;
    const d = x => x ? Math.round((Date.parse(x) - Date.parse(now)) / 864e5) : null;
    if (e.stage === 'applied' && rd.docsAnn) {
      if (rd.docsAnn > now) out.push({ e, c, kind: 'docsAnnWait', date: rd.docsAnn, d: d(rd.docsAnn) });
      else out.push({ e, c, kind: 'docsAsk', date: rd.docsAnn, d: d(rd.docsAnn), docs: rd.docsDue });
      continue;
    }
    if (e.stage === 'docs' && rd.docsDue && rd.docsDue[1] >= now) { out.push({ e, c, kind: 'docsDue', date: rd.docsDue[1], from: rd.docsDue[0], d: d(rd.docsDue[1]) }); continue; }
    if (rd.winner && rd.winner >= now) out.push({ e, c, kind: 'winWait', date: rd.winner, d: d(rd.winner) });
  }
  const rank = { docsAsk: 0, docsDue: 1, docsAnnWait: 2, winWait: 3 };
  return out.sort((a, b) => rank[a.kind] - rank[b.kind] || a.date.localeCompare(b.date));
}
