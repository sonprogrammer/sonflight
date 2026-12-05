import { ChatPanel } from "@/components/chat/ChatPanel";
import { redirect } from "next/navigation";
import { getUserAccess } from "@/services/supabase/access";
import { createSupabaseAdminClient } from "@/services/supabase/admin";
import { createSupabaseServerClient } from "@/services/supabase/server";

export default async function Home() {
  const db = await createSupabaseServerClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login");
  const access = await getUserAccess(createSupabaseAdminClient(), user.id);
  if (!access?.approved) redirect("/pending");

  return (
    <main className="mx-auto max-w-3xl space-y-8 px-4 py-8">
      <h1 className="text-3xl font-bold text-neutral-900">여행 검색</h1>
      {access.role === "admin" && <a href="/admin/users" className="text-lg text-[#1d5fd1] underline">사용자 관리</a>}
      <ChatPanel />
    </main>
  );
}
