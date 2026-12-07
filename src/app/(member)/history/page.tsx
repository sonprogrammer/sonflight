import Link from "next/link";
import { redirect } from "next/navigation";
import { ConversationList } from "@/components/history/ConversationList";
import { kstToday } from "@/lib/saved";
import { getUserAccess } from "@/services/supabase/access";
import { createSupabaseAdminClient } from "@/services/supabase/admin";
import { listConversations } from "@/services/supabase/repo";
import { createSupabaseServerClient } from "@/services/supabase/server";

export default async function HistoryPage() {
  const db = await createSupabaseServerClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login");
  const access = await getUserAccess(createSupabaseAdminClient(), user.id);
  if (!access?.approved) redirect("/pending");

  const items = await listConversations(db, user.id, kstToday(new Date()));

  return <main className="mx-auto w-full max-w-3xl space-y-8 px-4 py-8">
    <h1 className="text-3xl font-semibold tracking-[-0.03em]">대화 기록</h1>
    <div className="space-y-4">
      <p className="text-lg leading-relaxed text-body">여행 날짜가 지난 대화는 자동으로 지워져요.</p>
      {items.length === 0 ? <div className="space-y-4">
        <p className="text-lg leading-relaxed text-body">아직 이어 갈 대화가 없어요.</p>
        <Link href="/" className="flex min-h-14 items-center justify-center rounded-full bg-accent px-5 text-lg font-semibold text-white hover:bg-ask">여행 검색하러 가기</Link>
      </div> : <ConversationList items={items} />}
    </div>
  </main>;
}
