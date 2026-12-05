# Step 2: combine-format

## 읽어야 할 파일

먼저 아래 파일들을 읽고 프로젝트의 아키텍처와 설계 의도를 파악하라:

- `/CLAUDE.md`
- `/docs/PRD.md`
- `/docs/ADR.md`
- `/docs/UI_GUIDE.md` ("숫자·날짜 표기" 절)
- `/src/types/trip.ts`, `/src/lib/trip-query.ts`, `/src/lib/questions.ts` (Step 1 산출물)

## 작업

항공·숙소 결과 타입, 예산 기반 추천 조합, 표시용 포맷터를 만든다. 모두 순수 함수. TDD로 진행한다.

### 1. `src/types/offers.ts`

```ts
export interface FlightSegmentSummary {
  departAirport: string;   // "ICN"
  departTime: string;      // "2026-12-27T09:10" (현지 시각, 시간대 없음)
  arriveAirport: string;
  arriveTime: string;
  durationMinutes: number;
  stops: number;
}

export interface FlightOffer {
  id: string;
  airlines: string[];               // ["대한항공"]
  outbound: FlightSegmentSummary;   // 가는 편 요약
  totalPriceKrw: number;            // 왕복, 전체 인원 합계
  bookingUrl: string;               // 예약/구글 항공 페이지 링크
}

export interface HotelOffer {
  id: string;
  name: string;
  propertyToken?: string;           // 예약 사이트별 가격 상세 조회용
  rating?: number;                  // 5점 만점
  reviewCount?: number;
  hotelClass?: number;              // 성급
  pricePerNightKrw: number;
  totalPriceKrw: number;            // 전체 숙박 기간 합계 (객실 기준)
  thumbnailUrl?: string;
  url?: string;
}

export interface HotelPriceSource {
  source: string;                   // "Agoda", "Booking.com", 호텔 공식 사이트 등
  totalPriceKrw?: number;
  pricePerNightKrw?: number;
  url: string;
}

export type ComboLabel = "최저가" | "평점 우선" | "직항 우선";

export interface Combo {
  label: ComboLabel;
  flight: FlightOffer;
  hotel: HotelOffer;
  totalKrw: number;
  perPersonKrw: number;
  withinBudget: boolean | null;     // 예산이 없으면 null
}
```

### 2. `src/lib/budget.ts`

```ts
export const LOCAL_COST_PER_PERSON_PER_DAY_KRW = 100_000;
export function getFlightHotelLimitKrw(q: TripQuery): number | null;
```
- 예산이 없거나 scope가 없으면 `null`.
- `flight_hotel_total`: 금액 그대로.
- `per_person`: 금액 × adults.
- `trip_total`: 금액 − (현지 경비 추정 = 1인 1일 100,000원 × adults × (nights + 1)). 0 이하가 되면 0.
- adults가 없으면 1로 본다.

### 3. `src/lib/combine.ts`

```ts
export function buildCombos(flights: FlightOffer[], hotels: HotelOffer[], q: TripQuery): Combo[];
```
- 모든 항공×숙소 조합의 `totalKrw = flight.totalPriceKrw + hotel.totalPriceKrw`, `perPersonKrw = round(totalKrw / adults)`.
- 한도(`getFlightHotelLimitKrw`)가 있으면 한도 이하 조합 중에서:
  1. **최저가**: totalKrw가 가장 작은 조합
  2. **평점 우선**: hotel.rating이 가장 높은 조합(동률이면 totalKrw 작은 것). rating 없는 숙소는 제외.
  3. **직항 우선**: outbound.stops === 0 인 조합 중 totalKrw 최소
- 같은 (flight.id, hotel.id) 조합은 한 번만 넣는다(먼저 나온 label 유지). 최대 3개, 위 순서.
- 한도 이하 조합이 하나도 없으면, 전체 중 최저가 조합 1개만 `withinBudget: false`로 반환.
- 한도가 `null`이면 같은 규칙을 전체 조합에 적용하고 `withinBudget: null`.
- 항공 또는 숙소가 비어 있으면 빈 배열.

### 4. `src/lib/format.ts`

```ts
export function formatKrw(n: number): string;            // 1850000 → "1,850,000원"
export function formatManwon(n: number): string;         // 1850000 → "185만원", 1855000 → "185.5만원"
export function formatDateKo(isoDate: string): string;   // "2026-12-27" → "12월 27일(일)"
export function formatTime(localDateTime: string): string; // "2026-12-27T09:10" → "09:10"
export function formatDuration(minutes: number): string; // 145 → "2시간 25분", 60 → "1시간", 45 → "45분"
export function formatStops(stops: number): string;      // 0 → "직항", 1 → "경유 1회"
```
- 요일 계산은 시간대 영향이 없게 UTC로 하라.
- Step 1의 `questions.ts`에 임시 금액 포맷 함수가 있다면 `formatKrw`를 쓰도록 바꿔라(동작 동일).

## Acceptance Criteria

```bash
npm run lint
npm run build
npm run test
```

## 검증 절차

1. 위 AC 커맨드를 실행한다. 테스트는 최소한 다음을 포함해야 한다: 세 가지 budget scope 계산, trip_total 음수 방지, 조합 3종 선택, 중복 제거, 예산 초과 시 1개 반환, 예산 없음(null), 빈 입력, 각 포맷터 경계값.
2. 아키텍처 체크리스트를 확인한다:
   - `src/lib/`가 순수 함수인가? 외부 API 응답 형식(SerpApi 등)을 전혀 모르는가?
3. 결과에 따라 `phases/0-mvp/index.json`의 해당 step을 업데이트한다:
   - 성공 → `"status": "completed"`, `"summary": "산출물 한 줄 요약 (생성 파일·export 이름 포함)"`
   - 수정 3회 시도 후에도 실패 → `"status": "error"`, `"error_message": "구체적 에러 내용"`
   - 사용자 개입 필요 → `"status": "blocked"`, `"blocked_reason": "구체적 사유"` 후 즉시 중단

## 금지사항

- `Intl`의 시간대 의존 동작(로컬 시간대 기준 요일 등)에 기대지 마라. 이유: 서버(Vercel, UTC)와 로컬(KST)에서 결과가 달라진다.
- 타입 이름·필드명을 바꾸지 마라. 이유: Step 3(provider), Step 8(UI)이 이 타입을 그대로 쓴다.
- 기존 테스트를 깨뜨리지 마라
