# Step 9: share-page

## 읽어야 할 파일

먼저 아래 파일들을 읽고 프로젝트의 아키텍처와 설계 의도를 파악하라:

- `/AGENTS.md`
- `/docs/PRD.md` (핵심 기능 6)
- `/docs/ADR.md` (ADR-006)
- `/docs/UI_GUIDE.md`
- `/src/services/supabase/repo.ts`, `/src/services/supabase/admin.ts` (Step 5)
- `/src/lib/paths.ts`, `/src/middleware.ts` (Step 6)
- `/src/components/results/`, `/src/components/chat/ChatPanel.tsx` (Step 8)
- `/src/types/chat.ts`, `/src/types/store.ts`

## 작업

검색 결과 공유 링크 페이지와 공유 버튼을 만든다. TDD로 진행한다.

### 1. `src/app/s/[id]/page.tsx` (Server Component)
- `getSearch(createSupabaseAdminClient(), id)`로 저장된 스냅샷 조회. 없으면 `notFound()`.
- id 형식이 Step 5의 `createSearch` 규칙(URL-safe, 최소 16자)에 맞지 않으면 DB 조회 없이 `notFound()`.
- 화면: 제목 "여행 검색 결과", 그 아래 `ResultsView`(`hotelPricesEnabled={false}`).
- 상단 안내: "{조회 시각} 기준 가격이에요. 실제 가격은 예약 사이트에서 확인해 주세요."
- 하단: "나도 검색해 보기" 링크(`/`).
- `generateMetadata`: title "도쿄 여행 · 12월 27일~30일 · 2명" 형식, description "추천 조합 최저 1,234,000원" — 카카오톡 미리보기용 OpenGraph(title, description) 포함.
- 이 페이지는 SerpApi·LLM을 호출하지 않는다(저장된 스냅샷만).

### 2. `src/app/s/[id]/not-found.tsx`
- "공유된 검색 결과를 찾을 수 없어요." + "/" 링크.

### 3. 공유 버튼 (`src/components/results/ShareButton.tsx`, Client Component)
```tsx
export function ShareButton(props: { shareId: string }): JSX.Element;
```
- 라벨 "가족에게 공유하기". 클릭 시:
  - `navigator.share`가 있으면 `{ title, url }`로 호출(모바일 카톡 공유 시트).
  - 없으면 `navigator.clipboard.writeText(url)` 후 "링크를 복사했어요" 표시(3초).
  - url = `${window.location.origin}/s/${shareId}`.
- `ChatPanel`에서 results 응답일 때 `ResultsView` 위에 배치. 공유 페이지에는 넣지 않는다.

### 4. 테스트
- 공유 페이지: `getSearch`를 모킹 → 결과 렌더링 / null이면 notFound 호출 / 잘못된 id면 조회하지 않고 notFound.
- `generateMetadata` 문구.
- `ShareButton`: `navigator.share` 있을 때 호출, 없을 때 clipboard 호출 + 안내 문구.
- 미들웨어 공개 경로에 `/s/abc...`가 포함되는지(이미 있다면 기존 테스트 유지).

## Acceptance Criteria

```bash
npm run lint
npm run build
npm run test
```

## 검증 절차

1. 위 AC 커맨드를 실행한다.
2. 아키텍처 체크리스트를 확인한다:
   - 공유 페이지가 로그인 없이 열리고, 외부 API(SerpApi·LLM)를 호출하지 않는가? (ADR-006)
   - 공유 페이지에 다른 사용자 정보(user_id, 대화 내용)가 노출되지 않는가? (query와 results만 표시)
   - service role 클라이언트가 서버 컴포넌트에서만 쓰이는가?
3. 결과에 따라 `phases/0-mvp/index.json`의 해당 step을 업데이트한다:
   - 성공 → `"status": "completed"`, `"summary": "산출물 한 줄 요약"`
   - 수정 3회 시도 후에도 실패 → `"status": "error"`, `"error_message": "구체적 에러 내용"`
   - 사용자 개입 필요 → `"status": "blocked"`, `"blocked_reason": "구체적 사유"` 후 즉시 중단

## 금지사항

- 공유 페이지에서 가격을 다시 조회하거나 "최신 가격으로 새로고침" 기능을 넣지 마라. 이유: ADR-006, 비로그인 사용자가 API 비용을 발생시킬 수 있다.
- 카카오 SDK(카카오톡 공유 API)를 추가하지 마라. 이유: Web Share API + 링크 복사로 충분하고, 앱 키 설정이 늘어난다.
- 공유 목록·공유 삭제 화면을 만들지 마라. 이유: MVP 범위 밖.
- 기존 테스트를 깨뜨리지 마라
