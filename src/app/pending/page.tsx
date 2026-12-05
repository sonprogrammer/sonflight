import { redirect } from "next/navigation";
import { AppHeader } from "@/components/layout/AppHeader";
import { HeroShell } from "@/components/layout/HeroShell";
import { getUserAccess } from "@/services/supabase/access";
import { createSupabaseAdminClient } from "@/services/supabase/admin";
import { createSupabaseServerClient } from "@/services/supabase/server";

export default async function PendingPage() {
  const db = await createSupabaseServerClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login");
  const access = await getUserAccess(createSupabaseAdminClient(), user.id);
  if (access?.approved) redirect("/");

  return (
    <HeroShell header={<AppHeader variant="hero" />}>
      <h1 className="text-[clamp(2rem,5vw,3.5rem)] leading-[1.15] font-semibold tracking-[-0.03em] text-balance">승인 대기 중입니다</h1>
      <p className="max-w-xl text-lg leading-relaxed text-pretty text-white/80">{access
        ? "로그인되었습니다. 관리자가 이용을 승인하면 여행 검색을 시작할 수 있어요."
        : "계정 등록을 마치려면 로그아웃한 뒤 다시 로그인해 주세요."}</p>
      <div className="flex w-full max-w-sm flex-col gap-3">
        {access && <a href="/pending" className="flex min-h-14 items-center justify-center rounded-full bg-white px-5 text-lg font-semibold text-ink hover:bg-paper">승인 상태 새로고침</a>}
        <form action="/auth/signout" method="post">
          <button type="submit" className="min-h-14 w-full rounded-full border border-white/40 px-5 text-lg font-medium text-white hover:border-white">{access ? "로그아웃" : "다시 로그인"}</button>
        </form>
      </div>
    </HeroShell>
  );
}
