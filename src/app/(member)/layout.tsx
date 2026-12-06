import { AppHeader } from "@/components/layout/AppHeader";
import { MemberNav } from "@/components/layout/MemberNav";
import { getUserAccess } from "@/services/supabase/access";
import { createSupabaseAdminClient } from "@/services/supabase/admin";
import { createSupabaseServerClient } from "@/services/supabase/server";

// 헤더를 레이아웃에 두어 페이지를 옮겨도 다시 그려지지 않게 한다. 접근 확인은 각 페이지가 한다.
export default async function MemberLayout({ children }: { children: React.ReactNode }) {
  const db = await createSupabaseServerClient();
  const { data: { user } } = await db.auth.getUser();
  const access = user ? await getUserAccess(createSupabaseAdminClient(), user.id) : null;

  return <div className="flex min-h-dvh flex-col">
    <AppHeader variant="bar"><MemberNav isAdmin={access?.role === "admin"} /></AppHeader>
    {children}
  </div>;
}
