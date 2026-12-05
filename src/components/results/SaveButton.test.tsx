import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { TripQuery } from "@/types/trip";
import type { SearchResults } from "@/types/store";
import { savedItemKey } from "@/lib/saved";
import { ResultsView } from "./ResultsView";

const query: TripQuery = { destination: { name: "도쿄", airportCodes: ["NRT"] }, departDate: "2026-12-27", returnDate: "2026-12-30", nights: 3, adults: 2 };
const flight = {
  id: "f1", airlines: ["대한항공"], totalPriceKrw: 850000, bookingUrl: "https://example.com/flight",
  outbound: { departAirport: "인천", departTime: "2026-12-27T09:10", arriveAirport: "나리타", arriveTime: "2026-12-27T11:35", durationMinutes: 145, stops: 0 },
};
const hotel = { id: "h1", name: "도쿄 호텔", propertyToken: "token", pricePerNightKrw: 100000, totalPriceKrw: 300000 };
const results: SearchResults = {
  flights: [flight], hotels: [hotel], searchedAt: "2026-12-05T05:30:00.000Z",
  combos: [{ label: "최저가", flight, hotel, totalKrw: 1150000, perPersonKrw: 575000, withinBudget: null }],
};
const searchId = "abcdefghijklmnop12345678";

function mockFetch() {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (!init?.method) return Response.json({ items: [{ id: "saved-hotel", kind: "hotel", itemKey: savedItemKey("hotel", hotel) }] });
    if (init.method === "POST") return Response.json({ id: "saved-flight" });
    return Response.json({ deleted: true });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("저장 버튼", () => {
  it("저장 기능이 꺼져 있으면 저장 버튼이 없다", () => {
    const fetchMock = mockFetch();
    render(<ResultsView query={query} results={results} hotelPricesEnabled={false} />);
    expect(screen.queryByRole("button", { name: /저장/ })).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("이미 저장한 항목을 저장됨으로 표시한다", async () => {
    const fetchMock = mockFetch();
    render(<ResultsView query={query} results={results} hotelPricesEnabled={false} saveSearchId={searchId} />);
    fireEvent.click(screen.getByRole("tab", { name: "숙소 1" }));
    const panel = screen.getByRole("tabpanel");
    expect(await within(panel).findByRole("button", { name: "저장됨" })).toHaveAttribute("aria-pressed", "true");
    expect(fetchMock).toHaveBeenCalledWith(`/api/saved?searchId=${searchId}`);
  });

  it("저장하고 다시 누르면 저장을 해제한다", async () => {
    const fetchMock = mockFetch();
    render(<ResultsView query={query} results={results} hotelPricesEnabled={false} saveSearchId={searchId} />);
    fireEvent.click(screen.getByRole("tab", { name: "항공권 1" }));
    const panel = screen.getByRole("tabpanel");
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    fireEvent.click(within(panel).getByRole("button", { name: "저장" }));
    expect(await within(panel).findByRole("button", { name: "저장됨" })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith("/api/saved", expect.objectContaining({
      method: "POST", body: JSON.stringify({ searchId, kind: "flight", itemKey: savedItemKey("flight", flight) }),
    }));

    fireEvent.click(within(panel).getByRole("button", { name: "저장됨" }));
    expect(await within(panel).findByRole("button", { name: "저장" })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith("/api/saved/items/saved-flight", { method: "DELETE" });
  });

  it("추천 조합도 저장할 수 있고 실패하면 알려준다", async () => {
    const fetchMock = mockFetch();
    fetchMock.mockImplementation(async (_url: string, init?: RequestInit) => init?.method ? new Response(null, { status: 500 }) : Response.json({ items: [] }));
    render(<ResultsView query={query} results={results} hotelPricesEnabled={false} saveSearchId={searchId} />);
    const panel = screen.getByRole("tabpanel");
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    fireEvent.click(within(panel).getByRole("button", { name: "저장" }));
    expect(await within(panel).findByText("저장하지 못했어요. 다시 시도해 주세요.")).toBeInTheDocument();
    expect(within(panel).getByRole("button", { name: "저장" })).toBeInTheDocument();
  });
});
