# Supabase 스키마 적용

Supabase 프로젝트를 만든 뒤 `migrations/` 폴더의 SQL 파일(`0001_init.sql`부터 `0004_saved_items.sql`까지)을 번호 순서대로 대시보드 SQL Editor에서 실행한다. Supabase CLI를 사용하는 경우 프로젝트를 연결한 뒤 `supabase db push`로 적용할 수 있다.

새 사용자는 OAuth 콜백에서 `user_access`에 승인 대기로 등록된다. `INITIAL_ADMIN_EMAIL`에 지정한 확인된 계정으로 처음 로그인하면 관리자 역할이 생성되고, `/admin/users`에서 다른 사용자를 승인할 수 있다. 기존 `allowed_emails` 테이블은 새 로그인 흐름에서 사용하지 않는다.

이 마이그레이션은 로컬 파일만 작성하며 실제 프로젝트에는 자동 적용되지 않는다.
