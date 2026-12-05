# Step 4: llm-extract

## 읽어야 할 파일

먼저 아래 파일들을 읽고 프로젝트의 아키텍처와 설계 의도를 파악하라:

- `/AGENTS.md`
- `/docs/PRD.md` (핵심 기능 2, 5)
- `/docs/ADR.md` (ADR-004, ADR-005)
- `/src/types/trip.ts`, `/src/lib/trip-query.ts` (Step 1)

## 작업

자연어 메시지에서 TripQuery 변경분(TripQueryPatch)을 뽑는 LLM 모듈을 만든다. TDD로 진행한다. 실제 LLM은 호출하지 않는다.

### 1. 의존성
- `openai` 설치 (OpenAI 호환 엔드포인트용 SDK로만 사용).

### 2. `src/services/llm/client.ts`

```ts
export interface ChatCompleter {
  completeJson(system: string, user: string): Promise<string>; // 모델이 돌려준 JSON 문자열
}

export function createLlmClient(env?: {
  baseUrl: string; apiKey: string; model: string;
}): ChatCompleter;
```
- 인자가 없으면 `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` 환경변수 사용. 없으면 명확한 에러.
- `response_format: { type: "json_object" }`, `temperature: 0`.

### 3. `src/services/llm/extract.ts`

```ts
export interface ExtractInput {
  currentQuery: TripQuery;
  history: { role: "user" | "assistant"; content: string }[]; // 최근 대화 (최대 6개만 전달)
  message: string;   // 이번 사용자 입력
  today: string;     // YYYY-MM-DD, 날짜 해석 기준일
}

export async function extractTripPatch(llm: ChatCompleter, input: ExtractInput): Promise<TripQueryPatch>;
export class ExtractError extends Error {}
```
- 시스템 프롬프트(한국어 또는 영어)에 반드시 포함할 것:
  - 오늘 날짜(`today`)와 "날짜는 YYYY-MM-DD로, 연도가 없으면 오늘 이후 가장 가까운 날짜".
  - 현재 조건(`currentQuery`)을 JSON으로 제공하고, **바뀐 필드만** 돌려주라. 지울 필드는 null.
  - 출력 JSON 스키마(TripQueryPatch 필드 목록과 형식). `airportCodes`는 IATA 공항 코드 배열(도쿄 → ["NRT","HND"], 오사카 → ["KIX"], 인천 → ["ICN"]).
  - 동행자 표현("엄마랑 둘이")은 인원수(adults)로만 변환.
  - "12월 말"처럼 정확한 날짜를 알 수 없으면 날짜 필드를 만들어내지 말고 비워둘 것.
  - 예산 범위(scope)는 사용자가 명시하거나 되묻기 질문에 답했을 때만 채울 것. 사용자가 "항공+숙소 합계/여행 전체/1인 기준" 중 하나로 답하면 각각 `flight_hotel_total`/`trip_total`/`per_person`.
  - "더 싼 데" → 현재 budget이 있으면 amountKrw를 낮추지 말고 그대로 두되, 이 MVP에서는 조건 변경 없음({}). (정렬은 UI가 가격순으로 이미 처리)
  - JSON 외 다른 텍스트 출력 금지.
- 응답을 `JSON.parse` → `tripQueryPatchSchema`로 검증. 실패하면 **1회만** 재시도(오류 내용을 user 메시지에 덧붙여서). 두 번 실패하면 `ExtractError`.
- LLM이 준 날짜를 그대로 믿지 말 것: 검증은 Step 1의 `validateDates`를 호출하는 쪽(Step 7)에서 한다. 여기서는 스키마 검증까지만.

### 4. Fixture와 테스트
- `tests/fixtures/llm/`에 대표 입력별 모의 응답 JSON: 첫 입력("12월 말 도쿄 갈 건데 예산 200만원 예상해. 엄마랑 둘이 갈 거고 숙박이랑 비행기표 보여줘"), 날짜 답변("12월 27일부터 3박"), 예산 범위 답변("항공이랑 숙소 합쳐서"), 조건 수정("신주쿠 쪽으로").
- 가짜 `ChatCompleter`로 테스트: 정상 파싱, 잘못된 JSON 후 재시도 성공, 2회 실패 시 `ExtractError`, 시스템 프롬프트에 today와 currentQuery가 들어가는지, history가 6개로 잘리는지.

## Acceptance Criteria

```bash
npm run lint
npm run build
npm run test
```

## 검증 절차

1. 위 AC 커맨드를 실행한다.
2. 아키텍처 체크리스트를 확인한다:
   - LLM 출력이 zod 검증 없이 쓰이는 경로가 없는가?
   - `LLM_API_KEY`가 `NEXT_PUBLIC_`로 노출되지 않는가?
   - 테스트가 실제 네트워크를 호출하지 않는가?
3. 결과에 따라 `phases/0-mvp/index.json`의 해당 step을 업데이트한다:
   - 성공 → `"status": "completed"`, `"summary": "산출물 한 줄 요약 (export 이름 포함)"`
   - 수정 3회 시도 후에도 실패 → `"status": "error"`, `"error_message": "구체적 에러 내용"`
   - 사용자 개입 필요 → `"status": "blocked"`, `"blocked_reason": "구체적 사유"` 후 즉시 중단

## 금지사항

- LLM에게 날짜 차이·박수·예산 계산을 시키지 마라. 이유: ADR-005. 계산은 `src/lib/`가 한다.
- 되묻는 질문 문장을 LLM으로 만들지 마라. 이유: ADR-005, `src/lib/questions.ts`가 템플릿으로 만든다.
- LLM 제공자별 분기 코드(Groq용/Gemini용)를 만들지 마라. 이유: ADR-004, OpenAI 호환 하나로 처리하고 환경변수로 전환한다.
- 스트리밍, 자동 장애 전환(fallback)을 구현하지 마라. 이유: MVP 범위 밖.
- 기존 테스트를 깨뜨리지 마라
