# Step 8: chat-ui

## 읽어야 할 파일

먼저 아래 파일들을 읽고 프로젝트의 아키텍처와 설계 의도를 파악하라:

- `/CLAUDE.md`
- `/docs/PRD.md` (핵심 기능 4, 5)
- `/docs/UI_GUIDE.md` (전부, 반드시 따를 것)
- `/src/types/` 전체 (특히 `chat.ts`, `offers.ts`, `store.ts`)
- `/src/lib/format.ts`
- `/src/app/api/chat/route.ts`, `/src/app/api/hotels/[token]/route.ts` (Step 7)

## 작업

메인 화면(대화 입력 + 결과)을 만든다. TDD로: 컴포넌트 테스트를 먼저 작성한다.

### 1. 결과 표시 컴포넌트 (`src/components/results/`) — props만 받는 표시용, 공유 페이지(Step 9)에서도 재사용
```tsx
export function ResultsView(props: {
  query: TripQuery;
  results: SearchResults;
  hotelPricesEnabled: boolean;   // 공유 페이지에서는 false
}): JSX.Element;
```
구성 (위에서 아래 순서):
- **조건 요약**: "도쿄 · 12월 27일(일) ~ 12월 30일(수) · 3박 · 2명 · 인천 출발 · 예산 2,000,000원(항공+숙소)". 아래에 "12월 5일 14:30 조회 기준 가격" (searchedAt, Asia/Seoul 기준 표시).
- **추천 조합** (`ComboCard` × 최대 3): 라벨(최저가/평점 우선/직항 우선), 총액(text-2xl bold) + 1인 금액, 예산 내면 초록 "예산 안", 초과면 빨강 "예산 초과", null이면 표시 없음. 항공 한 줄 + 숙소 한 줄. 배경 #f0f6ff.
  - 조합이 `withinBudget:false` 1개뿐이면 위에 "예산 안에 맞는 조합이 없어 가장 저렴한 조합을 보여드려요." 안내.
  - 예산 scope가 `trip_total`이면 "현지 경비는 1인 하루 10만원으로 계산했어요." 안내.
- **항공권 목록** (`FlightList`): 처음 5개, "항공권 더 보기" 버튼으로 전체. 각 항목: 항공사, `09:10 인천 → 11:35 나리타 · 직항 · 2시간 25분`, 왕복 총액, "예약하러 가기" 링크(새 탭, `rel="noopener noreferrer"`).
- **숙소 목록** (`HotelList`): 처음 5개, "숙소 더 보기". 각 항목: 썸네일(있으면, `next/image` 대신 `<img>` + width/height, lazy), 이름, 성급·평점(리뷰 수), 1박 가격 / 총액, "사이트 보기" 링크.
  - `hotelPricesEnabled`이고 propertyToken이 있으면 "예약 사이트별 가격 비교" 버튼 → `/api/hotels/{token}?...` 호출 → 사이트명·가격·링크 목록을 펼쳐 보여줌(로딩 "가격 확인 중...", 실패 시 안내 문장). 이 버튼 부분만 Client Component.
- 항공 또는 숙소 결과가 비면 "조건에 맞는 항공권이 없어요." 같은 안내.

### 2. 대화 화면 (`src/components/chat/ChatPanel.tsx`, Client Component)
- 대화 기록(사용자 말풍선 오른쪽 정렬 회색 배경 / 앱 응답 왼쪽), 입력창(UI_GUIDE 입력 필드) + "보내기" 버튼. Enter 전송, 한글 IME 조합 중(`isComposing`) Enter는 전송하지 않음.
- 첫 화면 안내 문장과 예시 버튼 1개: "12월 말에 엄마랑 둘이 도쿄 가요. 예산은 200만원이에요." (누르면 입력창에 채움).
- 전송 → `POST /api/chat` → 응답 type별 처리:
  - question/error: 앱 말풍선으로 text 표시.
  - results: "검색 결과를 찾았어요." 말풍선 + 그 아래 `ResultsView`. 이후 조건 수정 입력이 오면 결과를 새 것으로 교체.
- 전송 중에는 버튼 비활성 + "검색 중이에요. 10초 정도 걸릴 수 있어요." 표시.
- conversationId는 상태로 유지(새로고침 시 새 대화로 시작해도 됨 — MVP).
- 우측 상단 "로그아웃" (POST `/auth/signout` form).

### 3. `src/app/page.tsx`
- 서버 컴포넌트에서 레이아웃·제목, `ChatPanel` 배치.

### 4. 테스트 (Testing Library)
- `ResultsView`: 조건 요약 문구, 추천 조합 라벨·금액 포맷, 예산 초과 안내, trip_total 안내, "더 보기" 동작, 링크가 새 탭·noopener, `hotelPricesEnabled=false`면 가격 비교 버튼 없음.
- `ChatPanel`: fetch를 vi.fn으로 모킹 → question 응답 말풍선 표시, results 응답 시 ResultsView 표시, 전송 중 버튼 비활성, IME 조합 중 Enter 무시.

## Acceptance Criteria

```bash
npm run lint
npm run build
npm run test
```

## 검증 절차

1. 위 AC 커맨드를 실행한다.
2. 아키텍처 체크리스트를 확인한다:
   - UI_GUIDE.md를 따르는가? (기본 18px, 14px 미만 글자 없음, 클릭 요소 최소 48px, 금지 패턴 없음: blur·그라데이션·보라색·글로우)
   - 클라이언트 컴포넌트가 외부 API(SerpApi·LLM·Supabase 데이터)를 직접 호출하지 않고 자체 `/api/*`만 호출하는가?
   - `ResultsView`가 서버 컴포넌트에서도 렌더링 가능한가? (가격 비교 버튼만 Client Component로 분리)
3. 결과에 따라 `phases/0-mvp/index.json`의 해당 step을 업데이트한다:
   - 성공 → `"status": "completed"`, `"summary": "산출물 한 줄 요약 (컴포넌트 이름·경로 포함)"`
   - 수정 3회 시도 후에도 실패 → `"status": "error"`, `"error_message": "구체적 에러 내용"`
   - 사용자 개입 필요 → `"status": "blocked"`, `"blocked_reason": "구체적 사유"` 후 즉시 중단

## 금지사항

- 상태 관리 라이브러리(Redux, Zustand, React Query 등)나 UI 컴포넌트 라이브러리(shadcn, MUI 등)를 추가하지 마라. 이유: ARCHITECTURE.md, useState로 충분하다.
- 아이콘만 있는 버튼, 애니메이션(로딩 표시 제외)을 넣지 마라. 이유: UI_GUIDE.md.
- 공유 링크 버튼·공유 페이지를 만들지 마라. 이유: Step 9의 범위다.
- 기존 테스트를 깨뜨리지 마라
