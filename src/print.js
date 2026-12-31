// 인쇄용 한 장 요약: 고른 단지의 핵심 숫자를 A4 한 장 HTML로 (새 창에서 인쇄 → PDF로 저장도 가능)
import { won, fmt1, ym, today } from './calc.js';
import { compText } from './comphist.js';
import { PAN } from './calc.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
const star = on => on ? '<sup>*</sup>' : '';

// list: 단지 배열, R: 계산 결과, opt: { verdict: c => 판정 글자, saved: 모은 돈(만원), title }
export function printHtml(list, R, opt = {}) {
  const off = list.some(c => c.offer);
  const rows = list.map((c, i) => {
    const r = R[c.id] || {}, pa = !!(c.assumed?.price || c.depAsm), live = !!c.liveFrom;
    return `<tr>
<td>${opt.numbered ? `<b>${i + 1}.</b> ` : ''}<b>${esc(c.name)}</b><br><small>${esc(c.area)} · ${esc(c.type || '')}</small></td>
<td>${esc(PAN[c.pan]?.label || c.pan)}<br><small>${esc(opt.verdict?.(c) || '')}</small></td>
<td>${esc(c.size)}㎡${star(c.assumed?.size)}</td>
<td>${r.hasPrice ? won(c.dep) + star(pa) : '-'}</td>
<td><b>${r.hasPrice ? fmt1(r.monthly) + '만' + star(pa || c.mgmtAsm) : '-'}</b></td>
<td>${r.hasPrice ? won(r.cashTotal) + star(pa) : '-'}</td>
<td>${r.mainName ? esc(r.mainName.replace(/역$/, '')) + ' ' + (r.mainTime ?? '-') + '분' + star(r.mainSrc === 'est') : '-'}</td>
${off ? `<td>${c.offer ? (c.offer.now ? `${c.offer.n}호<br><small>입주 ${c.offer.now}${c.offer.wait ? ` · 예비 ${c.offer.wait}` : ''}</small>` : `예비만 ${c.offer.wait}명`) : '-'}</td>` : ''}
<td>${esc(c.apply)}${star(!live && !c.schedFrom && !c.fixed)}<br><small>입주 ${ym(c.movein)}</small></td>
<td>${esc(compText(c))}</td>
</tr>`;
  }).join('\n');
  return `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${esc(opt.title || '청약맵 요약')}</title>
<style>
@page { size: A4 landscape; margin: 12mm; }
body { font-family: Pretendard, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif; color: #111; font-size: 11px; margin: 0; padding: 16px; }
h1 { font-size: 18px; margin: 0 0 2px; } .sub { color: #444; margin: 0 0 10px; }
table { width: 100%; border-collapse: collapse; } th, td { border-bottom: 1px solid #ccc; padding: 5px 6px; text-align: left; vertical-align: top; }
th { background: #f1f3f5; font-size: 10.5px; } small { color: #555; } sup { color: #b45309; font-weight: 700; }
.note { margin-top: 10px; color: #444; font-size: 10px; line-height: 1.5; }
.bar { margin-bottom: 12px; } .bar button { font-size: 14px; padding: 8px 16px; }
@media print { .bar { display: none; } body { padding: 0; } }
</style></head><body>
<div class="bar"><button onclick="print()">인쇄 · PDF로 저장</button></div>
<h1>${esc(opt.title || '청약맵 요약')}</h1>
${opt.lead ? `<p class="sub">${esc(opt.lead)}</p>` : ''}
<p class="sub">${today()} 기준 · ${list.length}곳${opt.saved > 0 ? ` · 모아 둔 돈 ${won(opt.saved)}` : ''}</p>
<table><thead><tr><th>단지</th><th>판정</th><th>면적</th><th>총 보증금</th><th>월 주거비</th><th>필요 현금</th><th>출퇴근</th>${off ? '<th>이번 공급</th>' : ''}<th>접수 · 입주</th><th>최근 경쟁률</th></tr></thead>
<tbody>${rows}</tbody></table>
<p class="note"><sup>*</sup> 추정값: 공고로 아직 확인 못 한 값이에요. 최종 금액·일정·자격은 반드시 공고문으로 확인하세요.<br>
월 주거비 = 월세 + 보증금 대출 이자 + 관리비. 필요 현금 = 계약금 + 입주 때 잔금 중 대출 외 금액 + 가구·이사 비용.</p>
</body></html>`;
}

export function openPrint(list, R, opt) {
  const w = window.open('', '_blank');
  if (!w) { alert('새 창이 막혔어요. 팝업을 허용해 주세요.'); return; }
  w.document.open(); w.document.write(printHtml(list, R, opt)); w.document.close();
}
