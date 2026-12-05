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

  return <ChatPanel isAdmin={access.role === "admin"} />;
}
