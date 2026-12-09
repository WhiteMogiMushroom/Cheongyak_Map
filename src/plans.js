// 실제 평면도·임대조건·주소 (SH 전자팸플릿·행복주택 모집공고에서 확인, 2026-12-08). 추정값 아님.
// PLANS: img = 평면도에서 해당 주택형만 잘라낸 그림, src = 원본 팸플릿 PDF, ex/co = 주거전용/주거공용 ㎡ (공급 = 전용 + 주거공용)
// PRICES: 모집공고 표에서 전용면적이 같은 행. dep/rent 만원, round = 공고 회차
// LOCS: 모집공고 단지 주소, lat/lng = 그 주소를 OpenStreetMap 에서 찾은 좌표 (건물 번호까지 맞은 것만)
export const PRICES = {
  hongje: {"round": "2025-3", "type": "39", "tier": "신혼부부", "dep": 11977, "rent": 41.8, "ex": 39.38, "co": 19.53},
  yeonhui: {"round": "2024-2", "type": "59", "tier": "신혼부부", "dep": 14080, "rent": 56.2, "ex": 59.98, "co": 23.88},
  eungam: {"round": "2026-1", "type": "59", "tier": "신혼부부", "dep": 13440, "rent": 53.6, "ex": 59.94, "co": 23.45},
  changjeon: {"round": "2025-3", "type": "59", "tier": "신혼부부", "dep": 13600, "rent": 52.1},
  yongsancp: {"round": "2026-1", "type": "40", "tier": "신혼부부", "dep": 19760, "rent": 84.0},
  dusanweave: {"round": "2026-2", "type": "40", "tier": "신혼부부", "dep": 10960, "rent": 42.1},
  yeomchang: {"round": "2026-2", "type": "51", "tier": "신혼부부", "dep": 14160, "rent": 51.8},
  seouluniv2: {"round": "2026-2", "type": "39", "tier": "신혼부부", "dep": 15480, "rent": 57.4},
  acroriver: {"round": "2026-2", "type": "39", "tier": "신혼부부", "dep": 19160, "rent": 71.8},
  gongdeoksk: {"round": "2026-2", "type": "40", "tier": "신혼부부", "dep": 12560, "rent": 49.3},
  sinchongrand: {"round": "2026-2", "type": "45", "tier": "신혼부부", "dep": 22008, "rent": 83.2},
  dmcecoxi: {"round": "2026-2", "type": "39", "tier": "신혼부부", "dep": 14364, "rent": 51.2},
  boramaesk: {"round": "2026-2", "type": "39", "tier": "신혼부부", "dep": 15960, "rent": 59.3},
  yongsandesian: {"round": "2026-2", "type": "45", "tier": "신혼부부", "dep": 17114, "rent": 64.2},
  verahills: {"round": "2026-2", "type": "43", "tier": "신혼부부", "dep": 16840, "rent": 67.4},
  dmclotte: {"round": "2026-2", "type": "49", "tier": "신혼부부", "dep": 17600, "rent": 62.6},
  hsnokbeon: {"round": "2026-2", "type": "41", "tier": "신혼부부", "dep": 13743, "rent": 48.0},
  dmccxi: {"round": "2026-2", "type": "39", "tier": "신혼부부", "dep": 9974, "rent": 36.5},
  sinchonsup: {"round": "2026-1", "type": "59", "tier": "신혼부부", "dep": 18160, "rent": 71.3},
  wangsimni: {"round": "2026-1", "type": "44", "tier": "신혼부부", "dep": 18680, "rent": 75.7},
  singil: {"round": "2026-1", "type": "49", "tier": "신혼부부", "dep": 20480, "rent": 76.9},
  baekryeon: {"round": "2026-1", "type": "43", "tier": "신혼부부", "dep": 13280, "rent": 52.8},
  nokbeon: {"round": "2026-1", "type": "39", "tier": "신혼부부", "dep": 15246, "rent": 55.5},
  gyeonghui: {"round": "2026-1", "type": "39", "tier": "신혼부부", "dep": 15456, "rent": 60.6},
  dangsan: {"round": "2026-1", "type": "46", "tier": "신혼부부", "dep": 13520, "rent": 54.0},
  crosscity: {"round": "2026-2", "type": "36", "tier": "청년(소득 있음)", "dep": 13464, "rent": 52.7},
  mapoxi3: {"round": "2026-2", "type": "34", "tier": "청년(소득 있음)", "dep": 14202, "rent": 49.6},
  hyochang: {"round": "2026-1", "type": "38", "tier": "청년(소득 있음)", "dep": 16471, "rent": 61.6},
  mokdongcentral: {"round": "2026-1", "type": "34", "tier": "청년(소득 있음)", "dep": 9851, "rent": 32.0},
  mapogrand: {"round": "2024-2", "type": "39", "tier": "신혼부부", "dep": 17560, "rent": 67.0},
};

