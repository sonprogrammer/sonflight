# Step 0: history-data

## 읽어야 할 파일

먼저 아래 파일들을 읽고 프로젝트의 아키텍처와 설계 의도를 파악하라:

- `/AGENTS.md`
- `/docs/ARCHITECTURE.md` ("데이터 모델", "상태 관리")
- `/supabase/migrations/` 전체 (특히 `0001_init.sql`, `0003_app_table_grants.sql`, `0004_saved_items.sql`)
- `/src/types/store.ts`, `/src/types/trip.ts`
- `/src/services/supabase/repo.ts`, `/src/services/supabase/repo.test.ts`
- `/src/services/supabase/saved.ts` (`listSavedTrips`의 지난 여행 처리 방식 참고)
- `/src/services/chat.ts`, `/src/services/chat.test.ts`
- `/src/lib/saved.ts` (`kstToday`), `/src/lib/format.ts`

## 배경

지금은 대화가 `conversations` 테이블에 저장되지만 다시 불러올 방법이 없다. 이 phase는 사용자가 지난 대화 목록을 보고, 하나를 골라 그 대화를 이어 갈 수 있게 한다. 이 step은 그 데이터 기반만 만든다. 화면은 Step 1, 2에서 만든다.

## 작업

TDD로: 테스트를 먼저 쓴다. 실제 Supabase에 연결하지 않는다(기존 repo 테스트의 가짜 클라이언트 방식을 따른다).

### 1. `supabase/migrations/0005_conversation_history.sql`
- `conversations`에 `last_search_id text references public.searches(id) on delete set null` 컬럼 추가. 결과가 나온 대화의 마지막 검색 스냅샷을 가리킨다.
- 목록 조회용 인덱스: `(user_id, updated_at desc)`.
- 본인 대화 삭제 정책 `"Users delete own conversations"` (`auth.uid() = user_id`)과 `grant delete on public.conversations to authenticated`.

### 2. 타입 (`src/types/store.ts`)
- `Conversation`에 `lastSearchId?: string`과 `updatedAt?: string` 추가.
- 목록 항목 타입 추가:
  ```ts
  export interface ConversationSummary {
    id: string;
    query: TripQuery;
    lastMessage: string;   // 마지막 사용자 메시지 (없으면 "")
    hasResults: boolean;   // last_search_id가 있는지
    updatedAt: string;
  }
  ```

### 3. 순수 함수 (`src/lib/history.ts`)
- `conversationTitle(query: TripQuery): string`
  - 목적지·날짜·인원 중 아는 것만 ` · `로 잇는다. 예: `"도쿄 · 12월 27일 ~ 12월 30일 · 2명"`. 날짜 표기는 `format.ts`의 기존 함수를 재사용한다.
  - 아무 조건도 없으면 `"조건을 정하는 중인 대화"`.
- `isExpiredConversation(query: TripQuery, updatedAt: string, today: string): boolean`
  - 출발일(`departDate`)이 있으면 `departDate < today`일 때 만료.
  - 출발일이 없으면 마지막 수정일(KST 날짜)이 `today`보다 30일 넘게 지났을 때 만료.

### 4. 저장소 함수 (`src/services/supabase/repo.ts`)
- `getConversation`, `saveConversation`: `last_search_id`, `updated_at`을 읽고 쓴다. `saveConversation`은 `lastSearchId`가 `undefined`면 그 컬럼을 건드리지 않는다(기존 값 유지).
- `listConversations(db, userId, today): Promise<ConversationSummary[]>`
  - 본인 대화를 `updated_at` 내림차순으로 최대 50개 읽는다.
  - `isExpiredConversation`이 참인 대화는 목록에서 빼고, 그 id들을 한 번의 `delete().in("id", ids)`로 지운다(만료 대화 자동 정리; 크론을 따로 두지 않는다).
  - 메시지가 하나도 없는 대화는 목록에서 뺀다.

### 5. 대화 처리 (`src/services/chat.ts`)
- 검색 결과가 나온 턴에서 `createSearch`로 받은 id를 `conversation.lastSearchId`에 넣고 저장한다.
- 결과가 없는 턴은 기존 `lastSearchId`를 그대로 둔다.

### 6. 문서
- `docs/ARCHITECTURE.md` 데이터 모델 표의 conversations 행에 `last_search_id`를 추가하고, "지난 여행 대화는 목록 조회 때 지운다" 한 줄을 덧붙인다.

## Acceptance Criteria

```bash
npm run lint
npm run build
npm run test
```

## 검증 절차

1. 위 AC 커맨드를 실행한다.
2. 아키텍처 체크리스트를 확인한다:
   - Supabase 호출이 `src/services/`에만 있는가?
   - 날짜 비교·제목 만들기가 `src/lib/`의 순수 함수에 있는가?
   - 테스트가 실제 네트워크를 쓰지 않는가?
   - 테스트가 만료 판정(출발일 지남 / 출발일 없고 30일 지남 / 아직 유효)과 목록의 삭제 호출을 다루는가?
3. 결과에 따라 `phases/1-chat-history/index.json`의 해당 step을 업데이트한다:
   - 성공 → `"status": "completed"`, `"summary": "산출물 한 줄 요약 (파일 경로 포함)"`
   - 수정 3회 시도 후에도 실패 → `"status": "error"`, `"error_message": "구체적 에러 내용"`
   - 사용자 개입 필요 → `"status": "blocked"`, `"blocked_reason": "구체적 사유"` 후 즉시 중단

## 금지사항

- 마이그레이션을 실제 Supabase에 적용하지 마라. 이유: 적용은 사용자가 대화 기록 화면을 배포하기 전에 직접 한다.
- 화면·라우트·컴포넌트를 만들지 마라. 이유: Step 1, 2의 범위다.
- 크론 작업이나 새 API 라우트를 추가하지 마라. 이유: 만료 정리는 목록 조회 때 하는 것으로 충분하다.
- 기존 테스트를 깨뜨리지 마라.
