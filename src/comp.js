// SH 행복주택 신혼부부 경쟁률 (공식 "최종 청약 경쟁률 게시" 첨부표에서 신혼부부 행만 옮김)
// ratio = 단지 경쟁률(우선+일반, 예비 포함). wait = 예비자만 모집한 회차.
export const COMP_SRC = {
  '26-1': ['SH 2026년 1차 행복주택 최종 청약 경쟁률 (SH 공식 게시)', 'https://www.i-sh.co.kr/app/lay2/program/S48T1581C563/www/brd/m_247/view.do?multi_itm_seq=2&seq=305877'],
  '26-2': ['SH 2026년 2차 행복주택 최종 청약 경쟁률 (SH 공식 게시)', 'https://www.i-sh.co.kr/app/lay2/program/S48T1581C563/www/brd/m_247/view.do?multi_itm_seq=2&seq=310343'],
  'mr25': ['SH 2025 제2-1·2-2차 미리내집(매입임대Ⅱ) 최종 경쟁률', 'https://www.i-sh.co.kr/app/lay2/program/S48T1581C563/www/brd/m_247/view.do?multi_itm_seq=2&seq=299702'],
};

// [회차, 구, 단지(SH 표기), 전용㎡, 단지 경쟁률, 우선 경쟁률|null, 예비만, 우리 단지 id|null]
const ROWS = [
  ['26-2', '구로', '두산위브더프레스티지', 40, 31.8, 41.3, false, 'dusanweave'],
  ['26-2', '성북', '창경궁롯데캐슬시그니처', 39, 16.7, 22.8, false, null],
  ['26-2', '강남', '디에이치 아너힐즈', 49, 30.0, 229.0, false, null],
  ['26-2', '강동', '고덕 그라시움', 59, 219.4, null, true, null],
  ['26-2', '강동', '롯데캐슬베네루체', 59, 89.5, null, true, null],
  ['26-2', '강북', '꿈의숲 효성해링턴플레이스', 46, 74.8, null, true, null],
  ['26-2', '강북', '꿈의숲 롯데캐슬', 39, 2.7, null, true, null],
  ['26-2', '강서', 'e편한세상 염창', 51, 62.3, 217.3, false, 'yeomchang'],
  ['26-2', '강서', '방화스카이포레', 44, 6.5, 65.0, false, null],
  ['26-2', '관악', 'e편한세상서울대입구2차(봉천12-1)', 39, 30.9, 251.0, false, 'seouluniv2'],
  ['26-2', '광진', '어울채', 39, 29.9, 267.0, false, null],
  ['26-2', '구로', '천왕연지마을 2', 40, 2.9, 16.0, false, null],
  ['26-2', '구로', '천왕이펜하우스8단지', 45, 3.1, 9.8, false, null],
  ['26-2', '구로', '항동 하버라인 지구', 39, 0.5, 1.9, false, null],
  ['26-2', '동작', '보라매자이', 59, 181.6, null, true, null],
  ['26-2', '동작', '아크로리버하임(흑석7)', 39, 8.9, 43.0, false, 'acroriver'],
  ['26-2', '마포', '공덕SK리더스뷰 2단지', 40, 29.4, 115.3, false, 'gongdeoksk'],
  ['26-2', '마포', '마포그랑자이(대흥2)', 45, 35.8, 108.0, false, 'sinchongrand'],
  ['26-2', '서대문', 'DMC에코자이(가재울6)', 39, 5.6, 57.0, false, 'dmcecoxi'],
  ['26-2', '서초', '반포센트럴자이', 59, 159.7, null, true, null],
  ['26-2', '성북', '꿈의숲코오롱하늘채(장위2)', 40, 14.1, 90.0, false, null],
  ['26-2', '성북', '꿈의숲아이파크(장위7)', 40, 3.9, null, false, null],
  ['26-2', '송파', '잠실올림픽공원아이파크', 59, 200.0, 765.8, false, null],
  ['26-2', '영등포', '보라매 SK뷰(신길5)', 39, 22.3, 146.0, false, 'boramaesk'],
  ['26-2', '용산', '용산데시앙포레(효창6)', 45, 39.6, 156.0, false, 'yongsandesian'],
  ['26-2', '은평', '래미안베라힐즈(녹번1-2)', 43, 5.0, 32.0, false, 'verahills'],
  ['26-2', '은평', '백련산SK VIEW IPARK(응암10)', 40, 6.0, 36.0, false, null],
  ['26-2', '은평', 'DMC롯데캐슬더퍼스트(수색4)', 49, 22.6, 104.5, false, 'dmclotte'],
  ['26-2', '은평', '힐스테이트녹번역(응암1)', 41, 10.3, null, false, 'hsnokbeon'],
  ['26-2', '은평', 'DMC센트럴자이(증산2)', 39, 14.2, 112.0, false, 'dmccxi'],
  ['26-2', '은평', '은뜨락', 44, 27.4, null, false, null],
  ['26-1', '강남', '래미안개포루체하임', 49, 21.0, null, true, null],
  ['26-1', '강남', '래미안블레스티지', 49, 16.0, null, true, null],
  ['26-1', '강남', '래미안라클래시', 59, 46.8, null, true, null],
  ['26-1', '강남', '강남센트럴아이파크', 59, 46.0, null, true, null],
  ['26-1', '강남', '개포자이프레지던스', 39, 9.3, null, true, null],
  ['26-1', '강남', '디에이치퍼스티어아이파크', 59, 67.0, null, true, null],
  ['26-1', '강동', '래미안 명일역 솔베뉴', 59, 193.5, null, true, null],
  ['26-1', '강동', '고덕아르테온', 59, 265.8, 1253.0, false, null],
  ['26-1', '강동', '고덕자이', 52, 46.3, null, true, null],
  ['26-1', '강서', '신마곡 벽산블루밍', 59, 171.4, 1006.0, false, null],
  ['26-1', '구로', '고척리본타운', 45, 45.0, null, true, null],
  ['26-1', '동대문', '휘경 SK VIEW', 59, 248.0, null, true, null],
  ['26-1', '동대문', '동대문더퍼스트데시앙', 59, 137.3, null, true, null],
  ['26-1', '동대문', '휘경SK뷰(휘경2)', 39, 1.3, null, true, null],
  ['26-1', '동대문', '휘경해모로프레스티지(휘경1)', 39, 18.6, 75.3, false, null],
  ['26-1', '동작', '래미안 로이파크', 59, 167.7, null, true, null],
  ['26-1', '동작', '보라매자이', 44, 124.0, null, true, null],
  ['26-1', '마포', '신촌숲 아이파크', 59, 231.4, null, true, 'sinchonsup'],
  ['26-1', '마포', '공덕SK리더스뷰(마포로6)', 40, 10.4, null, true, 'gongdeoksk'],
  ['26-1', '서대문', '북한산두산위브(홍은14)', 40, 3.5, 16.0, false, null],
  ['26-1', '서대문', '서대문센트럴아이파크(홍은13)', 39, 6.4, null, true, null],
  ['26-1', '서초', '래미안서초에스티지S', 59, 27.8, null, true, null],
  ['26-1', '서초', '방배아트자이', 59, 16.3, null, true, null],
  ['26-1', '서초', '신반포자이', 59, 50.7, null, true, null],
  ['26-1', '서초', '래미안 신반포 리오센트', 48, 16.2, null, true, null],
  ['26-1', '서초', '방배그랑자이', 54, 29.8, null, true, null],
  ['26-1', '서초', '서초그랑자이', 59, 36.0, null, true, null],
  ['26-1', '성동', '왕십리자이(하왕1-5)', 44, 44.0, 262.0, false, 'wangsimni'],
  ['26-1', '성북', '롯데캐슬 골든힐스', 59, 159.5, null, true, null],
  ['26-1', '성북', '포레카운티(장위1)', 39, 5.2, 22.0, false, null],
  ['26-1', '성북', '장위자이레디언트(장위4)', 49, 30.7, null, true, null],
  ['26-1', '송파', '거여 리본타운', 39, 36.3, null, true, null],
  ['26-1', '송파', '송파헬리오시티', 49, 59.7, null, true, null],
  ['26-1', '송파', '송파시그니처롯데캐슬(거여2-1)', 39, 24.2, 140.5, false, null],
  ['26-1', '양천', '이든채', 44, 41.8, null, true, null],
  ['26-1', '영등포', '당산센트럴아이파크', 46, 228.0, null, true, 'dangsan'],
  ['26-1', '영등포', '신길센트럴아이파크(신길14)', 49, 24.5, null, true, 'singil'],
  ['26-1', '용산', '용산센트럴파크 해링턴스퀘어(국제4)', 40, 4.5, 89.7, false, 'yongsancp'],
  ['26-1', '은평', '응암역효성해링턴플레이스', 59, 99.7, 419.5, false, 'eungam'],
  ['26-1', '은평', 'DMC SK뷰 아이파크포레', 39, 12.6, null, true, null],
  ['26-1', '은평', '힐스테이트녹번(녹번1-1)', 39, 5.6, 21.7, false, null],
  ['26-1', '은평', '힐스테이트녹번(녹번1-1)', 40, 9.5, 49.5, false, null],
  ['26-1', '은평', '백련산해모로(응암11)', 43, 5.8, null, true, 'baekryeon'],
  ['26-1', '은평', 'DMC롯데캐슬더퍼스트(수색4)', 39, 4.6, 16.5, false, 'dmclotte'],
  ['26-1', '은평', '녹번역이편한세상캐슬(응암2)', 39, 3.4, 63.0, false, 'nokbeon'],
  ['26-1', '은평', 'DMC센트럴자이(증산2)', 40, 61.0, null, true, 'dmccxi'],
  ['26-1', '종로', '경희궁자이(돈의문1)', 39, 2.7, 21.3, false, 'gyeonghui'],
  ['26-1', '중랑', '신내 글로리움', 44, 20.4, null, true, null],
  ['26-1', '중랑', '용마산모아엘가파크포레', 57, 139.3, null, true, null],
].map(([round, gu, name, size, ratio, pri, wait, id]) => ({ round, gu, name, size, ratio, pri, wait, id }));
export const COMP = ROWS;

