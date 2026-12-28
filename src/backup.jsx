// 내 정보 백업·복원·배우자 공유. 서버를 거치지 않는다:
//   파일 백업은 기기에 내려받고, 공유 링크는 내용을 주소의 # 뒤에 담는다 (# 뒤는 서버로 전송되지 않음).
import { useState } from 'react';
import { Card, cx } from './ui.jsx';
import { QrSheet } from './qr.jsx';
import { ls } from './route.js';

import { ALL, SHARE, collect, restore, encZ, decZ, mergeSpouseVisit, mergeAll } from './share.js';

// 앱 시작 전: 주소에 #import= 가 있으면 확인 후 적용하고 주소에서 지운다. #view= 는 단지 공유(덮어쓰지 않음)라 값을 돌려준다
export async function applyShareHash() {
  const h = location.hash || '';
  if (h.startsWith('#view=')) {
    try { const o = await decZ(h.slice(6)); history.replaceState(null, '', location.pathname + location.search + '#home'); return o; }
    catch { alert('공유 링크가 깨졌어요. 다시 받아 주세요.'); return null; }
  }
  if (h.startsWith('#visit=')) {
    try {
      const o = await decZ(h.slice(7)), n = Object.keys(o || {}).length;
      if (n && confirm(`배우자가 보낸 임장 점수 ${n}곳을 '배우자' 칸에 넣을까요? (내 점수는 그대로예요)`)) {
        localStorage.setItem('cy_visit', JSON.stringify(mergeSpouseVisit(JSON.parse(localStorage.getItem('cy_visit') || '{}'), o)));
      }
    } catch { alert('공유 링크가 깨졌어요. 다시 받아 주세요.'); }
    history.replaceState(null, '', location.pathname + location.search + '#home');
    return null;
  }
  if (!h.startsWith('#import=')) return null;
  try {
    const o = await decZ(h.slice(8));
    const what = Object.keys(o).map(k => ({ profile: '내 정보', plan: '계획', extra: '공고 메모', fav: '관심 ★', memo: '메모', settings: '자금 조건', places2: '직장', log: '청약 기록', mine: '직접 추가 단지', qf: '빠른 필터', prep: '서류 준비', visit: '임장 노트', ui: '화면 설정', waitseen: '예비 알림 확인', savelog: '저축 기록', brief: '핵심만 보기', paylog: '납입 기록', alertseen: '본 알림', odsay: 'ODsay 키' }[k] || k)).join(', ');
    // 기본은 합치기 (관심 ★·청약 기록·메모를 둘 다 남김). 덮어쓰기는 한 번 더 물어본다
    if (confirm(`받은 정보(${what})를 이 기기 값과 합칠까요?\n관심 ★·청약 기록·계획은 둘 다 남기고, 메모는 '배우자:'로 이어 붙여요. 내 정보·자금 조건은 이 기기 값을 그대로 둬요.`)) mergeAll(o);
    else if (confirm('합치지 않고 받은 정보로 이 기기 값을 모두 덮어쓸까요?')) restore(o);
  } catch { alert('공유 링크가 깨졌어요. 다시 받아 주세요.'); }
  history.replaceState(null, '', location.pathname + location.search + '#home');
  return null;
}

// 링크 보내기: 공유 시트(카톡 등) → 안 되면 복사 → 그래도 안 되면 직접 복사 창
export async function sendLink(title, url, say) {
  try { if (navigator.share) { await navigator.share({ title, url }); return; } await navigator.clipboard.writeText(url); say?.('링크를 복사했어요'); }
  catch (e) { if (e?.name !== 'AbortError') prompt('이 링크를 복사해 보내세요', url); }
}