export const LOCS = {
  hongje: {"addr": "서울 서대문구 홍제동 474", "lat": 37.58985, "lng": 126.94791},
  yeonhui: {"addr": "서울 서대문구 연희동 747", "lat": 37.57572, "lng": 126.9286},
  hyochang: {"addr": "서울 용산구 백범로 313", "lat": 37.5393, "lng": 126.96295},
  mapoxi3: {"addr": "서울 마포구 숭문길 98", "lat": 37.55083, "lng": 126.94834},
  sinchonsup: {"addr": "서울 마포구 광성로 17", "lat": 37.55085, "lng": 126.93452},
  dangsan: {"addr": "서울 영등포구 영신로 247", "lat": 37.52917, "lng": 126.90372},
  mapogrand: {"addr": "서울 마포구 대흥로 175", "lat": 37.55468, "lng": 126.9457},
  sinchongrand: {"addr": "서울 마포구 대흥로 175", "lat": 37.55468, "lng": 126.9457},
  crosscity: {"addr": "서울 마포구 백범로31길 19", "lat": 37.54563, "lng": 126.94946},
  dmccxi: {"addr": "서울 은평구 수색로 200", "lat": 37.58057, "lng": 126.90291},
  dmcecoxi: {"addr": "서울 서대문구 거북골로 84", "lat": 37.57644, "lng": 126.91924},
  yeomchang: {"addr": "서울 강서구 공항대로 583", "lat": 37.5491, "lng": 126.87047},
  nokbeon: {"addr": "서울 은평구 은평로 220", "lat": 37.59994, "lng": 126.93199},
  verahills: {"addr": "서울 은평구 통일로 630", "lat": 37.60431, "lng": 126.9358},
  singil: {"addr": "서울 영등포구 가마산로 426", "lat": 37.50419, "lng": 126.90458},
  gyeonghui: {"addr": "서울 종로구 송월길 130"},
  yongsandesian: {"addr": "서울 용산구 효창원로 227"},
  acroriver: {"addr": "서울 동작구 현충로 52", "lat": 37.50969, "lng": 126.96207},
  boramaesk: {"addr": "서울 영등포구 여의대방로35가길 19", "lat": 37.50221, "lng": 126.91665},
  hsnokbeon: {"addr": "서울 은평구 은평로 240", "lat": 37.59939, "lng": 126.93454},
  gongdeoksk: {"addr": "서울 마포구 백범로31길 8", "lat": 37.54513, "lng": 126.94957},
  mokdongcentral: {"addr": "서울 양천구 남부순환로83길 18", "lat": 37.51479, "lng": 126.84192},
  dmclotte: {"addr": "서울 은평구 수색로 300", "lat": 37.58391, "lng": 126.89295},
  seouluniv2: {"addr": "서울 관악구 참숯1길 19", "lat": 37.47785, "lng": 126.94173},
  wangsimni: {"addr": "서울 성동구 난계로 100", "lat": 37.55378, "lng": 127.02504},
  dmccipark: {"addr": "서울 서대문구 증가로 150", "lat": 37.5791, "lng": 126.92058},
  yongsancp: {"addr": "서울 용산구 서빙고로 17", "lat": 37.5269, "lng": 126.96657},
  baekryeon: {"addr": "서울 은평구 응암로30길 15", "lat": 37.59612, "lng": 126.92202},
  singilcentral: {"addr": "서울 영등포구 신길로29길 17", "lat": 37.50355, "lng": 126.9069},
  dusanweave: {"addr": "서울 구로구 개봉동 199-4"},
};

