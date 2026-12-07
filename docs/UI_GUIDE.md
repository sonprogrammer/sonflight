# UI 디자인 가이드 — Son Flight

## 디자인 원칙
1. 부모님도 바로 쓸 수 있어야 한다. 큰 글자, 큰 버튼, 한 화면에 한 가지 일.
2. 가격이 주인공이다. 총액과 1인 금액이 가장 먼저 눈에 들어와야 한다.
3. 모바일 우선. 카카오톡으로 받은 공유 링크를 휴대폰에서 여는 상황이 기본. 모든 화면은 320px부터 데스크톱까지 반응형.
4. 산뜻하고 세련되게. 얇은 선, 넉넉한 여백, 둥근 모서리(카드 rounded-3xl, 버튼 rounded-full), 굵기는 semibold 위주. 추천 조합 카드의 얇은 점선만 탑승권 느낌으로 남긴다.
5. 알아들은 것을 보여준다. 대화 중에는 지금까지 이해한 조건(목적지·날짜·인원·예산)을 항상 화면 위에 보여준다.

## 화면 구성
| 화면 | 배경 | 구성 |
|------|------|------|
| 첫 화면(대화 시작 전), 로그인, 승인 대기 | 어두운 풍경(`HeroBackground`) | 가운데 정렬 큰 제목, 설명 한 줄, 큰 입력창 또는 버튼 |
| 대화, 결과, 공유, 관리자 | 밝은 미색(`paper`) | 흰 상단 바(아래 얇은 선), 조건 카드, 좌측 정렬 본문 |

- 대화 화면: 상단 바 → 조건 카드(4칸, 아직 모르는 칸은 연한 주황) → 말풍선 → 결과 → 하단 고정 입력창
  - 대화 복원: `/?c=`로 열면 말풍선·조건·마지막 결과를 그대로 보여주고, 가격은 조회 시점 기준 문구를 유지한다.
  - 결과가 나오면 조건 카드를 숨긴다(요약 블록이 대신한다). 결과 뒤에 대화를 이어 가 조건이 바뀌면 다시 보인다.
  - 새 말풍선이 생기면 그 말풍선이 화면 위쪽에 오도록 스크롤한다(애니메이션 없이).
- 결과: 검색 조건 요약(어두운 둥근 블록) → 공유 버튼 → 알약형 탭(추천 조합 / 항공권 N / 숙소 N) → 카드
  - 결과 단위 동작은 공유 하나다. `accent` 주 버튼은 공유에만 쓰고, 자리는 어느 화면이든 요약 블록 바로 아래다.
- 회원 페이지(검색 `/`, 저장함, 대화 기록, 사용자 관리)는 `src/app/(member)/layout.tsx`의 흰 상단 바를 함께 쓴다. 페이지를 옮겨도 상단 바는 그대로 있고, 로딩은 그 아래 본문에만 보인다. 첫 화면의 어두운 풍경도 이 상단 바 아래에 그린다.
- 상단 바 메뉴(`MemberNav`)는 검색 · 저장함 · 대화 기록 · 사용자 관리(관리자만) · 로그아웃으로 고정한다. 현재 페이지 메뉴는 `aria-current="page"`와 `bg-chip font-semibold text-ink` 알약으로, 나머지는 `text-muted`로 보여준다. 페이지마다 메뉴를 넣거나 빼지 않는다.
- 대화 기록 카드는 전체를 링크로 만들고, 조건 요약을 제목으로 보여준다.
- 첫 화면 배경 사진: `public/images/flightbg.png` (`HeroShell`에서 `next/image`로 표시, 위에 어둡게 덮는 층)

## AI 슬롭 안티패턴 — 하지 마라
| 금지 사항 | 이유 |
|-----------|------|
| backdrop-filter: blur() | glass morphism은 AI 템플릿의 가장 흔한 징후 |
| gradient-text, 장식용 그라데이션 배경 | AI가 만든 SaaS 랜딩의 1번 특징. 예외: 첫 화면 사진 위 가독성용 어둡게 덮는 층 |
| "Powered by AI" 배지 | 기능이 아니라 장식 |
| box-shadow 글로우 | 네온 글로우 = AI 슬롭 |
| 보라/인디고 색상 | "AI = 보라색" 클리셰 |
| 배경 gradient orb (blur-3xl 원형) | 모든 AI 랜딩 페이지에 있는 장식 |
| 왼쪽 굵은 색 테두리 카드 | 템플릿 느낌 |
| 이모지 | 아이콘은 SVG만 |
| 14px 미만 글자 | 부모님 세대가 읽기 어려움 |
| 두꺼운 검정 테두리(border-2 border-ink) | 딱딱해 보임. 테두리는 1px `line` |

## 색상 (Tailwind 토큰, `globals.css`의 `@theme`)
| 토큰 | 값 | 용도 |
|------|------|------|
| `paper` | #F7F5F1 | 앱 배경 |
| `card` | #FFFFFF | 카드, 입력창 |
| `ink` | #1C1917 | 주 텍스트, 검정 버튼, 내 말풍선 |
| `body` | #44403C | 본문 보조 |
| `muted` | #57534E | 보조 텍스트, 라벨 |
| `line` | #E7E2D9 | 카드 테두리, 구분선 |
| `line-strong` | #D6D0C4 | 입력창·보조 버튼 테두리, 점선 |
| `chip` | #ECE8E1 | 탭 바탕, 보조 배지, 예산 막대 바탕 |
| `accent` | #C2410C | 주 버튼(흰 글자), 1순위 배지 |
| `accent-soft` | #F08A4B | 어두운 배경 위 강조 글자 |
| `ask-bg` / `ask` | #FDF0E8 / #9A3412 | 아직 모르는 조건 칸 |
| `ok-bg` / `ok` | #E8F3EC / #15803D | 알아들은 조건 도장, 예산 안 |
| `bad` | #B91C1C | 예산 초과, 에러 |
| `night` | #14110E | 첫 화면 바탕 |

