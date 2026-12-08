import { PLANS, PRICES, LOCS, ROUND_URL, shNoticeUrl } from './plans.js';
// 청약 후보 데이터 (공개용: 개인 정보 없음)
// 좌표는 주소 기준 근사값(±수백 m). 시간은 노선 구조 기반 추정. 2026-12-02 기준 정리.
// assumed: 가정·평균으로 채운 항목 → 화면에서 노란색으로 표시

const LINES = {
  '1': { name: '1호선', color: '#0052A4' },
  '2': { name: '2호선', color: '#00A84D' },
  '3': { name: '3호선', color: '#EF7C1C' },
  '4': { name: '4호선', color: '#00A5DE' },
  '5': { name: '5호선', color: '#996CAC' },
  '6': { name: '6호선', color: '#CD7C2F' },
  '7': { name: '7호선', color: '#747F00' },
  '9': { name: '9호선', color: '#BDB092' },
  'K': { name: '경의중앙선', color: '#77C4A3' },
  'GE': { name: '고양은평선(2031 개통 예정)', color: '#9E9E9E', planned: true },
};
const BUS = {
  '간선': '#3D5BAB', '지선': '#5BB025', '광역': '#E60012', '마을': '#F2B70A',
};

const STATIONS = {
  '공덕': [37.5435, 126.9516], '마포': [37.5395, 126.9459], '신도림': [37.5089, 126.8913],
  '효창공원앞': [37.5392, 126.9614], '광흥창': [37.5475, 126.9318], '대흥': [37.5478, 126.9425],
  '상수': [37.5478, 126.9228], '합정': [37.5496, 126.9139], '당산': [37.5343, 126.9024],
  '영등포구청': [37.5249, 126.8961], '여의도': [37.5216, 126.9242], '애오개': [37.5534, 126.9568],
  '아현': [37.5573, 126.9563], '삼각지': [37.5347, 126.9731], '신용산': [37.5292, 126.9679],
  '용산': [37.5299, 126.9648], '증산': [37.5835, 126.9097], '가좌': [37.5688, 126.9145],
  '홍대입구': [37.5571, 126.9245], '신촌': [37.5552, 126.9369], '충정로': [37.5597, 126.9636],
  '염창': [37.5470, 126.8750], '홍제': [37.5890, 126.9437], '녹번': [37.6009, 126.9358],
  '불광': [37.6103, 126.9298], '응암': [37.5985, 126.9156], '새절': [37.5911, 126.9137],
  '연신내': [37.6191, 126.9210], '원흥': [37.6508, 126.8730], '행신': [37.6122, 126.8340],
  '신길': [37.5170, 126.9177], '장승배기': [37.5048, 126.9393], '노량진': [37.5134, 126.9415],
  '대림': [37.4930, 126.8949], '창릉(예정)': [37.6345, 126.8890],
  '문래': [37.5179, 126.8947], '수색': [37.5807, 126.8955], '신정': [37.5249, 126.8561], '왕십리': [37.5612, 127.0371], '대방': [37.5133, 126.9264], '서울대입구': [37.4812, 126.9527], '영등포': [37.5156, 126.9073],
  '개봉': [37.4946, 126.8580], '서대문': [37.5658, 126.9666], '신풍': [37.5000, 126.9090], '흑석': [37.5088, 126.9637],
};

// 목적지 3곳
const DESTS = [
  { key: 'gongdeok', name: '공덕역', st: '공덕', main: true },
  { key: 'mapo', name: '마포역', st: '마포' },
  { key: 'sindorim', name: '신도림역', st: '신도림' },
];

// 경로 구간: ['W', 분, 도착역] / ['S', 노선, 출발역, 도착역, 분, 정거장수] / ['B', 종류, 설명, 출발('@'=단지), 도착역, 분]
const _W = (m, to) => ['W', m, to];
const _S = (l, a, b, m, n) => ['S', l, a, b, m, n];
const _B = (k, d, a, b, m) => ['B', k, d, a, b, m];

// 일정 추정 근거 (화면에 그대로 표시)
const SCHED = {
  SH1: {
    label: 'SH 행복주택 정기모집 1차 주기',
    basis: '1차 공고일: 2025.4.25 → 2026.5.28 (해마다 늦어지는 추세라 2027도 5월 말로 봄). 2026 1차 실제 간격: 공고 → 접수 18일, 접수 → 당첨 약 4.5개월(10.30), 당첨 → 계약 약 2주, 입주는 12월부터. 이 간격을 2027에 그대로 적용.',
    refs: [['2025 1차 공고 4.25 (SH)', 'https://www.i-sh.co.kr/app/lay2/program/S48T1581C563/www/brd/m_247/view.do?multi_itm_seq=2&seq=287466'], ['2025 1차 당첨 8.29·계약 9.15 (고방)', 'https://gobang.kr/contents/6723'], ['2026 1차 공고 5.28 (주거나침반)', 'https://jugeo.co.kr/blog/2026-seoul-happy-housing-1st-application'], ['2026 1차 당첨 10.30·입주 12월 (정리글)', 'https://jab-guyver.co.kr/m/7193']],
  },
  SH2: {
    label: 'SH 행복주택 정기모집 2차 주기',
    basis: '2차 공고일: 2024.12.27 → 2025.6.27 → 2026.8.28. 2026 2차 실제 간격: 접수 9.9~11 → 당첨 2027.1.29 → 계약 2.10~16 → 입주 3~4월. 2027 2차도 8월 말 공고로 보고 같은 간격 적용.',
    refs: [['2025 2차 공고 6.27 (SH)', 'https://www.i-sh.co.kr/app/lay2/program/S1T294C297/www/brd/m_247/view.do?multi_itm_seq=2&seq=296191'], ['2026 2차 일정·임대조건 (주거나침반)', 'https://jugeo.co.kr/announcements/2d90f029-d752-4a62-8798-e9a92b2c35f1'], ['2024 2차: 12.27 공고 → 5월 계약 → 7월 입주', 'https://www.coindeskkorea.com/1559']],
  },
  LH_NEW: {
    label: '창릉 A-4 실제 주기를 다음 블록에 적용',
    basis: 'A-4: 착공 2024.11 → 행복주택 공고 2026.6.16 → 계약 2026.11.17 → 입주 2028.1 (공고 → 계약 5개월, 계약 → 입주 14개월). 창릉지구 준공 목표 2029년. 다음 임대 블록은 A-4보다 약 2년 늦은 것으로 봄.',
    refs: [['A-4 공고·계약 일정 (주거나침반)', 'https://jugeo.co.kr/announcements/a308668b-8550-4f10-9032-357442eddc86'], ['A-4 착공 2024.11 (고양신문)', 'https://www.mygoyang.com/news/articleView.html?idxno=86900'], ['창릉 준공 목표 2029 (이투데이)', 'https://www.etoday.co.kr/news/view/2565715']],
  },
  LH_A4W: {
    label: 'A-4 입주 후 예비자 순번',
    basis: 'A-4 입주 2028.1. 예비자는 계약 포기·퇴거로 빈 집이 생겨야 연락이 와서, 입주 후 2~5개월 뒤로 봄.',
    refs: [['A-4 공고·계약 일정 (주거나침반)', 'https://jugeo.co.kr/announcements/a308668b-8550-4f10-9032-357442eddc86']],
  },
  ANY: {
    label: '수시·차수별 모집',
    basis: '정해진 주기가 없어 직전 차수 시기를 다음 해에 적용한 값이에요. 공고가 나오면 바로 바뀔 수 있어요.',
    refs: [],
  },
};

// 1차: 공고 5/28 → 접수 6/15 → 당첨 10월 말 → 계약 11월 중순 → 12월 입주 (2026 1차 간격)
const SH1 = { notice: '2027-05-28', apply: '2027-06-15', contract: '2027-11-16', movein: '2027-12-01', next: 'SH 2027년 1차 (5월 말 공고 추정)', sched: 'SH1' };
// 2차: 공고 8/27 → 접수 9/8 → 당첨 1월 말 → 계약 2월 중순 → 3월 입주 (2026 2차 간격)
const SH2 = { notice: '2027-08-27', apply: '2027-09-08', contract: '2028-02-10', movein: '2028-03-01', next: 'SH 2027년 2차 (8월 말 공고 추정)', sched: 'SH2' };