const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const guOf = c => (c.area || '').replace(/^서울\s*/, '');

// 단지 경쟁률 추정: ① 이 단지의 실제 기록 ② 같은 구 비슷한 평형(±10㎡) 중앙값 ③ 같은 구 중앙값 ④ 서울 비슷한 평형 중앙값
export function compFor(c) {
  const own = ROWS.filter(r => r.id === c.id).sort((a, b) => b.round.localeCompare(a.round));
  if (own.length) return { ratio: own[0].ratio, kind: 'own', rows: own, why: `이 단지 실제 신혼부부 경쟁률 (${own.map(r => `${r.round.replace('-', '년 ')}차 ${r.size}㎡ ${r.ratio}대 1${r.wait ? '·예비만' : ''}`).join(', ')})` };
  if (!(c.area || '').startsWith('서울')) return null;
  const gu = guOf(c), sim = r => Math.abs(r.size - (c.size || 45)) <= 10;
  let pool = ROWS.filter(r => r.gu === gu && sim(r)), kind = 'gu-size';
  if (pool.length < 2) { pool = ROWS.filter(r => r.gu === gu); kind = 'gu'; }
  if (pool.length < 2) { pool = ROWS.filter(sim); kind = 'seoul-size'; }
  const m = median(pool.map(r => r.ratio));
  const label = { 'gu-size': `${gu} 비슷한 평형(±10㎡)`, gu: `${gu} 전체`, 'seoul-size': '서울 비슷한 평형(±10㎡)' }[kind];
  return { ratio: m, kind, rows: pool, why: `${label} 신혼부부 경쟁률 ${pool.length}건 중앙값 ${m.toFixed(1)}대 1` };
}
