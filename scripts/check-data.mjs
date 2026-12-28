// 데이터 점검 (매일 갱신 뒤): 사람이 봐야 할 문제만 골라 마크다운으로 출력. 문제 없으면 아무것도 출력하지 않는다
//  ① 데이터 검증 오류 ② 접수일이 지났는데 다음 일정이 없는 단지 ③ 공고문 표를 못 읽은 SH 행복주택 공고
//  ④ 공고문 소득기준이 앱 값과 다름 ⑤ 1년 넘게 다시 확인 안 한 단지 ⑥ 3주 넘게 못 받은 주변 시세
// 사용: node scripts/check-data.mjs > report.md   (워크플로가 내용이 있으면 이슈로 남김)
import path from 'path';
import { dataDir, readJSON, today } from './lib.mjs';

export async function checkData(complexes, notices, now, market = null) {
  const out = [];
  const { validate } = await import('../scripts/validate.mjs');
  const v = validate(complexes);
  if (v.errs.length) out.push(['데이터 검증 오류', v.errs]);
  const { rollAll } = await import('../src/data.js'); rollAll(now, complexes);
  const { applyLive, applySHSched } = await import('../src/overlay.js'); applyLive(notices, complexes); applySHSched(notices, complexes, now);
  const shifted = complexes.filter(c => c.shifted);
  if (shifted.length) out.push(['접수일이 지나 1년 뒤 같은 시기로 자동으로 미룬 단지 (실제 공고 일정이 나오면 src/data.js 갱신)', shifted.map(c => `${c.name} (${c.id}) · 접수 ${c.apply} 추정`)]);
  const past = complexes.filter(c => c.pan !== '✕' && c.pan !== '참고' && !c.mine && (c.applyEnd || c.apply) < now);
  if (past.length) out.push(['접수일이 지났는데 다음 일정이 없는 단지 (src/data.js 의 apply·nextRound 갱신 필요)', past.map(c => `${c.name} (${c.id}) · 접수 ${c.apply}${c.assumed?.sched || !(c.liveFrom || c.schedFrom || c.fixed) ? ' 추정' : ''}`)]);
  const { isSHHappyCall } = await import('../scripts/fetch-notices.mjs');
  const recent = (notices.items || []).filter(x => x.src === 'SH' && isSHHappyCall(x.title) && (Date.parse(now) - Date.parse(x.date)) / 864e5 <= 60);
  const noUnits = recent.filter(x => x.detail && (!x.detail.units?.length || x.detail.secErr));
  if (noUnits.length) out.push(['공고문 공급 표를 못 읽은 SH 행복주택 공고 (scripts/fetch-notices.mjs · src/overlay.js shUnits 확인)', noUnits.map(x => `${x.title} · ${x.url}${x.detail.secErr ? ` · ${x.detail.secErr}` : ''}`)]);
  const latest = [...recent].filter(x => x.detail?.income).sort((a, b) => b.date.localeCompare(a.date))[0];
  if (latest) {
    const { applyIncomeTable } = await import('../src/elig.js');
    const d = applyIncomeTable(latest.detail.income);
    if (d.length) out.push([`공고문 소득기준이 앱 값과 달라요 (앱은 공고문 값으로 바꿔 쓰지만 src/elig.js BASE 도 고쳐 두세요) · ${latest.title}`, d.map(x => `${x.n}인 100%: 앱 ${x.app.toFixed(1)}만 → 공고문 ${x.notice.toFixed(1)}만`)]);
  }
  const old = complexes.filter(c => c.checked && !c.mine && (Date.parse(now) - Date.parse(c.checked)) / 864e5 > 365);
  if (old.length) out.push(['1년 넘게 값을 다시 확인하지 않은 단지', old.map(c => `${c.name} · 마지막 확인 ${c.checked}`)]);
  if (market?.updated && (Date.parse(now) - Date.parse(market.updated)) / 864e5 > 21) out.push(['주변 시세를 3주 넘게 못 받았어요 (update-data 실행 기록의 주변 시세 단계 확인)', [`마지막으로 받은 날 ${market.updated}`]]);
  return out;
}
export const toMarkdown = (rows, now) => rows.length ? `${now} 매일 갱신 뒤 데이터 점검에서 확인이 필요한 항목이 나왔어요.\n\n` + rows.map(([t, xs]) => `### ${t}\n` + xs.map(x => `- ${x}`).join('\n')).join('\n\n') + '\n' : '';

if (import.meta.url === `file://${process.argv[1]}`) {
  const { loadComplexes } = await import('./lib.mjs');
  const now = today();
  process.stdout.write(toMarkdown(await checkData(await loadComplexes(), readJSON(path.join(dataDir, 'notices.json'), { items: [] }), now, readJSON(path.join(dataDir, 'market.json'))), now));
}
