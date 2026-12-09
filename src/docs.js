// 제출 서류 체크리스트: SH 2026년 2차 행복주택 입주자모집공고(2026. 8. 28.) "7. 심사서류 제출안내", "10. 계약 구비서류" 그대로.
// 공고마다 조금씩 달라질 수 있어 최종 확인은 해당 공고문으로. LH·매입임대는 공고문 표가 달라 같은 틀(공통·신혼)만 참고용으로 보여준다.
export const DOCS_SRC = ['SH 2026년 2차 행복주택 입주자모집공고 · 심사서류 제출안내 (38~41쪽)', 'https://www.i-sh.co.kr/app/lay2/program/S48T1581C563/www/brd/m_247/view.do?multi_itm_seq=2&seq=309337'];

// who: all = 모두, pre = 예비신혼만, married = 혼인신고 한 신혼만, kid = 태아·출생 전 자녀를 가구원으로 넣을 때
export const DOCS = [
  { step: 'docs', title: '서류심사 (발표 후 등기로 제출)', note: '모든 서류는 공고일 이후 발급분만 인정돼요. 서명란은 한글 정자로 (사인 불가).', items: [
    { id: 'apply', t: '심사서류제출 신청서', from: 'SH 양식 (발표 공지 첨부)', who: 'all' },
    { id: 'privacy', t: '개인정보 수집·이용 및 제3자 제공 동의서', from: 'SH 양식', sub: '무주택세대구성원 전원 (예비신혼은 혼인으로 구성될 세대원 전원) 서명·인감 날인', who: 'all' },
    { id: 'finance', t: '금융정보 등 제공 동의서', from: 'SH 양식', sub: '공동인증서로 동의하면 원본 생략 가능. 스캔 제출 시 원본도 등기로', who: 'all' },
    { id: 'family', t: '가족관계증명서 (상세)', from: '행정복지센터 · 정부24', sub: '주민등록번호 13자리 모두 표시. 예비신혼은 두 사람 모두', who: 'all' },
    { id: 'resident', t: '주민등록표 등본 (상세)', from: '행정복지센터 · 정부24', sub: '세대구성 사유·일자, 전원 주민번호, 전입일 모두 표시', who: 'all' },
    { id: 'abstract', t: '주민등록표 초본 (상세)', from: '행정복지센터 · 정부24', sub: '과거 주소 변동 모두 표시. 배우자 분리세대·예비신혼은 두 사람 등본·초본', who: 'all' },
    { id: 'marriage', t: '혼인관계증명서 (상세)', from: '행정복지센터 · 정부24', who: 'married' },
    { id: 'marriage2', t: '두 사람 혼인관계증명서 (상세)', from: '행정복지센터 · 정부24', who: 'pre' },
    { id: 'idcopy', t: '두 사람 신분증 사본', from: '본인', who: 'pre' },
    { id: 'hhconfirm', t: '세대구성확인서', from: 'SH 양식', who: 'pre' },
    { id: 'joint', t: '공동신청확인서', from: 'SH 양식', who: 'pre' },
    { id: 'proxy', t: '위임장', from: 'SH 양식', who: 'pre' },
    { id: 'seal', t: '두 사람 인감증명서 또는 본인서명사실확인서', from: '행정복지센터', who: 'pre' },
    { id: 'preg', t: '임신진단서', from: '병원 (공고일 이후 발급)', sub: '태아를 가구원·2세 미만 자녀로 인정받을 때', who: 'kid' },
    { id: 'birth', t: '출생증명서', from: '병원', sub: '출생신고 전 자녀를 가구원으로 넣을 때', who: 'kid' },
  ] },
  { step: 'win', title: '계약 (당첨 후)', note: '계약금을 내도 계약기간 안에 계약하지 않으면 당첨이 취소돼요.', items: [
    { id: 'cert', t: '공동인증서 (온라인 계약)', from: '은행', sub: '계약금 입금 확인 문자 받고 약 1시간 뒤부터 온라인 계약 가능', who: 'all' },
    { id: 'deposit', t: '계약금 납부 영수증 (계좌이체 확인증)', from: '은행', who: 'all' },
    { id: 'idcard', t: '계약자 신분증 · 도장 (방문 계약 시)', from: '본인', sub: '배우자 등 대리인이면 위임장(인감 날인)·인감증명서·인감도장·대리인 신분증 추가', who: 'all' },
  ] },
];

export function docsFor(P, step) {
  const pre = P?.status !== 'married', kid = (P?.kids || 0) > 0;
  return DOCS.filter(g => !step || g.step === step).map(g => ({ ...g, items: g.items.filter(x => x.who === 'all' || (x.who === 'pre' && pre) || (x.who === 'married' && !pre) || (x.who === 'kid' && kid)) }));
}
