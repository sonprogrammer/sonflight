# 프로젝트: tour (자연어 여행 검색)

## 기술 스택
- Next.js 15+ (App Router), Vercel 배포
- TypeScript strict mode
- Tailwind CSS
- Supabase (Auth: 구글·카카오, Postgres)
- SerpApi (Google Flights / Google Hotels)
- LLM: OpenAI 호환 API (`openai` SDK, 기본 Groq) + zod 검증
- 테스트: Vitest + Testing Library

## 아키텍처 규칙
- CRITICAL: SerpApi·LLM·Supabase 호출은 `src/services/`에서만, 서버(API 라우트/서버 컴포넌트)에서만 한다. 클라이언트 컴포넌트에서 외부 API를 직접 호출하지 말 것.
- CRITICAL: API 키(SERPAPI_API_KEY, LLM_API_KEY, SUPABASE_SERVICE_ROLE_KEY)는 `NEXT_PUBLIC_` 접두사를 붙이거나 클라이언트 번들에 포함하지 말 것.
- CRITICAL: 앱 코드는 `FlightProvider`/`HotelProvider` 인터페이스에만 의존한다. SerpApi 응답 형식이 `src/services/providers/serpapi/` 밖으로 새어 나가면 안 된다.
- CRITICAL: LLM 출력은 항상 zod로 검증한다. 날짜·박수·예산·조합 계산은 LLM이 아니라 `src/lib/`의 순수 함수로 한다.
- CRITICAL: 검색 API 호출 전 허용 사용자 확인과 일일 사용량 한도 확인을 반드시 거친다.
- 테스트에서 실제 네트워크 호출 금지. 외부 응답은 `tests/fixtures/`의 JSON을 쓴다.
- 컴포넌트는 `src/components/`, 타입은 `src/types/`, 순수 로직은 `src/lib/`에 둔다.
- UI는 `docs/UI_GUIDE.md`를 따른다 (큰 글자, 밝은 배경, 모바일 우선).

## 개발 프로세스
- CRITICAL: 새 기능 구현 시 반드시 테스트를 먼저 작성하고, 테스트가 통과하는 구현을 작성할 것 (TDD)
- 커밋 메시지는 conventional commits 형식을 따를 것 (feat:, fix:, docs:, refactor:)

## 명령어
npm run dev      # 개발 서버
npm run build    # 프로덕션 빌드
npm run lint     # ESLint
npm run test     # 테스트 (vitest run)

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
