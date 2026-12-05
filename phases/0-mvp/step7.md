# Step 7: chat-api

## 읽어야 할 파일

먼저 아래 파일들을 읽고 프로젝트의 아키텍처와 설계 의도를 파악하라:

- `/CLAUDE.md`
- `/docs/PRD.md`
- `/docs/ARCHITECTURE.md` ("데이터 흐름")
- `/docs/ADR.md`
- `/src/types/` 전체
- `/src/lib/trip-query.ts`, `/src/lib/questions.ts`, `/src/lib/budget.ts`, `/src/lib/combine.ts`, `/src/lib/cache-key.ts`
- `/src/services/providers/` (Step 3), `/src/services/llm/` (Step 4), `/src/services/supabase/` (Step 5)

## 작업

지금까지 만든 모듈을 연결해 대화 1턴을 처리하는 서버 로직과 API 라우트를 만든다. TDD로 진행한다.

### 1. `src/types/chat.ts`
```ts
export type ChatResponse =
  | { type: "question"; conversationId: string; text: string; query: TripQuery }
  | { type: "error"; conversationId?: string; text: string }   // 사용자에게 보여줄 한국어 문장
  | { type: "results"; conversationId: string; query: TripQuery; shareId: string; results: SearchResults };
```

### 2. `src/services/chat.ts`
```ts
export interface ChatDeps {
  llm: ChatCompleter;
  flights: FlightProvider;
  hotels: HotelProvider;
  db: SupabaseClient;      // 로그인 사용자 권한 (conversations, searches)
  admin: SupabaseClient;   // service role (cache, usage)
  now: () => Date;
  dailyLimit: number;
}

export async function handleChatTurn(
  deps: ChatDeps,
  input: { userId: string; conversationId?: string; message: string },
): Promise<ChatResponse>;
```
처리 순서 (이 순서를 지켜라):
1. 대화 불러오기(없으면 빈 query로 새로 시작). 사용자 메시지를 messages에 추가.
2. `today` = `now()`를 **Asia/Seoul 기준** `YYYY-MM-DD`로 변환.
3. `extractTripPatch` → `mergeTripQuery` → `resolveDates`. `ExtractError`면 `{type:"error", text:"말씀을 잘 이해하지 못했어요. 다시 한번 말씀해 주시겠어요?"}`.
4. `validateDates` 오류가 있으면 그 문장을 `question`으로 반환(해당 날짜 필드는 query에서 지운다).
5. `getMissingFields`가 있으면 `buildQuestion` 문장을 `question`으로 반환.
6. 검색 준비 완료 → `tryConsumeUsage(admin, userId, today, dailyLimit)`. false면 `{type:"error", text:"오늘 검색 횟수(N회)를 모두 사용했어요. 내일 다시 이용해 주세요."}`.
   - 사용량은 **캐시 적중 여부와 관계없이 검색 1회당 1** 소모(단순화).
7. 항공·숙소를 `Promise.all`로 병렬 조회. 각각 `buildCacheKey`로 캐시 확인 → 없으면 provider 호출 → `setCache`(TTL 6시간).
   - 숙소 검색어: `${destination.name} ${hotelArea ?? ""} 호텔`.trim().
   - 체크인/아웃 = departDate/returnDate.
   - `ProviderError`면 `{type:"error", text:"항공·숙소 정보를 가져오지 못했어요. 잠시 후 다시 시도해 주세요."}`.
8. `buildCombos` → `createSearch`로 스냅샷 저장(`searchedAt` = now ISO) → shareId.
9. assistant 메시지(질문 문장 또는 "검색 결과를 찾았어요." 같은 짧은 요약)를 messages에 추가하고 대화 저장. 모든 반환 경로에서 대화를 저장하라.

### 3. `src/app/api/chat/route.ts` (POST)
- body `{ conversationId?: string; message: string }`를 zod로 검증(message 1~500자). 실패 시 400.
- 로그인 사용자 조회(없으면 401 — 미들웨어가 막지만 이중 확인).
- 실제 deps를 조립해 `handleChatTurn` 호출, JSON 반환. 예상 못한 예외는 500 + 일반 오류 문장(내부 메시지 노출 금지), 서버 로그에는 기록.
- `export const maxDuration = 30;`

### 4. `src/app/api/hotels/[token]/route.ts` (GET)
- 쿼리 `checkIn`, `checkOut`, `adults`, `q` zod 검증.
- 로그인 확인 → `tryConsumeUsage` → 캐시(`hotel-prices`) → `getHotelPrices` → `HotelPriceSource[]` JSON 반환. 실패 시 위와 같은 오류 형식.

### 5. 테스트 (`src/services/chat.test.ts` 중심)
가짜 deps(LLM은 Step 4 fixture 사용, provider는 고정 결과 반환하는 가짜, Supabase repo 함수는 vi.mock)로:
- 첫 메시지에 날짜 없음 → question("언제 출발…"), 대화 저장됨, provider 호출 안 됨.
- 날짜 답변 후 budget scope 없음 → budgetScope question.
- 모든 정보 완료 → results, provider 1회씩 호출, 캐시 저장, createSearch 호출.
- 같은 조건 재검색 시 캐시 적중 → provider 호출 안 됨.
- 사용량 초과 → error, provider 호출 안 됨.
- ExtractError / ProviderError → 각 error 문장.
- 과거 날짜 → question.
- today가 Asia/Seoul 기준인지(UTC 2026-12-05T16:00Z → "2026-12-06").
- API 라우트: 잘못된 body → 400.

## Acceptance Criteria

```bash
npm run lint
npm run build
npm run test
```

## 검증 절차

1. 위 AC 커맨드를 실행한다.
2. 아키텍처 체크리스트를 확인한다:
   - 검색 API 호출 전에 사용량 확인이 반드시 일어나는가? (CLAUDE.md CRITICAL)
   - `chat.ts`가 SerpApi 응답 형식을 모르고 `FlightProvider`/`HotelProvider`만 쓰는가?
   - 오류 응답에 내부 예외 메시지·스택이 노출되지 않는가?
3. 결과에 따라 `phases/0-mvp/index.json`의 해당 step을 업데이트한다:
   - 성공 → `"status": "completed"`, `"summary": "산출물 한 줄 요약 (ChatResponse 형태, 라우트 경로 포함)"`
   - 수정 3회 시도 후에도 실패 → `"status": "error"`, `"error_message": "구체적 에러 내용"`
   - 사용자 개입 필요 → `"status": "blocked"`, `"blocked_reason": "구체적 사유"` 후 즉시 중단

## 금지사항

- 질문 단계(정보 부족)에서 사용량을 소모하거나 provider를 호출하지 마라. 이유: 무료 한도 낭비.
- LLM을 턴당 2회 이상 호출하지 마라(재시도 1회 제외). 이유: ADR-005, 무료 한도.
- 스트리밍 응답, 웹소켓을 만들지 마라. 이유: MVP 범위 밖.
- UI를 만들지 마라. 이유: Step 8의 범위다.
- 기존 테스트를 깨뜨리지 마라