- 흰 글자를 `accent-soft` 위에 올리지 않는다(대비 부족). 어두운 배경의 주 버튼은 흰 알약 `bg-white text-ink`.
- 어두운 배경 위 글자는 `text-white/80`(본문), `text-white/60`(보조) 이상.

## 타이포그래피
- 본문: Pretendard 가변 폰트 (`font-sans`, npm `pretendard`를 `next/font/local`로), 기본 18px (html 112.5%)
- 숫자(가격): Pretendard `font-bold tabular-nums tracking-[-0.03em]`
- 첫 화면 강조 단어 하나: 나눔명조 ExtraBold (`font-serif`). 그 외에는 쓰지 않는다.

| 용도 | 스타일 |
|------|--------|
| 첫 화면 제목 | `text-[clamp(2.25rem,6vw,4.25rem)] font-semibold tracking-[-0.03em] leading-[1.15]` |
| 페이지 제목 | `text-3xl font-semibold tracking-[-0.03em]` |
| 섹션 제목 | `text-2xl font-semibold` |
| 카드 제목 | `text-xl font-semibold` |
| 1순위 총액 | `text-4xl font-bold tracking-[-0.03em] tabular-nums` |
| 그 외 가격 | `text-2xl`~`text-3xl font-bold tracking-[-0.03em] tabular-nums` |
| 본문 | `text-lg leading-relaxed` |
| 보조 | `text-base text-muted` |

## 컴포넌트
### 카드
```
rounded-3xl border border-line bg-card p-6 shadow-sm
추천 조합 절취선: border-t border-dashed border-line-strong
```
- 카드 안 링크는 텍스트 링크로 카드 오른쪽 아래에 둔다: 정보 `min-w-0 flex-[1_1_14rem]` + 링크 `ml-auto`, 부모 `flex flex-wrap items-end`. 링크가 여러 개면 한 줄에 나란히 둔다.
- 링크 이름은 어느 카드에서나 같다: 항공권 `항공권 예약`, 숙소 `숙소 보기`, 숙소 가격 펼치기 `예약 사이트별 가격 비교`, 사이트별 목록 안 `사이트 보기`.
- 가격은 카드 맨 위에 둔다(숙소는 사진 다음). 화면 낭독 순서는 제목이 먼저이도록 DOM 순서는 두고 `order-first`로 옮긴다.
- 카드 아래 동작 영역(저장, 메모 등)은 `border-t border-line px-6 py-4` footer에 둔다.

### 버튼 (모두 알약형, 글자는 whitespace-nowrap)
```
주:       min-h-12 rounded-full bg-accent px-5 text-lg font-semibold text-white hover:bg-ask
검정:     min-h-12 rounded-full bg-ink px-5 text-lg font-semibold text-white
보조:     min-h-12 rounded-full border border-line-strong px-5 text-lg font-semibold text-ink hover:border-ink
어두운 배경: rounded-full bg-white text-ink / border border-white/40 text-white
텍스트:   min-h-12 text-lg font-medium underline decoration-line-strong underline-offset-4 hover:decoration-ink
```

### 탭 (`src/components/ui/PillTabs.tsx`)
- 좌우 방향키·Home·End로 옮기고, Tab 키는 선택된 탭에만 멈춘다(roving tabindex).
```
목록: grid auto-cols-fr grid-flow-col gap-1 rounded-full bg-chip p-1
선택: rounded-full bg-card font-semibold shadow-sm / 나머지: font-medium text-muted
```

### 말풍선
```
내 말:  rounded-3xl rounded-br-md bg-ink px-5 py-3.5 text-lg text-white (오른쪽)
답변:   rounded-3xl rounded-tl-md border border-line bg-card px-5 py-3.5 shadow-sm (왼쪽, 검정 원형 아이콘과 "Son Flight" 이름)
도장:   rounded-full bg-ok-bg px-2.5 text-sm font-medium text-ok
```

### 입력창
```
대화: rounded-full border border-line-strong bg-card shadow-sm focus-within:border-ink, 안에 보내기 버튼(bg-accent)
첫 화면: rounded-2xl border border-white/15 bg-black/45, 안에 찾아보기 버튼(bg-white text-ink)
버튼은 flex-none whitespace-nowrap, 입력은 flex-1 min-w-0 (좁은 화면에서 버튼 글자가 줄바꿈되지 않게)
```

## 레이아웃
- 본문 너비: `max-w-3xl mx-auto px-4`, 첫 화면 본문은 `max-w-[760px]` 가운데 정렬
- 간격: 카드 간 `gap-4`, 섹션 간 `space-y-8`
- 터치 영역: 모든 클릭 요소 최소 44px, 주요 버튼 48px 이상
- 조건 카드: 모바일 2×2, `sm` 이상 4칸 한 줄

## 숫자·날짜 표기
- 금액: `1,850,000원`, 옆에 `(1인 925,000원)`
- 조건 카드: 날짜 `12월 27일~30일`, 예산 `200만원`
- 날짜: `12월 27일(일)`
- 비행: `09:10 인천 → 11:35 나리타 · 직항 · 2시간 25분`
- 결과 상단에 `○월 ○일 ○○:○○ 조회 기준 가격`

## 애니메이션
- 로딩 스피너만 허용. `motion-reduce:animate-none`을 함께 쓴다.

## 아이콘
- SVG 인라인, strokeWidth 1.5, 장식은 `aria-hidden`
- 아이콘만 있는 버튼 금지. 항상 글자와 함께
