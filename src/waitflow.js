// SH 행복주택 예비자 공급순번: "행복주택 예비당첨자 게시" 첨부 '공급순번' PDF (예비 N차 발표 때 단지·주택형별로 몇 번까지 공급했는지)
// WAIT[id] = [[공고 회차, 예비 차수, 주택형, 몇 번까지, 게시글 seq], ...] · 주택형이 앱 단지와 ±1㎡인 줄만. 예비자 발표는 2개월 단위(SH 게시글)
export const WAIT_POSTS = {"311800":"2026-10-21","312202":"2026-11-02","313455":"2026-11-18"};
export const WAIT = {
  wangsimni: [["2024-1",13,"44",5,312202],["2025-2",6,"44",4,311800]],
  mokdongcentral: [["2025-2",6,"34",21,311800]],
  dangsan: [["2025-2",6,"46",4,311800]],
  singil: [["2025-2",6,"49",4,311800]],
  hyochang: [["2024-2",10,"38",2,313455],["2025-2",6,"38",6,311800]],
  hsnokbeon: [["2024-1",13,"40",5,312202],["2024-2",10,"41",3,313455],["2025-2",6,"40",5,311800],["2025-3",3,"41",6,313455]],
  dmclotte: [["2024-1",13,"49",12,312202],["2025-2",6,"49",10,311800],["2025-3",3,"49",5,313455]],
  nokbeon: [["2025-2",6,"39",15,311800],["2025-3",3,"39",10,313455]],
  dmccxi: [["2024-2",10,"39",8,313455],["2025-2",6,"40",5,311800],["2025-3",3,"39",12,313455]],
  gyeonghui: [["2024-2",10,"39",34,313455],["2025-2",6,"39",38,311800],["2025-3",3,"39",15,313455]],
  yeomchang: [["2024-1",13,"51",2,312202],["2024-2",10,"51",2,313455],["2025-3",3,"51",6,313455]],
  seouluniv2: [["2024-1",13,"39",5,312202],["2025-3",3,"39",6,313455]],
  gongdeoksk: [["2024-1",13,"40",6,312202],["2024-2",10,"40",4,313455],["2025-3",3,"40",9,313455]],
  hongje: [["2024-1",13,"39",3,312202],["2025-3",3,"39",5,313455]],
  dmcecoxi: [["2024-1",13,"39",3,312202],["2025-3",3,"39",7,313455]],
  baekryeon: [["2024-1",13,"43",3,312202]],
  acroriver: [["2025-3",3,"39",3,313455]],
  dmccipark: [["2025-3",3,"59",3,313455]],
  boramaesk: [["2024-2",10,"39",3,313455],["2025-3",3,"39",5,313455]],
  verahills: [["2025-3",3,"43",9,313455]],
  yeonhui: [["2024-2",10,"59",4,313455]],
};

// 2개월마다 발표 → 예비 N차 ≈ 당첨 발표 후 N×2개월. 한 달에 몇 번씩 공급됐는지
export function waitRate(id) {
  const rows = WAIT[id];
  if (!rows?.length) return null;
  const per = rows.map(r => r[3] / (r[1] * 2));
  return { perMonth: per.reduce((a, b) => a + b, 0) / per.length, rows };
}
export const monthsFor = (no, rate) => rate?.perMonth > 0 ? Math.ceil(no / rate.perMonth) : null;


// 자동 수집분(data/wait.json) 얹기: 고정 자료와 합쳐 WAIT·WAIT_POSTS를 그 자리에서 바꾼다
import { mergeWait } from './waitparse.js';
export const LH_WAIT = {};
export function applyWait(live) {
  if (live?.lh) Object.assign(LH_WAIT, live.lh);
  if (!live?.rows) return live?.lh ? 1 : 0;
  const m = mergeWait(WAIT, live);
  for (const k of Object.keys(m)) WAIT[k] = m[k];
  Object.assign(WAIT_POSTS, live.posts || {});
  return Object.keys(live.posts || {}).length;
}

// 예비번호 알림: 내 예비번호가 있는 단지에 아직 안 본 게시(seq)가 있으면 그 게시의 줄들
// extra = { id: { waitNo } }, seen = { id: 마지막으로 본 seq }
export function waitNews(extra, seen = {}) {
  const out = [];
  for (const [id, ex] of Object.entries(extra || {})) {
    const no = ex?.waitNo, rows = WAIT[id];
    if (!(no > 0) || !rows?.length) continue;
    const seq = Math.max(...rows.map(r => r[4]));
    if (seq <= (seen[id] || 0)) continue;
    out.push({ id, no, seq, date: WAIT_POSTS[seq] || '', rows: rows.filter(r => r[4] === seq) });
  }
  return out.sort((a, b) => b.seq - a.seq);
}

// LH 단지: 예비입주자 모집 공고가 몇 달 간격으로 나왔는지 (순번 대신). 2번 이상 쌓여야 간격이 나와요
export function lhWaitInfo(id, src = LH_WAIT) {
  const xs = src[id] || [];
  if (!xs.length) return null;
  const mi = d => +d.slice(0, 4) * 12 + +d.slice(5, 7);
  const gaps = xs.slice(1).map((x, i) => mi(x[0]) - mi(xs[i][0])).filter(g => g > 0);
  return { list: xs, every: gaps.length ? Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length) : null, last: xs[xs.length - 1][0] };
}
