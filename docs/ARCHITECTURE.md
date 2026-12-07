# 아키텍처

## 디렉토리 구조
```
src/
├── app/
│   ├── page.tsx                 # 메인: 대화 입력 + 결과
│   ├── login/page.tsx           # 로그인
│   ├── auth/callback/route.ts   # Supabase OAuth 콜백 + 승인 상태 등록
│   ├── pending/page.tsx         # 승인 대기
│   ├── admin/users/page.tsx     # 관리자 승인 화면
│   ├── s/[id]/page.tsx          # 공유 결과 (읽기 전용, 비로그인 허용)
│   └── api/
│       ├── chat/route.ts        # 대화 1턴: 조건 추출 → 되묻기 or 검색
│       └── hotels/[token]/route.ts  # 숙소 예약 사이트별 가격 상세
├── components/                  # UI 컴포넌트
├── types/                       # 도메인 타입 (TripQuery, FlightOffer, HotelOffer, Combo)
├── lib/                         # 순수 로직: 조건 병합/검증, 추천 조합, 포맷터, 캐시 키
└── services/
    ├── llm/                     # OpenAI 호환 클라이언트 (Groq/Gemini)
    ├── providers/               # FlightProvider, HotelProvider 인터페이스 + SerpApi 구현
    └── supabase/                # Supabase 클라이언트(서버/브라우저), 저장소 함수
supabase/migrations/             # SQL 마이그레이션
tests/fixtures/                  # SerpApi·LLM 응답 샘플 JSON
```

## 패턴
- Server Components 기본. 입력창·대화 등 인터랙션이 필요한 곳만 Client Component.
- 외부 API(SerpApi, LLM, Supabase)는 `services/`에서만 호출하고, 호출은 서버(API 라우트/서버 컴포넌트)에서만 한다.
- 데이터 소스는 `FlightProvider` / `HotelProvider` 인터페이스 뒤에 둔다. 앱 코드는 SerpApi를 직접 알지 못한다.
- `lib/`는 외부 I/O 없는 순수 함수만 둔다 → 단위 테스트 대상.

## 데이터 흐름
```
사용자 입력
 → POST /api/chat { conversationId?, message }
 → 로그인·승인 사용자 확인, 일일 사용량 확인
 → LLM: 이전 TripQuery + 새 메시지 → 갱신된 TripQuery(JSON, zod 검증)
 → 필수 정보 부족?  ─ 예 → { type: "question", text } 반환
                   └ 아니오 ↓
 → 캐시 확인(search_cache) → 없으면 FlightProvider·HotelProvider 병렬 호출 → 캐시 저장(6시간)
 → lib/combine: 예산 범위에 맞춰 추천 조합 2~3개 생성
 → searches 테이블에 저장(공유 id 발급)
 → { type: "results", query, flights, hotels, combos, shareId } 반환
 → UI 렌더링
```

## 데이터 모델 (Supabase Postgres)
| 테이블 | 용도 | 주요 컬럼 |
|---|---|---|
| user_access | 관리자 역할·사용 승인 | user_id (PK), email, role, approved |
| conversations | 대화 상태 | id, user_id, query (jsonb), messages (jsonb), last_search_id, updated_at |
| searches | 검색 결과 스냅샷(공유용) | id (추측 불가한 랜덤), user_id, query, results (jsonb), created_at |
| search_cache | API 응답 캐시 | key (PK), payload (jsonb), expires_at |
| usage_daily | 사용자별 일일 검색 횟수 | user_id, date, count (PK: user_id+date) |

- RLS 사용: 사용자는 자기 user_access를 읽고 자기 conversations/searches만 읽기·쓰기. 승인 상태 변경은 관리자 역할을 서버에서 검증한 뒤 service role로 처리한다. 공유 페이지는 서버에서 service role로 id 단건 조회.
- 지난 여행 대화는 목록 조회 때 지운다.

## 상태 관리
- 서버 상태: DB(conversations)에 대화 상태와 현재 TripQuery 저장. 새로고침해도 이어짐.
- 클라이언트 상태: 입력 중 텍스트, 로딩, 펼침 여부 등 useState로 충분. 전역 상태 라이브러리 쓰지 않는다.

## 환경변수
```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY     # 서버 전용
INITIAL_ADMIN_EMAIL           # 서버 전용, 최초 관리자 이메일
SERPAPI_API_KEY               # 서버 전용
LLM_BASE_URL                  # 예: https://api.groq.com/openai/v1
LLM_API_KEY                   # 서버 전용
LLM_MODEL                     # 예: openai/gpt-oss-120b
DAILY_SEARCH_LIMIT            # 기본 20
```
