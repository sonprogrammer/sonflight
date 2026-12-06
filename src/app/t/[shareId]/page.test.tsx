import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SavedTrip } from "@/types/saved";

const { getSharedTrip, createSupabaseAdminClient, notFound } = vi.hoisted(() => ({
  getSharedTrip: vi.fn(),
  createSupabaseAdminClient: vi.fn(() => ({ role: "admin" })),
  notFound: vi.fn(() => { throw new Error("notFound"); }),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/services/supabase/saved", () => ({ getSharedTrip }));
vi.mock("@/services/supabase/admin", () => ({ createSupabaseAdminClient }));
vi.mock("next/navigation", () => ({ notFound }));

import SharedTripPage from "./page";

const shareId = "share-id-1234567890";
const trip: SavedTrip = {
  id: "trip-1", departDate: "2026-12-27", shareId,
  query: { destination: { name: "도쿄", airportCodes: ["NRT"] }, departDate: "2026-12-27", returnDate: "2026-12-30", adults: 2 },
  items: [{ id: "i1", kind: "hotel", itemKey: "a", searchId: "search-a-1234567890", payload: { id: "h", name: "도쿄 호텔", pricePerNightKrw: 1, totalPriceKrw: 3 }, priceKrw: 3, searchedAt: "2026-12-05T01:00:00Z", memo: "조식 포함" }],
};

describe("SharedTripPage", () => {
  afterEach(cleanup);
  beforeEach(() => { vi.clearAllMocks(); getSharedTrip.mockResolvedValue(trip); });

  it("shows the shared trip read-only with memos", async () => {
    render(await SharedTripPage({ params: Promise.resolve({ shareId }) }));
    expect(screen.getByRole("heading", { name: "저장한 여행 후보", level: 1 })).toBeInTheDocument();
    expect(screen.getByText("메모: 조식 포함")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "저장 해제" })).not.toBeInTheDocument();
    expect(getSharedTrip).toHaveBeenCalledWith(createSupabaseAdminClient.mock.results[0].value, shareId, expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/));
  });

  it("treats missing or expired trips and bad ids as not found", async () => {
    getSharedTrip.mockResolvedValueOnce(null);
    await expect(SharedTripPage({ params: Promise.resolve({ shareId }) })).rejects.toThrow("notFound");
    await expect(SharedTripPage({ params: Promise.resolve({ shareId: "bad/id" }) })).rejects.toThrow("notFound");
    expect(getSharedTrip).toHaveBeenCalledTimes(1);
  });
});
