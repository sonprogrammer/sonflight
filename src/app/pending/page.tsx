import { redirect } from "next/navigation";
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
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <h1 className="text-3xl font-bold text-neutral-900">승인 대기 중입니다</h1>
      <p className="text-lg text-neutral-800">{access
        ? "로그인되었습니다. 관리자가 이용을 승인하면 여행 검색을 시작할 수 있어요."
        : "계정 등록을 마치려면 로그아웃한 뒤 다시 로그인해 주세요."}</p>
      {access && <a href="/pending" className="block text-lg text-[#1d5fd1] underline">승인 상태 새로고침</a>}
      <form action="/auth/signout" method="post">
        <button type="submit" className="min-h-12 text-lg text-[#1d5fd1] underline">{access ? "로그아웃" : "다시 로그인"}</button>
      </form>
    </main>
  );
}
