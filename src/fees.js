// 공동주택관리정보시스템(K-apt) 단지별 연도별 월평균 관리비 (원/㎡, 주거전용면적 기준)
// common = 공용관리비, indiv = 개별사용료(난방·급탕·전기·수도 등), ltr = 장기수선충당금 월부과액
// 임대주택은 장기수선충당금을 임대사업자(SH·LH)가 내므로 입주자 몫에서 뺀다
// 단지 전체(분양 세대 포함) 평균이라 행복주택 세대 실제 고지액과 조금 다를 수 있음
// 래미안베라힐즈(verahills)는 K-apt 값이 해마다 다른 단지의 절반 수준(약 1,500원/㎡)이라 입력 오류로 보고 넣지 않음 → 추정값 사용
export const FEE_SRC = ['공동주택관리정보시스템(K-apt) · 연도별 월평균 관리비', 'https://www.k-apt.go.kr/apiinfo/goApiSearchCompare.do'];
export const FEES = {
  hyochang: {"code":"A10025533","kname":"용산롯데캐슬센터포레","year":2025,"common":1904,"indiv":1549,"ltr":134,"hh":478},
  changjeon: {"code":"A10025633","kname":"마포 웨스트리버 태영데시앙","year":2025,"common":1493,"indiv":1462,"ltr":299,"hh":276},
  sinchonsup: {"code":"A10024974","kname":"마포 아이파크 포레","year":2025,"common":1829,"indiv":2357,"ltr":213,"hh":1015},
  mapogrand: {"code":"A10025003","kname":"마포그랑자이","year":2025,"common":1937,"indiv":1586,"ltr":106,"hh":1248},
  sinchongrand: {"code":"A10025003","kname":"마포그랑자이","year":2025,"common":1937,"indiv":1586,"ltr":106,"hh":1248},
  crosscity: {"code":"A10023118","kname":"공덕동 크로시티 행복주택","year":2025,"common":4653,"indiv":1815,"ltr":0,"hh":350},
  yongsancp: {"code":"A10024691","kname":"용산센트럴파크","year":2025,"common":2044,"indiv":2245,"ltr":294,"hh":1140},
  dmccxi: {"code":"A10023875","kname":"DMC센트럴자이","year":2025,"common":1517,"indiv":1483,"ltr":166,"hh":1256},
  dmcecoxi: {"code":"A10025130","kname":"DMC에코자이","year":2025,"common":1643,"indiv":2422,"ltr":144,"hh":1047},
  dmccipark: {"code":"A10025976","kname":"DMC센트럴아이파크","year":2025,"common":1685,"indiv":1615,"ltr":446,"hh":1061},
  nokbeon: {"code":"A10024831","kname":"녹번역e편한세상캐슬","year":2025,"common":1449,"indiv":1389,"ltr":153,"hh":2569},
  eungam: {"code":"A10025659","kname":"응암역효성해링턴플레이스","year":2025,"common":1610,"indiv":1474,"ltr":129,"hh":380},
  singil: {"code":"A10025562","kname":"신길센트럴아이파크","year":2025,"common":1636,"indiv":1368,"ltr":178,"hh":612},
  gyeonghui: {"code":"A10026946","kname":"경희궁자이1단지(임대아파트)","year":2025,"common":1500,"indiv":1205,"ltr":0,"hh":496},
  yongsandesian: {"code":"A10023858","kname":"용산데시앙포레","year":2025,"common":2084,"indiv":1611,"ltr":167,"hh":384},
  acroriver: {"code":"A10025770","kname":"아크로 리버하임","year":2025,"common":2011,"indiv":1556,"ltr":209,"hh":1073},
  boramaesk: {"code":"A10025070","kname":"보라매 sk뷰","year":2025,"common":1571,"indiv":1522,"ltr":165,"hh":1546},
  hsnokbeon: {"code":"A10024313","kname":"힐스테이트녹번역","year":2025,"common":1573,"indiv":1525,"ltr":145,"hh":879},
  gongdeoksk: {"code":"A10024408","kname":"공덕SK리더스뷰 1단지","year":2025,"common":1462,"indiv":1592,"ltr":297,"hh":null},
  singilcentral: {"code":"A10025024","kname":"신길센트럴자이","year":2025,"common":1629,"indiv":1591,"ltr":274,"hh":980},
  mokdongcentral: {"code":"A10024872","kname":"목동 센트럴 아이파크위브","year":2025,"common":1411,"indiv":1349,"ltr":128,"hh":null},
  dmclotte: {"code":"A10024828","kname":"DMC롯데캐슬더퍼스트","year":2025,"common":1586,"indiv":1465,"ltr":106,"hh":1192},
  baekryeon: {"code":"A10024947","kname":"백련산 해모로","year":2025,"common":1707,"indiv":1544,"ltr":101,"hh":760},
  seouluniv2: {"code":"A10024894","kname":"이편한세상서울대입구2차(5단지)","year":2025,"common":1518,"indiv":1494,"ltr":147,"hh":430},
  wangsimni: {"code":"A10026900","kname":"왕십리 자이","year":2025,"common":1854,"indiv":1584,"ltr":240,"hh":587},
  dangsan: {"code":"A10024789","kname":"당산센트럴아이파크","year":2025,"common":1395,"indiv":1625,"ltr":239,"hh":802},
  hongje: {"code":"A10023959","kname":"홍제역 해링턴플레이스","year":2025,"common":1431,"indiv":1720,"ltr":185,"hh":1116},
  yeonhui: {"code":"A10025822","kname":"연희파크푸르지오","year":2025,"common":1539,"indiv":1532,"ltr":199,"hh":396},
  samsong10: {"code":"A10023860","kname":"고양삼송LH10단지","year":2025,"common":2546,"indiv":1765,"ltr":0,"hh":777},
  samsong11: {"code":"A10027256","kname":"고양삼송 LH원흥마을11단지","year":2025,"common":2443,"indiv":2023,"ltr":0,"hh":832},
  jichuk3: {"code":"A10025328","kname":"고양지축LH3단지","year":2025,"common":2437,"indiv":1928,"ltr":0,"hh":890},
  jichuk4: {"code":"A10024263","kname":"고양지축LH4단지","year":2025,"common":2789,"indiv":1750,"ltr":0,"hh":473},
  hyangdong4: {"code":"A10024517","kname":"향동마을 4단지 주거행복지원센터","year":2025,"common":3093,"indiv":1769,"ltr":0,"hh":498},
  janghang1: {"code":"A10020472","kname":"고양장항LH1단지 행복주택","year":2025,"common":1871,"indiv":1584,"ltr":0,"hh":1242},
};
