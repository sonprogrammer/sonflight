import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/services/supabase/admin";
import { isEmailAllowed } from "@/services/supabase/repo";
import { createSupabaseServerClient } from "@/services/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  if (!code) return NextResponse.redirect(new URL("/login?error=auth_failed", url.origin));

  const client = await createSupabaseServerClient();
  const { data, error } = await client.auth.exchangeCodeForSession(code);
  if (error || !data.user) return NextResponse.redirect(new URL("/login?error=auth_failed", url.origin));

  if (!data.user.email || !await isEmailAllowed(createSupabaseAdminClient(), data.user.email)) {
    await client.auth.signOut();
    return NextResponse.redirect(new URL("/login?error=not_allowed", url.origin));
  }

  return NextResponse.redirect(new URL("/", url.origin));
}
