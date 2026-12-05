import { NextResponse } from "next/server";
import { z } from "zod";
import type { HotelPriceSource } from "@/types/offers";
import { buildCacheKey } from "@/lib/cache-key";
import { createSerpApiProviders } from "@/services/providers/serpapi";
import { ProviderError } from "@/services/providers/types";
import { getUserAccess } from "@/services/supabase/access";
import { createSupabaseAdminClient } from "@/services/supabase/admin";
import { getCache, setCache, tryConsumeUsage } from "@/services/supabase/repo";
import { createSupabaseServerClient } from "@/services/supabase/server";

export const maxDuration = 30;

const date = z.iso.date();
const querySchema = z.object({
  checkIn: date,
  checkOut: date,
  adults: z.coerce.number<number>().int().min(1).max(9),
  q: z.string().min(1),
}).refine((value) => value.checkOut > value.checkIn);

export async function GET(request: Request, context: { params: Promise<{ token: string }> }) {
  const url = new URL(request.url);
  const parsed = querySchema.safeParse(Object.fromEntries(url.searchParams));
  const { token } = await context.params;
  if (!parsed.success || !token) {
    return NextResponse.json({ type: "error", text: "검색 조건을 확인해 주세요." }, { status: 400 });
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
    const now = new Date();
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
    const dailyLimit = Number(process.env.DAILY_SEARCH_LIMIT ?? 20);
    if (!await tryConsumeUsage(admin, user.id, today, dailyLimit)) {
      return NextResponse.json({ type: "error", text: `오늘 검색 횟수(${dailyLimit}회)를 모두 사용했어요. 내일 다시 이용해 주세요.` }, { status: 429 });
    }

    const { checkIn, checkOut, adults, q } = parsed.data;
    const params = { query: q, checkIn, checkOut, adults };
    const key = buildCacheKey("hotel-prices", { token, ...params });
    const cached = await getCache<HotelPriceSource[]>(admin, key, now);
    if (cached !== null) return NextResponse.json(cached);
    const { hotels } = createSerpApiProviders({ apiKey: process.env.SERPAPI_API_KEY ?? "" });
    const prices = await hotels.getHotelPrices(token, params);
    await setCache(admin, key, prices, 6 * 60 * 60 * 1000, now);
    return NextResponse.json(prices);
  } catch (error) {
    console.error("GET /api/hotels/[token] failed", error);
    const text = error instanceof ProviderError
      ? "항공·숙소 정보를 가져오지 못했어요. 잠시 후 다시 시도해 주세요."
      : "문제가 생겼어요. 잠시 후 다시 시도해 주세요.";
    return NextResponse.json({ type: "error", text }, { status: 500 });
  }
}