export const PLANS = {
  samsong10: {"type": "36A", "ex": 36.95, "co": 18.34, "rooms": {"beds": 1, "baths": 1, "layout": "주방·거실, 침실 1, 욕실 1"}, "src": {"label": "LH 팸플릿 · 고양삼송10 행복주택 (2026.4 고양시 행복주택 예비자 공고 첨부)", "url": "https://apply.lh.or.kr/lhapply/apply/wt/wrtanc/selectWrtancInfo.do?panId=2015122300019669&ccrCnntSysDsCd=03&uppAisTpCd=06&aisTpCd=10&mi=1026", "page": 11}},
  samsong11: {"type": "36A", "ex": 36.7, "co": 20.93, "rooms": {"beds": 1, "baths": 1, "layout": "주방·식당, 침실 1 + 거실 겸 침실, 욕실 1"}, "src": {"label": "LH 팸플릿 · 고양삼송11 행복주택 (2026.4 고양시 행복주택 예비자 공고 첨부)", "url": "https://apply.lh.or.kr/lhapply/apply/wt/wrtanc/selectWrtancInfo.do?panId=2015122300019669&ccrCnntSysDsCd=03&uppAisTpCd=06&aisTpCd=10&mi=1026", "page": 18}},
  jichuk3: {"type": "36A", "ex": 36.63, "co": 20.31, "rooms": {"beds": 1, "baths": 1, "layout": "주방·식당, 침실 1 + 거실 겸 침실, 욕실 1"}, "src": {"label": "LH 팸플릿 · 고양지축3 행복주택 (2026.4 고양시 행복주택 예비자 공고 첨부)", "url": "https://apply.lh.or.kr/lhapply/apply/wt/wrtanc/selectWrtancInfo.do?panId=2015122300019669&ccrCnntSysDsCd=03&uppAisTpCd=06&aisTpCd=10&mi=1026", "page": 16}},
  jichuk4: {"type": "36A", "ex": 36.76, "co": 16.64, "rooms": {"beds": 1, "baths": 1, "layout": "주방, 침실 1 + 거실 겸 침실, 욕실 1"}, "src": {"label": "LH 팸플릿 · 고양지축4 행복주택 (2026.4 고양시 행복주택 예비자 공고 첨부)", "url": "https://apply.lh.or.kr/lhapply/apply/wt/wrtanc/selectWrtancInfo.do?panId=2015122300019669&ccrCnntSysDsCd=03&uppAisTpCd=06&aisTpCd=10&mi=1026", "page": 9}},
  haengsin12: {"type": "36A", "ex": 36.25, "co": 21.25, "rooms": {"beds": 1, "baths": 1, "layout": "주방·식당, 침실 1 + 거실 겸 침실, 욕실 1"}, "src": {"label": "LH 팸플릿 · 고양행신12 행복주택 (2026.4 고양시 행복주택 예비자 공고 첨부)", "url": "https://apply.lh.or.kr/lhapply/apply/wt/wrtanc/selectWrtancInfo.do?panId=2015122300019669&ccrCnntSysDsCd=03&uppAisTpCd=06&aisTpCd=10&mi=1026", "page": 18}},
  hyangdong4: {"type": "36", "ex": 36.11, "co": 20.65, "rooms": {"beds": 1, "baths": 1, "layout": "주방·식당, 침실 1 + 거실 겸 침실, 욕실 1"}, "src": {"label": "LH 팸플릿 · 고양향동4 행복주택 (2026.4 고양시 행복주택 예비자 공고 첨부)", "url": "https://apply.lh.or.kr/lhapply/apply/wt/wrtanc/selectWrtancInfo.do?panId=2015122300019669&ccrCnntSysDsCd=03&uppAisTpCd=06&aisTpCd=10&mi=1026", "page": 20}},
  hongje: {"type": "39", "ex": 39.38, "co": 19.53, "rooms": {"beds": 2, "baths": 1, "layout": "거실·주방, 방 2, 욕실 1, 발코니 3"}, "src": {"label": "SH 전자팸플릿 · 2021 행복주택 서울리츠2호 홍제역 해링턴플레이스(홍제3) (2021-04-28)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20210428095300341.pdf", "page": 10}},
  yeonhui: {"type": "59", "ex": 59.98, "co": 23.88, "rooms": {"beds": 3, "baths": 2, "layout": "거실·주방/식당, 방 3, 욕실 2, 발코니 2"}, "src": {"label": "SH 전자팸플릿 · 2019 행복주택 연희파크 푸르지오(연희1) (2019-03-28)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20190328013308248.pdf", "page": 17}},
  eungam: {"type": "59A", "ex": 59.94, "co": 23.45, "rooms": {"beds": 3, "baths": 2, "layout": "거실·주방/식당, 방 3, 욕실 2, 발코니 2"}, "src": {"label": "SH 전자팸플릿 · 2018년 2차 행복주택 신사19(효성해링턴플레이스) (2018-08-30)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20180830085835293.pdf", "page": 7}},
  hyochang: {"type": "38", "ex": 38.17, "co": 18.15, "rooms": {"beds": 1, "baths": 1}, "src": {"label": "SH 전자팸플릿 · 서울리츠 행복주택 용산롯데캐슬센터포레(효창5) (2022-12-23)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20221223123026087.pdf", "page": 3}},
  changjeon: {"type": "59A", "ex": 59.98, "co": 20.73, "rooms": {"beds": 3, "baths": 2, "layout": "거실·주방, 방 3 (안방·드레스룸), 욕실 2"}, "src": {"label": "SH 전자팸플릿 · 2019년 1차 행복주택 서울시 재건축 매입형 전자팸플릿(롯데캐슬골든힐스, 연희파크푸르지오, DMC센트럴아이 (2019-03-28)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20190328013308248.pdf", "page": 20}},
  sinchonsup: {"type": "59A", "ex": 59.75, "co": 25.88, "rooms": {"beds": 3, "baths": 2}, "src": {"label": "SH 전자팸플릿 · 2019년 1차 행복주택 서울시 재건축 매입형 전자팸플릿(롯데캐슬골든힐스, 연희파크푸르지오, DMC센트럴아이 (2019-03-28)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20190328013308248.pdf", "page": 23}},
  mapoxi3: {"type": "34", "ex": 34.79, "co": 17.83, "rooms": {"beds": 1, "baths": 1}, "src": {"label": "SH 전자팸플릿 · 서울리츠 행복주택 마포자이더센트리지(염리2) (2022-12-23)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20221223114230225.pdf", "page": 3}},
  dangsan: {"type": "46", "ex": 46.96, "co": 18.46, "rooms": {"beds": 2, "baths": 1}, "src": {"label": "SH 전자팸플릿 · 2019년 2차 행복주택 신규 공급 단지(사가정센트럴아이파크, 이편한세상보라매2차, 고덕센트럴아이파크, 롯데 (2019-09-26)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20190926083348205.pdf", "page": 26}},
  crosscity: {"type": "36A", "ex": 36.67, "co": 26.51, "rooms": {"beds": 1, "baths": 1, "layout": "주방·식당, 침실 1 + 거실 겸 침실, 욕실 1"}, "src": {"label": "SH 전자팸플릿 · 2022년 2차 행복주택 신규 공급 단지(공덕동크로시티, 개포자이프레지던스, 래미안원베일리, 롯데캐슬리버파크 (2022-12-27)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20221227030743069.pdf", "page": 7}},
  yongsancp: {"type": "40D", "ex": 40.67, "co": 23.3, "rooms": {"beds": 1, "baths": 1}, "src": {"label": "SH 전자팸플릿 · 서울리츠 행복주택 용산센트럴파크해링턴스퀘어(국제4) (2020-05-22)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20200831120526785.pdf", "page": 7}},
  dmccxi: {"type": "39A", "ex": 39.48, "co": 18.26, "rooms": {"beds": 1, "baths": 1}, "src": {"label": "SH 전자팸플릿 · 서울리츠 행복주택 DMC센트럴자이(증산2) (2021-12-30)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20211230110918475.pdf", "page": 6}},
  dmcecoxi: {"type": "39A", "ex": 39.67, "co": 20.92, "rooms": {"beds": 1, "baths": 1}, "src": {"label": "SH 전자팸플릿 · 서울리츠 행복주택 DMC에코자이(가재울6) (2019-12-30)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20191230033120493.pdf", "page": 6}},
  dmccipark: {"type": "59A", "ex": 59.91, "co": 25.22, "rooms": {"beds": 3, "baths": 2}, "src": {"label": "SH 전자팸플릿 · 2019년 1차 행복주택 서울시 재건축 매입형 전자팸플릿(롯데캐슬골든힐스, 연희파크푸르지오, DMC센트럴아이 (2019-03-28)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20190328013308248.pdf", "page": 12}},
  yeomchang: {"type": "51A (복층)", "ex": 51.75, "co": 19.27, "rooms": {"beds": 2, "baths": 1, "layout": "복층: 아래층 거실·주방, 위층 방 2, 욕실 1"}, "src": {"label": "SH 전자팸플릿 · 2019년 1차 행복주택 서울시 재건축 매입형 전자팸플릿(롯데캐슬골든힐스, 연희파크푸르지오, DMC센트럴아이 (2019-03-28)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20190328013308248.pdf", "page": 26}},
  nokbeon: {"type": "39", "ex": 39.95, "co": 20.92, "rooms": {"beds": 2, "baths": 1}, "src": {"label": "SH 전자팸플릿 · 서울리츠 행복주택 녹번역이편한세상캐슬(응암2) (2020-05-22)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20200522040915393.pdf", "page": 6}},
  verahills: {"type": "43A", "ex": 43.74, "co": 24.72, "rooms": {"beds": 1, "baths": 1}, "src": {"label": "SH 전자팸플릿 · 서울리츠 행복주택 래미안베라힐즈(녹번1-2) (2023-04-28)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20230428104408611.pdf", "page": 3}},
  singil: {"type": "49", "ex": 49.68, "co": 22.17, "rooms": {"beds": 2, "baths": 1}, "src": {"label": "SH 전자팸플릿 · 서울리츠 행복주택 신길센트럴아이파크(신길14) (2022-12-23)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20221223122904681.pdf", "page": 3}},
  gyeonghui: {"type": "39A", "ex": 39.06, "co": 19.64, "rooms": {"beds": 0, "baths": 1, "layout": "주방·식당 + 거실 겸 침실 (1.5룸), 욕실 1"}, "src": {"label": "SH 전자팸플릿 · 서울리츠 행복주택 경희궁자이(돈의문1) (2017-06-29)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20170629011319810.pdf", "page": 6}},
  sinchongrand: {"type": "45", "ex": 45.98, "co": 23.37, "rooms": {"beds": 2, "baths": 1}, "src": {"label": "SH 전자팸플릿 · 서울리츠 행복주택 신촌그랑자이(대흥2) (2020-05-22)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20200522095113838.pdf", "page": 6}},
  acroriver: {"type": "39", "ex": 39.77, "co": 14.54, "rooms": {"beds": 1, "baths": 1}, "src": {"label": "SH 전자팸플릿 · 서울리츠 행복주택 아크로리버하임(흑석7) (2023-04-28)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20230428122209455.pdf", "page": 3}},
  boramaesk: {"type": "39", "ex": 39.98, "co": 21.22, "rooms": {"beds": 2, "baths": 1}, "src": {"label": "SH 전자팸플릿 · 서울리츠 행복주택 보라매SK뷰(신길5) (2020-05-22)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20200522094844843.pdf", "page": 6}},
  dusanweave: {"type": "40A-a", "ex": 40.76, "co": 18.28, "rooms": {"beds": 2, "baths": 1}, "src": {"label": "SH 전자팸플릿 · 행복주택 두산위브더프레스티지(40형) (2026-08-27)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20260827092621632_8f3799ac1d66455cb7cf4dec0b2ca00e.pdf", "page": 5}},
  hsnokbeon: {"type": "41TB", "ex": 41.5, "co": 20.82, "rooms": {"beds": 1, "baths": 1}, "src": {"label": "SH 전자팸플릿 · 서울리츠 행복주택 힐스테이트녹번역(응암1) (2021-04-28)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20210428095055853.pdf", "page": 6}},
  gongdeoksk: {"type": "40", "ex": 40.7, "co": 19.63, "rooms": {"beds": 1, "baths": 1, "layout": "주방·식당, 침실 1 + 거실 겸 침실, 욕실 1"}, "src": {"label": "SH 전자팸플릿 · 서울리츠 행복주택 공덕SK리더스뷰(마포로6) (2020-09-29)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20200929111233648.pdf", "page": 5}},
  singilcentral: {"type": "39A", "ex": 39.36, "co": 21.88, "rooms": {"beds": 1, "baths": 1}, "src": {"label": "SH 전자팸플릿 · 서울리츠 행복주택 신길센트럴자이(신길12) (2020-05-22)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20200522094958997.pdf", "page": 6}},
  mokdongcentral: {"type": "34", "ex": 34.24, "co": 24.31, "rooms": {"beds": 1, "baths": 1}, "src": {"label": "SH 전자팸플릿 · 서울리츠 행복주택 목동센트럴아이파크위브(신정1-1) (2020-05-22)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20200522094605265.pdf", "page": 6}},
  dmclotte: {"type": "49", "ex": 49.86, "co": 24.46, "rooms": {"beds": 2, "baths": 1}, "src": {"label": "SH 전자팸플릿 · 서울리츠 행복주택 DMC롯데캐슬더퍼스트(수색4) (2020-05-22)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20200522094258668.pdf", "page": 6}},
  baekryeon: {"type": "43A", "ex": 43.13, "co": 18.96, "rooms": {"beds": 2, "baths": 1}, "src": {"label": "SH 전자팸플릿 · 서울리츠 행복주택 백련산해모로(응암11) (2020-05-22)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20200522094723128.pdf", "page": 7}},
  seouluniv2: {"type": "39", "ex": 39.79, "co": 19.0, "rooms": {"beds": 2, "baths": 1}, "src": {"label": "SH 전자팸플릿 · 서울리츠 행복주택 e편한세상서울대입구2차(봉천12-1) (2020-05-22)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20200522094446700.pdf", "page": 6}},
  wangsimni: {"type": "44", "ex": 44.41, "co": 22.72, "rooms": {"beds": 2, "baths": 1}, "src": {"label": "SH 전자팸플릿 · 서울리츠 행복주택 왕십리자이(하왕1-5) (2023-04-28)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20230428104928160.pdf", "page": 7}},
  mirinae: {"type": "45A", "ex": 45.82, "co": 24.07, "rooms": {"beds": 2, "baths": 1}, "src": {"label": "SH 전자팸플릿 · 장기전세 힐스테이트 동작 시그니처 (2026-04-24)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20260424025608843_1172effe13f047e1bd7d77ae5a0fbdec.pdf", "page": 4}},
  yongsandesian: {"type": "45B", "ex": 45.64, "co": 21.73, "rooms": {"beds": 1, "baths": 1, "layout": "주방·식당, 침실 1 + 거실 겸 침실, 드레스룸, 욕실 1"}, "src": {"label": "SH 전자팸플릿 · 서울리츠 행복주택 효창파크뷰데시앙(효창6) (2021-09-17)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20210917114017923.pdf", "page": 6}},
  mapogrand: {"type": "39", "ex": 39.99, "co": 20.71, "rooms": {"beds": 1, "baths": 1, "layout": "거실·주방, 방 1 (그림엔 침실2로 표기), 욕실 1"}, "src": {"label": "SH 전자팸플릿 · 서울리츠 행복주택 신촌그랑자이(대흥2) (2020-05-22)", "url": "https://www.i-sh.co.kr/app/upload/bbs/JI1901/20200522095113838.pdf", "page": 6}},
};