const COMPLEXES = [
  { id: 'hyochang', pan: '◎', area: '서울 용산', name: '용산롯데캐슬센터포레', sub: '효창동 · 백범로 313', type: 'SH 행복주택', sup: 'SH', size: 39,
    st: '효창공원앞', walk: 2, lat: 37.5410, lng: 126.9620, dep: 11400, rent: 43, ...SH1, priceSrc: 'SH 평균',
    assumed: { price: true }, dev: '공덕까지 1정거장', memo: '36㎡급이지만 위치 기준을 여유 있게 충족',
    routes: {
      gongdeok: [_W(2, '효창공원앞'), _S('6', '효창공원앞', '공덕', 2, 1)],
      mapo: [_W(2, '효창공원앞'), _S('6', '효창공원앞', '공덕', 2, 1), _S('5', '공덕', '마포', 2, 1)],
      sindorim: [_W(2, '효창공원앞'), _S('6', '효창공원앞', '공덕', 2, 1), _S('5', '공덕', '영등포구청', 12, 6), _S('2', '영등포구청', '신도림', 4, 2)],
    } },
  { id: 'changjeon', pan: '◎', area: '서울 마포', name: '마포웨스트리버태영데시앙', sub: '창전동 · 서강로3길 32', type: 'SH 행복주택', sup: 'SH', size: 59,
    st: '광흥창', walk: 5, lat: 37.5487, lng: 126.9334, dep: 17300, rent: 66, ...SH1, priceSrc: 'SH 평균',
    assumed: { price: true }, dev: '공덕 2정거장, 한강 인접', memo: '재공급 단지 — 공고 포함 여부 확인',
    routes: {
      gongdeok: [_W(5, '광흥창'), _S('6', '광흥창', '공덕', 3, 2)],
      mapo: [_W(5, '광흥창'), _S('6', '광흥창', '공덕', 3, 2), _S('5', '공덕', '마포', 2, 1)],
      sindorim: [_W(5, '광흥창'), _S('6', '광흥창', '합정', 4, 2), _S('2', '합정', '신도림', 9, 4)],
    } },
  { id: 'sinchonsup', pan: '◎', area: '서울 마포', name: '신촌숲아이파크', sub: '신수동 · 광성로 17', type: 'SH 행복주택', sup: 'SH', size: 59,
    st: '광흥창', walk: 8, lat: 37.5498, lng: 126.9378, dep: 17440, rent: 69.6, ...SH1, priceSrc: '단지 실제값',
    assumed: {}, dev: '마포 핵심 생활권, 공덕 2정거장', memo: '59A·59B형(전용 59.37~59.75㎡) 보증금 1억 7,440만 / 월 69.6만 (공고 시점에 따라 변동)',
    routes: {
      gongdeok: [_W(8, '광흥창'), _S('6', '광흥창', '공덕', 3, 2)],
      mapo: [_W(8, '광흥창'), _S('6', '광흥창', '공덕', 3, 2), _S('5', '공덕', '마포', 2, 1)],
      sindorim: [_W(8, '광흥창'), _S('6', '광흥창', '합정', 4, 2), _S('2', '합정', '신도림', 9, 4)],
    } },
  { id: 'mapoxi3', pan: '◎', area: '서울 마포', name: '마포자이3차', sub: '대흥동 (위치 가정)', type: 'SH 행복주택', sup: 'SH', size: 49,
    st: '대흥', walk: 5, lat: 37.5480, lng: 126.9445, dep: 13600, rent: 52, ...SH1, priceSrc: '가정',
    assumed: { price: true, size: true, loc: true }, dev: '공덕 바로 옆 1정거장', memo: '지도에서 단지를 특정하지 못해 대흥역 인접으로 가정',
    routes: {
      gongdeok: [_W(5, '대흥'), _S('6', '대흥', '공덕', 2, 1)],
      mapo: [_W(5, '대흥'), _S('6', '대흥', '공덕', 2, 1), _S('5', '공덕', '마포', 2, 1)],
      sindorim: [_W(5, '대흥'), _S('6', '대흥', '합정', 6, 3), _S('2', '합정', '신도림', 9, 4)],
    } },
  { id: 'dangsan', pan: '◎', area: '서울 영등포', name: '당산센트럴아이파크', sub: '당산동5가 · 영신로 247', type: 'SH 행복주택', sup: 'SH', size: 46,
    st: '당산', walk: 5, lat: 37.5303, lng: 126.9001, dep: 13520, rent: 54, ...SH1, priceSrc: '공고 실제값',
    assumed: {}, dev: '두 직장 모두 가까운 중간 지점', memo: '46·59형. 단지 전체 범위 보증금 1억 2,000~1억 7,680만 / 월 42~58만. 46㎡는 2026 1차 공고값',
    routes: {
      gongdeok: [_W(5, '당산'), _S('9', '당산', '여의도', 4, 2), _S('5', '여의도', '공덕', 6, 3)],
      mapo: [_W(5, '당산'), _S('9', '당산', '여의도', 4, 2), _S('5', '여의도', '마포', 4, 2)],
      sindorim: [_W(5, '당산'), _S('2', '당산', '신도림', 6, 3)],
    } },
  { id: 'mapogrand', pan: '○', area: '서울 마포', name: '마포그랑자이', sub: '아현동', type: 'SH 행복주택', sup: 'SH', size: 49,
    st: '애오개', walk: 6, lat: 37.5566, lng: 126.9535, dep: 13600, rent: 52, ...SH1, priceSrc: '가정',
    assumed: { price: true, size: true, walk: true }, dev: '공덕 1~2정거장, 2·5호선', memo: '2026 2차 공고 포함 단지. 신혼형 평형은 공고마다 확인',
    routes: {
      gongdeok: [_W(6, '애오개'), _S('5', '애오개', '공덕', 2, 1)],
      mapo: [_W(6, '애오개'), _S('5', '애오개', '마포', 4, 2)],
      sindorim: [_W(6, '아현'), _S('2', '아현', '신도림', 18, 8)],
    } },
  { id: 'crosscity', pan: '○', area: '서울 마포', name: '공덕크로시티', sub: '공덕역', type: 'SH 행복주택', sup: 'SH', size: 36,
    st: '공덕', walk: 2, lat: 37.5448, lng: 126.9538, dep: 11400, rent: 43, ...SH1, priceSrc: '가정',
    assumed: { price: true, size: true }, dev: '공덕 초역세권', memo: '2026 2차 공고 포함 단지. 소형 위주 — 36㎡ 이상 신혼형이 나올 때만 해당',
    routes: {
      gongdeok: [_W(3, '공덕')],
      mapo: [_W(2, '공덕'), _S('5', '공덕', '마포', 2, 1)],
      sindorim: [_W(2, '공덕'), _S('5', '공덕', '영등포구청', 12, 6), _S('2', '영등포구청', '신도림', 4, 2)],
    } },
  { id: 'yongsancp', pan: '○', area: '서울 용산', name: '용산센트럴파크 해링턴스퀘어', sub: '한강로 · 서빙고로 17', type: 'SH 행복주택', sup: 'SH', size: 40,
    st: '신용산', walk: 7, lat: 37.5285, lng: 126.9680, dep: 16000, rent: 60, ...SH1, priceSrc: '단지 범위',
    assumed: { price: true }, dev: '용산 개발 수혜 지역', memo: '단지 범위 보증금 5,257만~2억 4,056만 / 월 22~84만 → 59형이면 월 주거비 초과 가능. 평형은 SH 2026 경쟁률표의 신혼부부 공급형',
    routes: {
      gongdeok: [_W(7, '신용산'), _S('4', '신용산', '삼각지', 2, 1), _S('6', '삼각지', '공덕', 4, 2)],
      mapo: [_W(7, '신용산'), _S('4', '신용산', '삼각지', 2, 1), _S('6', '삼각지', '공덕', 4, 2), _S('5', '공덕', '마포', 2, 1)],
      sindorim: [_W(6, '용산'), _S('1', '용산', '신도림', 12, 5)],
    } },
  { id: 'dmccxi', pan: '○', area: '서울 은평', name: 'DMC센트럴자이', sub: '증산동', type: 'SH 행복주택', sup: 'SH', size: 49,
    st: '증산', walk: 6, lat: 37.5810, lng: 126.9070, dep: 13600, rent: 52, ...SH1, priceSrc: '가정',
    assumed: { price: true, size: true, walk: true }, dev: '6호선 공덕 직통', memo: '2026 2차 공고 포함 단지',
    routes: {
      gongdeok: [_W(6, '증산'), _S('6', '증산', '공덕', 18, 9)],
      mapo: [_W(6, '증산'), _S('6', '증산', '공덕', 18, 9), _S('5', '공덕', '마포', 2, 1)],
      sindorim: [_W(6, '증산'), _S('6', '증산', '합정', 10, 5), _S('2', '합정', '신도림', 9, 4)],
    } },
  { id: 'dmcecoxi', pan: '○', area: '서울 서대문', name: 'DMC에코자이', sub: '남가좌동', type: 'SH 행복주택', sup: 'SH', size: 39,
    st: '가좌', walk: 8, lat: 37.5745, lng: 126.9150, dep: 11800, rent: 45, ...SH1, priceSrc: '가정',
    assumed: { price: true, walk: true }, dev: '경의중앙선 공덕 직통', memo: '2026 2차 공고 포함 단지. 평형은 SH 2026 경쟁률표의 신혼부부 공급형',
    routes: {
      gongdeok: [_W(8, '가좌'), _S('K', '가좌', '공덕', 7, 3)],
      mapo: [_W(8, '가좌'), _S('K', '가좌', '공덕', 7, 3), _S('5', '공덕', '마포', 2, 1)],
      sindorim: [_W(8, '가좌'), _S('K', '가좌', '홍대입구', 3, 1), _S('2', '홍대입구', '신도림', 11, 5)],
    } },
  { id: 'dmccipark', pan: '○', area: '서울 서대문', name: 'DMC센트럴아이파크', sub: '남가좌동', type: 'SH 행복주택', sup: 'SH', size: 59,
    st: '가좌', walk: 12, walkMode: '버스', lat: 37.5780, lng: 126.9200, dep: 17300, rent: 66, ...SH1, priceSrc: 'SH 평균',
    assumed: { price: true }, dev: '가좌 → 공덕 경의중앙선 직통', memo: '걸으면 20분 넘음. 버스로 역까지 가면 55㎡ 기준(16분) 안',
    routes: {
      gongdeok: [_B('지선', '지선버스(노선 확인)', '@', '가좌', 9), _S('K', '가좌', '공덕', 7, 3)],
      mapo: [_B('지선', '지선버스(노선 확인)', '@', '가좌', 9), _S('K', '가좌', '공덕', 7, 3), _S('5', '공덕', '마포', 2, 1)],
      sindorim: [_B('지선', '지선버스(노선 확인)', '@', '가좌', 9), _S('K', '가좌', '홍대입구', 3, 1), _S('2', '홍대입구', '신도림', 11, 5)],
    } },
  { id: 'yeonhui', pan: '○', area: '서울 서대문', name: '연희 (연희동 단지)', sub: '연희동 (위치 근사)', type: 'SH 행복주택', sup: 'SH', size: 59,
    st: '신촌', walk: 14, walkMode: '버스', lat: 37.5690, lng: 126.9300, dep: 17300, rent: 66, ...SH1, priceSrc: '가정',
    assumed: { price: true, size: true, loc: true }, dev: '신촌 생활권', memo: '걸으면 20분 넘음. 버스로 역까지 가면 55㎡ 기준 안',
    routes: {
      gongdeok: [_B('간선', '간선버스(노선 확인)', '@', '신촌', 10), _S('2', '신촌', '충정로', 4, 2), _S('5', '충정로', '공덕', 4, 2)],
      mapo: [_B('간선', '간선버스(노선 확인)', '@', '신촌', 10), _S('2', '신촌', '충정로', 4, 2), _S('5', '충정로', '마포', 6, 3)],
      sindorim: [_B('간선', '간선버스(노선 확인)', '@', '신촌', 10), _S('2', '신촌', '신도림', 14, 7)],
    } },
  { id: 'yeomchang', pan: '○', area: '서울 강서', name: 'e편한세상 염창', sub: '염창동', type: 'SH 행복주택', sup: 'SH', size: 51,
    st: '염창', walk: 7, lat: 37.5505, lng: 126.8720, dep: 13600, rent: 52, ...SH1, priceSrc: 'SH 평균',
    assumed: { price: true }, dev: '9호선 → 여의도 환승 5호선', memo: '2026 2차 공고 포함 단지. 평형 49㎡ 이하 가정. 평형은 SH 2026 경쟁률표의 신혼부부 공급형',
    routes: {
      gongdeok: [_W(7, '염창'), _S('9', '염창', '여의도', 10, 5), _S('5', '여의도', '공덕', 6, 3)],
      mapo: [_W(7, '염창'), _S('9', '염창', '여의도', 10, 5), _S('5', '여의도', '마포', 4, 2)],
      sindorim: [_W(7, '염창'), _S('9', '염창', '당산', 6, 3), _S('2', '당산', '신도림', 6, 3)],
    } },
  { id: 'hongje', pan: '○', area: '서울 서대문', name: '홍제 (홍제역 인근)', sub: '홍제동 (위치 근사)', type: 'SH 행복주택', sup: 'SH', size: 49,
    st: '홍제', walk: 8, lat: 37.5880, lng: 126.9460, dep: 13600, rent: 52, ...SH1, priceSrc: 'SH 평균',
    assumed: { price: true, size: true, loc: true }, dev: '버스로 공덕', memo: '평형 49㎡ 이하 가정',
    routes: {
      gongdeok: [_W(3, '홍제'), _B('간선', '간선버스(노선 확인)', '홍제', '공덕', 24)],
      mapo: [_W(3, '홍제'), _B('간선', '간선버스(노선 확인)', '홍제', '공덕', 24), _S('5', '공덕', '마포', 2, 1)],
      sindorim: [_W(3, '홍제'), _B('간선', '간선버스(노선 확인)', '홍제', '신촌', 15), _S('2', '신촌', '신도림', 14, 7)],
    } },
  { id: 'nokbeon', pan: '○', area: '서울 은평', name: '녹번역e편한세상캐슬', sub: '녹번동 · 은평로 220', type: 'SH 행복주택', sup: 'SH', size: 49,
    st: '녹번', walk: 6, lat: 37.6030, lng: 126.9330, dep: 14086, rent: 50, ...SH1, priceSrc: '단지 범위',
    assumed: { size: true }, dev: '은평 물량 많음 (2026 2차 229호)', memo: '단지 범위 보증금 2,828만~1억 4,086만 / 월 16~50만 → 가장 큰 평형 값',
    routes: {
      gongdeok: [_W(6, '녹번'), _S('3', '녹번', '불광', 2, 1), _S('6', '불광', '공덕', 28, 14)],
      mapo: [_W(6, '녹번'), _S('3', '녹번', '불광', 2, 1), _S('6', '불광', '공덕', 28, 14), _S('5', '공덕', '마포', 2, 1)],
      sindorim: [_W(6, '녹번'), _S('3', '녹번', '불광', 2, 1), _S('6', '불광', '합정', 22, 11), _S('2', '합정', '신도림', 9, 4)],
    } },
  { id: 'verahills', pan: '○', area: '서울 은평', name: '래미안베라힐즈', sub: '녹번역 인근 (위치 근사)', type: 'SH 행복주택', sup: 'SH', size: 43,
    st: '녹번', walk: 8, lat: 37.5975, lng: 126.9380, dep: 13600, rent: 52, ...SH1, priceSrc: '가정',
    assumed: { price: true, loc: true }, dev: '은평 물량 많음', memo: '2026 2차 공고 포함 단지. 평형은 SH 2026 경쟁률표의 신혼부부 공급형',
    routes: {
      gongdeok: [_W(8, '녹번'), _S('3', '녹번', '불광', 2, 1), _S('6', '불광', '공덕', 28, 14)],
      mapo: [_W(8, '녹번'), _S('3', '녹번', '불광', 2, 1), _S('6', '불광', '공덕', 28, 14), _S('5', '공덕', '마포', 2, 1)],
      sindorim: [_W(8, '녹번'), _S('3', '녹번', '불광', 2, 1), _S('6', '불광', '합정', 22, 11), _S('2', '합정', '신도림', 9, 4)],
    } },
  { id: 'eungam', pan: '△', area: '서울 은평', name: '응암역효성해링턴플레이스', sub: '응암동 · 가좌로 334', type: 'SH 행복주택', sup: 'SH', size: 44,
    st: '응암', walk: 11, lat: 37.5960, lng: 126.9140, dep: 12720, rent: 46, ...SH1, priceSrc: '단지 실제값',
    assumed: { size: true }, dev: '6호선 공덕 직통', memo: 'SH 2026년 1차 공고: 신혼부부 59형 11호 (전용 59.94㎡, 공급 83.39㎡). 59㎡라 도보 16분까지 기준 안',
    routes: {
      gongdeok: [_W(11, '응암'), _S('6', '응암', '공덕', 22, 11)],
      mapo: [_W(11, '응암'), _S('6', '응암', '공덕', 22, 11), _S('5', '공덕', '마포', 2, 1)],
      sindorim: [_W(11, '응암'), _S('6', '응암', '합정', 14, 7), _S('2', '합정', '신도림', 9, 4)],
    } },
  { id: 'singil', pan: '△', area: '서울 영등포', name: '신길센트럴아이파크 (신길14)', sub: '신길동 (위치 근사)', type: 'SH 행복주택', sup: 'SH', size: 49,
    st: '신길', walk: 10, lat: 37.5135, lng: 126.9150, dep: 13600, rent: 52, ...SH1, priceSrc: 'SH 평균',
    assumed: { price: true, loc: true }, dev: '5호선 공덕 직통, 신도림도 가까움', memo: '도보 10분 → 44㎡ 이상일 때만 충족. 평형은 SH 2026 경쟁률표의 신혼부부 공급형',
    routes: {
      gongdeok: [_W(10, '신길'), _S('5', '신길', '공덕', 8, 4)],
      mapo: [_W(10, '신길'), _S('5', '신길', '마포', 6, 3)],
      sindorim: [_W(10, '신길'), _S('1', '신길', '신도림', 5, 2)],
    } },
  // 2026.12 추가: 가격대 비슷하고 공덕·여의도·신도림 접근 좋은 SH 단지
  { id: 'gyeonghui', pan: '◎', area: '서울 종로', name: '경희궁자이 (돈의문1)', sub: '교남동 · 서대문역 인근', type: 'SH 행복주택 (서울리츠)', sup: 'SH', size: 39,
    st: '서대문', walk: 6, lat: 37.5685, lng: 126.9645, dep: 11800, rent: 45, ...SH1, priceSrc: 'SH 평균',
    assumed: { price: true, walk: true }, dev: '5호선 공덕 3정거장, 광화문 도보권', memo: '신혼 39㎡ 48세대 단지(2017 첫 공급). 재공급 포함 여부는 공고에서 확인. 가격은 SH 2026 2차 39㎡ 평균',
    refs: [['서울리츠 행복주택 공급 단지·평형 (내 손안에 서울)', 'https://mediahub.seoul.go.kr/archives/1076190'], ['SH 2026 2차 평형별 평균 임대조건', 'https://supple.kr/news/cmtcjqqos000bja68vcqpsu6j']],
    routes: {
      gongdeok: [_W(6, '서대문'), _S('5', '서대문', '공덕', 6, 3)],
      mapo: [_W(6, '서대문'), _S('5', '서대문', '마포', 8, 4)],
      sindorim: [_W(6, '서대문'), _S('5', '서대문', '영등포구청', 18, 9), _S('2', '영등포구청', '신도림', 4, 2)],
    } },
  { id: 'sinchongrand', pan: '◎', area: '서울 마포', name: '신촌그랑자이 (대흥2)', sub: '대흥동 · 대흥역 인근', type: 'SH 행복주택 (서울리츠)', sup: 'SH', size: 45,
    st: '대흥', walk: 5, lat: 37.5500, lng: 126.9435, dep: 13800, rent: 53, ...SH1, priceSrc: 'SH 평균',
    assumed: { price: true, walk: true }, dev: '6호선 공덕 1정거장', memo: '서울리츠 행복주택 단지. 평형 49㎡ 이하 가정, 가격은 SH 2026 2차 49㎡ 평균. SH 표기: 마포그랑자이(대흥2). 평형은 SH 2026 경쟁률표의 신혼부부 공급형',
    refs: [['서울리츠 행복주택 단지 목록 (내 손안에 서울)', 'https://mediahub.seoul.go.kr/archives/1282009'], ['SH 2026 2차 평형별 평균 임대조건', 'https://supple.kr/news/cmtcjqqos000bja68vcqpsu6j']],
    routes: {
      gongdeok: [_W(5, '대흥'), _S('6', '대흥', '공덕', 2, 1)],
      mapo: [_W(5, '대흥'), _S('6', '대흥', '공덕', 2, 1), _S('5', '공덕', '마포', 2, 1)],
      sindorim: [_W(5, '대흥'), _S('6', '대흥', '합정', 5, 3), _S('2', '합정', '신도림', 9, 4)],
    } },
  { id: 'yongsandesian', pan: '◎', area: '서울 용산', name: '용산데시앙포레', sub: '효창동 · 효창공원앞역 인근', type: 'SH 행복주택', sup: 'SH', size: 45,
    st: '효창공원앞', walk: 6, lat: 37.5435, lng: 126.9600, dep: 13800, rent: 53, ...SH1, priceSrc: 'SH 평균',
    assumed: { price: true, walk: true, loc: true }, dev: '6호선 공덕 1정거장, 경의중앙선', memo: '2026 2차 공고 포함 단지. 평형 49㎡ 이하 가정, 가격은 SH 2026 2차 49㎡ 평균. 평형은 SH 2026 경쟁률표의 신혼부부 공급형',
    refs: [['2026 2차 단지 목록 (투자부동산)', 'https://tujabudongsan.kr/sh-seoul-happy-house-2026-2nd/'], ['SH 2026 2차 평형별 평균 임대조건', 'https://supple.kr/news/cmtcjqqos000bja68vcqpsu6j']],
    routes: {
      gongdeok: [_W(6, '효창공원앞'), _S('6', '효창공원앞', '공덕', 2, 1)],
      mapo: [_W(6, '효창공원앞'), _S('6', '효창공원앞', '공덕', 2, 1), _S('5', '공덕', '마포', 2, 1)],
      sindorim: [_W(6, '효창공원앞'), _S('6', '효창공원앞', '공덕', 2, 1), _S('5', '공덕', '영등포구청', 12, 6), _S('2', '영등포구청', '신도림', 4, 2)],
    } },
  { id: 'acroriver', pan: '○', area: '서울 동작', name: '아크로리버하임 (흑석7)', sub: '흑석동 · 흑석역 인근', type: 'SH 행복주택', sup: 'SH', size: 39,
    st: '흑석', walk: 5, lat: 37.5075, lng: 126.9610, dep: 11800, rent: 45, ...SH1, priceSrc: 'SH 평균',
    assumed: { price: true, walk: true, loc: true }, dev: '9호선 여의도 4정거장 → 5호선 공덕', memo: '2026 2차 공고 포함 단지. 평형 49㎡ 이하 가정, 가격은 SH 2026 2차 49㎡ 평균. 평형은 SH 2026 경쟁률표의 신혼부부 공급형',
    refs: [['2026 2차 단지 목록 (투자부동산)', 'https://tujabudongsan.kr/sh-seoul-happy-house-2026-2nd/'], ['SH 2026 2차 평형별 평균 임대조건', 'https://supple.kr/news/cmtcjqqos000bja68vcqpsu6j']],
    routes: {
      gongdeok: [_W(5, '흑석'), _S('9', '흑석', '여의도', 8, 4), _S('5', '여의도', '공덕', 6, 3)],
      mapo: [_W(5, '흑석'), _S('9', '흑석', '여의도', 8, 4), _S('5', '여의도', '마포', 4, 2)],
      sindorim: [_W(5, '흑석'), _S('9', '흑석', '당산', 12, 6), _S('2', '당산', '신도림', 6, 3)],
    } },
  { id: 'boramaesk', pan: '○', area: '서울 영등포', name: '보라매SK뷰 (신길5)', sub: '신길동 · 신풍역 인근', type: 'SH 행복주택 (서울리츠)', sup: 'SH', size: 39,
    st: '신풍', walk: 8, lat: 37.5035, lng: 126.9120, dep: 11800, rent: 45, ...SH1, priceSrc: 'SH 평균',
    assumed: { price: true, walk: true, loc: true }, dev: '7호선 → 대림 → 신도림 가까움', memo: '서울리츠 행복주택 단지, 2026 2차에도 포함. 평형 49㎡ 이하 가정. 평형은 SH 2026 경쟁률표의 신혼부부 공급형',
    refs: [['서울리츠 행복주택 단지 목록 (내 손안에 서울)', 'https://mediahub.seoul.go.kr/archives/1282009'], ['SH 2026 2차 평형별 평균 임대조건', 'https://supple.kr/news/cmtcjqqos000bja68vcqpsu6j']],
    routes: {
      gongdeok: [_W(8, '신풍'), _S('7', '신풍', '대림', 4, 2), _S('2', '대림', '영등포구청', 6, 3), _S('5', '영등포구청', '공덕', 12, 6)],
      mapo: [_W(8, '신풍'), _S('7', '신풍', '대림', 4, 2), _S('2', '대림', '영등포구청', 6, 3), _S('5', '영등포구청', '마포', 10, 5)],
      sindorim: [_W(8, '신풍'), _S('7', '신풍', '대림', 4, 2), _S('2', '대림', '신도림', 2, 1)],
    } },
  { id: 'dusanweave', pan: '○', area: '서울 구로', name: '두산위브더프레스티지', sub: '개봉동 199-4 · 개봉역 인근', type: 'SH 행복주택 (2027 신규)', sup: 'SH', size: 40,
    st: '개봉', walk: 7, lat: 37.4975, lng: 126.8560, dep: 10960, rent: 42.1, ...SH2, priceSrc: '공고 실제값',
    assumed: { walk: true, loc: true }, dev: '1호선 신도림 3정거장, 2027.4 신규 입주', memo: '2026 2차 신규 68호(신혼 전용 40.76㎡, 1억 960만 / 42.1만). 이번 접수는 마감 → 계약 포기·퇴거분이 다음 차수 재공급으로 나옴',
    refs: [['2026 2차 신규 공급·임대조건 (미주)', 'https://30miju.com/sh-happy-housing-2026-second-notice/'], ['2026 2차 공고 요약 (주거나침반)', 'https://jugeo.co.kr/announcements/2d90f029-d752-4a62-8798-e9a92b2c35f1']],
    routes: {
      gongdeok: [_W(7, '개봉'), _S('1', '개봉', '신길', 10, 5), _S('5', '신길', '공덕', 8, 4)],
      mapo: [_W(7, '개봉'), _S('1', '개봉', '신길', 10, 5), _S('5', '신길', '마포', 6, 3)],
      sindorim: [_W(7, '개봉'), _S('1', '개봉', '신도림', 6, 3)],
    } },
  { id: 'hsnokbeon', pan: '○', area: '서울 은평', name: '힐스테이트녹번역', sub: '응암동 · 녹번역 인근', type: 'SH 행복주택', sup: 'SH', size: 41,
    st: '녹번', walk: 4, lat: 37.5995, lng: 126.9345, dep: 11652, rent: 40.6, ...SH1, priceSrc: '공고 정리값',
    assumed: { walk: true, loc: true }, dev: '3호선 → 6호선 공덕', memo: '2026 2차 39㎡ 1억 1,652만 / 40.6만 (개인 정리 페이지 기준, 공고문 확인 필요). 평형은 SH 2026 경쟁률표의 신혼부부 공급형',
    refs: [['2026 2차 단지별 임대조건 정리 (개인 페이지)', 'https://kimsangdeok.github.io/ksd_test_repo/']],
    routes: {
      gongdeok: [_W(4, '녹번'), _S('3', '녹번', '불광', 2, 1), _S('6', '불광', '공덕', 28, 14)],
      mapo: [_W(4, '녹번'), _S('3', '녹번', '불광', 2, 1), _S('6', '불광', '공덕', 28, 14), _S('5', '공덕', '마포', 2, 1)],
      sindorim: [_W(4, '녹번'), _S('3', '녹번', '불광', 2, 1), _S('6', '불광', '합정', 22, 11), _S('2', '합정', '신도림', 9, 4)],
    } },
  // 2026.12.3 추가 비교군
  { id: 'gongdeoksk', pan: '◎', area: '서울 마포', name: '공덕SK리더스뷰 (마포로6)', sub: '공덕동 · 공덕역 인근', type: 'SH 행복주택 (서울리츠)', sup: 'SH', size: 40,
    st: '공덕', walk: 5, lat: 37.5470, lng: 126.9545, dep: 11800, rent: 45, ...SH1, priceSrc: 'SH 평균',
    assumed: { price: true, walk: true, loc: true }, dev: '공덕역 도보권, 마포 1정거장', memo: '신혼 40㎡. 2026 1차 예비 10.4대 1, 2차 29.4대 1 (SH 경쟁률표). 가격은 SH 39㎡ 평균',
    refs: [['SH 2026 2차 경쟁률표', 'https://www.i-sh.co.kr/app/lay2/program/S48T1581C563/www/brd/m_247/view.do?multi_itm_seq=2&seq=310343'], ['SH 2026 2차 평형별 평균 임대조건', 'https://supple.kr/news/cmtcjqqos000bja68vcqpsu6j']],
    routes: {
      gongdeok: [_W(5, '공덕')],
      mapo: [_W(5, '공덕'), _S('5', '공덕', '마포', 2, 1)],
      sindorim: [_W(5, '공덕'), _S('5', '공덕', '영등포구청', 12, 6), _S('2', '영등포구청', '신도림', 4, 2)],
    } },
  { id: 'daebang', kw: ['서울대방'], pan: '◎', area: '서울 영등포', name: '서울대방 신혼희망타운 행복주택', sub: '신길동 1280 · 대방역 인근', type: 'LH 행복주택 신혼', sup: 'LH', size: 46,
    st: '대방', walk: 8, lat: 37.5085, lng: 126.9240, dep: 15000, rent: 50, notice: '2027-06-28', apply: '2027-07-12', contract: '2027-11-15', movein: '2027-12-15', next: 'LH 서울 행복주택 예비자 모집 (2026.6.29 공고 사례)', priceSrc: '가정',
    assumed: { price: true, size: true, walk: true, loc: true }, dev: '1호선 영등포·신도림 2~3정거장, 5호선 신길 환승 공덕', memo: '신혼 전용 신혼희망타운 행복주택. 2026.6.29 61가구 공고. 가격·평형은 가정',
    refs: [['서울대방 행복주택 61가구 공고 (한국경제)', 'https://www.hankyung.com/article/202607280567i'], ['서울대방 위치 신길동 1280 (LH 공고)', 'https://files-scs.pstatic.net/2025/06/04/afPeNMZo6P/서울대방신혼희망타운잔여세대입주자모집공고 (1).pdf']],
    routes: {
      gongdeok: [_W(8, '대방'), _S('1', '대방', '신길', 2, 1), _S('5', '신길', '공덕', 8, 4)],
      mapo: [_W(8, '대방'), _S('1', '대방', '신길', 2, 1), _S('5', '신길', '마포', 6, 3)],
      sindorim: [_W(8, '대방'), _S('1', '대방', '신도림', 6, 3)],
    } },
  { id: 'singilcentral', pan: '○', area: '서울 영등포', name: '신길센트럴자이 (신길12)', sub: '신길동 · 신풍역 인근', type: 'SH 행복주택 (서울리츠)', sup: 'SH', size: 49,
    st: '신풍', walk: 6, lat: 37.5050, lng: 126.9115, dep: 13800, rent: 53, ...SH1, priceSrc: 'SH 평균',
    assumed: { price: true, size: true, walk: true, loc: true }, dev: '7호선 → 대림 → 신도림', memo: '서울리츠 행복주택 단지. 평형 49㎡ 이하 가정',
    refs: [['서울리츠 행복주택 단지 목록 (내 손안에 서울)', 'https://mediahub.seoul.go.kr/archives/1282009'], ['SH 2026 2차 평형별 평균 임대조건', 'https://supple.kr/news/cmtcjqqos000bja68vcqpsu6j']],
    routes: {
      gongdeok: [_W(6, '신풍'), _S('7', '신풍', '대림', 4, 2), _S('2', '대림', '영등포구청', 6, 3), _S('5', '영등포구청', '공덕', 12, 6)],
      mapo: [_W(6, '신풍'), _S('7', '신풍', '대림', 4, 2), _S('2', '대림', '영등포구청', 6, 3), _S('5', '영등포구청', '마포', 10, 5)],
      sindorim: [_W(6, '신풍'), _S('7', '신풍', '대림', 4, 2), _S('2', '대림', '신도림', 2, 1)],
    } },
  { id: 'mokdongcentral', pan: '○', area: '서울 양천', name: '목동센트럴아이파크위브 (신정1-1)', sub: '신정동 · 신정역 인근', type: 'SH 행복주택 (서울리츠)', sup: 'SH', size: 49,
    st: '신정', walk: 8, lat: 37.5225, lng: 126.8590, dep: 13800, rent: 53, ...SH1, priceSrc: 'SH 평균',
    assumed: { price: true, size: true, walk: true, loc: true }, dev: '5호선 공덕 직통, 영등포구청 환승 문래·신도림', memo: '양천구 190세대 공급 단지. 평형 49㎡ 이하 가정',
    refs: [['서울리츠 행복주택 단지 목록 (내 손안에 서울)', 'https://mediahub.seoul.go.kr/archives/1282009'], ['SH 2026 2차 평형별 평균 임대조건', 'https://supple.kr/news/cmtcjqqos000bja68vcqpsu6j']],
    routes: {
      gongdeok: [_W(8, '신정'), _S('5', '신정', '공덕', 20, 10)],
      mapo: [_W(8, '신정'), _S('5', '신정', '마포', 18, 9)],
      sindorim: [_W(8, '신정'), _S('5', '신정', '영등포구청', 8, 4), _S('2', '영등포구청', '신도림', 4, 2)],
    } },
  { id: 'dmclotte', pan: '○', area: '서울 은평', name: 'DMC롯데캐슬더퍼스트 (수색4)', sub: '수색동 · 수색역 인근', type: 'SH 행복주택 (서울리츠)', sup: 'SH', size: 49,
    st: '수색', walk: 6, lat: 37.5840, lng: 126.8975, dep: 13800, rent: 53, ...SH1, priceSrc: 'SH 평균',
    assumed: { price: true, size: true, walk: true, loc: true }, dev: '경의중앙선 공덕 직통', memo: '서울리츠 행복주택 단지. 평형 49㎡ 이하 가정',
    refs: [['서울리츠 행복주택 단지 목록 (내 손안에 서울)', 'https://mediahub.seoul.go.kr/archives/1282009'], ['SH 2026 2차 평형별 평균 임대조건', 'https://supple.kr/news/cmtcjqqos000bja68vcqpsu6j']],
    routes: {
      gongdeok: [_W(6, '수색'), _S('K', '수색', '공덕', 12, 5)],
      mapo: [_W(6, '수색'), _S('K', '수색', '공덕', 12, 5), _S('5', '공덕', '마포', 2, 1)],
      sindorim: [_W(6, '수색'), _S('K', '수색', '홍대입구', 7, 3), _S('2', '홍대입구', '신도림', 11, 5)],
    } },
  { id: 'baekryeon', pan: '△', area: '서울 은평', name: '백련산해모로 (응암11)', sub: '응암동 · 응암역 인근', type: 'SH 행복주택 (서울리츠)', sup: 'SH', size: 43,
    st: '응암', walk: 10, lat: 37.5915, lng: 126.9200, dep: 13800, rent: 53, ...SH1, priceSrc: 'SH 평균',
    assumed: { price: true, walk: true, loc: true }, dev: '6호선 공덕 직통', memo: '도보 10분 가정 → 44㎡ 이상이어야 기준 충족. 평형은 SH 2026 경쟁률표의 신혼부부 공급형',
    refs: [['서울리츠 행복주택 단지 목록 (내 손안에 서울)', 'https://mediahub.seoul.go.kr/archives/1282009'], ['SH 2026 2차 평형별 평균 임대조건', 'https://supple.kr/news/cmtcjqqos000bja68vcqpsu6j']],
    routes: {
      gongdeok: [_W(10, '응암'), _S('6', '응암', '공덕', 22, 11)],
      mapo: [_W(10, '응암'), _S('6', '응암', '공덕', 22, 11), _S('5', '공덕', '마포', 2, 1)],
      sindorim: [_W(10, '응암'), _S('6', '응암', '합정', 14, 7), _S('2', '합정', '신도림', 9, 4)],
    } },
  { id: 'seouluniv2', pan: '△', area: '서울 관악', name: 'e편한세상 서울대입구2차 (봉천12-1)', sub: '봉천동 · 서울대입구역 인근', type: 'SH 행복주택 (서울리츠)', sup: 'SH', size: 39,
    st: '서울대입구', walk: 7, lat: 37.4795, lng: 126.9555, dep: 11800, rent: 45, ...SH1, priceSrc: 'SH 평균',
    assumed: { price: true, walk: true, loc: true }, dev: '2호선 신도림 6정거장, 공덕은 멂', memo: '영등포·문래·신도림 쪽은 가깝지만 공덕·마포 기준으로는 멂. 평형은 SH 2026 경쟁률표의 신혼부부 공급형',
    refs: [['서울리츠 행복주택 단지 목록 (내 손안에 서울)', 'https://mediahub.seoul.go.kr/archives/1282009'], ['SH 2026 2차 평형별 평균 임대조건', 'https://supple.kr/news/cmtcjqqos000bja68vcqpsu6j']],
    routes: {
      gongdeok: [_W(7, '서울대입구'), _S('2', '서울대입구', '영등포구청', 16, 8), _S('5', '영등포구청', '공덕', 12, 6)],
      mapo: [_W(7, '서울대입구'), _S('2', '서울대입구', '영등포구청', 16, 8), _S('5', '영등포구청', '마포', 10, 5)],
      sindorim: [_W(7, '서울대입구'), _S('2', '서울대입구', '신도림', 12, 6)],
    } },
  { id: 'wangsimni', pan: '△', area: '서울 성동', name: '왕십리자이 (하왕1-5)', sub: '하왕십리동 · 왕십리역 인근', type: 'SH 행복주택 (서울리츠)', sup: 'SH', size: 44,
    st: '왕십리', walk: 8, lat: 37.5655, lng: 127.0300, dep: 13800, rent: 53, ...SH1, priceSrc: 'SH 평균',
    assumed: { price: true, walk: true, loc: true }, dev: '5호선 공덕 직통(20분), 신도림 쪽은 멂', memo: '인기 단지: 2026 2차 38㎡ 1호 모집에 1,251대 1. 평형은 SH 2026 경쟁률표의 신혼부부 공급형',
    refs: [['서울리츠 행복주택 단지 목록 (내 손안에 서울)', 'https://mediahub.seoul.go.kr/archives/1282009'], ['2026 2차 왕십리자이 1,251대 1 (네이트뉴스)', 'https://m.news.nate.com/view/20260918n13933'], ['SH 2026 2차 평형별 평균 임대조건', 'https://supple.kr/news/cmtcjqqos000bja68vcqpsu6j']],
    routes: {
      gongdeok: [_W(8, '왕십리'), _S('5', '왕십리', '공덕', 20, 10)],
      mapo: [_W(8, '왕십리'), _S('5', '왕십리', '마포', 22, 11)],
      sindorim: [_W(8, '왕십리'), _S('5', '왕십리', '영등포구청', 34, 16), _S('2', '영등포구청', '신도림', 4, 2)],
    } },
  // 공공임대
  { id: 'youthsafe', pan: '◎', area: '서울 (역세권)', name: '청년안심주택 (공공임대분)', sub: '단지 미정 · 역세권', type: 'SH·서울시 공공임대', sup: 'SH', depAsm: true, kind: '공공임대', size: 36,
    st: null, walk: 5, gd: 30, md: 30, sd: 30, dep: 12000, rent: 40, apply: '2027-03-15', contract: '2027-10-01', movein: '2027-12-01',
    next: '2027년 차수별 (2026 2차 581세대)', priceSrc: '가정', assumed: { price: true, walk: true, time: true },
    dev: '역세권 위주라 작아도 위치 기준 충족 가능성 높음', memo: '36㎡ 이상 신혼 호실만 지원. 나이·서울 거주 요건은 공고마다 확인' },
  { id: 'mirinae', kw: ['힐스테이트동작시그니처'], pan: '○', area: '서울 동작', name: '미리내집 장기전세 · 힐스테이트 동작시그니처', sub: '상도동', type: 'SH 장기전세Ⅱ', sup: 'SH', depAsm: true, kind: '공공임대', size: 45,
    st: '장승배기', walk: 5, lat: 37.5030, lng: 126.9440, dep: 46956, rent: 0, apply: '2027-05-06', contract: '2027-10-01', movein: '2027-12-01',
    next: '아파트형 미리내집 연 1~2회 (2026.4 제7차)', priceSrc: '공고 실제값', assumed: { walk: true },
    dev: '신혼 전용, 자녀 출산 시 최장 20년', memo: '전세 4억 6,956만(45㎡). 월세는 없지만 계약 현금이 큼',
    routes: {
      gongdeok: [_B('간선', '간선버스(노선 확인)', '@', '노량진', 8), _S('9', '노량진', '여의도', 3, 2), _S('5', '여의도', '공덕', 6, 3)],
      mapo: [_B('간선', '간선버스(노선 확인)', '@', '노량진', 8), _S('9', '노량진', '여의도', 3, 2), _S('5', '여의도', '마포', 4, 2)],
      sindorim: [_W(5, '장승배기'), _S('7', '장승배기', '대림', 8, 4), _S('2', '대림', '신도림', 2, 1)],
    } },
  { id: 'maeip2', pan: '○', area: '서울', name: '미리내집 (신혼·신생아 매입임대Ⅱ)', sub: '역세권 매물 선택', type: 'SH 매입임대', sup: 'SH', depAsm: true, kind: '공공임대', size: 44,
    st: null, walk: 8, gd: 35, md: 35, sd: 35, dep: 15000, rent: 35, apply: '2027-03-15', contract: '2027-09-01', movein: '2027-12-01',
    next: '수시 (연 여러 차례)', priceSrc: '가정', assumed: { price: true, walk: true, time: true },
    dev: '위치가 다양해 역세권 매물 선택 가능', memo: '다세대·빌라 위주, 44㎡ 이상 매물 적음. 소득 130%(맞벌이 200%) · 자산 3.62억 이하' },
  { id: 'tonghap', pan: '△', area: '서울', name: '통합공공임대 (서울 물량)', sub: '단지별', type: 'SH·LH 통합공공임대', sup: 'SH', depAsm: true, kind: '공공임대', size: 49,
    st: null, walk: 8, gd: 35, md: 35, sd: 35, dep: 18000, rent: 60, apply: '2027-06-15', contract: '2028-04-01', movein: '2028-06-01',
    next: '수시 (물량 적음)', priceSrc: '가정', assumed: { price: true, walk: true, time: true },
    dev: '신축 위주', memo: '서울 물량 적고 임대료가 시세 약 90%라 혜택 작음' },
  // 후순위: 창릉
  { id: 'cr_a4', kw: ['창릉A-4', '창릉A4'], pan: '후순위', area: '고양 덕양', name: '고양창릉 A-4 행복주택 (예비자)', sub: '창릉지구', type: 'LH 행복주택 신혼', sup: 'LH', size: 55,
    st: '원흥', walk: 12, walkMode: '버스', lat: 37.6390, lng: 126.8860, dep: 15240, rent: 63.5, apply: '2028-03-15', contract: '2028-05-01', movein: '2028-06-01', sched: 'LH_A4W',
    next: '입주(2028.1) 후 예비자 모집 (추정)', priceSrc: '공고 실제값', assumed: { loc: true },
    dev: 'GTX-A 창릉역 2030, 고양은평선 2031 목표. 개통 후 공덕 약 35~40분', memo: '후순위: 입주 후 약 3년 버스 출퇴근. 철도 일정 확인 후 판단',
    routes: {
      gongdeok: [_B('지선', '지선버스(노선 확인)', '@', '원흥', 12), _S('3', '원흥', '연신내', 8, 4), _S('6', '연신내', '공덕', 28, 14)],
      mapo: [_B('지선', '지선버스(노선 확인)', '@', '원흥', 12), _S('3', '원흥', '연신내', 8, 4), _S('6', '연신내', '공덕', 28, 14), _S('5', '공덕', '마포', 2, 1)],
      sindorim: [_B('지선', '지선버스(노선 확인)', '@', '원흥', 12), _S('3', '원흥', '연신내', 8, 4), _S('6', '연신내', '합정', 22, 11), _S('2', '합정', '신도림', 9, 4)],
    },
    future: [_W(8, '창릉(예정)'), _S('GE', '창릉(예정)', '새절', 12, 5), _S('6', '새절', '공덕', 20, 10)] },
  { id: 'cr_new', kw: [['창릉', '행복주택']], pan: '후순위', area: '고양 덕양', name: '고양창릉 신규 임대 블록', sub: '창릉지구 (블록 미정)', type: 'LH 행복주택 신혼', sup: 'LH', size: 55,
    st: '창릉(예정)', walk: 10, lat: 37.6330, lng: 126.8900, dep: 15240, rent: 63.5, apply: '2028-06-15', contract: '2028-11-15', movein: '2030-01-01', sched: 'LH_NEW',
    next: '2030년 입주분 블록 공고 (A-4 사례: 입주 1년 7개월 전 공고)', priceSrc: '가정', assumed: { price: true, loc: true, walk: true },
    dev: '창릉 공공임대 1만 1,888세대 계획', memo: '후순위: 개통 일정 확정 후. 신규 공급은 계약이 입주보다 1년 이상 빠름(A-4 사례: 2026.11 계약 → 2028.1 입주). 통합공공임대로 나오면 시세 약 90%',
    routes: {
      gongdeok: [_W(10, '창릉(예정)'), _S('GE', '창릉(예정)', '새절', 12, 5), _S('6', '새절', '공덕', 20, 10)],
      mapo: [_W(10, '창릉(예정)'), _S('GE', '창릉(예정)', '새절', 12, 5), _S('6', '새절', '공덕', 20, 10), _S('5', '공덕', '마포', 2, 1)],
      sindorim: [_W(10, '창릉(예정)'), _S('GE', '창릉(예정)', '새절', 12, 5), _S('6', '새절', '합정', 12, 6), _S('2', '합정', '신도림', 9, 4)],
    } },
  { id: 'cr_tonghap', kw: [['창릉', '통합공공']], pan: '후순위', area: '고양 덕양', name: '창릉 신규 통합공공임대 블록', sub: '창릉지구 (블록 미정)', type: 'LH 통합공공임대', sup: 'LH', kind: '공공임대', size: 55,
    st: '창릉(예정)', walk: 10, lat: 37.6350, lng: 126.8930, dep: 20000, rent: 70, apply: '2028-06-15', contract: '2028-11-15', movein: '2030-01-01', sched: 'LH_NEW',
    next: '2030년 입주분 블록 공고 (A-4 사례: 입주 1년 7개월 전 공고)', priceSrc: '가정', assumed: { price: true, loc: true, walk: true },
    dev: '개통 후 입주 시 교통 개선', memo: '후순위: 시세 약 90% 구간이라 혜택 작음',
    routes: {
      gongdeok: [_W(10, '창릉(예정)'), _S('GE', '창릉(예정)', '새절', 12, 5), _S('6', '새절', '공덕', 20, 10)],
      mapo: [_W(10, '창릉(예정)'), _S('GE', '창릉(예정)', '새절', 12, 5), _S('6', '새절', '공덕', 20, 10), _S('5', '공덕', '마포', 2, 1)],
      sindorim: [_W(10, '창릉(예정)'), _S('GE', '창릉(예정)', '새절', 12, 5), _S('6', '새절', '합정', 12, 6), _S('2', '합정', '신도림', 9, 4)],
    } },
  // 참고·제외
  { id: 'cr_s2', pan: '참고', area: '고양 덕양', name: '창릉 S-2 지분적립형 (분양)', sub: 'S-2BL 1,057세대 중 284세대', type: '공공분양', kind: '공공임대', size: 59,
    st: '원흥', walk: 15, walkMode: '버스', lat: 37.6370, lng: 126.8920, dep: null, rent: null, apply: '2026-12-20', contract: '2027-03-01', movein: '2029-01-01',
    next: '2026년 12월 공고', priceSrc: '해당 없음', assumed: { loc: true }, dev: '분양 경쟁률 높음', memo: '임대가 아님. 내 집 마련 목적 아니면 패스',
    routes: null },
  { id: 'haengsin12', pan: '✕', area: '고양 덕양', name: '고양행신12 (행복주택 예비자)', sub: '행신동', type: 'LH 행복주택 예비자', sup: 'LH', size: 36,
    st: '행신', walk: 27, lat: 37.6200, lng: 126.8250, dep: 6000, rent: 25, apply: '2027-04-20', contract: '2027-11-01', movein: '2027-12-01',
    next: '고양시 행복주택 예비자 통합모집 (매년)', priceSrc: '가정', assumed: { price: true, loc: true },
    dev: '공덕 직통 노선이지만 역에서 멂', memo: '도보 약 27분 → 36㎡ 기준(8분) 미달로 제외',
    routes: {
      gongdeok: [_W(27, '행신'), _S('K', '행신', '공덕', 22, 8)],
      mapo: [_W(27, '행신'), _S('K', '행신', '공덕', 22, 8), _S('5', '공덕', '마포', 2, 1)],
      sindorim: [_W(27, '행신'), _S('K', '행신', '홍대입구', 18, 6), _S('2', '홍대입구', '신도림', 11, 5)],
    } },
];

