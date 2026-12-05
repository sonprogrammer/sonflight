# Step 1: trip-query

## 읽어야 할 파일

먼저 아래 파일들을 읽고 프로젝트의 아키텍처와 설계 의도를 파악하라:

- `/CLAUDE.md`
- `/docs/PRD.md`
- `/docs/ARCHITECTURE.md`
- `/docs/ADR.md` (특히 ADR-005)
- `/package.json`, `/vitest.config.ts` (Step 0 산출물)

## 작업

여행 조건(TripQuery) 타입·스키마와, 조건을 다루는 순수 함수를 만든다. TDD로: 테스트를 먼저 작성하고 구현한다.

### 1. 의존성
- `zod` 설치.

### 2. `src/types/trip.ts` — 타입과 zod 스키마

```ts
export type BudgetScope = "flight_hotel_total" | "trip_total" | "per_person";

export interface Place {
  name: string;            // 사용자에게 보여줄 이름. 예: "도쿄", "인천"
  airportCodes: string[];  // IATA 공항 코드. 예: ["NRT", "HND"], ["ICN"]
}

export interface TripQuery {
  destination?: Place;
  origin?: Place;
  departDate?: string;   // YYYY-MM-DD
  returnDate?: string;   // YYYY-MM-DD
  nights?: number;
  adults?: number;
  budget?: { amountKrw: number; scope?: BudgetScope };
  hotelArea?: string;    // 예: "신주쿠"
  directOnly?: boolean;
}

// LLM이 돌려주는 "변경분". 필드 값이 null이면 해당 조건을 지운다는 뜻.
export type TripQueryPatch = { [K in keyof TripQuery]?: TripQuery[K] | null };

export const tripQuerySchema: z.ZodType<TripQuery>;
export const tripQueryPatchSchema: z.ZodType<TripQueryPatch>;
```
- 스키마 검증 규칙: 날짜는 `YYYY-MM-DD` 형식, `nights`·`adults`는 1 이상 정수, `adults`는 9 이하, `amountKrw`는 양수, `airportCodes`는 3글자 대문자 문자열 배열(1개 이상).

### 3. `src/lib/trip-query.ts`

```ts
export type MissingField = "destination" | "dates" | "origin" | "adults" | "budgetScope";

export function mergeTripQuery(prev: TripQuery, patch: TripQueryPatch): TripQuery;
export function resolveDates(q: TripQuery): TripQuery;
export function validateDates(q: TripQuery, today: string): string | null;
export function getMissingFields(q: TripQuery): MissingField[];
export function isSearchReady(q: TripQuery): boolean;
```
- `mergeTripQuery`: patch에 있는 필드만 덮어쓴다. `null`이면 해당 필드 삭제. `undefined`(키 없음)는 기존 값 유지. `budget`은 객체 단위 병합(금액만 바뀌면 scope 유지).
- `resolveDates`: `departDate`+`nights`가 있고 `returnDate`가 없으면 `returnDate` 계산. `departDate`+`returnDate`가 있으면 `nights`를 다시 계산(둘이 충돌하면 날짜 우선). 날짜 계산은 UTC 기준으로 해서 시간대 영향이 없게 하라.
- `validateDates`: 출발일이 `today`보다 과거이거나 귀국일이 출발일 이전/같으면 사용자에게 보여줄 한국어 오류 문장을 반환, 문제없으면 `null`.
- `getMissingFields` 순서 고정: destination → dates → origin → adults → budgetScope.
  - `dates`: `resolveDates` 후에도 `departDate`나 `returnDate`가 없으면 누락.
  - `budgetScope`: budget이 있는데 scope가 없을 때만 누락. budget 자체가 없는 것은 누락이 아니다.
- `isSearchReady`: `getMissingFields`가 빈 배열.

### 4. `src/lib/questions.ts` — 되묻는 문장 (템플릿, LLM 사용 안 함)

```ts
export function buildQuestion(missing: MissingField[], q: TripQuery): string;
```
- 첫 번째 누락 필드 하나에 대해서만 짧은 한국어 질문을 만든다. 예:
  - destination: "어디로 가시나요?"
  - dates: 출발일만 있으면 "며칠 묵으실 예정인가요?", 둘 다 없으면 "언제 출발해서 언제 돌아오시나요?"
  - origin: "어느 공항에서 출발하시나요? (예: 인천, 김포, 김해)"
  - adults: "몇 분이서 가시나요?"
  - budgetScope: "예산 {금액}은 어디까지 포함인가요? 항공+숙소 합계 / 여행 전체 / 1인 기준 중에 골라주세요." (금액은 `1,850,000원` 형식으로; 간단한 내부 포맷 함수 사용 가능)
- 빈 배열이면 예외를 던진다.

## Acceptance Criteria

```bash
npm run lint
npm run build
npm run test
```

## 검증 절차

1. 위 AC 커맨드를 실행한다. 테스트는 최소한 다음을 포함해야 한다: null 삭제 병합, budget 부분 병합, nights→returnDate 계산, 월 경계(12/30 + 3박), 과거 출발일 오류, 누락 필드 순서, budgetScope 누락 조건, 각 질문 문장.
2. 아키텍처 체크리스트를 확인한다:
   - `src/lib/`의 함수가 외부 I/O(fetch, Date.now 직접 호출 등) 없이 순수한가? (`today`는 인자로 받는다)
   - ADR-005(계산은 코드로)를 지켰는가?
3. 결과에 따라 `phases/0-mvp/index.json`의 해당 step을 업데이트한다:
   - 성공 → `"status": "completed"`, `"summary": "산출물 한 줄 요약 (생성 파일·export 이름 포함)"`
   - 수정 3회 시도 후에도 실패 → `"status": "error"`, `"error_message": "구체적 에러 내용"`
   - 사용자 개입 필요 → `"status": "blocked"`, `"blocked_reason": "구체적 사유"` 후 즉시 중단

## 금지사항

- `new Date()`/`Date.now()`를 `src/lib/` 함수 내부에서 호출하지 마라. 이유: 테스트가 날짜에 따라 깨진다. 기준일은 인자로 받는다.
- UI, API 라우트, LLM 코드를 만들지 마라. 이유: 이후 step의 범위다.
- 위 시그니처의 이름·형태를 바꾸지 마라. 이유: 이후 step이 이 이름으로 import한다.
- 기존 테스트를 깨뜨리지 마라
