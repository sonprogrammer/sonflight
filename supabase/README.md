# Supabase 스키마 적용

Supabase 프로젝트를 만든 뒤 `migrations/0001_init.sql`을 대시보드 SQL Editor에 붙여넣고 실행한다. Supabase CLI를 사용하는 경우 프로젝트를 연결한 뒤 `supabase db push`로 적용할 수 있다.

허용 이메일은 소문자로 저장한다. SQL Editor에서 추가하는 예시:

```sql
insert into public.allowed_emails (email)
values (lower(btrim('Family@Example.com')));
```

이 마이그레이션은 로컬 파일만 작성하며 실제 프로젝트에는 자동 적용되지 않는다.
