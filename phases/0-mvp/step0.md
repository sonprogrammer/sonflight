# Step 0: project-setup

## 읽어야 할 파일

먼저 아래 파일들을 읽고 프로젝트의 아키텍처와 설계 의도를 파악하라:

- `/AGENTS.md`
- `/docs/ARCHITECTURE.md`
- `/docs/ADR.md`
- `/docs/UI_GUIDE.md`
- `/.gitignore`
- `/.codex/hooks.json` (Stop 훅이 `npm run lint && npm run build && npm run test`를 실행한다)

## 작업

Next.js 프로젝트 골격과 테스트 환경을 만든다. 기능 코드는 만들지 않는다.

1. **Next.js 생성**
   - 이 디렉토리에는 이미 `AGENTS.md`, `docs/`, `scripts/`, `phases/`, `.codex/`, `.agents/`, `.gitignore`가 있다. `create-next-app`을 현재 디렉토리에 직접 실행하면 충돌할 수 있으므로, 프로젝트 밖 임시 디렉토리에 생성한 뒤 필요한 파일만 옮겨라.
   - 옵션: TypeScript, ESLint, Tailwind CSS, App Router, `src/` 디렉토리, import alias `@/*`, 패키지 매니저 npm.
   - 기존 `.gitignore`는 덮어쓰지 말고 create-next-app의 항목을 병합하라. `.env`, `.env*.local`이 무시되도록 하라. `.env.example`은 무시되면 안 된다.
   - `tsconfig.json`의 `strict: true` 유지.

2. **Vitest 설정**
   - devDependencies: `vitest`, `@vitejs/plugin-react`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `vite-tsconfig-paths`(또는 alias 직접 설정).
   - `vitest.config.ts`: environment `jsdom`, `@/` → `src/` alias, setup 파일에서 `@testing-library/jest-dom/vitest` import.
   - 테스트 파일 위치: 대상 파일 옆 `*.test.ts(x)`.
   - `package.json` scripts: `"test": "vitest run"`, `"test:watch": "vitest"`. `dev`, `build`, `lint`는 Next 기본 유지.
   - `npm run lint`가 vitest 설정 파일이나 테스트 파일 때문에 실패하지 않게 하라.

3. **기본 레이아웃 (UI_GUIDE.md 준수)**
   - `src/app/layout.tsx`: `<html lang="ko">`, 기본 글자 크기 18px, 시스템 폰트 스택(Apple SD Gothic Neo, Malgun Gothic, sans-serif), 흰 배경, `text-neutral-900`. 메타데이터 title은 "여행 검색".
   - create-next-app이 넣은 Google 폰트(Geist 등), 기본 데모 마크업, 다크모드 CSS, 기본 이미지(`public/*.svg`)는 제거하라.
   - `src/app/page.tsx`: `max-w-3xl px-4` 안에 제목 "여행 검색" 한 줄만 두는 자리표시자.

4. **스모크 테스트**
   - `src/app/page.test.tsx`: 홈 페이지가 "여행 검색" 제목을 렌더링하는지 확인.

5. **`.env.example`**
   - `docs/ARCHITECTURE.md`의 "환경변수" 목록을 값 없이(또는 예시 값으로) 작성. `LLM_BASE_URL=https://api.groq.com/openai/v1`, `LLM_MODEL=openai/gpt-oss-120b`, `DAILY_SEARCH_LIMIT=20`은 예시 값을 넣어라.

6. **디렉토리 자리 만들기**: `src/components`, `src/types`, `src/lib`, `src/services`, `tests/fixtures`는 실제 파일이 생길 때 만들어지므로 빈 디렉토리나 `.gitkeep`은 만들지 마라.

## Acceptance Criteria

```bash
npm run lint
npm run build
npm run test
```

## 검증 절차

1. 위 AC 커맨드를 실행한다.
2. 아키텍처 체크리스트를 확인한다:
   - ARCHITECTURE.md 디렉토리 구조(`src/app` 등)를 따르는가?
   - ADR 기술 스택(Next.js App Router, TS strict, Tailwind, Vitest)을 벗어나지 않았는가?
   - `.env.example`이 git에 포함되고 `.env`는 무시되는가? (`git check-ignore .env` 로 확인)
3. 결과에 따라 `phases/0-mvp/index.json`의 해당 step을 업데이트한다:
   - 성공 → `"status": "completed"`, `"summary": "산출물 한 줄 요약"`
   - 수정 3회 시도 후에도 실패 → `"status": "error"`, `"error_message": "구체적 에러 내용"`
   - 사용자 개입 필요 → `"status": "blocked"`, `"blocked_reason": "구체적 사유"` 후 즉시 중단

## 금지사항

- `docs/`, `AGENTS.md`, `scripts/`, `phases/`, `.codex/`, `.agents/`의 기존 파일을 지우거나 덮어쓰지 마라. 이유: 하네스와 설계 문서가 사라진다.
- Supabase, openai, zod 등 이후 step의 의존성을 미리 설치하지 마라. 이유: 각 step이 필요할 때 추가한다.
- 다크모드, 보라/인디고 색상, 그라데이션을 넣지 마라. 이유: UI_GUIDE.md 위반.
- 기존 테스트를 깨뜨리지 마라
