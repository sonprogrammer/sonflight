# 개발 환경 설정

1. [Supabase](https://supabase.com/)에서 프로젝트를 만들고 Project URL, anon key, service role key를 확인합니다. service role key는 서버 환경변수로만 사용합니다.
2. Supabase SQL Editor에서 `supabase/migrations/0001_init.sql`, `supabase/migrations/0002_user_access.sql`을 순서대로 실행합니다.
3. Supabase Authentication → Providers에서 Google과 Kakao를 활성화합니다. 각 개발자 콘솔에서 앱을 만들고 Client ID와 Client Secret을 발급받아 Supabase에 입력합니다. 각 콘솔의 OAuth Redirect URL에는 Supabase가 안내하는 `https://<project-ref>.supabase.co/auth/v1/callback`을 등록합니다. Supabase Authentication → URL Configuration에는 개발용 `http://localhost:3000/auth/callback`을 Redirect URLs에 추가합니다. 카카오에서는 이메일 동의 항목을 **필수**로 설정해야 허용 목록 검사가 가능합니다.
4. `.env.example`을 `.env.local`로 복사하고 Supabase URL·anon key·service role key와 `INITIAL_ADMIN_EMAIL`을 채웁니다. 초기 관리자 이메일은 확인된 Google·Kakao 계정의 이메일이어야 합니다. 다른 API 키도 해당 기능을 사용할 때 입력합니다. `.env.local`은 커밋하지 않습니다.
5. `npm install` 후 `npm run dev`를 실행하고 `http://localhost:3000/login`에 접속합니다. 초기 관리자가 먼저 로그인하면 관리자 역할과 승인 상태가 생성됩니다. 이미 일반 사용자로 등록된 계정은 환경 변수 변경만으로 관리자가 되지 않습니다.
6. 다른 사용자는 로그인 후 승인 대기 화면을 봅니다. 관리자는 `/admin/users`에서 계정을 승인하거나 승인을 취소합니다. 사용자는 승인 후 대기 화면을 새로고침하면 여행 검색에 들어갈 수 있습니다. 기존 `allowed_emails` 등록은 필요하지 않습니다.
