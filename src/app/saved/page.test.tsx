import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ redirect: vi.fn((path: string) => { throw new Error(`redirect:${path}`); }) }));
vi.mock("@/services/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("@/services/supabase/admin", () => ({ createSupabaseAdminClient: vi.fn() }));
vi.mock("@/services/supabase/access", () => ({ getUserAccess: vi.fn() }));
vi.mock("@/services/supabase/saved", () => ({ listSavedTrips: vi.fn() }));
import { createSupabaseServerClient } from "@/services/supabase/server";
import { getUserAccess } from "@/services/supabase/access";
import { listSavedTrips } from "@/services/supabase/saved";
import type { SavedTrip } from "@/types/saved";
import SavedPage from "./page";

const db = { auth: { getUser: vi.fn() } };
const trip: SavedTrip = {
  id: "trip-1", departDate: "2026-12-27", shareId: "share-id-1234567890",
  query: { destination: { name: "도쿄", airportCodes: ["NRT"] }, departDate: "2026-12-27", returnDate: "2026-12-30", adults: 2 },
  items: [{ id: "i1", kind: "hotel", itemKey: "a", searchId: "search-a-1234567890", payload: { id: "h", name: "도쿄 호텔", pricePerNightKrw: 1, totalPriceKrw: 3 }, priceKrw: 3, searchedAt: "2026-12-05T01:00:00Z", memo: "" }],
};

describe("SavedPage", () => {
  afterEach(cleanup);
  beforeEach(() => {
    vi.clearAllMocks();
    db.auth.getUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    vi.mocked(createSupabaseServerClient).mockResolvedValue(db as never);
    vi.mocked(getUserAccess).mockResolvedValue({ userId: "u1", email: "user@example.com", role: "user", approved: true });
    vi.mocked(listSavedTrips).mockResolvedValue([trip]);
  });

  it("lists the user's upcoming saved trips", async () => {
    render(await SavedPage());
    expect(screen.getByRole("heading", { name: "저장함", level: 1 })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("도쿄");
    expect(listSavedTrips).toHaveBeenCalledWith(db, "u1", expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/));
  });

  it("guides an empty saved list back to search", async () => {
    vi.mocked(listSavedTrips).mockResolvedValue([]);
    render(await SavedPage());
    expect(screen.getByText("아직 저장한 항목이 없어요. 검색 결과에서 저장 버튼을 눌러 보세요.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "여행 검색하러 가기" })).toHaveAttribute("href", "/");
  });

  it("redirects signed-out and unapproved users", async () => {
    db.auth.getUser.mockResolvedValueOnce({ data: { user: null } });
    await expect(SavedPage()).rejects.toThrow("redirect:/login");
    vi.mocked(getUserAccess).mockResolvedValueOnce(null);
    await expect(SavedPage()).rejects.toThrow("redirect:/pending");
    expect(listSavedTrips).not.toHaveBeenCalled();
  });
});
