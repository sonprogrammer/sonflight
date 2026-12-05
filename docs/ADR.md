# Architecture Decision Records

## 철학
가족이 실제로 쓰는 작은 도구. 무료/저비용 우선, 외부 의존성 최소화, 작동하는 최소 구현.
데이터 소스와 LLM은 언제든 바꿀 수 있게 경계만 분리하고, 그 이상의 추상화는 하지 않는다.

---

### ADR-001: Next.js App Router + TypeScript strict + Tailwind
**결정**: Next.js(App Router), TypeScript strict, Tailwind CSS, Vercel 배포.
**이유**: 화면과 서버 API를 한 프로젝트에서 처리. Vercel 무료 플랜으로 배포 간단.
**트레이드오프**: Vercel 함수 실행 시간 제한 → 검색 호출은 병렬로 짧게 유지해야 함.

### ADR-002: 데이터 소스는 SerpApi (Google Flights / Google Hotels)
**결정**: 항공·숙소 모두 SerpApi로 조회. `FlightProvider`/`HotelProvider` 인터페이스 뒤에 구현.
**이유**: Amadeus Self-Service 종료, Kiwi 초대제, Hotellook 종료, Booking/Agoda는 제휴 승인 필요.
구글 결과는 여러 예약 사이트가 직접 보낸 가격을 모아 보여주므로 "여러 여행사 비교"라는 목표에 가장 가깝다. 상세는 `docs/API_RESEARCH.md`.
**트레이드오프**: 공식 API가 아님(수집 대행 서비스). 단일 업체 의존. 무료 월 250회 이후 유료.
→ 캐시(6시간) + 사용자별 일일 한도로 호출 수 억제. 공개 서비스로 확장 시 재검토.

### ADR-003: 인증·DB는 Supabase, 허용 이메일 목록
**결정**: Supabase Auth(구글·카카오) + Supabase Postgres. `allowed_emails`에 없는 계정은 로그인 콜백에서 거부.
**이유**: 한 서비스로 인증과 DB 해결, 무료 플랜 충분. API 비용을 내가 부담하므로 사용자 제한 필요.
**트레이드오프**: Supabase 종속. 사용자 추가는 DB에 이메일을 직접 넣어야 함(관리 화면 없음).

### ADR-004: LLM은 OpenAI 호환 API 하나로 (기본 Groq, Gemini로 전환 가능)
**결정**: `openai` SDK를 `LLM_BASE_URL`/`LLM_MODEL` 환경변수로 설정해 사용. 기본은 Groq 무료 플랜.
**이유**: 무료 사용이 목표. Groq 무료 한도(약 하루 1,000회)가 가족 사용에 충분. Gemini도 OpenAI 호환 엔드포인트가 있어 설정만 바꾸면 전환 가능.
**트레이드오프**: 자동 장애 전환(fallback) 없음. 무료 모델 목록·한도가 예고 없이 바뀔 수 있음.
LLM 출력은 신뢰하지 않고 항상 zod로 검증한다.

### ADR-005: 날짜·예산 계산은 코드로, LLM은 추출만
**결정**: LLM은 자연어 → TripQuery 변경분 추출만 담당. 날짜 해석 기준일 주입, 박수 계산, 빠진 정보 판단, 되묻는 문장(템플릿), 예산 필터·조합 생성은 `lib/`의 순수 함수로.
**이유**: 무료 모델의 계산 실수를 막고 테스트 가능하게. 되묻기를 템플릿으로 하면 LLM 호출이 턴당 1회로 줄어든다.
**트레이드오프**: "12월 말" 같은 모호한 표현은 되묻는 횟수가 늘어날 수 있음.

### ADR-006: 예약은 외부 링크, 공유는 저장된 스냅샷
**결정**: 예약은 구글 항공/호텔 페이지 또는 예약 사이트 링크로 이동. 공유 링크 `/s/{id}`는 저장된 결과만 보여주고 API를 재호출하지 않는다.
**이유**: 결제·환불 책임 없음. 공유 페이지가 API 비용을 발생시키지 않음.
**트레이드오프**: 공유된 가격은 저장 시점 기준이라 오래되면 달라짐 → 화면에 조회 시각 표시.

### ADR-007: 테스트는 Vitest, 외부 API는 fixture로
**결정**: Vitest + Testing Library. SerpApi·LLM 응답은 `tests/fixtures/`의 JSON으로 대체. 테스트에서 실제 네트워크 호출 금지.
**이유**: TDD 필수 규칙. 무료 한도 소모 방지, 결정적 테스트.
**트레이드오프**: 실제 응답 형식 변화는 테스트로 못 잡음 → fixture는 실제 응답을 기반으로 만든다.
