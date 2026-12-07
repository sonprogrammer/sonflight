import { ChatPanel } from "@/components/chat/ChatPanel";
import { redirect } from "next/navigation";
import { getUserAccess } from "@/services/supabase/access";
import { createSupabaseAdminClient } from "@/services/supabase/admin";
import { createSupabaseServerClient } from "@/services/supabase/server";
import { getConversation, getSearch } from "@/services/supabase/repo";
import type { ChatResponse } from "@/types/chat";

export default async function Home({ searchParams }: { searchParams?: Promise<{ c?: string | string[] }> } = {}) {
  const db = await createSupabaseServerClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login");
  const access = await getUserAccess(createSupabaseAdminClient(), user.id);
  if (!access?.approved) redirect("/pending");

  const { c } = searchParams ? await searchParams : { c: undefined };
  const conversation = typeof c === "string" ? await getConversation(db, c) : null;
  if (!conversation || conversation.userId !== user.id || !conversation.id) return <ChatPanel key="new" />;

  let results: Extract<ChatResponse, { type: "results" }> | null = null;
  if (conversation.lastSearchId) {
    try {
      const search = await getSearch(createSupabaseAdminClient(), conversation.lastSearchId);
      if (search?.userId === user.id) results = { type: "results", conversationId: conversation.id, query: search.query, shareId: conversation.lastSearchId, results: search.results };
    } catch {
      // The conversation can still be restored without its last search.
    }
  }

  return <ChatPanel key={conversation.id} initial={{ conversationId: conversation.id, messages: conversation.messages.map(({ role, content }) => ({ role, text: content === "검색 결과를 찾았어요." ? "검색 결과를 찾았어요. 바로 아래에서 확인해 보세요." : content })), query: conversation.query, results }} />;
}
