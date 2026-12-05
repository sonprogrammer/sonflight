# 개발 환경 설정

1. [Supabase](https://supabase.com/)에서 프로젝트를 만들고 Project URL, anon key, service role key를 확인합니다. service role key는 서버 환경변수로만 사용합니다.
2. Supabase SQL Editor에서 `supabase/migrations/0001_init.sql`을 실행합니다.
3. Supabase Authentication → Providers에서 Google과 Kakao를 활성화합니다. 각 개발자 콘솔에서 앱을 만들고 Client ID와 Client Secret을 발급받아 Supabase에 입력합니다. 각 콘솔의 OAuth Redirect URL에는 Supabase가 안내하는 `https://<project-ref>.supabase.co/auth/v1/callback`을 등록합니다. Supabase Authentication → URL Configuration에는 개발용 `http://localhost:3000/auth/callback`을 Redirect URLs에 추가합니다. 카카오에서는 이메일 동의 항목을 **필수**로 설정해야 허용 목록 검사가 가능합니다.
4. Supabase SQL Editor에서 허용할 이메일을 등록합니다. 예: `insert into public.allowed_emails (email) values ('family@example.com');`
5. `.env.example`을 `.env.local`로 복사하고 Supabase URL·anon key·service role key를 채웁니다. 다른 API 키도 해당 기능을 사용할 때 입력합니다. `.env.local`은 커밋하지 않습니다.
6. `npm install` 후 `npm run dev`를 실행하고 `http://localhost:3000/login`에 접속합니다.