// SH 행복주택 모집공고 원문 (공고 게시판 글 번호). PRICES 의 round 로 찾는다
export const ROUND_URL = {
  '2024-2': 282652, '2025-3': 298109, '2026-1': 304864, '2026-2': 309337,
};
export const shNoticeUrl = seq => `https://www.i-sh.co.kr/app/lay2/program/S48T1581C563/www/brd/m_247/view.do?multi_itm_seq=2&seq=${seq}`;

// 서비스(발코니) 면적 ㎡ — 전용면적에 안 들어가지만 실제로 쓰는 공간
//  'lh'  : LH 단지 팸플릿 '발코니면적' 표에 적힌 실제값
//  'calc': SH 팸플릿엔 발코니 면적이 안 적혀 있어서, 같은 평면도의 치수(발코니는 벽 바깥선 기준)로
//          발코니·실외기실·대피공간 직사각형을 더해 계산한 값. 실제와 10% 안팎 차이 날 수 있음 → 추정 표시
//  ext   : 확장형(일부 발코니를 이미 방으로 넓혀 전용에 붙인 집) — 남은 발코니만 셈
export const SVC_SRC = 'LH 단지 팸플릿 발코니면적 표 · SH 팸플릿 평면도 치수로 계산';
export const SVC = {
  samsong10: [9.90, 'lh'], samsong11: [7.20, 'lh'], jichuk3: [7.25, 'lh'], jichuk4: [7.34, 'lh'], haengsin12: [7.13, 'lh'], hyangdong4: [7.17, 'lh'],
  hongje: [12.4, 'calc', 1], yeonhui: [9.7, 'calc', 1], eungam: [7.1, 'calc', 1], hyochang: [7.4, 'calc'], changjeon: [8.2, 'calc'],
  sinchonsup: [7.4, 'calc', 1], mapoxi3: [7.1, 'calc'], dangsan: [10.6, 'calc', 1], crosscity: [7.4, 'calc'], yongsancp: [3.8, 'calc', 1],
  dmccxi: [7.5, 'calc'], dmcecoxi: [6.5, 'calc', 1], dmccipark: [24.0, 'calc'], yeomchang: [4.9, 'calc'], nokbeon: [8.8, 'calc'],
  verahills: [11.4, 'calc', 1], singil: [11.3, 'calc'], gyeonghui: [6.8, 'calc'], sinchongrand: [9.6, 'calc'], acroriver: [7.7, 'calc'],
  boramaesk: [10.7, 'calc'], dusanweave: [5.5, 'calc', 1], hsnokbeon: [9.4, 'calc'], gongdeoksk: [6.9, 'calc'], singilcentral: [7.2, 'calc'],
  mokdongcentral: [8.5, 'calc'], dmclotte: [10.1, 'calc'], baekryeon: [4.3, 'calc', 1], seouluniv2: [9.2, 'calc'], wangsimni: [10.5, 'calc'],
  mirinae: [9.0, 'calc', 1], yongsandesian: [10.5, 'calc'], mapogrand: [7.8, 'calc'],
};
