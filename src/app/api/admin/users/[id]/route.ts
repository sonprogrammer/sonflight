import { NextResponse } from "next/server";
import { z } from "zod";
import { getUserAccess, setUserApproved } from "@/services/supabase/access";
import { createSupabaseAdminClient } from "@/services/supabase/admin";
import { createSupabaseServerClient } from "@/services/supabase/server";

const bodySchema = z.object({ approved: z.boolean() });

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  try {
    const db = await createSupabaseServerClient();
    const { data: { user } } = await db.auth.getUser();
    if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    const admin = createSupabaseAdminClient();
    const access = await getUserAccess(admin, user.id);
    if (access?.role !== "admin") return NextResponse.json({ error: "forbidden" }, { status: 403 });
    const { id } = await context.params;
    await setUserApproved(admin, id, body.approved);
    return NextResponse.json({ approved: body.approved });
  } catch (error) {
    console.error("POST /api/admin/users/[id] failed", error);
    return NextResponse.json({ error: "internal_error" }, { status: 500 });
  }
}
