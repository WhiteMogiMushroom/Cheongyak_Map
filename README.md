# 청약맵

서울 마포·용산권 행복주택과 공공임대 후보를 비교하는 모바일 웹앱이에요. 휴대폰 홈 화면에 추가하면 앱처럼 쓸 수 있어요.

- 주소: https://whitemogimushroom.github.io/Cheongyak_Map/
- React 19 + Tailwind CSS v4 (빌드: `npm install` 후 `npm run build` → `assets/`)
- 탭: 홈(D-day·TOP 3) · 지도(판정별 핀, 공덕·마포·신도림 경로) · 목록(필터·정렬·3곳 비교) · 일정(달력·단지별 일정 막대·.ics 내보내기) · 자금(모아둔 돈·저축 상한 → 가능/패스)

## 보는 법
- 노란색 칸은 가정값이나 평균값이에요. 공고 원문으로 확인한 값이 아니에요.
- 위치 기준(공덕까지): 36㎡는 역 도보 8분·40분, 44㎡는 12분·50분, 55㎡는 16분·60분이에요.
- 지도 경로 색: 도보는 회색 점선, 버스는 파선(간선 파랑·지선 초록·광역 빨강), 지하철은 노선색 실선이에요.
- 일정, 시간, 좌표는 모두 추정이에요. 실제 공고와 길찾기 버튼으로 확인하세요.

## 자동 갱신 (무료 API + GitHub Actions)
`.github/workflows/update-data.yml`이 매일 아침(08:17 KST) 돌아요. 결과는 `data/*.json`으로 커밋되고, 앱이 열릴 때 읽어요(다시 빌드할 필요 없음).

| 무엇 | 출처 | 필요한 Secret |
|---|---|---|
| 새 공고 (`data/notices.json`) | LH 분양임대공고문 조회 API + SH 공고 게시판 첫 페이지 | `LH_API_KEY` (없으면 SH만) |
| 공고 속 실제 조건(보증금·월세·면적·접수일) → 단지 값 자동 반영 | LH 공고별 공급정보 · 상세정보 API | `LH_API_KEY` (같은 키) |
| 새 후보 단지 (`data/candidates.json`) | 위 공고 + OpenStreetMap 좌표 | 없음 |
| 구독 캘린더 (`data/calendar.ics`) | 관련 공고의 접수·발표·계약일, 마감 3일 전 알림 | 없음 |
| 주변 전월세 시세 (`data/market.json`, 월요일) | 국토부 아파트 전월세 실거래가 API | `MOLIT_API_KEY` |
| 디스코드 알림: 새 공고 · 마감 3일 전 · 경쟁률 게시 | 디스코드 웹후크 | `DISCORD_WEBHOOK_URL` |

설정 순서
1. [공공데이터포털](https://www.data.go.kr)에서 아래를 활용 신청하고, 마이페이지의 **일반 인증키(Decoding)**를 복사해요. 모두 같은 키를 써요.
   - 한국토지주택공사_분양임대공고문 조회 서비스 (15058530)
   - 한국토지주택공사_분양임대공고별 공급정보 조회 서비스 (15056765)
   - 한국토지주택공사_분양임대공고별 상세정보 조회 서비스 (15057999)
   - 국토교통부_아파트 전월세 실거래가 자료
2. 저장소 Settings → Secrets and variables → Actions → New repository secret에 위 이름으로 넣어요.
3. 디스코드 알림: 알림 받을 채널의 ⚙️ 채널 편집 → 연동 → 웹후크 → 새 웹후크 → **웹후크 URL 복사** → Secret `DISCORD_WEBHOOK_URL`에 붙여 넣어요. URL은 저장소에 절대 커밋하지 마세요(아는 사람은 누구나 그 채널에 글을 쓸 수 있어요). 새는 경우 디스코드에서 웹후크를 지우고 새로 만들면 돼요.
4. Actions 탭 → update-data → Run workflow로 바로 한 번 돌려 봐요. 처음 읽는 출처는 알림 없이 기록만 하고, 다음 회차부터 새 관련 공고만 알려요. 공급·상세정보 API가 아직 승인 전이면 로그에 오류 코드만 남기고 나머지는 그대로 돌아요.

구독 캘린더: 일정 탭 위의 "캘린더 구독"을 누르거나, 휴대폰 캘린더 앱에 `webcal://whitemogimushroom.github.io/Cheongyak_Map/data/calendar.ics`를 추가해요. 매일 갱신된 일정이 자동으로 들어와요.

로컬 확인: `FIXTURE_DIR=test/fixtures node scripts/fetch-notices.mjs --dry` (가짜 응답으로 동작 확인)

## 검사
- `npm run validate`: 일정 순서(공고 ≤ 접수 ≤ 계약 ≤ 입주), 좌표 범위, 역·노선 이름, 가격 단위 검사
- `npm test`: 자격·배점·돈 계산, 공고·시세 파싱, 공유 링크 테스트
- 푸시할 때마다 `.github/workflows/ci.yml`이 둘 다 돌려요.
- `npm run geocode` (옵션 `--write`): 위치를 가정·근사한 단지 좌표를 다시 찾아요. `VWORLD_KEY`가 있으면 브이월드, 없으면 OpenStreetMap.

## 데이터 수정
`src/data.js`의 `COMPLEXES`에서 단지별 값을 바꾸면 돼요. 공고 실제값을 넣었으면 그 단지의 `assumed`에서 `price` 같은 항목을 지우면 노란색 표시가 사라져요. 값을 확인했으면 그 단지에 `checked: 'YYYY-MM-DD'`를 넣어요. 90일이 지나면 상세 화면에 "다시 확인"이 떠요. `kw`는 공고 제목에서 그 단지를 알아볼 단어예요. 공고문의 공급면적을 알면 `supply: 52.3`처럼 넣어요. 없으면 전용률 75%로 추정해 노란색으로 보여 주고, LH 공급정보 API에 공급면적이 있으면 자동으로 채워요. 방 개수를 확인했으면 `rooms: { beds: 2, baths: 1 }`, 공고문 평면도 주소는 `planUrl`에 넣어요. 없으면 면적으로 추정한 예시 배치도를 노란색으로 보여 줘요. 수정 후 `npm run validate && npm run build`.

## 개인 정보
저장소와 사이트에는 개인 정보가 없어요. 모아둔 돈, 메모, ★ 표시는 각 기기의 브라우저에만 저장돼요.
자금 탭의 "백업 · 배우자와 공유"로 파일 백업·복원을 하거나, 내용을 주소의 `#` 뒤에 담은 공유 링크를 만들 수 있어요(`#` 뒤는 서버로 가지 않아요. ODsay 키는 빠져요).

지도: © OpenStreetMap contributors, Leaflet
