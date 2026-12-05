# Step 6: auth-flow

## 읽어야 할 파일

먼저 아래 파일들을 읽고 프로젝트의 아키텍처와 설계 의도를 파악하라:

- `/CLAUDE.md`
- `/docs/PRD.md` (핵심 기능 1, 6)
- `/docs/ARCHITECTURE.md`
- `/docs/ADR.md` (ADR-003)
- `/docs/UI_GUIDE.md`
- `/src/services/supabase/` 전체, `/supabase/migrations/0001_init.sql` (Step 5)

## 작업

구글·카카오 로그인, 허용 이메일 확인, 보호 경로 처리를 만든다. TDD로 진행한다.

### 1. `src/lib/paths.ts`
```ts
export function isPublicPath(pathname: string): boolean;
```
- 공개: `/login`, `/auth/` 하위, `/s/` 하위, Next 정적 자원(`/_next/`, `/favicon.ico`).
- 그 외(`/`, `/api/` 등)는 로그인 필요.

### 2. `src/middleware.ts`
- `@supabase/ssr` 공식 Next.js 미들웨어 패턴으로 세션 쿠키 갱신.
- 비공개 경로에 로그인 사용자가 없으면: 페이지는 `/login`으로 리다이렉트, `/api/` 경로는 401 JSON `{ error: "unauthorized" }`.
- matcher에서 정적 파일을 제외하라.

### 3. `src/app/login/page.tsx`
- 제목 "여행 검색", 안내 문장 "가족·지인 전용입니다. 등록된 계정으로 로그인해 주세요."
- 버튼 2개: "구글로 로그인", "카카오로 로그인" (UI_GUIDE의 Primary 버튼, 세로로 꽉 차게, 최소 48px).
- 버튼 클릭 → `createSupabaseBrowserClient().auth.signInWithOAuth({ provider: "google" | "kakao", options: { redirectTo: `${origin}/auth/callback` } })`. 버튼 부분만 Client Component로 분리.
- 쿼리 `?error=not_allowed`면 "등록되지 않은 계정입니다. 관리자에게 이메일 등록을 요청해 주세요." 를 빨간색(#b91c1c)으로 표시.

### 4. `src/app/auth/callback/route.ts`
- `code`로 세션 교환(`exchangeCodeForSession`).
- 로그인한 사용자 이메일로 `isEmailAllowed(admin, email)` 확인.
  - 허용 → `/`로 리다이렉트.
  - 거부 또는 이메일 없음 → `signOut()` 후 `/login?error=not_allowed`.
  - 코드 교환 실패 → `/login?error=auth_failed` (로그인 페이지에 "로그인에 실패했습니다. 다시 시도해 주세요." 표시).

### 5. 로그아웃
- `src/app/auth/signout/route.ts` (POST): signOut 후 `/login`으로 리다이렉트.

### 6. `docs/SETUP.md` (사용자용 설정 안내)
- Supabase 프로젝트 생성 → 마이그레이션 적용 → Authentication에서 Google·Kakao provider 활성화(각 콘솔에서 Client ID/Secret 발급, Redirect URL 등록) → `allowed_emails`에 이메일 추가 → `.env.local` 작성 → `npm run dev`.
- 카카오는 이메일 동의 항목을 "필수"로 해야 허용 목록 검사가 가능하다는 점을 명시.

### 7. 테스트
- `isPublicPath` 경계값.
- 콜백 라우트: Supabase 클라이언트 생성 함수를 모킹(vi.mock)해서 허용/거부/코드 실패 3가지 리다이렉트 위치 검증.
- 로그인 페이지: `error=not_allowed`일 때 안내 문장 렌더링.

## Acceptance Criteria

```bash
npm run lint
npm run build
npm run test
```

## 검증 절차

1. 위 AC 커맨드를 실행한다.
2. 아키텍처 체크리스트를 확인한다:
   - 허용 이메일 확인이 서버(콜백 라우트)에서 service role로 이루어지는가? (클라이언트에서 검사하면 안 됨)
   - `/s/` 공유 경로가 로그인 없이 열리는가?
   - 클라이언트 번들에 service role 키가 들어가지 않는가? (`admin.ts`를 Client Component에서 import하지 않음)
3. 결과에 따라 `phases/0-mvp/index.json`의 해당 step을 업데이트한다:
   - 성공 → `"status": "completed"`, `"summary": "산출물 한 줄 요약"`
   - 수정 3회 시도 후에도 실패 → `"status": "error"`, `"error_message": "구체적 에러 내용"`
   - 사용자 개입 필요 → `"status": "blocked"`, `"blocked_reason": "구체적 사유"` 후 즉시 중단 (실제 OAuth 동작 확인은 사용자 몫이므로 이것만으로 blocked 처리하지 마라)

## 금지사항

- 이메일/비밀번호 로그인, 회원가입 화면을 만들지 마라. 이유: PRD는 구글·카카오만.
- 허용 목록을 환경변수나 코드에 하드코딩하지 마라. 이유: ADR-003, `allowed_emails` 테이블이 기준이다.
- NextAuth(Auth.js)를 추가하지 마라. 이유: ADR-003, Supabase Auth를 쓴다.
- 기존 테스트를 깨뜨리지 마라
