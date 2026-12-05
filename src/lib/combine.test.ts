import { describe, expect, it } from "vitest";
import type { FlightOffer, HotelOffer } from "../types/offers";
import { buildCombos } from "./combine";

const segment = { departAirport: "ICN", departTime: "2026-12-27T09:10", arriveAirport: "NRT", arriveTime: "2026-12-27T11:35", durationMinutes: 145, stops: 1 };
const flights: FlightOffer[] = [
  { id: "cheap", airlines: ["A"], outbound: segment, totalPriceKrw: 400000, bookingUrl: "https://example.com/a" },
  { id: "direct", airlines: ["B"], outbound: { ...segment, stops: 0 }, totalPriceKrw: 600000, bookingUrl: "https://example.com/b" },
];
const hotels: HotelOffer[] = [
  { id: "cheap", name: "A", rating: 3, pricePerNightKrw: 100000, totalPriceKrw: 300000 },
  { id: "rated", name: "B", rating: 5, pricePerNightKrw: 150000, totalPriceKrw: 450000 },
  { id: "unrated", name: "C", pricePerNightKrw: 90000, totalPriceKrw: 270000 },
];
const budget = { adults: 2, budget: { amountKrw: 1000000, scope: "flight_hotel_total" as const } };

describe("buildCombos", () => {
  it("selects cheapest, highest rated, and cheapest direct combinations in order", () => {
    expect(buildCombos(flights, hotels, budget)).toEqual([
      { label: "최저가", flight: flights[0], hotel: hotels[2], totalKrw: 670000, perPersonKrw: 335000, withinBudget: true },
      { label: "평점 우선", flight: flights[0], hotel: hotels[1], totalKrw: 850000, perPersonKrw: 425000, withinBudget: true },
      { label: "직항 우선", flight: flights[1], hotel: hotels[2], totalKrw: 870000, perPersonKrw: 435000, withinBudget: true },
    ]);
  });

  it("keeps only the first label when one pair wins multiple categories", () => {
    const result = buildCombos([flights[1]], [hotels[1]], budget);
    expect(result).toHaveLength(1);
    expect(result[0].label).toBe("최저가");
  });

  it("returns only the cheapest combination when everything exceeds budget", () => {
    expect(buildCombos(flights, hotels, { adults: 2, budget: { amountKrw: 500000, scope: "flight_hotel_total" } })).toEqual([
      { label: "최저가", flight: flights[0], hotel: hotels[2], totalKrw: 670000, perPersonKrw: 335000, withinBudget: false },
    ]);
  });

  it("uses all pairs and a null budget flag when no budget exists", () => {
    const result = buildCombos(flights, hotels, { adults: 2 });
    expect(result.map(({ label, withinBudget }) => [label, withinBudget])).toEqual([
      ["최저가", null], ["평점 우선", null], ["직항 우선", null],
    ]);
  });

  it("returns no combinations when either input is empty", () => {
    expect(buildCombos([], hotels, budget)).toEqual([]);
    expect(buildCombos(flights, [], budget)).toEqual([]);
  });

  it("rounds per-person totals and defaults missing adults to one", () => {
    const oddFlight = { ...flights[0], totalPriceKrw: 2 };
    const oddHotel = { ...hotels[0], totalPriceKrw: 3 };
    expect(buildCombos([oddFlight], [oddHotel], { adults: 2 })[0].perPersonKrw).toBe(3);
    expect(buildCombos([oddFlight], [oddHotel], {})[0].perPersonKrw).toBe(5);
  });
});
