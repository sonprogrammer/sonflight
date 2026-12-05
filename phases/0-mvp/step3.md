# Step 3: serpapi-providers

## 읽어야 할 파일

먼저 아래 파일들을 읽고 프로젝트의 아키텍처와 설계 의도를 파악하라:

- `/CLAUDE.md`
- `/docs/ARCHITECTURE.md`
- `/docs/ADR.md` (ADR-002, ADR-007)
- `/docs/API_RESEARCH.md`
- `/src/types/trip.ts` (Step 1), `/src/types/offers.ts` (Step 2)

## 작업

데이터 소스 인터페이스와 SerpApi 구현을 만든다. TDD로 진행한다. 실제 네트워크 호출은 하지 않는다.

### 1. `src/services/providers/types.ts` — 인터페이스

```ts
export interface FlightSearchParams {
  originCodes: string[];       // ["ICN"]
  destinationCodes: string[];  // ["NRT", "HND"]
  departDate: string;          // YYYY-MM-DD
  returnDate: string;
  adults: number;
  directOnly?: boolean;
}

export interface HotelSearchParams {
  query: string;               // "도쿄 신주쿠 호텔" 처럼 목적지 + hotelArea
  checkIn: string;
  checkOut: string;
  adults: number;
}

export interface FlightProvider {
  searchFlights(p: FlightSearchParams): Promise<FlightOffer[]>;
}

export interface HotelProvider {
  searchHotels(p: HotelSearchParams): Promise<HotelOffer[]>;
  getHotelPrices(propertyToken: string, p: HotelSearchParams): Promise<HotelPriceSource[]>;
}

export class ProviderError extends Error {}  // 외부 API 실패를 감싸는 에러
```

### 2. `src/services/providers/serpapi/` — SerpApi 구현

```ts
export function createSerpApiProviders(opts: {
  apiKey: string;
  fetchFn?: typeof fetch;   // 테스트에서 주입
}): { flights: FlightProvider; hotels: HotelProvider };
```
- 엔드포인트: `https://serpapi.com/search.json`
- 공통 파라미터: `api_key`, `currency=KRW`, `hl=ko`, `gl=kr`.
- **항공** (`engine=google_flights`): `departure_id`/`arrival_id`는 공항 코드를 쉼표로 연결, `outbound_date`, `return_date`, `type=1`(왕복), `adults`, `directOnly`면 `stops=1`(SerpApi 기준 "직항만" 값 — 문서로 확인).
  - 응답의 `best_flights` + `other_flights`를 합쳐 `FlightOffer[]`로 변환. 가격 오름차순, 최대 20개.
  - `outbound`: 첫 항공편 구간의 출발과 마지막 구간의 도착, 총 소요시간, 경유 수 = 구간 수 − 1.
  - `bookingUrl`: 응답 `search_metadata.google_flights_url` (추가 호출을 하지 않기 위해).
  - `id`: 항공사+출발시각+가격 등으로 만든 안정적인 문자열.
- **숙소** (`engine=google_hotels`): `q`, `check_in_date`, `check_out_date`, `adults`.
  - 응답 `properties`를 `HotelOffer[]`로 변환. 가격(`rate_per_night`, `total_rate`의 숫자 값)이 없는 숙소는 제외. 최대 20개.
  - `rating` = `overall_rating`, `reviewCount` = `reviews`, `hotelClass` = `extracted_hotel_class`, `propertyToken` = `property_token`, `thumbnailUrl` = 첫 이미지, `url` = `link`(없으면 `search_metadata.google_hotels_url`).
- **숙소 가격 상세**: 같은 엔진에 `property_token`을 넣어 호출. 응답의 예약 사이트별 가격 목록(`featured_prices`, `prices` 등)을 `HotelPriceSource[]`로 변환.
- HTTP 오류, JSON 파싱 실패, 응답의 `error` 필드는 모두 `ProviderError`로 던진다.
- 정확한 필드명은 SerpApi 공식 문서(https://serpapi.com/google-flights-api, https://serpapi.com/google-hotels-api, https://serpapi.com/google-hotels-property-details-api)를 읽고 확인하라. 위 필드명과 다르면 문서를 따르고, summary에 기록하라.
- SerpApi 응답 형식은 이 폴더 밖으로 나가면 안 된다(CLAUDE.md CRITICAL).

### 3. Fixture
- `tests/fixtures/serpapi/google-flights.json`, `google-hotels.json`, `google-hotels-property.json`: SerpApi 문서의 응답 예시 형식을 따라 도쿄 2인 왕복/숙박 상황으로 만든 샘플. 항공 5개 이상(직항·경유 섞어서), 숙소 5개 이상(가격 없는 숙소 1개 포함).
- `tests/fixtures/serpapi/README.md`: "SerpApi 문서 예시 기반으로 작성한 샘플. 실제 API 키가 생기면 실제 응답으로 교체할 것." 한 줄과 교체 방법.

### 4. 테스트
- 주입한 `fetchFn`이 받은 URL의 쿼리 파라미터 검증(api_key, engine, 코드 쉼표 연결, KRW 등).
- fixture → 도메인 타입 변환 결과 검증(가격 정렬, 경유 수 계산, 가격 없는 숙소 제외, bookingUrl).
- 오류 응답 → `ProviderError`.

## Acceptance Criteria

```bash
npm run lint
npm run build
npm run test
```

## 검증 절차

1. 위 AC 커맨드를 실행한다.
2. 아키텍처 체크리스트를 확인한다:
   - `src/services/providers/serpapi/` 밖에서 SerpApi 필드명(`best_flights`, `properties` 등)이 쓰이지 않는가? (`grep -r "best_flights" src --include=*.ts | grep -v serpapi` 결과 없음)
   - 테스트가 실제 네트워크를 호출하지 않는가?
3. 결과에 따라 `phases/0-mvp/index.json`의 해당 step을 업데이트한다:
   - 성공 → `"status": "completed"`, `"summary": "산출물 한 줄 요약 (export 이름, 문서와 달랐던 필드명 포함)"`
   - 수정 3회 시도 후에도 실패 → `"status": "error"`, `"error_message": "구체적 에러 내용"`
   - 사용자 개입 필요 → `"status": "blocked"`, `"blocked_reason": "구체적 사유"` 후 즉시 중단

## 금지사항

- 실제 SerpApi를 호출하지 마라(키도 없다). 이유: 무료 한도 소모, 테스트 비결정성.
- `serpapi` npm 패키지 등 SDK를 설치하지 마라. 이유: `fetch` 한 번이면 충분하고 주입·테스트가 쉽다.
- 항공 왕복의 귀국편 조회(departure_token 추가 호출)나 항공 booking_token 조회를 구현하지 마라. 이유: 검색당 호출 수가 늘어난다. MVP는 구글 항공 페이지 링크로 대신한다.
- 캐시를 여기서 구현하지 마라. 이유: Step 5(DB)·Step 7(조립)의 범위다.
- 기존 테스트를 깨뜨리지 마라
