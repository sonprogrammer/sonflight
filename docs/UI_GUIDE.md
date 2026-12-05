# UI 디자인 가이드

## 디자인 원칙
1. 부모님도 바로 쓸 수 있어야 한다. 큰 글자, 큰 버튼, 한 화면에 한 가지 일.
2. 가격이 주인공이다. 총액과 1인 금액이 가장 먼저 눈에 들어와야 한다.
3. 모바일 우선. 카카오톡으로 받은 공유 링크를 휴대폰에서 여는 상황이 기본.

## AI 슬롭 안티패턴 — 하지 마라
| 금지 사항 | 이유 |
|-----------|------|
| backdrop-filter: blur() | glass morphism은 AI 템플릿의 가장 흔한 징후 |
| gradient-text (배경 그라데이션 텍스트) | AI가 만든 SaaS 랜딩의 1번 특징 |
| "Powered by AI" 배지 | 기능이 아니라 장식. 사용자에게 가치 없음 |
| box-shadow 글로우 애니메이션 | 네온 글로우 = AI 슬롭 |
| 보라/인디고 브랜드 색상 | "AI = 보라색" 클리셰 |
| 모든 카드에 동일한 rounded-2xl | 균일한 둥근 모서리는 템플릿 느낌 |
| 배경 gradient orb (blur-3xl 원형) | 모든 AI 랜딩 페이지에 있는 장식 |
| 14px 미만 글자 | 부모님 세대가 읽기 어려움 |

## 색상
### 배경
| 용도 | 값 |
|------|------|
| 페이지 | #ffffff |
| 카드 | #ffffff + border #d4d4d4 |
| 강조 영역(추천 조합) | #f0f6ff |

### 텍스트
| 용도 | 값 |
|------|------|
| 주 텍스트 | text-neutral-900 |
| 본문 | text-neutral-800 |
| 보조 | text-neutral-600 |
| 비활성 | text-neutral-500 (본문에는 쓰지 않음) |

### 데이터/시맨틱 색상
| 용도 | 값 |
|------|------|
| 주 색상(버튼·링크) | #1d5fd1 |
| 예산 내/성공 | #15803d |
| 예산 초과/에러 | #b91c1c |
| 중립 | #525252 |

## 컴포넌트
### 카드
```
rounded-lg bg-white border border-neutral-300 p-5
```

### 버튼
```
Primary: min-h-12 rounded-md bg-[#1d5fd1] px-5 text-lg font-semibold text-white hover:bg-[#174ea8]
Text:    min-h-12 text-lg text-[#1d5fd1] underline-offset-4 hover:underline
```

### 입력 필드
```
min-h-14 rounded-md bg-white border-2 border-neutral-400 px-4 text-lg focus:border-[#1d5fd1] focus:outline-none
```

## 레이아웃
- 전체 너비: max-w-3xl, 좌우 패딩 px-4
- 정렬: 좌측 정렬 기본
- 간격: 카드 간 gap-4, 섹션 간 space-y-8
- 터치 영역: 모든 클릭 요소 최소 48px

## 타이포그래피
- 기본 글자 크기 18px (html font-size 112.5% 또는 text-lg 기본)
- 폰트: 시스템 폰트 스택 (Apple SD Gothic Neo, Malgun Gothic, sans-serif)

| 용도 | 스타일 |
|------|--------|
| 페이지 제목 | text-3xl font-bold text-neutral-900 |
| 섹션 제목 | text-2xl font-bold text-neutral-900 |
| 카드 제목 | text-xl font-semibold text-neutral-900 |
| 가격(강조) | text-2xl font-bold tabular-nums text-neutral-900 |
| 본문 | text-lg text-neutral-800 leading-relaxed |
| 보조 | text-base text-neutral-600 |

## 숫자·날짜 표기
- 금액: `1,850,000원` 형식, 옆에 `(1인 925,000원)` 보조 표기
- 날짜: `12월 27일(일)` 형식
- 비행: `09:10 인천 → 11:35 나리타 · 직항 · 2시간 25분`
- 결과 상단에 `○월 ○일 ○시 조회 기준 가격` 표시

## 애니메이션
- 로딩 표시(스피너 또는 "검색 중..." 텍스트)만 허용
- 그 외 애니메이션 금지

## 아이콘
- SVG 인라인, strokeWidth 1.5
- 아이콘만 있는 버튼 금지. 항상 글자와 함께
