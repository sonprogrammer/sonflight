import { NextResponse, type NextRequest } from "next/server";
import { isPublicPath } from "@/lib/paths";
import { createSupabaseMiddlewareClient } from "@/services/supabase/server";

export async function middleware(request: NextRequest) {
  const { client, getResponse } = createSupabaseMiddlewareClient(request);
  const { data: { user } } = await client.auth.getUser();
  const pathname = request.nextUrl.pathname;

  if (!user && !isPublicPath(pathname)) {
    const response = pathname.startsWith("/api/")
      ? NextResponse.json({ error: "unauthorized" }, { status: 401 })
      : NextResponse.redirect(new URL("/login", request.url));
    getResponse().cookies.getAll().forEach((cookie) => response.cookies.set(cookie));
    return response;
  }

  return getResponse();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
