import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getUserAccess } from "@/services/supabase/access";
import { createSupabaseAdminClient } from "@/services/supabase/admin";
import { createSupabaseServerClient } from "@/services/supabase/server";

export async function requireApprovedUser(): Promise<{ db: SupabaseClient; admin: SupabaseClient; userId: string } | NextResponse> {
  const db = await createSupabaseServerClient();
  const { data: { user }, error } = await db.auth.getUser();
  if (error || !user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const admin = createSupabaseAdminClient();
  const access = await getUserAccess(admin, user.id);
  if (!access?.approved) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  return { db, admin, userId: user.id };
}
