'use strict';
const VERSION = 'v1 · 2026-12-02';
const $ = (s, el = document) => el.querySelector(s);
const fmt = n => (n == null || isNaN(n)) ? '-' : Math.round(n).toLocaleString('ko-KR');
const fmt1 = n => (n == null || isNaN(n)) ? '-' : (Math.round(n * 10) / 10).toLocaleString('ko-KR');
const won = n => { if (n == null || isNaN(n)) return '-'; const e = Math.floor(n / 10000), m = Math.round(n % 10000); return e ? `${e}억${m ? ' ' + m.toLocaleString('ko-KR') + '만' : ''}` : `${m.toLocaleString('ko-KR')}만`; };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- 저장 (이 기기에만) ----------
const store = {
  get(k, d) { try { const v = localStorage.getItem('cy_' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('cy_' + k, JSON.stringify(v)); } catch { } },
};
const DEFAULTS = { saved: 0, cap: 200, loan: 0.8, rate: 2.5, depRatio: 0.2, moving: 500, okLim: 80, maxLim: 100 };
let S = Object.assign({}, DEFAULTS, store.get('settings', {}));
let FAV = new Set(store.get('fav', []));
let MEMO = store.get('memo', {});
let CMP = new Set();

// ---------- 계산 ----------
const PAN_ORDER = { '◎': 1, '○': 2, '△': 3, '후순위': 4, '참고': 8, '✕': 9 };
const PAN_COLOR = { '◎': '#1a7f4b', '○': '#2563eb', '△': '#ea8a00', '후순위': '#9ca3af', '참고': '#6b7280', '✕': '#4b5563' };
const routeTotal = legs => legs ? legs.reduce((a, l) => a + (l[0] === 'W' ? l[1] : l[0] === 'S' ? l[4] + 3 : l[5] + 3), 0) : null;
function monthsUntil(dateStr) {
  const d = new Date(dateStr), t = new Date();
  return Math.max(1, (d.getFullYear() - t.getFullYear()) * 12 + d.getMonth() - t.getMonth());
}
function daysUntil(dateStr) { const d = new Date(dateStr + 'T00:00:00'), t = new Date(); t.setHours(0, 0, 0, 0); return Math.round((d - t) / 864e5); }
function crit(size) { let c = null; for (const x of CRITERIA) if (size >= x.min) c = x; return c; }

function calc(c) {
  const r = {};
  r.times = {};
  for (const d of DESTS) r.times[d.key] = c.routes ? routeTotal(c.routes[d.key]) : ({ gongdeok: c.gd, mapo: c.md, sindorim: c.sd })[d.key];
  const cr = crit(c.size);
  r.crit = cr;
  r.critPass = !!cr && c.walk <= cr.walk && r.times.gongdeok <= cr.gongdeok;
  r.critText = !cr ? '36㎡ 미만' : r.critPass ? '충족' : '미달';
  r.hasPrice = c.dep != null;
  if (r.hasPrice) {
    r.monthly = c.rent + c.dep * S.loan * (S.rate / 100) / 12;
    r.priceJudge = r.monthly <= S.okLim ? '적정' : r.monthly <= S.maxLim ? '허용' : '초과';
    r.contractCash = c.dep * S.depRatio;
    r.moveinCash = S.moving + c.dep * Math.max(0, 1 - S.depRatio - S.loan);
    r.mC = monthsUntil(c.contract); r.mM = monthsUntil(c.movein);
    r.need = Math.max(Math.max(0, r.contractCash - S.saved) / r.mC, Math.max(0, r.contractCash + r.moveinCash - S.saved) / r.mM);
    r.feasible = r.need <= S.cap;
    r.savedNeeded = Math.max(0, r.contractCash - S.cap * r.mC, r.contractCash + r.moveinCash - S.cap * r.mM);
  }
  r.excluded = c.pan === '✕' || c.pan === '참고';
  r.group = c.kind === '공공임대' ? '공공임대' : c.size < 44 ? '36~43㎡' : c.size < 55 ? '44~54㎡' : '55㎡ 이상';
  r.score = (PAN_ORDER[c.pan] || 9) * 1e4 + (r.critPass ? 0 : 5000) + (r.hasPrice && !r.feasible ? 2e5 : 0) + (r.monthly ?? 999);
  return r;
}
let R = {};
function recalc() {
  R = {};
  COMPLEXES.forEach(c => R[c.id] = calc(c));
  const ranked = COMPLEXES.filter(c => !R[c.id].excluded).sort((a, b) => R[a.id].score - R[b.id].score);
  let n = 0;
  ranked.forEach(c => { R[c.id].rank = R[c.id].feasible === false ? null : ++n; });
  ranked.filter(c => R[c.id].rank == null).forEach(c => R[c.id].rank = null);
}
const byId = id => COMPLEXES.find(c => c.id === id);
const A = (c, k) => c.assumed && c.assumed[k] ? ' asm' : '';

// ---------- 공통 조각 ----------
function badge(p) { return `<span class="badge b-${p}">${p}</span>`; }
function feasChip(r) { if (!r.hasPrice) return '<span class="chip">가격 없음</span>'; return r.feasible ? '<span class="chip ok">가능</span>' : `<span class="chip bad">패스</span><span class="chip warn">모아둔 돈 ${won(Math.ceil(r.savedNeeded / 10) * 10)} 이상이면 가능</span>`; }
function critChip(r) { return `<span class="chip ${r.critPass ? 'ok' : 'warn'}">기준 ${r.critText}</span>`; }
function cardHTML(c, opts = {}) {
  const r = R[c.id];
  const dim = r.excluded || (r.hasPrice && !r.feasible) ? ' dim' : '';
  const cmp = opts.compare ? `<input type="checkbox" class="cmp" data-cmp="${c.id}" ${CMP.has(c.id) ? 'checked' : ''} aria-label="비교에 추가">` : '';
  return `<div class="card${dim}" data-open="${c.id}">
    <div class="row">${cmp}<span class="rank">${r.rank ?? '–'}</span>${badge(c.pan)}
      <div class="sp"><div class="name">${esc(c.name)}</div><div class="sub"><span class="${A(c, 'loc').trim()}">${esc(c.area)} · ${esc(c.sub)}</span></div></div>
      <button class="star ${FAV.has(c.id) ? 'on' : ''}" data-fav="${c.id}" aria-label="관심">★</button></div>
    <div class="chips">${critChip(r)}${feasChip(r)}<span class="chip">${esc(c.type)}</span>${r.priceJudge ? `<span class="chip ${r.priceJudge === '초과' ? 'bad' : r.priceJudge === '허용' ? 'warn' : 'ok'}">주거비 ${r.priceJudge}</span>` : ''}</div>
    <div class="grid">
      <div class="cell${A(c, 'size')}"><div class="k">전용</div><div class="v">${c.size}㎡</div></div>
      <div class="cell${A(c, 'walk')}"><div class="k">${c.st ? esc(c.st) + '역' : '역'}까지</div><div class="v">${c.walkMode || '도보'} ${c.walk}분</div></div>
      <div class="cell${c.assumed?.time ? ' asm' : ''}"><div class="k">공덕까지</div><div class="v">${r.times.gongdeok}분</div></div>
      <div class="cell${A(c, 'price')}"><div class="k">보증금</div><div class="v">${r.hasPrice ? won(c.dep) : '-'}</div></div>
      <div class="cell${A(c, 'price')}"><div class="k">월 주거비</div><div class="v">${r.hasPrice ? fmt1(r.monthly) + '만' : '-'}</div></div>
      <div class="cell${A(c, 'price')}"><div class="k">월 추가 저축</div><div class="v">${r.hasPrice ? fmt(r.need) + '만' : '-'}</div></div>
    </div></div>`;
}
function bindCards(root) {
  root.querySelectorAll('[data-fav]').forEach(b => b.onclick = e => { e.stopPropagation(); const id = b.dataset.fav; FAV.has(id) ? FAV.delete(id) : FAV.add(id); store.set('fav', [...FAV]); renderAll(); });
  root.querySelectorAll('[data-cmp]').forEach(b => b.onclick = e => { e.stopPropagation(); const id = b.dataset.cmp; if (b.checked) { if (CMP.size >= 3) { b.checked = false; alert('최대 3곳까지 비교할 수 있어요'); return; } CMP.add(id); } else CMP.delete(id); updateFab(); });
  root.querySelectorAll('[data-open]').forEach(el => el.onclick = () => openDetail(el.dataset.open));
}

// ---------- 경로 ----------
const stPos = k => STATIONS[k];
function legHTML(l) {
  if (l[0] === 'W') return `<li class="walk"><span class="tag" style="background:#9ca3af">도보</span><span>${esc(l[2])}${l[2].endsWith(')') ? '' : '역'}까지 걷기</span><span class="m">${l[1]}분</span></li>`;
  if (l[0] === 'S') { const L = LINES[l[1]]; return `<li style="border-left-color:${L.color}${L.planned ? ';border-left-style:dashed' : ''}"><span class="tag" style="background:${L.color}">${esc(L.name.replace('(2031 개통 예정)', ''))}</span><span>${esc(l[2])} → ${esc(l[3])} <small class="note">${l[5]}정거장${L.planned ? ' · 개통 예정' : ''}</small></span><span class="m">${l[4]}분</span></li>`; }
  const col = BUS[l[1]] || '#3D5BAB';
  return `<li class="bus" style="border-left-color:${col}"><span class="tag" style="background:${col}">${esc(l[1])}버스</span><span>${l[3] === '@' ? '단지 앞' : esc(l[3]) + '역'} → ${esc(l[4])}역 <small class="note">${esc(l[2])}</small></span><span class="m">${l[5]}분</span></li>`;
}
function routeBlock(c, key) {
  const legs = key === 'future' ? c.future : c.routes?.[key];
  if (!legs) return '<p class="note">단지가 정해지지 않아 경로가 없어요.</p>';
  const boards = legs.filter(l => l[0] !== 'W').length;
  return `<ul class="tl">${legs.map(legHTML).join('')}</ul>
    <div class="total"><span>예상 ${routeTotal(legs)}분</span><span class="note">환승 ${Math.max(0, boards - 1)}회 · 대기 포함 추정</span></div>`;
}
function dirLinks(c, d) {
  const [dl, dg] = STATIONS[d.st];
  const k = `https://map.kakao.com/link/from/${encodeURIComponent(c.name)},${c.lat},${c.lng}/to/${encodeURIComponent(d.name)},${dl},${dg}`;
  const n = `nmap://route/public?slat=${c.lat}&slng=${c.lng}&sname=${encodeURIComponent(c.name)}&dlat=${dl}&dlng=${dg}&dname=${encodeURIComponent(d.name)}&appname=cheongyak_map`;
  return `<div class="btns"><a class="btn" href="${k}" target="_blank" rel="noopener">카카오맵 길찾기</a><a class="btn" href="${n}">네이버지도 앱</a></div>`;
}

// ---------- 상세 ----------
let curDest = 'gongdeok';
function detailHTML(c, inMap) {
  const r = R[c.id];
  const dtabs = c.routes ? `<div class="dtabs">${DESTS.map(d => `<button data-dest="${d.key}" class="${curDest === d.key ? 'on' : ''}">${d.name} ${r.times[d.key]}분</button>`).join('')}${c.future ? `<button data-dest="future" class="${curDest === 'future' ? 'on' : ''}">개통 후</button>` : ''}</div>` : '';
  const dest = DESTS.find(d => d.key === curDest);
  return `${inMap ? '<div class="grab"></div>' : ''}${cardHTML(c).replace('class="card', 'class="card" style="box-shadow:none;padding:0" data-x="')}
    ${dtabs}${c.routes ? routeBlock(c, curDest) : ''}${c.routes && c.lat && dest ? dirLinks(c, dest) : ''}
    <div class="card" style="margin-top:12px;background:#f8fafc;box-shadow:none">
      <div class="note"><b>일정(추정)</b> 청약 ${c.apply} · 계약 ${c.contract.slice(0, 7)} · 입주 ${c.movein.slice(0, 7)}<br>
      <b>다음 공고</b> ${esc(c.next)}<br><b>발전 가능성</b> ${esc(c.dev)}<br><b>메모</b> ${esc(c.memo)}<br>
      <b>가격 출처</b> <span class="${['가정', 'SH 평균', '단지 범위'].includes(c.priceSrc) ? 'asm' : ''}">${esc(c.priceSrc)}</span>
      ${r.hasPrice ? `<br><b>계약금</b> ${won(r.contractCash)} (${c.contract.slice(0, 7)}까지) · <b>입주 때 현금</b> ${won(r.moveinCash)}` : ''}</div>
    </div>
    <textarea data-memo="${c.id}" placeholder="내 메모 (이 기기에만 저장)">${esc(MEMO[c.id] || '')}</textarea>
    <div class="btns">${!inMap && c.lat ? `<button class="btn pri" data-goto="${c.id}">지도에서 보기</button>` : ''}<button class="btn" data-ics="${c.id}">일정 캘린더에 추가</button></div>`;
}
function bindDetail(root, c, inMap) {
  root.querySelectorAll('[data-dest]').forEach(b => b.onclick = e => { e.stopPropagation(); curDest = b.dataset.dest; inMap ? showSheet(c.id) : openDetail(c.id); if (inMap) drawRoute(c); });
  root.querySelectorAll('[data-memo]').forEach(t => t.oninput = () => { MEMO[c.id] = t.value; store.set('memo', MEMO); });
  root.querySelectorAll('[data-goto]').forEach(b => b.onclick = () => { closeModal(); go('map'); setTimeout(() => selectOnMap(c.id), 150); });
  root.querySelectorAll('[data-ics]').forEach(b => b.onclick = () => downloadICS([c]));
  root.querySelectorAll('[data-fav]').forEach(b => b.onclick = e => { e.stopPropagation(); FAV.has(c.id) ? FAV.delete(c.id) : FAV.add(c.id); store.set('fav', [...FAV]); b.classList.toggle('on'); });
}
function openDetail(id) { const c = byId(id); if (!c.routes && curDest === 'future') curDest = 'gongdeok'; if (curDest === 'future' && !c.future) curDest = 'gongdeok'; $('#modalBody').innerHTML = detailHTML(c, false); bindDetail($('#modalBody'), c, false); $('#modal').classList.remove('hidden'); }
function closeModal() { $('#modal').classList.add('hidden'); }
$('#modal').onclick = e => { if (e.target.id === 'modal') closeModal(); };

// ---------- 홈 ----------
function renderHome() {
  const live = COMPLEXES.filter(c => !R[c.id].excluded);
  const upcoming = live.filter(c => daysUntil(c.apply) >= 0 && c.pan !== '후순위').sort((a, b) => a.apply.localeCompare(b.apply));
  const next = upcoming[0];
  const top = live.filter(c => R[c.id].rank && c.pan !== '후순위').sort((a, b) => R[a.id].rank - R[b.id].rank).slice(0, 3);
  const near = live.filter(c => c.pan !== '후순위' && R[c.id].hasPrice && !R[c.id].feasible && R[c.id].critPass).sort((a, b) => (PAN_ORDER[a.pan] - PAN_ORDER[b.pan]) || (R[a.id].savedNeeded - R[b.id].savedNeeded)).slice(0, 3);
  const backup = live.filter(c => c.pan === '후순위' && R[c.id].feasible);
  const t1 = top[0] && R[top[0].id];
  const pct = t1 ? Math.min(100, S.saved / t1.contractCash * 100) : 0;
  const feas = live.filter(c => R[c.id].feasible).length, pass = live.filter(c => R[c.id].hasPrice && !R[c.id].feasible).length;
  $('#tab-home').innerHTML = `
    <div class="hero">${next ? `<div class="t">다음 청약 (추정)</div><div class="dd">D-${daysUntil(next.apply)}</div>
      <div>${esc(next.next)}</div><div class="t" style="margin-top:4px">${next.apply} 접수 예상 · ${upcoming.filter(c => c.apply === next.apply).length}곳 해당</div>` : '<div class="dd">예정된 청약 없음</div>'}</div>
    <div class="h2">지금 순위 TOP 3</div>
    ${top.length ? top.map(c => cardHTML(c)).join('') : `<div class="card note">지금 조건(모아둔 돈 ${won(S.saved)}, 월 추가 저축 상한 ${S.cap}만 원)으로는 서울 후보가 모두 <b>패스</b>예요. 아래는 가장 가까운 후보예요. <b>자금</b> 탭에서 모아둔 돈을 넣으면 다시 계산돼요.</div>`}
    ${top.length < 3 && near.length ? `<div class="h2">조금만 더 모으면 가능</div>${near.map(c => cardHTML(c)).join('')}` : ''}
    ${backup.length ? `<div class="note" style="margin:4px 2px 12px">후순위인 창릉 ${backup.length}곳은 지금 조건으로도 가능해요 (목록 탭에서 보기).</div>` : ''}
    ${t1 ? `<div class="card"><div class="row"><b>1위 계약금 준비</b><span class="sp"></span><span class="note">${won(S.saved)} / ${won(t1.contractCash)}</span></div>
      <div class="bar"><i style="width:${pct}%"></i></div><div class="note" style="margin-top:6px">${esc(top[0].name)} 계약(${top[0].contract.slice(0, 7)})까지 매달 약 ${fmt(t1.need)}만 원 추가 저축</div></div>` : ''}
    <div class="stats"><div class="stat"><b>${feas}</b><span>가능</span></div><div class="stat"><b>${pass}</b><span>패스</span></div><div class="stat"><b>${FAV.size}</b><span>관심 ★</span></div></div>
    <div class="h2">보는 법</div>
    <div class="card note">
      <div class="legendbox"><span class="sw"></span> 노란색 = 가정·평균값 (공고 원문으로 확인 전)</div>
      <p>판정 ◎ 최우선 · ○ 지원 · △ 조건부 · 후순위(창릉, 철도 개통 확인 후)</p>
      <p>위치 기준(공덕): 36㎡ 역 8분·40분 / 44㎡ 12분·50분 / 55㎡ 16분·60분</p>
      <p>순위 = 판정 → 기준 충족 → 월 주거비 낮은 순. 월 추가 저축이 상한을 넘으면 <b>패스</b>로 순위에서 빠져요.</p>
      <p>일정·시간·좌표는 추정이에요. 실제 공고와 길찾기로 꼭 확인하세요. 입력한 금액·메모는 이 기기에만 저장돼요.</p>
    </div>
    <div class="h2">출처</div><div class="card note">${SOURCES.map(s => `· <a href="${s.u}" target="_blank" rel="noopener">${esc(s.t)}</a>`).join('<br>')}</div>`;
  bindCards($('#tab-home'));
}

// ---------- 목록 ----------
let F = { pan: '전체', group: '전체', feas: '전체', fav: false, sort: 'rank' };
function renderList() {
  const opts = (k, arr) => `<div class="seg">${arr.map(v => `<button data-f="${k}" data-v="${v}" class="${F[k] === v ? 'on' : ''}">${v}</button>`).join('')}</div>`;
  let list = COMPLEXES.filter(c => (F.pan === '전체' || c.pan === F.pan) && (F.group === '전체' || R[c.id].group === F.group)
    && (F.feas === '전체' || (F.feas === '가능' ? R[c.id].feasible : R[c.id].hasPrice && !R[c.id].feasible)) && (!F.fav || FAV.has(c.id)));
  const key = { rank: c => R[c.id].excluded ? 9e9 : (R[c.id].rank ?? 1e6 + R[c.id].score), monthly: c => R[c.id].monthly ?? 1e9, gongdeok: c => R[c.id].times.gongdeok ?? 999, apply: c => c.apply, need: c => R[c.id].need ?? 1e9 }[F.sort];
  list.sort((a, b) => { const x = key(a), y = key(b); return x < y ? -1 : x > y ? 1 : 0; });
  $('#tab-list').innerHTML = `<div class="filters">${opts('pan', ['전체', '◎', '○', '△', '후순위', '✕'])}${opts('group', ['전체', '36~43㎡', '44~54㎡', '55㎡ 이상', '공공임대'])}
    <div class="row">${opts('feas', ['전체', '가능', '패스'])}<span class="sp"></span>
    <button class="btn ${F.fav ? 'pri' : ''}" data-favf>★</button>
    <select id="sortSel"><option value="rank">순위순</option><option value="monthly">월 주거비순</option><option value="gongdeok">공덕 시간순</option><option value="apply">청약일순</option><option value="need">월 추가 저축순</option></select></div>
    <div class="note">체크하면 최대 3곳 비교 · <span class="sw"></span> 노란색 = 가정값</div></div>
    ${list.map(c => cardHTML(c, { compare: true })).join('') || '<p class="note">조건에 맞는 후보가 없어요.</p>'}`;
  $('#sortSel').value = F.sort;
  $('#sortSel').onchange = e => { F.sort = e.target.value; renderList(); };
  $('#tab-list').querySelectorAll('[data-f]').forEach(b => b.onclick = () => { F[b.dataset.f] = b.dataset.v; renderList(); });
  $('[data-favf]').onclick = () => { F.fav = !F.fav; renderList(); };
  bindCards($('#tab-list'));
}
function updateFab() { const b = $('#compareBtn'); b.textContent = `비교하기 (${CMP.size})`; b.classList.toggle('hidden', CMP.size < 2 || !$('#tab-list').classList.contains('active')); }
function openCompare() {
  const cs = [...CMP].map(byId);
  const rows = [
    ['판정', c => c.pan], ['종합순위', c => R[c.id].rank ?? '패스'], ['유형', c => c.type], ['전용', c => c.size + '㎡', 'size'],
    ['역까지', c => `${c.walkMode || '도보'} ${c.walk}분`, 'walk'], ['공덕', c => R[c.id].times.gongdeok + '분', 'time'], ['마포', c => R[c.id].times.mapo + '분', 'time'],
    ['신도림', c => R[c.id].times.sindorim + '분', 'time'], ['기준', c => R[c.id].critText], ['보증금', c => won(c.dep), 'price'], ['월세', c => c.rent == null ? '-' : fmt1(c.rent) + '만', 'price'],
    ['월 주거비', c => fmt1(R[c.id].monthly) + '만', 'price'], ['계약금', c => won(R[c.id].contractCash), 'price'], ['월 추가 저축', c => fmt(R[c.id].need) + '만', 'price'],
    ['현실성', c => R[c.id].hasPrice ? (R[c.id].feasible ? '가능' : '패스') : '-'], ['청약', c => c.apply], ['계약', c => c.contract.slice(0, 7)], ['입주', c => c.movein.slice(0, 7)], ['가격 출처', c => c.priceSrc],
  ];
  $('#modalBody').innerHTML = `<div class="h2" style="margin-top:0">나란히 비교</div><div class="cmpt"><table class="t"><tr><th></th>${cs.map(c => `<th style="text-align:center">${esc(c.name)}</th>`).join('')}</tr>
    ${rows.map(([k, f, a]) => `<tr><td>${k}</td>${cs.map(c => `<td style="text-align:center" class="${a && (c.assumed?.[a]) ? 'asm' : ''}">${esc(f(c))}</td>`).join('')}</tr>`).join('')}</table></div>
    <p class="note"><span class="sw"></span> 노란색 = 가정값</p>`;
  $('#modal').classList.remove('hidden');
}

// ---------- 지도 ----------
let map, markerLayer, routeLayer, sel = null;
function initMap() {
  if (map) { setTimeout(() => map.invalidateSize(), 50); return; }
  map = L.map('map', { zoomControl: false }).setView([37.565, 126.915], 12);
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(map);
  markerLayer = L.layerGroup().addTo(map); routeLayer = L.layerGroup().addTo(map);
  DESTS.forEach(d => L.marker(STATIONS[d.st], { icon: L.divIcon({ className: '', html: `<div class="destpin">${d.main ? '⭐' : '🏢'}</div>`, iconSize: [22, 22], iconAnchor: [11, 11] }) })
    .bindTooltip(d.name, { permanent: true, direction: 'right', className: 'lbl', offset: [10, 0] }).addTo(map));
  map.on('click', () => { hideSheet(); });
  $('#mapLegend').innerHTML = `<b>판정</b>${['◎', '○', '△', '후순위'].map(p => `<div class="li"><span class="dot" style="background:${PAN_COLOR[p]}"></span>${p}</div>`).join('')}
    <div class="li"><span class="dot" style="background:#ccc;opacity:.5"></span>패스(흐리게)</div>
    <b>경로</b><div class="li"><span class="ln" style="border-top:3px dotted #6b7280"></span>도보</div>
    <div class="li"><span class="ln" style="border-top:3px dashed #3D5BAB"></span>버스</div>
    <div class="li"><span class="ln" style="border-top:4px solid #996CAC"></span>지하철(노선색)</div>`;
  drawMarkers();
  setTimeout(() => map.invalidateSize(), 50);
}
function drawMarkers() {
  if (!map) return;
  markerLayer.clearLayers();
  COMPLEXES.filter(c => c.lat && c.pan !== '✕').forEach(c => {
    const r = R[c.id], dim = r.hasPrice && !r.feasible;
    const m = L.marker([c.lat, c.lng], { icon: L.divIcon({ className: '', html: `<div class="pin${dim ? ' dim' : ''}" style="background:${PAN_COLOR[c.pan]}"><b>${r.rank ?? ''}</b></div>`, iconSize: [26, 26], iconAnchor: [13, 26] }) })
      .bindTooltip(c.name, { direction: 'top', offset: [0, -24], className: 'lbl' });
    m.on('click', e => { L.DomEvent.stopPropagation(e); selectOnMap(c.id); });
    markerLayer.addLayer(m);
  });
}
function selectOnMap(id) {
  const c = byId(id); sel = id;
  if (curDest === 'future' && !c.future) curDest = 'gongdeok';
  showSheet(id); drawRoute(c);
}
function showSheet(id) { const c = byId(id); const s = $('#sheet'); s.innerHTML = detailHTML(c, true); bindDetail(s, c, true); s.classList.remove('hidden'); }
function hideSheet() { $('#sheet').classList.add('hidden'); routeLayer && routeLayer.clearLayers(); sel = null; }
function drawRoute(c) {
  routeLayer.clearLayers();
  const legs = curDest === 'future' ? c.future : c.routes?.[curDest];
  // 평형별 도보 기준 원 (가까운 역 중심, 분당 70m)
  const cr = crit(c.size);
  if (cr && c.st && STATIONS[c.st]) L.circle(STATIONS[c.st], { radius: cr.walk * 70, color: '#1F4E78', weight: 1, dashArray: '4 4', fillOpacity: .06 })
    .bindTooltip(`${cr.label} 기준: 역 도보 ${cr.walk}분 (약 ${cr.walk * 70}m)`).addTo(routeLayer);
  if (!legs) { map.setView([c.lat, c.lng], 14); return; }
  let cur = [c.lat, c.lng]; const pts = [cur];
  legs.forEach(l => {
    if (l[0] === 'W') { const to = stPos(l[2]); L.polyline([cur, to], { color: '#6b7280', weight: 4, dashArray: '2 8', lineCap: 'round' }).addTo(routeLayer); cur = to; }
    else if (l[0] === 'S') { const L1 = LINES[l[1]], a = stPos(l[2]), b = stPos(l[3]); if (cur !== a) L.polyline([cur, a], { color: '#6b7280', weight: 3, dashArray: '2 8' }).addTo(routeLayer);
      L.polyline([a, b], { color: L1.color, weight: 7, opacity: .9, dashArray: L1.planned ? '10 8' : null }).bindTooltip(`${L1.name} ${l[2]}→${l[3]}`).addTo(routeLayer);
      [a, b].forEach((p, i) => L.circleMarker(p, { radius: 5, color: L1.color, fillColor: '#fff', fillOpacity: 1, weight: 3 }).bindTooltip(i ? l[3] : l[2]).addTo(routeLayer)); cur = b; }
    else { const from = l[3] === '@' ? [c.lat, c.lng] : stPos(l[3]), to = stPos(l[4]); L.polyline([from, to], { color: BUS[l[1]] || '#3D5BAB', weight: 5, dashArray: '12 7' }).bindTooltip(`${l[1]}버스 ${l[2]}`).addTo(routeLayer); cur = to; }
    pts.push(cur);
  });
  map.fitBounds(L.latLngBounds(pts).pad(0.25), { paddingBottomRight: [0, 260] });
}

// ---------- 일정 ----------
let calYM = (() => { const d = new Date(); return [d.getFullYear(), d.getMonth()]; })();
function events() {
  const ev = [];
  COMPLEXES.filter(c => c.pan !== '✕').forEach(c => { ev.push({ c, d: c.apply, k: 'apply', t: '청약' }); ev.push({ c, d: c.contract, k: 'contract', t: '계약' }); ev.push({ c, d: c.movein, k: 'movein', t: '입주' }); });
  return ev;
}
function renderCal() {
  const [y, m] = calYM, first = new Date(y, m, 1), start = new Date(y, m, 1 - first.getDay()), ev = events(), today = new Date().toDateString();
  let cells = '';
  for (let i = 0; i < 42; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const es = ev.filter(e => e.d === ds);
    cells += `<div class="day ${d.getMonth() !== m ? 'out' : ''} ${d.toDateString() === today ? 'today' : ''}">${d.getDate()}<div class="dots">${es.slice(0, 6).map(e => `<span class="ev ${e.k}" title="${esc(e.c.name)} ${e.t}"></span>`).join('')}</div></div>`;
  }
  const ym = `${y}-${String(m + 1).padStart(2, '0')}`;
  const monthEv = ev.filter(e => e.d.startsWith(ym)).sort((a, b) => a.d.localeCompare(b.d));
  // 간트
  const live = COMPLEXES.filter(c => c.pan !== '✕' && c.pan !== '참고').sort((a, b) => a.apply.localeCompare(b.apply));
  const t0 = new Date(new Date().getFullYear(), new Date().getMonth(), 1), t1 = new Date(2030, 6, 1), span = t1 - t0;
  const x = ds => Math.max(0, Math.min(100, (new Date(ds) - t0) / span * 100));
  let axis = ''; for (let yy = t0.getFullYear() + 1; yy <= 2030; yy++) axis += `<span style="left:${x(yy + '-01-01')}%">${yy}</span>`;
  $('#tab-cal').innerHTML = `
    <div class="calhead"><button class="btn" id="pm">◀</button><b>${y}년 ${m + 1}월</b><button class="btn" id="nm">▶</button></div>
    <div class="note" style="margin-bottom:6px"><span class="ev apply" style="display:inline-block"></span> 청약 <span class="ev contract" style="display:inline-block"></span> 계약 <span class="ev movein" style="display:inline-block"></span> 입주 · 날짜는 모두 추정</div>
    <div class="calgrid">${'일월화수목금토'.split('').map(d => `<div class="dow">${d}</div>`).join('')}${cells}</div>
    <div class="h2">${m + 1}월 일정</div>
    ${monthEv.length ? monthEv.map(e => `<div class="card row" data-open="${e.c.id}"><span class="ev ${e.k}"></span><b>${e.d.slice(5)}</b><span>${e.t}</span><span class="sp note">${esc(e.c.name)}</span>${badge(e.c.pan)}</div>`).join('') : '<p class="note">이 달에는 일정이 없어요.</p>'}
    <div class="h2">단지별 일정 비교 (청약 → 계약 → 입주)</div>
    <div class="gantt"><div class="grow"><div class="gl"></div><div class="gaxis">${axis}</div></div>
    ${live.map(c => `<div class="grow" data-open="${c.id}"><div class="gl">${esc(c.name)}</div><div class="gtrack">
      <div class="gseg" style="left:${x(c.apply)}%;width:${x(c.contract) - x(c.apply)}%;background:#bfdbfe"></div>
      <div class="gseg" style="left:${x(c.contract)}%;width:${Math.max(.6, x(c.movein) - x(c.contract))}%;background:#fde68a"></div>
      <div class="gmk" style="left:${x(c.apply)}%;background:#2563eb"></div><div class="gmk" style="left:${x(c.contract)}%;background:#ea8a00"></div><div class="gmk" style="left:${x(c.movein)}%;background:#1a7f4b"></div>
      </div></div>`).join('')}</div>
    <div class="btns"><button class="btn pri" id="icsAll">전체 일정 캘린더에 추가 (.ics)</button><button class="btn" id="icsFav">★ 관심 단지만</button></div>`;
  $('#pm').onclick = () => { calYM = m ? [y, m - 1] : [y - 1, 11]; renderCal(); };
  $('#nm').onclick = () => { calYM = m < 11 ? [y, m + 1] : [y + 1, 0]; renderCal(); };
  $('#icsAll').onclick = () => downloadICS(live);
  $('#icsFav').onclick = () => { const f = live.filter(c => FAV.has(c.id)); f.length ? downloadICS(f) : alert('★ 관심 단지가 없어요'); };
  $('#tab-cal').querySelectorAll('[data-open]').forEach(el => el.onclick = () => openDetail(el.dataset.open));
}
function downloadICS(list) {
  const d8 = s => s.replace(/-/g, ''); const nx = s => { const d = new Date(s); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10).replace(/-/g, ''); };
  let s = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//cheongyak_map//KO\r\nCALSCALE:GREGORIAN\r\n';
  list.forEach(c => [['apply', '청약(추정)'], ['contract', '계약(추정)'], ['movein', '입주(추정)']].forEach(([k, t]) => {
    s += `BEGIN:VEVENT\r\nUID:${c.id}-${k}@cheongyak_map\r\nDTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z\r\nDTSTART;VALUE=DATE:${d8(c[k])}\r\nDTEND;VALUE=DATE:${nx(c[k])}\r\nSUMMARY:[${t}] ${c.name}\r\nDESCRIPTION:${(c.next || '').replace(/[,;]/g, ' ')} · 실제 공고일 확인 필요\r\n` +
      (k === 'apply' ? 'BEGIN:VALARM\r\nTRIGGER:-P14D\r\nACTION:DISPLAY\r\nDESCRIPTION:청약 2주 전\r\nEND:VALARM\r\n' : '') + 'END:VEVENT\r\n';
  }));
  s += 'END:VCALENDAR\r\n';
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], { type: 'text/calendar' })); a.download = '청약일정.ics'; a.click();
}

