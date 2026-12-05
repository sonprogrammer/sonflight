import { NextResponse } from "next/server";
import { z } from "zod";
import { handleChatTurn } from "@/services/chat";
import { createLlmClient } from "@/services/llm/client";
import { createSerpApiProviders } from "@/services/providers/serpapi";
import { getUserAccess } from "@/services/supabase/access";
import { createSupabaseAdminClient } from "@/services/supabase/admin";
import { createSupabaseServerClient } from "@/services/supabase/server";

export const maxDuration = 30;

const bodySchema = z.object({
  conversationId: z.string().min(1).optional(),
  message: z.string().min(1).max(500),
});

export async function POST(request: Request) {
  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await request.json());
  } catch {
    return NextResponse.json({ type: "error", text: "입력 내용을 확인해 주세요." }, { status: 400 });
  }

  try {
    const db = await createSupabaseServerClient();
    const { data: { user }, error } = await db.auth.getUser();
    if (error || !user) return NextResponse.json({ type: "error", text: "로그인이 필요해요." }, { status: 401 });
    const admin = createSupabaseAdminClient();
    const access = await getUserAccess(admin, user.id);
    if (!access?.approved) {
      return NextResponse.json({ type: "error", text: "관리자 승인 후 이용할 수 있어요." }, { status: 403 });
    }
    const providers = createSerpApiProviders({ apiKey: process.env.SERPAPI_API_KEY ?? "" });
    const response = await handleChatTurn({
      llm: createLlmClient(), ...providers, db, admin, now: () => new Date(),
      dailyLimit: Number(process.env.DAILY_SEARCH_LIMIT ?? 20),
    }, { userId: user.id, ...body });
    return NextResponse.json(response);
  } catch (error) {
    console.error("POST /api/chat failed", error);
    return NextResponse.json({ type: "error", text: "문제가 생겼어요. 잠시 후 다시 시도해 주세요." }, { status: 500 });
  }
}