export function BackupCard() {
  const [msg, setMsg] = useState('');
  const say = t => { setMsg(t); setTimeout(() => setMsg(''), 4000); };
  const download = () => {
    const o = { app: 'cheongyak_map', v: 1, at: new Date().toISOString(), data: collect(ALL) };
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(o, null, 1)], { type: 'application/json' }));
    a.download = `청약맵-백업-${o.at.slice(0, 10)}.json`; a.click(); ls.set('backupat', o.at); say('백업 파일을 내려받았어요');
  };
  const upload = e => {
    const f = e.target.files?.[0]; if (!f) return;
    f.text().then(t => { const o = JSON.parse(t); if (o.app !== 'cheongyak_map') throw 0; if (confirm('백업 파일로 이 기기의 값을 덮어쓸까요?')) { restore(o.data); location.reload(); } })
      .catch(() => say('청약맵 백업 파일이 아니에요'));
    e.target.value = '';
  };
  const [withKey, setWithKey] = useState(false);
  const share = async () => sendLink('청약맵 내 정보', `${location.origin}${location.pathname}#import=${await encZ(collect(SHARE))}`, say);
  const moveUrl = async () => `${location.origin}${location.pathname}#import=${await encZ(collect(withKey ? [...SHARE, 'odsay'] : SHARE))}`;
  const move = async () => { await sendLink('청약맵 옮기기', await moveUrl(), say); ls.set('backupat', new Date().toISOString()); };
  const [qr, setQr] = useState(false);
  const B = ({ onClick, children, primary }) => <button type="button" onClick={onClick} className={cx('flex-1 rounded-xl py-2.5 text-[14px] font-bold', primary ? 'bg-brand-600 text-white' : 'bg-white ring-1 ring-slate-200')}>{children}</button>;
  return (
    <Card className="mt-3" id="backup">
      <div className="flex items-baseline justify-between"><h2 className="text-[15px] font-bold">백업 · 배우자와 공유</h2>{msg && <span className="text-[13px] font-semibold text-green-600">{msg}</span>}</div>
      <p className="mt-1 text-[13px] leading-relaxed text-slate-600">입력한 값은 이 브라우저에만 있어서, 브라우저 데이터를 지우거나 폰을 바꾸면 사라져요.</p>
      <div className="mt-2.5 flex gap-1.5">
        <B onClick={download}>파일로 백업</B>
        <label className="flex flex-1 cursor-pointer items-center justify-center rounded-xl bg-white py-2.5 text-[14px] font-bold ring-1 ring-slate-200">복원<input type="file" accept="application/json,.json" onChange={upload} className="hidden" /></label>
        <B onClick={share} primary>공유 링크</B>
      </div>
      <div className="mt-2 rounded-xl bg-slate-50 p-3">
        <div className="flex items-center gap-2"><b className="flex-1 text-[14px]">다른 기기로 옮기기</b><button type="button" onClick={() => setQr(true)} className="rounded-lg bg-white px-3 py-1.5 text-[14px] font-bold ring-1 ring-slate-200">QR 코드</button><button type="button" onClick={move} className="rounded-lg bg-brand-600 px-3 py-1.5 text-[14px] font-bold text-white">나에게 보내기</button></div>
        <p className="mt-1 text-[13px] leading-relaxed text-slate-500">새 폰 카메라로 QR을 찍거나, 링크를 카톡 '나와의 채팅'으로 보내 새 기기에서 열면 그대로 옮겨져요.</p>
        <label className="mt-1.5 flex items-center gap-2 text-[13px] text-slate-600"><input type="checkbox" checked={withKey} onChange={e => setWithKey(e.target.checked)} className="size-4 accent-brand-600" />ODsay 키도 같이 옮기기 (내 기기끼리만)</label>
      </div>
      <QrSheet open={qr} onClose={() => setQr(false)} make={moveUrl} title="다른 기기로 옮기기" />
      <p className="mt-2 text-[13px] leading-relaxed text-slate-500">공유 링크에는 내 정보·계획·청약 기록·★·메모·자금 조건·직장이 주소 안에 들어가요(ODsay 키 제외). 서버엔 저장되지 않지만, 링크를 받은 사람은 내용을 볼 수 있으니 배우자에게만 보내세요.</p>
    </Card>
  );
}