// ---------- 자금 ----------
function renderMoney() {
  const live = COMPLEXES.filter(c => !R[c.id].excluded && R[c.id].hasPrice).sort((a, b) => R[a.id].need - R[b.id].need);
  const f = (k, label, step, unit) => `<div class="field"><label>${label}</label><input type="number" inputmode="decimal" step="${step}" data-s="${k}" value="${S[k]}"><span class="note">${unit}</span></div>`;
  $('#tab-money').innerHTML = `
    <div class="card"><b>내 조건 (이 기기에만 저장)</b>
      ${f('saved', '지금 모아둔 돈', 100, '만원')}
      ${f('cap', '현실적인 월 추가 저축 상한', 10, '만원')}
      <input type="range" min="50" max="500" step="10" value="${S.cap}" data-s="cap" aria-label="월 추가 저축 상한">
      <details><summary class="note">대출·기준 가정 바꾸기</summary>
        ${f('loan', '보증금 대출 비율', 0.05, '(0.8 = 80%)')}${f('rate', '버팀목 금리', 0.1, '%')}${f('depRatio', '계약금 비율', 0.05, '(0.2 = 20%)')}
        ${f('moving', '이사·가전 비용', 50, '만원')}${f('okLim', '월 주거비 적정 상한', 5, '만원')}${f('maxLim', '월 주거비 허용 상한', 5, '만원')}
        <button class="btn" id="reset">기본값으로</button></details>
      <p class="note">월 추가 저축 = 계약금을 계약 달까지, 계약금+입주 때 현금을 입주 달까지 모으는 데 필요한 월 금액 중 큰 값 (모아둔 돈 반영). 상한을 넘으면 <b>패스</b>.</p>
    </div>
    <div class="h2">후보별 필요 자금 (월 추가 저축 적은 순)</div>
    <div class="cmpt"><table class="t"><tr><th>단지</th><th>계약금</th><th>월 추가 저축</th></tr>
    ${live.map(c => { const r = R[c.id]; const a = c.assumed?.price ? ' class="asm"' : ''; return `<tr data-open="${c.id}"><td>${badge(c.pan)} ${esc(c.name)}<div class="note">계약 ${c.contract.slice(0, 7)} · 월 주거비 ${fmt1(r.monthly)}만</div></td><td${a}>${won(r.contractCash)}</td><td${a}><b>${fmt(r.need)}만</b><div class="${r.feasible ? 'ok' : 'bad'}">${r.feasible ? '가능' : '패스'}</div>${r.feasible ? '' : `<div class="note">${won(Math.ceil(r.savedNeeded / 10) * 10)} 모으면 가능</div>`}</td></tr>`; }).join('')}</table></div>
    <p class="note">입주 때 현금(이사·가전 ${fmt(S.moving)}만 + 대출 안 되는 잔금)은 단지를 눌러 상세에서 볼 수 있어요.</p>
    <p class="note"><span class="sw"></span> 노란색 = 가정·평균 가격. 공고 실제값으로 바뀌면 다시 계산돼요. 버팀목 등 대출 조건은 신청 시점에 은행에서 확인하세요.</p>`;
  $('#tab-money').querySelectorAll('[data-s]').forEach(i => i.onchange = i.oninput = () => {
    const v = parseFloat(i.value); if (isNaN(v)) return; S[i.dataset.s] = v; store.set('settings', S);
    if (i.type === 'range') { const n = $('#tab-money input[type=number][data-s=cap]'); if (n) n.value = v; }
    clearTimeout(window._mt); window._mt = setTimeout(() => { recalc(); renderAll(['money']); }, i.type === 'range' ? 120 : 400);
  });
  $('#reset').onclick = () => { S = Object.assign({}, DEFAULTS); store.set('settings', S); recalc(); renderAll(); };
  $('#tab-money').querySelectorAll('[data-open]').forEach(el => el.onclick = () => openDetail(el.dataset.open));
}

