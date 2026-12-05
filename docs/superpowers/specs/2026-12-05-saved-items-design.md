# 저장함(추천 조합·항공권·숙소 저장) 설계

## 목적

여러 번 검색하면서 마음에 드는 추천 조합·항공권·숙소를 저장해 두고, 같은 여행끼리 모아 가격을 비교한다. 저장한 가격은 검색 시점 스냅샷이며 다시 조회하지 않는다(SerpApi 호출·일일 한도 소모 없음).

## 사용자 흐름

1. 내 검색 결과(메인 화면)와 공유 페이지 `/s/{id}`의 각 카드에 저장 토글 버튼이 있다. 공유 페이지에서는 로그인한 승인 사용자에게만 보인다. 이미 저장한 항목은 "저장됨"으로 표시되고 누르면 저장 해제된다.
2. 헤더의 "저장함" 링크로 `/saved`에 들어간다. 여행 묶음 목록이 출발일 순으로 보이고, 묶음마다 추천 조합/항공권/숙소 탭이 있다. 탭 안 항목은 가격 낮은 순이다.
3. 각 항목에는 "오늘 가격" 또는 "N일 전 가격"을 표시하고, 메모 편집, 저장 해제, 원래 검색 결과(`/s/{searchId}`)로 이동 링크를 둔다.
4. 묶음마다 공유 버튼이 있다. 링크 `/t/{shareId}`는 로그인 없이 읽기 전용으로 볼 수 있고 메모도 보인다. 공유 버튼 옆에 "메모도 함께 공개돼요"를 안내한다.

## 규칙

- **여행 묶음 기준:** 목적지 이름 + 출발일 + 귀국일 + 인원. 예산·직항 조건이 달라도 같은 여행이다. 이 네 값이 없는 검색 결과는 저장할 수 없다.
- **중복:** 같은 여행 안에서 같은 항목은 한 번만 저장된다. 항목 식별 키는 `src/lib/`의 순수 함수로 만든다. 항공권은 항공사·출발/도착 공항·시각(가격 제외), 숙소는 `propertyToken`(없으면 이름), 조합은 항공권 키 + 숙소 키(라벨 제외)다.
- **조합 저장:** 조합은 하나의 항목으로 저장한다. 구성 항공권·숙소를 따로 저장하지 않는다.
- **공유:** 실시간 보기다. 링크를 보낸 뒤 추가·삭제·메모 변경도 반영된다. 묶음의 마지막 항목을 지우면 묶음과 공유 링크도 사라진다.
- **지난 여행:** 출발일(KST 기준)이 오늘보다 이전인 묶음은 저장함을 불러올 때 삭제한다. 공유 페이지도 지난 여행은 찾을 수 없음으로 처리한다.
- **개수 제한:** 없음. 메모는 200자까지.

## 데이터와 보안

- 마이그레이션 `0004_saved_items.sql`
  - `saved_trips(id uuid pk, user_id, trip_key text, query jsonb, depart_date date, share_id text unique, created_at)`, `unique(user_id, trip_key)`
  - `saved_items(id uuid pk, trip_id → saved_trips on delete cascade, user_id, kind text check in ('combo','flight','hotel'), item_key text, search_id text → searches, payload jsonb, price_krw bigint, searched_at timestamptz, memo text default '' check length ≤ 200, created_at)`, `unique(trip_id, kind, item_key)`
  - RLS: 사용자는 자기 행만 select/insert/update/delete. 공유 페이지 조회는 service role로 한다.
- 저장 요청은 `{ searchId, kind, itemKey }`만 받는다. 서버가 `searches`에서 결과를 읽어 해당 항목을 찾고, 가격·내용은 DB의 스냅샷에서 가져온다(클라이언트가 보낸 가격을 믿지 않는다).
- 모든 저장 API는 로그인 + 승인 확인 후 처리한다. DB 호출은 `src/services/supabase/saved.ts`에만 둔다.

## API

- `GET /api/saved/status?searchId=` → 이 검색의 여행 묶음에 저장된 `{ kind, itemKey, id }[]`
- `POST /api/saved` `{ searchId, kind, itemKey }` → `{ id }`
- `PATCH /api/saved/items/{id}` `{ memo }`
- `DELETE /api/saved/items/{id}`

## 검증

테스트를 먼저 작성한다. 항목 키·여행 키·"N일 전" 계산(순수 함수), 저장소 함수(가짜 Supabase 클라이언트), API의 401/403/400/404와 서버 측 스냅샷 사용, 저장 버튼 토글, 저장함 화면의 정렬·메모·삭제, 공유 페이지의 읽기 전용 표시를 검증한다. `npm test`, `npm run lint`, `npm run build`로 확인하고, 마이그레이션 적용 후 실제 저장은 수동으로 확인한다.

## 제외

가격 재조회·변동 추적, 사용자 정의 폴더, 비교표, 저장 항목으로 조합 직접 구성, 개별 항목 공유.
