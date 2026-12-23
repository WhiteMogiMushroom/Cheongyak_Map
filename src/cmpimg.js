// 비교표 → PNG 그림 (카톡으로 보내기 좋게). 외부 라이브러리 없이 캔버스로 직접 그린다
// rows: [{ k: 줄 이름, v: [칸 글자], asm: [추정 여부], best: [가장 좋은 값 여부] }]
const FONT = '"Pretendard Variable", Pretendard, "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';

function wrap(ctx, text, w, max = 2) {
  const out = []; let line = '';
  for (const ch of String(text)) {
    if (ctx.measureText(line + ch).width > w && line) { out.push(line); line = ch; if (out.length === max) break; }
    else line += ch;
  }
  if (out.length < max && line) out.push(line);
  else if (out.length === max && line) out[max - 1] = out[max - 1].slice(0, -1) + '…';
  return out;
}

export async function compareCanvas(names, rows, { title = '청약맵 · 나란히 비교', note = '' } = {}) {
  try { await document.fonts?.ready; } catch { }
  const S = 2, W = 360 + 260 * names.length, padX = 28, labelW = 170, colW = (W - padX * 2 - labelW) / names.length;
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
  // 높이 먼저 계산
  ctx.font = `600 17px ${FONT}`;
  const head = names.map(n => wrap(ctx, n, colW - 16));
  const headH = Math.max(...head.map(l => l.length)) * 22 + 20;
  ctx.font = `600 16px ${FONT}`;
  const cells = rows.map(r => r.v.map(v => wrap(ctx, v, colW - 16)));
  const rowH = cells.map(cs => Math.max(1, ...cs.map(l => l.length)) * 21 + 18);
  const H = 92 + headH + rowH.reduce((a, b) => a + b, 0) + 64;
  cv.width = W * S; cv.height = H * S; ctx.scale(S, S);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#2563eb'; ctx.font = `800 24px ${FONT}`; ctx.fillText(title, padX, 28);
  ctx.fillStyle = '#64748b'; ctx.font = `500 14px ${FONT}`; ctx.fillText(new Date().toLocaleDateString('ko-KR'), padX, 60);
  let y = 92;
  ctx.font = `700 17px ${FONT}`; ctx.fillStyle = '#0f172a';
  head.forEach((ls, i) => ls.forEach((l, j) => ctx.fillText(l, padX + labelW + colW * i + 8, y + 6 + j * 22)));
  y += headH;
  rows.forEach((r, ri) => {
    ctx.fillStyle = '#e2e8f0'; ctx.fillRect(padX, y, W - padX * 2, 1);
    ctx.fillStyle = '#475569'; ctx.font = `500 15px ${FONT}`; ctx.fillText(r.k, padX, y + 10);
    r.v.forEach((_, i) => {
      const x = padX + labelW + colW * i;
      if (r.asm?.[i]) { ctx.fillStyle = '#fef3c7'; ctx.fillRect(x + 2, y + 4, colW - 4, rowH[ri] - 8); }
      ctx.fillStyle = r.best?.[i] ? '#047857' : '#0f172a'; ctx.font = `${r.best?.[i] ? 800 : 600} 16px ${FONT}`;
      cells[ri][i].forEach((l, j) => ctx.fillText((r.best?.[i] && !j ? '★ ' : '') + l, x + 8, y + 10 + j * 21));
    });
    y += rowH[ri];
  });
  ctx.fillStyle = '#64748b'; ctx.font = `500 13px ${FONT}`;
  ctx.fillText('★ = 이 줄에서 가장 좋은 값 · 노란 칸 = 추정' + (note ? ' · ' + note : ''), padX, y + 18);
  ctx.fillText('공고문으로 꼭 확인하세요', padX, y + 38);
  return cv;
}

// 공유 시트에 그림으로 → 안 되면 내려받기
export async function shareCanvas(cv, name) {
  const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
  const file = new File([blob], name, { type: 'image/png' });
  try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: name }); return 'shared'; } }
  catch (e) { if (e?.name === 'AbortError') return 'cancel'; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  return 'saved';
}