// ---------- 탭 ----------
function go(tab) {
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.id === 'tab-' + tab));
  document.querySelectorAll('.tabbar button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  if (tab === 'map') initMap();
  updateFab(); window.scrollTo(0, 0);
  try { history.replaceState(null, '', '#' + tab); } catch { }
}
document.querySelectorAll('.tabbar button').forEach(b => b.onclick = () => go(b.dataset.tab));
function renderAll(skip = []) {
  renderHome(); renderList(); renderCal(); if (!skip.includes('money')) renderMoney(); else renderMoneyTableOnly();
  drawMarkers(); if (sel && !$('#sheet').classList.contains('hidden')) showSheet(sel);
}
function renderMoneyTableOnly() { const keep = document.activeElement; const ds = keep?.dataset?.s; const pos = keep?.selectionStart; renderMoney(); if (ds) { const el = $(`#tab-money [data-s=${ds}]${keep.type === 'range' ? '[type=range]' : '[type=number]'}`); if (el) { el.focus(); try { if (pos != null) el.setSelectionRange(pos, pos); } catch { } } } }

$('#ver').textContent = VERSION;
recalc(); renderAll();
const _h = (location.hash || '').slice(1); go(['home', 'map', 'list', 'cal', 'money'].includes(_h) ? _h : 'home');
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
