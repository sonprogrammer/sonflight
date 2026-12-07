# Step 1: history-page

## 읽어야 할 파일

먼저 아래 파일들을 읽고 프로젝트의 아키텍처와 설계 의도를 파악하라:

- `/AGENTS.md`
- `/docs/UI_GUIDE.md` (전부, 반드시 따를 것)
- `/node_modules/next/dist/docs/` 중 App Router 페이지·`Link` 관련 문서
- `/src/types/store.ts` (`ConversationSummary`, Step 0)
- `/src/lib/history.ts`, `/src/services/supabase/repo.ts` (`listConversations`, Step 0)
- `/src/app/(member)/layout.tsx`, `/src/app/(member)/saved/page.tsx`, `/src/app/(member)/saved/page.test.tsx`
- `/src/components/layout/MemberNav.tsx`, `/src/components/layout/MemberNav.test.tsx`
- `/src/lib/saved.ts` (`kstToday`), `/src/lib/format.ts`

## 작업

지난 대화 목록 화면을 만든다. TDD로: 테스트를 먼저 쓴다.

### 1. 메뉴 (`src/components/layout/MemberNav.tsx`)
- "저장함" 다음에 `{ href: "/history", label: "대화 기록" }`을 추가한다. 현재 페이지 표시는 기존 규칙(`startsWith`)을 그대로 쓴다.

### 2. 목록 컴포넌트 (`src/components/history/ConversationList.tsx`)
- props: `{ items: ConversationSummary[] }`. 서버 컴포넌트에서도 렌더링되는 표시용 컴포넌트.
- `<ul aria-label="지난 대화">`, 항목마다 카드 하나가 통째로 `/?c={id}` 링크다(최소 높이 48px 이상).
- 카드 내용:
  - 제목: `conversationTitle(item.query)` (text-xl, font-semibold)
  - 마지막 사용자 메시지 한 줄(말줄임, text-muted)
  - 아래 줄: 수정 날짜(예: "12월 6일") + `hasResults`면 "결과 있음" 칩
- 카드 스타일은 `ResultLists.tsx`의 `cardClass`와 같은 토큰을 쓴다.

### 3. 페이지 (`src/app/(member)/history/page.tsx`)
- 저장함 페이지와 같은 인증 흐름: 비로그인 → `/login`, 미승인 → `/pending`.
- `listConversations(db, user.id, kstToday(new Date()))`로 목록을 읽는다.
- `<main className="mx-auto w-full max-w-3xl space-y-8 px-4 py-8">` 안에 `<h1>대화 기록</h1>`.
- 목록 위에 안내 한 줄: "여행 날짜가 지난 대화는 자동으로 지워져요."
- 비었을 때: "아직 이어 갈 대화가 없어요." + "여행 검색하러 가기" 버튼 링크(저장함 빈 화면과 같은 모양).

### 4. 문서
- `docs/UI_GUIDE.md`의 회원 메뉴 항목 설명에 "대화 기록"을 추가하고, 대화 기록 카드 규칙(카드 전체가 링크, 제목은 조건 요약)을 짧게 적는다.

### 5. 테스트
- `MemberNav`: "대화 기록" 링크가 있고 `/history`에서 `aria-current="page"`가 된다.
- `ConversationList`: 제목·마지막 메시지·날짜·"결과 있음" 표시, 링크 href가 `/?c={id}`.
- `history/page`: 비로그인 redirect, 미승인 redirect, 빈 목록 안내, 목록 렌더링 (저장함 페이지 테스트의 모킹 방식을 따른다).

## Acceptance Criteria

```bash
npm run lint
npm run build
npm run test
```

## 검증 절차

1. 위 AC 커맨드를 실행한다.
2. 아키텍처 체크리스트를 확인한다:
   - UI_GUIDE.md를 따르는가? (기본 18px, 14px 미만 글자 없음, 클릭 요소 최소 48px, 금지 패턴 없음)
   - 페이지가 Supabase를 `src/services/` 함수로만 호출하는가?
   - 회원 헤더는 `(member)/layout.tsx`의 것을 그대로 쓰고 페이지에 따로 그리지 않는가?
3. 결과에 따라 `phases/1-chat-history/index.json`의 해당 step을 업데이트한다:
   - 성공 → `"status": "completed"`, `"summary": "산출물 한 줄 요약 (컴포넌트 이름·경로 포함)"`
   - 수정 3회 시도 후에도 실패 → `"status": "error"`, `"error_message": "구체적 에러 내용"`
   - 사용자 개입 필요 → `"status": "blocked"`, `"blocked_reason": "구체적 사유"` 후 즉시 중단

## 금지사항

- 대화 삭제 버튼, 검색, 페이지네이션을 만들지 마라. 이유: 요청 범위 밖이다. 만료 대화는 자동으로 지워진다.
- 대화를 화면에 복원하는 로직(`/?c=` 처리)을 만들지 마라. 이유: Step 2의 범위다.
- 클라이언트 컴포넌트에서 Supabase를 직접 호출하지 마라.
- 기존 테스트를 깨뜨리지 마라.
