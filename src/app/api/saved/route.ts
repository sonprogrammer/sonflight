import { NextResponse } from "next/server";
import { z } from "zod";
import { getSearch } from "@/services/supabase/repo";
import { getSavedStatus, saveItem } from "@/services/supabase/saved";
import { requireApprovedUser } from "./require-user";

const searchId = z.string().regex(/^[A-Za-z0-9_-]{16,}$/);
const bodySchema = z.object({
  searchId,
  kind: z.enum(["combo", "flight", "hotel"]),
  itemKey: z.string().min(1).max(1000),
});

export async function GET(request: Request) {
  const parsed = searchId.safeParse(new URL(request.url).searchParams.get("searchId"));
  if (!parsed.success) return NextResponse.json({ error: "invalid_request" }, { status: 400 });

  try {
    const session = await requireApprovedUser();
    if (session instanceof NextResponse) return session;
    const search = await getSearch(session.admin, parsed.data);
    if (!search) return NextResponse.json({ error: "not_found" }, { status: 404 });
    return NextResponse.json({ items: await getSavedStatus(session.db, session.userId, search.query) });
  } catch (error) {
    console.error("GET /api/saved failed", error);
    return NextResponse.json({ error: "internal_error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  try {
    const session = await requireApprovedUser();
    if (session instanceof NextResponse) return session;
    const search = await getSearch(session.admin, body.searchId);
    const saved = search && await saveItem(session.db, { userId: session.userId, search, kind: body.kind, itemKey: body.itemKey });
    if (!saved) return NextResponse.json({ error: "not_found" }, { status: 404 });
    return NextResponse.json(saved);
  } catch (error) {
    console.error("POST /api/saved failed", error);
    return NextResponse.json({ error: "internal_error" }, { status: 500 });
  }
}
