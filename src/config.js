// 운용자 설정: 앱을 배포하는 사람이 기본값을 여기서 바꾼다 (사용자는 앱 안 ⚙에서 자기 값으로 덮어씀).
// 빠른 필터: id는 바꾸지 말 것. v = 기본 기준값, on = 처음에 목록 위에 보일지
export const QUICK_FILTERS = [
  { id: 'monthly', v: 70, on: true, unit: '만', step: 5, label: v => `월 ${v}만 이하`, hint: '월 주거비(월세+이자+관리비) 기준' },
  { id: 'walk', v: 10, on: true, unit: '분', step: 1, label: v => `역 ${v}분 이내`, hint: '가까운 역까지 걸어서' },
  { id: 'commute', v: 45, on: true, unit: '분', step: 5, label: v => `직장 ${v}분 이내`, hint: '★ 기준 직장까지 대중교통' },
  { id: 'movein', v: '2027-12', on: true, unit: '', step: null, label: v => `입주 ${v.replace('-', '.')} 이전`, hint: '입주 예정 연월 (YYYY-MM)' },
  { id: 'live', v: null, on: true, label: () => '공고 확정만', hint: '실제 공고 값이 반영된 단지만' },
  { id: 'noest', v: null, on: false, label: () => '추정 없는 단지만', hint: '임대조건·면적·관리비·접수일·출퇴근이 모두 확인값인 단지' },
  { id: 'area', v: 40, on: false, unit: '㎡', step: 1, label: v => `전용 ${v}㎡ 이상`, hint: '전용면적' },
  { id: 'comp', v: 50, on: false, unit: ':1', step: 10, label: v => `경쟁률 ${v}:1 이하`, hint: '최근 신혼 경쟁률 (자료 있는 단지만)' },
  { id: 'park', v: 1, on: false, unit: '대', step: 0.1, label: v => `주차 세대당 ${v}대 이상`, hint: 'K-apt 주차대수 ÷ 세대수' },
];
// 금리 빠른 선택 (연 %): 신혼부부전용 버팀목 기본금리 구간(소득·보증금별) ~ 시중은행 전세대출
// 기본금리 1.9~3.3% (자녀 우대 0.3~0.7%p 별도). 기금 포털(nhuf.molit.go.kr) 원문은 이 환경에서 열 수 없어 2차 정리 자료 기준 → 신청 전 포털에서 확인
export const RATE_PRESETS = [[1.9, '신혼 버팀목 최저 구간'], [2.6, '신혼 버팀목 중간'], [3.3, '신혼 버팀목 상단'], [4.5, '시중은행']];
export const RATE_SRC = ['신혼부부전용 버팀목 기본금리 연 1.9~3.3% (2026.10.5 확인, 집토스 정리) · 신청 전 주택도시기금 포털에서 확인', 'https://report.ziptoss.com/guide/129', '2026-10-05'];
// 접수 모드: 접수일 기준 며칠 전부터 홈에 띄울지
export const APPLY_MODE_DAYS = 7;
// 청약 사이트
export const APPLY_SITES = {
  SH: ['SH 인터넷 청약', 'https://www.i-sh.co.kr/app/index.do'],
  LH: ['LH 청약플러스', 'https://apply.lh.or.kr/'],
};

// 소득 도우미: 직장가입자 건강보험료율 (근로자 본인 부담 = 절반). 해마다 바뀌면 여기만 고친다
export const NHIS = { year: 2026, rate: 0.0719, src: ['2026년 건강보험료율 7.19% (정책브리핑)', 'https://www.korea.kr/news/policyNewsView.do?newsId=148971715'] };

// 틀린 정보 알리기: 이 저장소의 GitHub 이슈로 보낸다 (공개 저장소라 개인정보는 쓰지 않게 안내)
export const REPORT_REPO = 'WhiteMogiMushroom/Cheongyak_Map';
// 글자 크기 단계 (화면 전체 배율)
export const TEXT_SCALES = [[1, '보통'], [1.1, '크게'], [1.2, '더 크게']];
