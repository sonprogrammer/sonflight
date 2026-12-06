import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SavedTrip } from "@/types/saved";
import { SavedTripView } from "./SavedTripView";

const flight = {
  id: "f1", airlines: ["대한항공"], totalPriceKrw: 850000, bookingUrl: "https://example.com/flight",
  outbound: { departAirport: "인천", departTime: "2026-12-27T09:10", arriveAirport: "나리타", arriveTime: "2026-12-27T11:35", durationMinutes: 145, stops: 0 },
};
const hotel = (name: string, total: number) => ({ id: name, name, propertyToken: name, pricePerNightKrw: total / 3, totalPriceKrw: total });
const trip: SavedTrip = {
  id: "trip-1", departDate: "2026-12-27", shareId: "share-id-1234567890",
  query: { destination: { name: "도쿄", airportCodes: ["NRT"] }, departDate: "2026-12-27", returnDate: "2026-12-30", adults: 2, budget: { amountKrw: 1 } },
  items: [
    { id: "i-cheap", kind: "hotel", itemKey: "a", searchId: "search-a-1234567890", payload: hotel("싼 호텔", 300000), priceKrw: 300000, searchedAt: "2026-12-01T01:00:00Z", memo: "역에서 가까움" },
    { id: "i-pricey", kind: "hotel", itemKey: "b", searchId: "search-b-1234567890", payload: hotel("비싼 호텔", 900000), priceKrw: 900000, searchedAt: "2026-12-05T01:00:00Z", memo: "" },
    { id: "i-combo", kind: "combo", itemKey: "c", searchId: "search-a-1234567890", payload: { label: "최저가", flight, hotel: hotel("싼 호텔", 300000), totalKrw: 1150000, perPersonKrw: 575000, withinBudget: false }, priceKrw: 1150000, searchedAt: "2026-12-01T01:00:00Z", memo: "" },
  ],
};
const now = "2026-12-05T10:00:00Z";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("SavedTripView (내 저장함)", () => {
  it("여행 조건을 제목으로, 종류별 개수를 탭으로 보여준다", () => {
    render(<SavedTripView trip={trip} now={now} editable />);
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("도쿄 · 12월 27일(일) ~ 12월 30일(수) · 2명");
    expect(screen.getByRole("tab", { name: "추천 조합 1" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "항공권 0" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "숙소 2" })).toBeInTheDocument();
    expect(screen.queryByText("예산 초과")).not.toBeInTheDocument();
  });

  it("숙소를 가격 낮은 순으로, 가격 시점·메모·원래 검색 링크와 함께 보여준다", () => {
    render(<SavedTripView trip={trip} now={now} editable />);
    fireEvent.click(screen.getByRole("tab", { name: "숙소 2" }));
    const cards = within(screen.getByRole("tabpanel")).getAllByRole("article");
    expect(cards.map((card) => within(card).getByRole("heading").textContent)).toEqual(["싼 호텔", "비싼 호텔"]);
    expect(within(cards[0]).getByText("4일 전 가격")).toBeInTheDocument();
    expect(within(cards[1]).getByText("오늘 가격")).toBeInTheDocument();
    expect(within(cards[0]).getByRole("textbox", { name: "메모" })).toHaveValue("역에서 가까움");
    expect(within(cards[0]).getByRole("link", { name: "원래 검색 보기" })).toHaveAttribute("href", "/s/search-a-1234567890");
  });

  it("저장함 탭도 방향키로 옮긴다", () => {
    render(<SavedTripView trip={trip} now={now} editable />);
    fireEvent.keyDown(screen.getByRole("tab", { name: "추천 조합 1" }), { key: "ArrowLeft" });
    expect(screen.getByRole("tab", { name: "숙소 2" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "숙소 2" })).toHaveFocus();
  });

  it("빈 탭은 안내 문구를 보여준다", () => {
    render(<SavedTripView trip={trip} now={now} editable />);
    fireEvent.click(screen.getByRole("tab", { name: "항공권 0" }));
    expect(screen.getByText("저장한 항공권이 없어요.")).toBeInTheDocument();
  });

  it("메모를 저장한다", async () => {
    const fetchMock = vi.fn(async () => Response.json({ memo: "조식 포함" }));
    vi.stubGlobal("fetch", fetchMock);
    render(<SavedTripView trip={trip} now={now} editable />);
    fireEvent.click(screen.getByRole("tab", { name: "숙소 2" }));
    const card = within(screen.getByRole("tabpanel")).getAllByRole("article")[1];
    fireEvent.change(within(card).getByRole("textbox", { name: "메모" }), { target: { value: "조식 포함" } });
    fireEvent.click(within(card).getByRole("button", { name: "메모 저장" }));
    expect(await within(card).findByText("메모를 저장했어요")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith("/api/saved/items/i-pricey", expect.objectContaining({ method: "PATCH", body: JSON.stringify({ memo: "조식 포함" }) }));
  });

  it("항목을 삭제하면 목록에서 사라지고, 마지막 항목이면 묶음이 사라진다", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ deleted: true })));
    const single: SavedTrip = { ...trip, items: [trip.items[2]] };
    render(<SavedTripView trip={single} now={now} editable />);
    fireEvent.click(screen.getByRole("button", { name: "저장 해제" }));
    await vi.waitFor(() => expect(screen.queryByRole("heading", { level: 2 })).not.toBeInTheDocument());
    expect(fetch).toHaveBeenCalledWith("/api/saved/items/i-combo", { method: "DELETE" });
  });

  it("묶음 공유 링크와 메모 공개 안내를 보여준다", () => {
    render(<SavedTripView trip={trip} now={now} editable />);
    expect(screen.getByRole("button", { name: "가족에게 공유하기" })).toBeInTheDocument();
    expect(screen.getByText("공유하면 메모도 함께 보여요.")).toBeInTheDocument();
  });
});

describe("SavedTripView (공유 보기)", () => {
  it("메모는 글로만 보여주고 편집·삭제·공유 버튼은 없다", () => {
    render(<SavedTripView trip={trip} now={now} editable={false} />);
    fireEvent.click(screen.getByRole("tab", { name: "숙소 2" }));
    expect(screen.getByText("메모: 역에서 가까움")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "저장 해제" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "가족에게 공유하기" })).not.toBeInTheDocument();
  });
});
