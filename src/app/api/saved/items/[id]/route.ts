import { NextResponse } from "next/server";
import { z } from "zod";
import { deleteSavedItem, updateSavedMemo } from "@/services/supabase/saved";
import { requireApprovedUser } from "../../require-user";

type Context = { params: Promise<{ id: string }> };

const idSchema = z.uuid();
const bodySchema = z.object({ memo: z.string().trim().max(200) });

export async function PATCH(request: Request, context: Context) {
  const id = idSchema.safeParse((await context.params).id);
  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }
  if (!id.success) return NextResponse.json({ error: "invalid_request" }, { status: 400 });

  try {
    const session = await requireApprovedUser();
    if (session instanceof NextResponse) return session;
    if (!await updateSavedMemo(session.db, session.userId, id.data, body.memo)) return NextResponse.json({ error: "not_found" }, { status: 404 });
    return NextResponse.json({ memo: body.memo });
  } catch (error) {
    console.error("PATCH /api/saved/items/[id] failed", error);
    return NextResponse.json({ error: "internal_error" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: Context) {
  const id = idSchema.safeParse((await context.params).id);
  if (!id.success) return NextResponse.json({ error: "invalid_request" }, { status: 400 });

  try {
    const session = await requireApprovedUser();
    if (session instanceof NextResponse) return session;
    if (!await deleteSavedItem(session.db, session.userId, id.data)) return NextResponse.json({ error: "not_found" }, { status: 404 });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/saved/items/[id] failed", error);
    return NextResponse.json({ error: "internal_error" }, { status: 500 });
  }
}
