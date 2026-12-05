# Step 5: supabase-data

## 읽어야 할 파일

먼저 아래 파일들을 읽고 프로젝트의 아키텍처와 설계 의도를 파악하라:

- `/CLAUDE.md`
- `/docs/ARCHITECTURE.md` ("데이터 모델", "환경변수")
- `/docs/ADR.md` (ADR-002, ADR-003, ADR-006)
- `/src/types/trip.ts`, `/src/types/offers.ts`

## 작업

DB 스키마와 Supabase 데이터 접근 함수를 만든다. TDD로 진행한다. 실제 Supabase에 연결하지 않는다.

### 1. 의존성
- `@supabase/supabase-js`, `@supabase/ssr` 설치.

### 2. `supabase/migrations/0001_init.sql`
ARCHITECTURE.md의 5개 테이블을 만든다.
- `allowed_emails(email text primary key)` — 저장 시 소문자.
- `conversations(id uuid pk default gen_random_uuid(), user_id uuid not null references auth.users, query jsonb not null default '{}', messages jsonb not null default '[]', updated_at timestamptz default now())`
- `searches(id text pk, user_id uuid not null references auth.users, query jsonb not null, results jsonb not null, created_at timestamptz default now())` — id는 앱에서 만든 추측 불가한 랜덤 문자열(최소 16자, URL-safe).
- `search_cache(key text pk, payload jsonb not null, expires_at timestamptz not null)`
- `usage_daily(user_id uuid references auth.users, date date, count int not null default 0, primary key(user_id, date))`
- RLS 활성화:
  - conversations, searches: 본인(`auth.uid() = user_id`) 행만 select/insert/update.
  - allowed_emails, search_cache, usage_daily: 일반 사용자 정책 없음(service role만 접근).
- 원자적 사용량 증가 함수:
  ```sql
  create function increment_usage(p_user_id uuid, p_date date, p_limit int) returns boolean
  -- count < p_limit 이면 1 증가 후 true, 아니면 증가 없이 false. 동시 요청에도 한도를 넘지 않아야 한다.
  ```
- `supabase/README.md`: 마이그레이션 적용 방법(Supabase 대시보드 SQL Editor에 붙여넣기 또는 `supabase db push`)과 허용 이메일 추가 SQL 예시.

### 3. `src/services/supabase/`
- `server.ts`: `createSupabaseServerClient()` — `@supabase/ssr`의 서버 클라이언트(Next `cookies()` 사용). 로그인 사용자 조회용.
- `browser.ts`: `createSupabaseBrowserClient()` — 로그인 버튼에서만 사용.
- `admin.ts`: `createSupabaseAdminClient()` — service role 키. 파일 맨 위에 `import "server-only"` (패키지 설치).
- `repo.ts`: 클라이언트를 인자로 받는 함수들 (테스트에서 가짜 클라이언트 주입)
  ```ts
  export async function isEmailAllowed(admin: SupabaseClient, email: string): Promise<boolean>;      // 소문자·trim 비교
  export async function tryConsumeUsage(admin: SupabaseClient, userId: string, date: string, limit: number): Promise<boolean>; // rpc increment_usage
  export async function getCache<T>(admin: SupabaseClient, key: string, now: Date): Promise<T | null>; // 만료되었으면 null
  export async function setCache(admin: SupabaseClient, key: string, payload: unknown, ttlMs: number, now: Date): Promise<void>; // upsert
  export async function getConversation(db: SupabaseClient, id: string): Promise<Conversation | null>;
  export async function saveConversation(db: SupabaseClient, c: Conversation): Promise<Conversation>; // id 없으면 insert
  export async function createSearch(db: SupabaseClient, s: NewSearch): Promise<string>; // 랜덤 id 생성 후 insert, id 반환
  export async function getSearch(admin: SupabaseClient, id: string): Promise<SavedSearch | null>;
  ```
- `src/types/store.ts`: `Conversation`(id?, userId, query: TripQuery, messages: {role, content}[]), `SearchResults`(flights, hotels, combos, searchedAt: ISO 문자열), `NewSearch`, `SavedSearch` 타입.
- `src/lib/cache-key.ts`: `buildCacheKey(kind: "flights" | "hotels" | "hotel-prices", params: object): string` — 키 순서와 무관하게 같은 파라미터면 같은 키(정렬 후 직렬화, 필요하면 해시). 순수 함수.

### 4. 테스트
- `cache-key`: 키 순서 무관, 다른 값이면 다른 키.
- `repo`: 가짜 SupabaseClient(체이닝 메서드를 흉내 내는 최소 목)로 만료 캐시 null 반환, 이메일 소문자 비교, rpc 호출 인자, createSearch id 길이·문자 집합.

## Acceptance Criteria

```bash
npm run lint
npm run build
npm run test
```

## 검증 절차

1. 위 AC 커맨드를 실행한다.
2. 아키텍처 체크리스트를 확인한다:
   - `SUPABASE_SERVICE_ROLE_KEY`가 `admin.ts`(server-only)에서만 읽히는가?
   - RLS가 5개 테이블 모두에 켜져 있는가?
   - `src/lib/cache-key.ts`가 순수 함수인가?
3. 결과에 따라 `phases/0-mvp/index.json`의 해당 step을 업데이트한다:
   - 성공 → `"status": "completed"`, `"summary": "산출물 한 줄 요약 (export 이름 포함)"`
   - 수정 3회 시도 후에도 실패 → `"status": "error"`, `"error_message": "구체적 에러 내용"`
   - 사용자 개입 필요 → `"status": "blocked"`, `"blocked_reason": "구체적 사유"` 후 즉시 중단

## 금지사항

- 실제 Supabase 프로젝트에 연결하거나 마이그레이션을 적용하지 마라. 이유: 아직 프로젝트·키가 없다. 적용은 사용자가 한다.
- Prisma, Drizzle 등 ORM을 추가하지 마라. 이유: ADR-003, supabase-js로 충분하다.
- 사용량 확인을 select 후 update 두 번으로 나눠 구현하지 마라. 이유: 동시 요청 시 한도를 넘는다. DB 함수 하나로 원자적으로 처리한다.
- 로그인 화면·미들웨어를 만들지 마라. 이유: Step 6의 범위다.
- 기존 테스트를 깨뜨리지 마라
