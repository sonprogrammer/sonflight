import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/services/supabase/admin";
import { ensureUserAccess } from "@/services/supabase/access";
import { createSupabaseServerClient } from "@/services/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  if (!code) return NextResponse.redirect(new URL("/login?error=auth_failed", url.origin));

  const client = await createSupabaseServerClient();
  const { data, error } = await client.auth.exchangeCodeForSession(code);
  if (error || !data.user) return NextResponse.redirect(new URL("/login?error=auth_failed", url.origin));

  const access = await ensureUserAccess(createSupabaseAdminClient(), data.user, process.env.INITIAL_ADMIN_EMAIL);
  return NextResponse.redirect(new URL(access.approved ? "/" : "/pending", url.origin));
}
