# 항공·숙소 데이터 API 조사 (2026-12-05 기준)

> 가격·정책은 대부분 제3자 비교 글 기준이다. 가입 전 각 공식 페이지에서 재확인 필요.

## 요약
| 소스 | 종류 | 신규 개인 가입 | 다수 OTA 가격 비교 | 예약 사이트 링크 | 비용 | 판정 |
|---|---|---|---|---|---|---|
| Amadeus Self-Service | 항공·호텔 | ❌ 2026-07-17 종료 | - | - | - | 제외 |
| Kiwi Tequila | 항공 | ❌ 초대제(2024~) | - | - | - | 제외 |
| Travelpayouts Hotellook | 숙소 | ❌ 2025-10-20 종료 | - | - | - | 제외 |
| Booking.com Demand API | 숙소 | ❌ 제휴 계약 + 승인 | 자사만 | ✅ | 커미션 | 장기 후보 |
| Agoda Affiliate (Lite) API | 숙소 | △ 제휴 승인 필요 | 자사만 | ✅ | 커미션 | 병행 신청 |
| Duffel (Flights/Stays) | 항공·숙소 | △ 테스트 즉시, 실서비스는 심사 | 항공사 직판 | ❌ 앱 내 예약 전제 | 검색 1,500회/주문 초과분 $0.005 | 방향 불일치 |
| Travelpayouts Aviasales Data API | 항공 | ✅ 제휴 가입 | 여러 판매처(캐시) | ✅ 제휴 링크 | 무료 | 보조 |
| SerpApi Google Flights / Hotels | 항공·숙소 | ✅ 즉시 | ✅ 여러 OTA·항공사 | ✅ | 월 250회 무료, 이후 약 $25/1,000회 | **MVP 1순위** |

## 소스별 메모
### 사용 불가
- **Amadeus Self-Service**: 2026-07-17 포털 폐쇄, API 키 비활성화. Enterprise만 남음.
- **Kiwi Tequila**: 2024-05부터 신규 파트너 초대제. Travelpayouts 경유는 MAU 5만 이상 필요.
- **Hotellook**: 2025-10-20 종료. Travelpayouts에는 대체 호텔 API 없음.

### Booking.com / Agoda
- 둘 다 제휴 계약·승인 후 키 발급. 가족용 소규모 프로젝트는 승인 가능성 낮음.
- 승인되더라도 "자사 가격"만 나옴 → 여러 사이트 비교는 여러 곳과 계약해야 함.

### Duffel
- 가입 1분, 테스트 토큰 즉시. 실서비스는 Duffel 심사 후.
- **앱 안에서 예약·결제하는 API**라서 "예약 사이트로 이동" 결정과 맞지 않음. 외부 예약 링크를 주지 않음.

### Travelpayouts Aviasales Data API
- 무료, 제휴 딥링크로 수수료 가능.
- 데이터가 **최근 사용자 검색 캐시(7일)** 라서 특정 날짜·노선은 결과가 비는 경우가 많음.
- 보조 소스(“대략 이 가격대” 참고)로만 적합.

### SerpApi (Google Flights + Google Hotels)
- Google Flights/Hotels 결과를 JSON으로 제공. Google Hotels는 한 호텔에 대해 여러 OTA(예약 사이트) 가격을 함께 보여줌 → **"여러 여행사 가격 비교"라는 원래 목표에 가장 가까움.**
- 실시간 가격, 예약 사이트 링크 포함, 즉시 가입.
- 비용: 월 250회 무료. 왕복 항공은 2회로 계산될 수 있음. 한 번 검색 ≈ 항공 1~2회 + 숙소 1회 + 조건 수정 시 추가.
  가족 사용(월 수십 건 검색)이면 무료~월 $25 수준 예상.
- **주의**: Google의 공식 API가 아니라 SerpApi가 Google 결과를 수집해 제공하는 서비스. "공식/제휴 API만" 원칙에서는 회색지대. 수집 책임은 SerpApi 측에 있지만, 원칙을 엄격히 지키려면 제외해야 함.
- 대체 공급자: FlightPowers, DataForSEO, Bright Data 등 (가격·품질 미검증).

## 권장안
1. **MVP: SerpApi (Google Flights + Google Hotels)** 로 시작.
   - 공급자별 어댑터 인터페이스(`FlightProvider`, `HotelProvider`) 뒤에 두어 교체 가능하게.
2. **병행**: Agoda 제휴 신청 (승인되면 숙소 소스 추가).
3. **선택**: Travelpayouts 가입 → 항공 예약 링크를 제휴 링크로 바꿔 수수료 확보(필요하면).

## 결정 (2026-12-05)
- SerpApi 사용을 "공식/제휴 API" 원칙의 예외로 허용. MVP 데이터 소스로 확정 (ADR-002).

## 출처
- https://www.phocuswire.com/amadeus-shut-down-self-service-apis-portal-developers
- https://flightpowers.com/compare/kiwi-tequila
- https://support.travelpayouts.com/hc/en-us/articles/29534131568530-FAQ-on-the-closure-of-Hotellook
- https://support.travelpayouts.com/hc/en-us/articles/203956163-Aviasales-Data-API
- https://github.com/SDZLVA/Gloconn/pull/8
- https://duffel.com/pricing
- https://duffel.com/docs/guides/getting-started-with-stays
- https://duffel.com/services-agreement
- https://developers.booking.com/demand/docs/getting-started/try-out-the-api
- https://affiliates.support.agoda.com/kb/s/article/Tools-and-Features-Overview
- https://serpapi.com/blog/scrape-travel-data/
- https://serpapi.com/blog/how-to-scrape-google-hotels-results
- https://scrappa.co/post/serpapi-alternative-2026
- https://flightpowers.com/compare/serpapi
