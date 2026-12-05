import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/services/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("@/services/supabase/admin", () => ({ createSupabaseAdminClient: vi.fn() }));
vi.mock("@/services/supabase/repo", () => ({ tryConsumeUsage: vi.fn(), getCache: vi.fn(), setCache: vi.fn() }));
vi.mock("@/services/supabase/access", () => ({ getUserAccess: vi.fn() }));
vi.mock("@/services/providers/serpapi", () => ({ createSerpApiProviders: vi.fn() }));

import { createSupabaseServerClient } from "@/services/supabase/server";
import { createSupabaseAdminClient } from "@/services/supabase/admin";
import { tryConsumeUsage, getCache, setCache } from "@/services/supabase/repo";
import { getUserAccess } from "@/services/supabase/access";
import { createSerpApiProviders } from "@/services/providers/serpapi";
import { GET } from "./route";

const prices = [{ source: "예약사", totalPriceKrw: 300000, url: "https://example.com" }];
const getHotelPrices = vi.fn().mockResolvedValue(prices);
const url = "https://tour.example/api/hotels/token-1?checkIn=2026-12-27&checkOut=2026-12-30&adults=2&q=%EB%8F%84%EC%BF%84";
const context = { params: Promise.resolve({ token: "token-1" }) };

describe("GET /api/hotels/[token]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createSupabaseServerClient).mockResolvedValue({ auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: "u", email: "family@example.com" } }, error: null }) } } as never);
    vi.mocked(createSupabaseAdminClient).mockReturnValue({} as never);
    vi.mocked(createSerpApiProviders).mockReturnValue({ flights: { searchFlights: vi.fn() }, hotels: { searchHotels: vi.fn(), getHotelPrices } });
    vi.mocked(getUserAccess).mockResolvedValue({ userId: "u", email: "family@example.com", role: "user", approved: true });
    vi.mocked(tryConsumeUsage).mockResolvedValue(true);
    vi.mocked(getCache).mockResolvedValue(null);
    vi.mocked(setCache).mockResolvedValue();
    getHotelPrices.mockResolvedValue(prices);
  });

  it("rejects invalid dates without consuming usage", async () => {
    const response = await GET(new Request(url.replace("2026-12-27", "bad")), context);
    expect(response.status).toBe(400);
    expect(tryConsumeUsage).not.toHaveBeenCalled();
  });

  it("checks usage before cache or provider access", async () => {
    vi.mocked(tryConsumeUsage).mockResolvedValue(false);
    const response = await GET(new Request(url), context);
    expect(response.status).toBe(429);
    expect(getCache).not.toHaveBeenCalled();
    expect(getHotelPrices).not.toHaveBeenCalled();
  });

  it("rejects a revoked user before usage and provider access", async () => {
    vi.mocked(getUserAccess).mockResolvedValue({ userId: "u", email: "family@example.com", role: "user", approved: false });
    const response = await GET(new Request(url), context);
    expect(response.status).toBe(403);
    expect(tryConsumeUsage).not.toHaveBeenCalled();
    expect(getHotelPrices).not.toHaveBeenCalled();
  });

  it("returns cached prices without contacting the provider", async () => {
    vi.mocked(getCache).mockResolvedValue(prices);
    const response = await GET(new Request(url), context);
    expect(await response.json()).toEqual(prices);
    expect(getHotelPrices).not.toHaveBeenCalled();
    expect(tryConsumeUsage).toHaveBeenCalledOnce();
  });

  it("fetches prices and caches them after usage succeeds", async () => {
    const response = await GET(new Request(url), context);
    expect(await response.json()).toEqual(prices);
    expect(getHotelPrices).toHaveBeenCalledWith("token-1", { checkIn: "2026-12-27", checkOut: "2026-12-30", adults: 2, query: "도쿄" });
    expect(setCache).toHaveBeenCalledWith(expect.anything(), expect.stringMatching(/^hotel-prices:/), prices, 21600000, expect.any(Date));
  });

  it("does not expose provider exception details", async () => {
    getHotelPrices.mockRejectedValue(new Error("internal secret"));
    const response = await GET(new Request(url), context);
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain("internal secret");
  });
});
