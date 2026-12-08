// 내 정보 백업·복원·배우자 공유. 서버를 거치지 않는다:
//   파일 백업은 기기에 내려받고, 공유 링크는 내용을 주소의 # 뒤에 담는다 (# 뒤는 서버로 전송되지 않음).
import { useState } from 'react';
import { Card, cx } from './ui.jsx';

import { ALL, SHARE, collect, restore, enc, dec } from './share.js';

// 앱 시작 전: 주소에 #import= 가 있으면 확인 후 적용하고 주소에서 지운다
export function applyShareHash() {
  const h = location.hash || '';
  if (!h.startsWith('#import=')) return;
  try {
    const o = dec(h.slice(8));
    const what = Object.keys(o).map(k => ({ profile: '내 정보', plan: '계획', extra: '공고 메모', fav: '관심 ★', memo: '메모', settings: '자금 조건', places2: '직장', log: '청약 기록' }[k] || k)).join(', ');
    if (confirm(`공유받은 정보(${what})로 이 기기의 값을 덮어쓸까요?`)) restore(o);
  } catch { alert('공유 링크가 깨졌어요. 다시 받아 주세요.'); }
  history.replaceState(null, '', location.pathname + location.search + '#home');
}

export function BackupCard() {
  const [msg, setMsg] = useState('');
  const say = t => { setMsg(t); setTimeout(() => setMsg(''), 4000); };
  const download = () => {
    const o = { app: 'cheongyak_map', v: 1, at: new Date().toISOString(), data: collect(ALL) };
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(o, null, 1)], { type: 'application/json' }));
    a.download = `청약맵-백업-${o.at.slice(0, 10)}.json`; a.click(); say('백업 파일을 내려받았어요');
  };
  const upload = e => {
    const f = e.target.files?.[0]; if (!f) return;
    f.text().then(t => { const o = JSON.parse(t); if (o.app !== 'cheongyak_map') throw 0; if (confirm('백업 파일로 이 기기의 값을 덮어쓸까요?')) { restore(o.data); location.reload(); } })
      .catch(() => say('청약맵 백업 파일이 아니에요'));
    e.target.value = '';
  };
  const share = async () => {
    const url = `${location.origin}${location.pathname}#import=${enc(collect(SHARE))}`;
    try { if (navigator.share) await navigator.share({ title: '청약맵 내 정보', url }); else { await navigator.clipboard.writeText(url); say('링크를 복사했어요'); } }
    catch (e) { if (e?.name !== 'AbortError') { prompt('이 링크를 복사해 보내세요', url); } }
  };
  const B = ({ onClick, children, primary }) => <button type="button" onClick={onClick} className={cx('flex-1 rounded-xl py-2.5 text-[14px] font-bold', primary ? 'bg-brand-600 text-white' : 'bg-white ring-1 ring-slate-200')}>{children}</button>;
  return (
    <Card className="mt-3">
      <div className="flex items-baseline justify-between"><h2 className="text-[15px] font-bold">백업 · 배우자와 공유</h2>{msg && <span className="text-[13px] font-semibold text-green-600">{msg}</span>}</div>
      <p className="mt-1 text-[13px] leading-relaxed text-slate-600">입력한 값은 이 브라우저에만 있어서, 브라우저 데이터를 지우거나 폰을 바꾸면 사라져요.</p>
      <div className="mt-2.5 flex gap-1.5">
        <B onClick={download}>파일로 백업</B>
        <label className="flex flex-1 cursor-pointer items-center justify-center rounded-xl bg-white py-2.5 text-[14px] font-bold ring-1 ring-slate-200">복원<input type="file" accept="application/json,.json" onChange={upload} className="hidden" /></label>
        <B onClick={share} primary>공유 링크</B>
      </div>
      <p className="mt-2 text-[12.5px] leading-relaxed text-slate-500">공유 링크에는 내 정보·계획·청약 기록·★·메모·자금 조건·직장이 주소 안에 들어가요(ODsay 키 제외). 서버엔 저장되지 않지만, 링크를 받은 사람은 내용을 볼 수 있으니 배우자에게만 보내세요.</p>
    </Card>
  );
}
