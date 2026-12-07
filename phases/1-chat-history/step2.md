# Step 2: resume-chat

## 읽어야 할 파일

먼저 아래 파일들을 읽고 프로젝트의 아키텍처와 설계 의도를 파악하라:

- `/AGENTS.md`
- `/docs/UI_GUIDE.md` (전부, 반드시 따를 것)
- `/node_modules/next/dist/docs/` 중 페이지 `searchParams`(이 버전에서는 Promise) 관련 문서
- `/src/types/store.ts`, `/src/types/chat.ts`
- `/src/services/supabase/repo.ts` (`getConversation`, `getSearch`)
- `/src/services/chat.ts` (결과 턴에 저장되는 문구)
- `/src/app/(member)/page.tsx`, `/src/app/(member)/page.test.tsx`
- `/src/components/chat/ChatPanel.tsx`, `/src/components/chat/ChatPanel.test.tsx`
- `/src/components/history/ConversationList.tsx` (Step 1)

## 작업

`/?c={id}`로 들어오면 그 대화를 그대로 복원하고, 이어서 말하면 같은 대화에 붙게 한다. TDD로: 테스트를 먼저 쓴다.

### 1. 페이지 (`src/app/(member)/page.tsx`)
- `searchParams`의 `c`를 읽는다.
- 있으면 `getConversation(db, c)`로 읽는다(RLS가 본인 것만 돌려준다). 없거나 `userId`가 다르면 새 대화로 시작한다(에러 화면 없음).
- 대화에 `lastSearchId`가 있으면 그 검색 스냅샷을 읽는다. `getSearch`는 service role이라 반드시 `search.userId === user.id`를 확인한다. 실패하거나 없으면 결과 없이 복원한다.
- SerpApi·LLM을 다시 부르지 않는다. 저장된 스냅샷만 쓴다.
- `ChatPanel`에 `initial`로 넘긴다:
  ```ts
  initial?: {
    conversationId: string;
    messages: { role: "user" | "assistant"; text: string }[];
    query: TripQuery;
    results: Extract<ChatResponse, { type: "results" }> | null;
  }
  ```
  - 저장된 결과 턴 문구 `"검색 결과를 찾았어요."`는 화면 문구 `"검색 결과를 찾았어요. 바로 아래에서 확인해 보세요."`로 바꿔서 넘긴다.
  - `results`의 `shareId`는 `lastSearchId`다.
- `<ChatPanel key={conversationId ?? "new"} ... />`로 렌더링해서, 메뉴의 "검색"(`/`)을 누르면 새 대화로 초기화되게 한다.

### 2. `ChatPanel`
- `initial`이 있으면 메시지·대화 ID·조건·결과를 그 값으로 시작한다. 있으면 첫 화면(Hero) 대신 대화 화면이 보인다.
- 복원된 화면에서도 기존 규칙(결과가 있으면 조건 카드 숨김, 마지막 말풍선으로 스크롤)이 그대로 동작해야 한다.
- 새 대화에서 서버가 처음 `conversationId`를 돌려주면 `window.history.replaceState(null, "", "/?c=" + id)`로 주소를 바꾼다. 새로고침해도 같은 대화가 복원된다. (Next 라우터 이동을 쓰지 않는다: 페이지가 다시 렌더링되면 안 된다.)

### 3. 문서
- `docs/UI_GUIDE.md`에 "대화 복원: `/?c=`로 열면 말풍선·조건·마지막 결과를 그대로 보여주고, 가격은 조회 시점 기준 문구를 유지한다"를 짧게 적는다.

### 4. 테스트
- `page.test`: `c` 없음 → `initial` 없이 렌더링, 본인 대화 → 메시지·조건 복원, 결과 있는 대화 → 결과 복원(검색 소유자 확인 포함), 남의/없는 대화 → 새 대화.
- `ChatPanel.test`: `initial`로 시작하면 말풍선과 결과가 보이고 Hero가 없다, 이어서 보낸 요청 body에 복원된 `conversationId`가 들어간다, 새 대화 첫 응답 뒤 `replaceState`가 `/?c=c1`로 불린다.

## Acceptance Criteria

```bash
npm run lint
npm run build
npm run test
```

## 검증 절차

1. 위 AC 커맨드를 실행한다.
2. 아키텍처 체크리스트를 확인한다:
   - 복원 때 외부 API(SerpApi·LLM)를 부르지 않는가?
   - service role로 읽은 검색 스냅샷의 소유자를 확인하는가?
   - 클라이언트 컴포넌트가 Supabase를 직접 부르지 않는가?
   - UI_GUIDE.md를 따르는가?
3. 결과에 따라 `phases/1-chat-history/index.json`의 해당 step을 업데이트한다:
   - 성공 → `"status": "completed"`, `"summary": "산출물 한 줄 요약 (파일 경로 포함)"`
   - 수정 3회 시도 후에도 실패 → `"status": "error"`, `"error_message": "구체적 에러 내용"`
   - 사용자 개입 필요 → `"status": "blocked"`, `"blocked_reason": "구체적 사유"` 후 즉시 중단

## 금지사항

- 복원할 때 검색을 다시 실행하거나 가격을 새로 고치지 마라. 이유: 검색 한도와 비용을 쓰고, 사용자가 본 결과와 달라진다.
- 새 상태 관리 라이브러리를 추가하지 마라.
- 대화 기록 화면(Step 1)의 동작을 바꾸지 마라.
- 기존 테스트를 깨뜨리지 마라.
