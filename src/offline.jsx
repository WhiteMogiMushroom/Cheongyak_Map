// 오프라인 저장: 평면도·지도 라이브러리·글꼴을 서비스워커 저장소(cy-static)에 미리 받아 둔다
// 관심 ★ 단지 평면도는 앱을 열 때 조용히 받고, '모두 저장'은 버튼으로
import { useEffect, useState } from 'react';
import { COMPLEXES } from './data.js';
import { Card, Ico } from './ui.jsx';
import { ls } from './route.js';

const LEAF = ['https://unpkg.com/leaflet@1.9.4/dist/leaflet.js', 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'];
const abs = u => new URL(u, location.href).href;
export function warm(urls) {
  const sw = navigator.serviceWorker?.controller;
  if (!sw || !urls.length) return false;
  sw.postMessage({ type: 'warm', urls: urls.map(abs) });
  return true;
}
// 앱을 열고 몇 초 뒤: 관심 단지 평면도 + 지도 라이브러리
export function useWarmFav() {
  useEffect(() => {
    const t = setTimeout(() => { const fav = new Set(ls.get('fav', [])); warm([...LEAF, ...COMPLEXES.filter(c => fav.has(c.id) && c.planImg).map(c => c.planImg)]); }, 6000);
    return () => clearTimeout(t);
  }, []);
}
export function OfflineCard() {
  const [st, setSt] = useState('');
  const all = COMPLEXES.filter(c => c.planImg).map(c => c.planImg);
  useEffect(() => {
    const f = e => { if (e.data?.type === 'warmed') setSt(`저장했어요 (${e.data.n}/${e.data.total}개)`); };
    navigator.serviceWorker?.addEventListener('message', f);
    return () => navigator.serviceWorker?.removeEventListener('message', f);
  }, []);
  const go = () => setSt(warm([...LEAF, ...all]) ? '받는 중…' : '앱을 한 번 새로 고친 뒤 다시 눌러 주세요');
  return (
    <Card className="mt-3">
      <h2 className="text-[15px] font-bold"><Ico n="download" className="text-brand-600" /> 오프라인용 저장</h2>
      <p className="mt-1 text-[14px] leading-relaxed text-slate-600">평면도 {all.length}장과 지도 라이브러리를 이 기기에 받아 둬요(약 {Math.round(all.length * 0.12)}MB). 지하철처럼 인터넷이 약한 곳에서도 단지 상세가 다 보여요. 관심 ★ 단지 평면도는 앱을 열면 자동으로 받아요. 지도 바탕(타일)은 OpenStreetMap 정책상 미리 받지 않아요.</p>
      <button type="button" onClick={go} className="mt-2 min-h-[44px] w-full rounded-xl bg-brand-600 text-[14px] font-bold text-white">평면도 모두 저장</button>
      {st && <p role="status" className="mt-1 text-[13px] font-semibold text-green-700">{st}</p>}
    </Card>);
}