// 평형별 위치 기준 (공덕 기준)
const CRITERIA = [
  { min: 36, walk: 8, gongdeok: 40, label: '36~43㎡' },
  { min: 44, walk: 12, gongdeok: 50, label: '44~54㎡' },
  { min: 55, walk: 16, gongdeok: 60, label: '55㎡ 이상' },
];

const SOURCES = [
  { t: 'SH 2026년 2차 행복주택 평형별 평균 (39㎡ 1억1,800만/45만, 49㎡ 1억3,800만/53만, 59㎡ 1억7,300만/66만)', u: 'https://supple.kr/news/cmtcjqqos000bja68vcqpsu6j' },
  { t: 'SH 2026년 2차 신규: 두산위브더프레스티지 40㎡ 1억960만/42.1만', u: 'https://30miju.com/sh-happy-housing-2026-second-notice/' },
  { t: '고양창릉 A-4 행복주택 공고(2026.6.16): 보증금 1억 5,240만 = 계약금 5% + 잔금, 계약 2026.11', u: 'https://jugeo.co.kr/announcements/a308668b-8550-4f10-9032-357442eddc86' },
  { t: 'SH 2026년 2차 행복주택: 계약금 20% · 잔금 80%, 2027.2 계약 → 3월부터 입주', u: 'https://jugeo.co.kr/announcements/2d90f029-d752-4a62-8798-e9a92b2c35f1' },
  { t: '신혼부부 전용 버팀목: 보증금 80% 이내, 수도권 한도 2.5억', u: 'https://housing.gg.go.kr/html/24205.do' },
  { t: 'SH 2026년 1차 행복주택 평균 임대조건 (39㎡ 1억1,400만/43만, 49㎡ 1억3,600만/52만)', u: 'https://biz.heraldcorp.com/article/10758139' },
  { t: 'SH 2026년 2차 행복주택 (59㎡ 평균 1억7,300만/66만)', u: 'https://m.news.nate.com/view/20260828n21226' },
  { t: '당산센트럴아이파크 46㎡ 1억3,520만/54만 (2026 1차)', u: 'https://www.fnnews.com/news/202606101358323636' },
  { t: '신촌숲아이파크 행복주택 임대 정보', u: 'https://gonggongapart.com/place/r001zm' },
  { t: '미리내집 제7차 (힐스테이트 동작시그니처)', u: 'https://mediahub.seoul.go.kr/archives/2017901' },
];

