import { NEARBY, NEAR_GROUPS, NEAR_R, NEAR_SRC } from './nearby.js';
import { cx, Ico } from './ui.jsx';

const TONE = { life: 'text-brand-600', kids: 'text-pink-600', food: 'text-amber-600', play: 'text-green-600' };
const mapUrl = q => `https://map.kakao.com/link/search/${encodeURIComponent(q)}`;

// 상세 · 주변: 반경 700m 안 시설을 4가지로 나눠 개수와 가장 가까운 곳
export function NearbyCard({ c }) {
  const N = NEARBY[c.id];
  if (!N) return (
    <div className="mt-4 rounded-2xl bg-slate-50 p-3.5 text-[14px] text-slate-600">
      {c.assumed?.loc ? '정확한 위치가 아직 없어 주변 시설을 못 셌어요. 공고에서 주소가 나오면 채워져요.' : '이 단지는 주변 시설 자료가 아직 없어요.'}
    </div>);
  return (
    <div className="mt-4 space-y-3">
      {NEAR_GROUPS.map(([k, title]) => (
        <div key={k} className="rounded-2xl bg-slate-50 p-3.5">
          <b className={cx('text-[14.5px]', TONE[k])}>{title}</b>
          <ul className="mt-1.5 divide-y divide-slate-200">
            {N[k].map(([label, n, name, d]) => (
              <li key={label} className="flex items-baseline gap-2 py-1.5 text-[14px]">
                <span className="w-[7.5em] shrink-0 text-slate-700">{label}</span>
                <b className={cx('w-9 shrink-0 text-right', n === '0' ? 'text-slate-400' : 'text-slate-900')}>{n}</b>
                <span className="min-w-0 flex-1 truncate text-right text-[13px] text-slate-600">{name ? <>{name} · {d}m</> : n === '0' ? '지도 자료에 없음' : ''}</span>
              </li>))}
          </ul>
        </div>))}
      <p className="text-[12.5px] leading-relaxed text-slate-600">
        단지 중심에서 반경 {NEAR_R}m(걸어서 약 10분) 안, 거리는 직선거리예요. <a href={NEAR_SRC[1]} target="_blank" rel="noopener" className="text-brand-600 underline-offset-2 hover:underline">{NEAR_SRC[0]}</a> 기준이라 실제보다 적게 잡힐 수 있어요(특히 약국·병원·학원). 0은 지도에 등록된 곳이 없다는 뜻이지 실제로 없다는 뜻은 아니에요.
        {' '}<a href={mapUrl(c.name)} target="_blank" rel="noopener" className="text-brand-600 underline-offset-2 hover:underline">카카오맵에서 주변 보기 <Ico n="external" /></a>
      </p>
    </div>
  );
}
