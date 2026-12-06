import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { TripQuery } from "@/types/trip";
import type { SearchResults } from "@/types/store";
import { ResultsView } from "./ResultsView";

const query: TripQuery = {
  destination: { name: "도쿄", airportCodes: ["NRT"] },
  origin: { name: "인천", airportCodes: ["ICN"] },
  departDate: "2026-12-27", returnDate: "2026-12-30", nights: 3, adults: 2,
  budget: { amountKrw: 2000000, scope: "flight_hotel_total" },
};
const flight = {
  id: "f1", airlines: ["대한항공"], totalPriceKrw: 850000, bookingUrl: "https://example.com/flight",
  outbound: { departAirport: "인천", departTime: "2026-12-27T09:10", arriveAirport: "나리타", arriveTime: "2026-12-27T11:35", durationMinutes: 145, stops: 0 },
};
const hotel = {
  id: "h1", name: "도쿄 호텔", propertyToken: "token", hotelClass: 4, rating: 4.5, reviewCount: 100,
  pricePerNightKrw: 100000, totalPriceKrw: 300000, url: "https://example.com/hotel",
};
const results: SearchResults = {
  flights: [flight], hotels: [hotel], searchedAt: "2026-12-05T05:30:00.000Z",
  combos: [{ label: "최저가", flight, hotel, totalKrw: 1150000, perPersonKrw: 575000, withinBudget: true }],
};

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("ResultsView", () => {
  it("조건과 조회 시각, 추천 가격을 한국어로 보여준다", () => {
    render(<ResultsView query={query} results={results} hotelPricesEnabled />);
    expect(screen.getByText(/도쿄 · 12월 27일\(일\) ~ 12월 30일\(수\) · 3박 · 2명 · 인천 출발 · 예산 2,000,000원\(항공\+숙소\)/)).toBeInTheDocument();
    expect(screen.getByText("12월 5일 14:30 조회 기준 가격")).toBeInTheDocument();
    expect(screen.getByText("최저가")).toBeInTheDocument();
    expect(screen.getByText("1,150,000원")).toBeInTheDocument();
    expect(screen.getByText("(1인 575,000원)")).toBeInTheDocument();
    expect(screen.getByText("예산 안")).toBeInTheDocument();
    expect(screen.getByText("850,000원 남아요")).toBeInTheDocument();
    expect(screen.getAllByText(/09:10 인천 → 11:35 나리타 · 직항 · 2시간 25분/)).toHaveLength(2);
  });

  it("검색 조건을 영역으로 묶고 추천·항공·숙소를 탭으로 나눈다", () => {
    render(<ResultsView query={query} results={results} hotelPricesEnabled={false} />);
    expect(within(screen.getByRole("region", { name: "검색 조건" })).getByText("인천 → 도쿄")).toBeInTheDocument();
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["추천 조합", "항공권 1", "숙소 1"]);
    expect(screen.getByRole("tab", { name: "추천 조합" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel", { name: "추천 조합" })).toBeVisible();
    fireEvent.click(screen.getByRole("tab", { name: "숙소 1" }));
    expect(screen.getByRole("tab", { name: "숙소 1" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel", { name: "숙소 1" })).toHaveTextContent("도쿄 호텔");
    expect(screen.queryByRole("tabpanel", { name: "추천 조합" })).not.toBeInTheDocument();
  });

  it("추천 조합이 없으면 항공권 탭부터 보여준다", () => {
    render(<ResultsView query={query} results={{ ...results, combos: [] }} hotelPricesEnabled={false} />);
    expect(screen.queryByRole("tab", { name: "추천 조합" })).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "항공권 1" })).toHaveAttribute("aria-selected", "true");
  });

  it("예산을 넘은 조합은 넘은 금액을 보여준다", () => {
    render(<ResultsView query={query} results={{ ...results, combos: [{ ...results.combos[0], totalKrw: 2100000, withinBudget: false }] }} hotelPricesEnabled={false} />);
    expect(screen.getByText("100,000원 넘어요")).toBeInTheDocument();
  });

  it("예산 초과 조합과 여행 전체 예산의 경비 안내를 보여준다", () => {
    render(<ResultsView query={{ ...query, budget: { amountKrw: 2000000, scope: "trip_total" } }} results={{ ...results, combos: [{ ...results.combos[0], withinBudget: false }] }} hotelPricesEnabled={false} />);
    expect(screen.getByText("예산 안에 맞는 조합이 없어 가장 저렴한 조합을 보여드려요.")).toBeInTheDocument();
    expect(screen.getByText("현지 경비는 1인 하루 10만원으로 계산했어요.")).toBeInTheDocument();
    expect(screen.getByText("예산 초과")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "예약 사이트별 가격 비교" })).not.toBeInTheDocument();
  });

  it("항공과 숙소는 처음 5개만 보이고 더 보기로 모두 펼친다", () => {
    render(<ResultsView query={query} results={{ ...results, flights: Array.from({ length: 6 }, (_, i) => ({ ...flight, id: `f${i}`, airlines: [`항공사${i}`] })), hotels: Array.from({ length: 6 }, (_, i) => ({ ...hotel, id: `h${i}`, name: `호텔${i}` })) }} hotelPricesEnabled={false} />);
    expect(screen.queryByText("항공사5")).not.toBeInTheDocument();
    expect(screen.queryByText("호텔5")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "항공권 6" }));
    fireEvent.click(screen.getByRole("button", { name: "항공권 더 보기" }));
    fireEvent.click(screen.getByRole("tab", { name: "숙소 6" }));
    fireEvent.click(screen.getByRole("button", { name: "숙소 더 보기" }));
    fireEvent.click(screen.getByRole("tab", { name: "항공권 6" }));
    expect(screen.getByText("항공사5")).toBeInTheDocument();
    expect(screen.getByText("호텔5")).toBeInTheDocument();
  });

  it("예약 링크를 새 탭에서 안전하게 열고 빈 결과를 안내한다", () => {
    render(<ResultsView query={query} results={{ ...results, combos: [], hotels: [] }} hotelPricesEnabled={false} />);
    const link = screen.getByRole("link", { name: "항공권 예약" });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText("조건에 맞는 숙소가 없어요.")).toBeInTheDocument();
  });

  it("항공권·숙소 카드는 제목보다 가격을 먼저 보여준다", () => {
    render(<ResultsView query={query} results={results} hotelPricesEnabled={false} />);
    fireEvent.click(screen.getByRole("tab", { name: "항공권 1" }));
    expect(screen.getByText("왕복 850,000원")).toHaveClass("order-first");
    fireEvent.click(screen.getByRole("tab", { name: "숙소 1" }));
    const hotelPrice = screen.getByText("총 300,000원").parentElement!;
    expect(hotelPrice).toHaveClass("order-first");
    expect(hotelPrice).toHaveTextContent("총 300,000원(1박 100,000원)");
  });

  it("방향키·Home·End로 탭을 옮기고 선택한 탭에만 Tab 키가 멈춘다", () => {
    render(<ResultsView query={query} results={results} hotelPricesEnabled={false} />);
    const [combos, flights, hotels] = screen.getAllByRole("tab");
    expect([combos, flights, hotels].map((tab) => tab.tabIndex)).toEqual([0, -1, -1]);
    fireEvent.keyDown(combos, { key: "ArrowRight" });
    expect(flights).toHaveAttribute("aria-selected", "true");
    expect(flights).toHaveFocus();
    expect([combos, flights, hotels].map((tab) => tab.tabIndex)).toEqual([-1, 0, -1]);
    fireEvent.keyDown(flights, { key: "End" });
    expect(hotels).toHaveFocus();
    fireEvent.keyDown(hotels, { key: "ArrowRight" });
    expect(combos).toHaveFocus();
    fireEvent.keyDown(combos, { key: "ArrowLeft" });
    expect(hotels).toHaveFocus();
    fireEvent.keyDown(hotels, { key: "Home" });
    expect(combos).toHaveAttribute("aria-selected", "true");
  });

  it("같은 동작은 어느 카드에서나 같은 이름이고, footer는 구분선 아래에 둔다", () => {
    render(<ResultsView query={query} results={results} hotelPricesEnabled={false} saveSearchId="s1" />);
    const combo = within(screen.getByRole("tabpanel", { name: "추천 조합" }));
    expect(combo.getByRole("link", { name: "항공권 예약" })).toBeInTheDocument();
    expect(combo.getByRole("link", { name: "숙소 보기" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "항공권 1" }));
    const flights = within(screen.getByRole("tabpanel", { name: "항공권 1" }));
    expect(flights.getByRole("link", { name: "항공권 예약" })).toBeInTheDocument();
    expect(flights.getByRole("button", { name: "저장" }).closest(".border-t")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "숙소 1" }));
    const hotels = within(screen.getByRole("tabpanel", { name: "숙소 1" }));
    expect(hotels.getByRole("link", { name: "숙소 보기" })).toBeInTheDocument();
    expect(hotels.getByRole("button", { name: "저장" }).closest(".border-t")).toBeInTheDocument();
  });

  it("공유 버튼 자리를 요약 블록 바로 아래에 둔다", () => {
    render(<ResultsView query={query} results={results} hotelPricesEnabled={false} share={<button type="button">공유</button>} />);
    expect(screen.getByRole("region", { name: "검색 조건" }).nextElementSibling).toContainElement(screen.getByRole("button", { name: "공유" }));
  });

  it("숙소 가격을 확인하는 동안 스피너와 안내를 보여준다", () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
    render(<ResultsView query={query} results={results} hotelPricesEnabled />);
    fireEvent.click(screen.getByRole("tab", { name: "숙소 1" }));
    fireEvent.click(screen.getByRole("button", { name: "예약 사이트별 가격 비교" }));
    expect(screen.getByRole("status")).toHaveTextContent("가격 확인 중이에요");
    expect(screen.getByRole("status").querySelector("svg.animate-spin")).toBeInTheDocument();
  });

  it("숙소 예약 사이트별 가격을 내부 API에서 조회해 펼친다", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => [{ source: "예약 사이트", totalPriceKrw: 290000, url: "https://example.com/book" }] });
    vi.stubGlobal("fetch", fetchMock);
    render(<ResultsView query={query} results={results} hotelPricesEnabled />);
    fireEvent.click(screen.getByRole("tab", { name: "숙소 1" }));
    fireEvent.click(screen.getByRole("button", { name: "예약 사이트별 가격 비교" }));
    expect(await screen.findByText(/예약 사이트 · 290,000원/)).toBeInTheDocument();
    expect(fetchMock.mock.calls[0][0]).toContain("/api/hotels/token?checkIn=2026-12-27&checkOut=2026-12-30&adults=2&q=");
    const link = screen.getByRole("link", { name: "사이트 보기" });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });
});