// kw: 공고 제목에서 이 단지를 알아볼 단어 (배열 안 배열 = 모두 포함). 단지명은 자동으로 포함
// checked: 값을 마지막으로 확인한 날. 없으면 DATA_CHECKED. 90일이 지나면 화면에 "다시 확인" 표시
const DATA_CHECKED = '2026-12-02';
for (const c of COMPLEXES) { if (!c.sched) c.sched = 'ANY'; if (!c.checked) c.checked = DATA_CHECKED; }

// 실제 평면도가 확인된 단지: 주택형·전용·공급면적·방 구성을 확인값으로 바꾼다 (추정 해제)
for (const c of COMPLEXES) {
  const p = PLANS[c.id]; if (!p) continue;
  c.planImg = `assets/plans/${c.id}.jpg`;
  c.planType = p.type;
  c.plans = [{ label: `${p.src.label} · ${p.src.page}쪽`, url: p.src.url }];
  c.size = Math.floor(p.ex); c.exArea = p.ex; c.supply = Math.round((p.ex + p.co) * 100) / 100;
  c.rooms = p.rooms;
  if (c.assumed) delete c.assumed.size;
}
// 모집공고에 적힌 실제 주소 (좌표는 건물 번호까지 찾은 것만 바꿈)
for (const c of COMPLEXES) {
  const l = LOCS[c.id]; if (!l) continue;
  c.addr = l.addr;
  c.sub = l.addr.replace(/^서울 /, '');
  if (l.lat) { c.lat = l.lat; c.lng = l.lng; if (c.assumed) delete c.assumed.loc; }
}
// 실제 임대조건이 확인된 단지 (SH 모집공고 표)
for (const c of COMPLEXES) {
  const q = PRICES[c.id]; if (!q) continue;
  c.dep = q.dep; c.rent = q.rent; c.depAsm = false;
  c.priceSrc = `SH ${q.round.replace('-', '년 ')}차 공고 · ${q.type}형 ${q.tier}`;
  if (ROUND_URL[q.round]) c.priceUrl = shNoticeUrl(ROUND_URL[q.round]);
  // 평면도는 없지만 공고 표에 전용·주거공용 면적이 있는 경우
  if (q.ex && !PLANS[c.id]) { c.size = Math.floor(q.ex); c.exArea = q.ex; c.supply = Math.round((q.ex + q.co) * 100) / 100; c.planType = q.type; }
  if (c.assumed) { delete c.assumed.price; if (q.ex) delete c.assumed.size; }
}

// 신도림 경로의 마지막 구간을 바꿔 문래·영등포 경로를 만든다.
// 2호선: 홍대입구-합정-당산-영등포구청-문래-신도림-대림 / 1호선: 용산…신길-영등포-신도림-구로-구일-개봉
for (const c of COMPLEXES) {
  const r = c.routes?.sindorim; if (!r) continue;
  const head = r.slice(0, -1), L = r[r.length - 1];
  if (L[0] !== 'S' || L[3] !== '신도림') continue;
  const [, line, a, , m, n] = L;
  if (line === '2') c.routes.mullae = a === '대림' ? [...head, _S('2', a, '문래', m + 2, n + 1)] : [...head, _S('2', a, '문래', Math.max(2, m - 2), n - 1)];
  if (line === '1') c.routes.yeongdeungpo = ['개봉', '구일', '구로'].includes(a) ? [...head, _S('1', a, '영등포', m + 2, n + 1)] : [...head, _S('1', a, '영등포', Math.max(2, m - 2), n - 1)];
}
export { LINES, BUS, STATIONS, DESTS, COMPLEXES, CRITERIA, SOURCES, SCHED };
