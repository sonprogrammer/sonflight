import { describe, expect, it } from "vitest";
import type { Combo, FlightOffer, HotelOffer } from "@/types/offers";
import type { SearchResults } from "@/types/store";
import { findSearchItem, kstToday, priceAgeLabel, savedItemKey, tripKey } from "./saved";

const flight: FlightOffer = {
  id: '[["대한항공"],"2026-12-27 09:10","2026-12-27 11:35",934000]', airlines: ["대한항공"], totalPriceKrw: 934000, bookingUrl: "https://example.com/f",
  outbound: { departAirport: "ICN", departTime: "2026-12-27 09:10", arriveAirport: "NRT", arriveTime: "2026-12-27 11:35", durationMinutes: 145, stops: 0 },
};
const hotel: HotelOffer = { id: "tok", name: "도쿄 호텔", propertyToken: "tok", pricePerNightKrw: 100000, totalPriceKrw: 300000 };
const combo: Combo = { label: "최저가", flight, hotel, totalKrw: 1234000, perPersonKrw: 617000, withinBudget: true };
const results: SearchResults = { flights: [flight], hotels: [hotel], combos: [combo], searchedAt: "2026-12-05T05:30:00Z" };

describe("savedItemKey", () => {
  it("ignores flight price so the same flight at a new price is one item", () => {
    expect(savedItemKey("flight", { ...flight, totalPriceKrw: 1, id: "other" })).toBe(savedItemKey("flight", flight));
    expect(savedItemKey("flight", { ...flight, outbound: { ...flight.outbound, departTime: "2026-12-27 10:00" } })).not.toBe(savedItemKey("flight", flight));
  });

  it("uses the hotel property token, falling back to its name", () => {
    expect(savedItemKey("hotel", { ...hotel, totalPriceKrw: 1 })).toBe(savedItemKey("hotel", hotel));
    expect(savedItemKey("hotel", { ...hotel, propertyToken: undefined })).toBe("name:도쿄 호텔");
  });

  it("identifies a combo by its flight and hotel, not its label", () => {
    expect(savedItemKey("combo", { ...combo, label: "평점 우선" })).toBe(savedItemKey("combo", combo));
    expect(savedItemKey("combo", { ...combo, hotel: { ...hotel, propertyToken: "other" } })).not.toBe(savedItemKey("combo", combo));
  });
});

describe("tripKey", () => {
  const query = { destination: { name: " 도쿄 ", airportCodes: ["NRT"] }, departDate: "2026-12-27", returnDate: "2026-12-30", adults: 2 };

  it("groups by destination name, dates and adults only", () => {
    expect(tripKey({ ...query, budget: { amountKrw: 1 }, directOnly: true, destination: { name: "도쿄", airportCodes: ["HND"] } })).toBe(tripKey(query));
    expect(tripKey({ ...query, adults: 3 })).not.toBe(tripKey(query));
  });

  it("returns null when a grouping field is missing", () => {
    expect(tripKey({ ...query, adults: undefined })).toBeNull();
    expect(tripKey({ ...query, destination: undefined })).toBeNull();
  });
});

describe("findSearchItem", () => {
  it("finds an item by kind and key with its snapshot price", () => {
    expect(findSearchItem(results, "combo", savedItemKey("combo", combo))).toEqual({ kind: "combo", payload: combo, priceKrw: 1234000 });
    expect(findSearchItem(results, "flight", savedItemKey("flight", flight))).toEqual({ kind: "flight", payload: flight, priceKrw: 934000 });
    expect(findSearchItem(results, "hotel", savedItemKey("hotel", hotel))).toEqual({ kind: "hotel", payload: hotel, priceKrw: 300000 });
  });

  it("returns null for an unknown key", () => {
    expect(findSearchItem(results, "hotel", "token:missing")).toBeNull();
  });
});

describe("price age", () => {
  it("counts calendar days in Korea time", () => {
    expect(priceAgeLabel("2026-12-05T14:00:00Z", new Date("2026-12-05T15:30:00Z"))).toBe("1일 전 가격");
    expect(priceAgeLabel("2026-12-05T01:00:00Z", new Date("2026-12-05T10:00:00Z"))).toBe("오늘 가격");
    expect(priceAgeLabel("2026-12-01T01:00:00Z", new Date("2026-12-05T10:00:00Z"))).toBe("4일 전 가격");
  });

  it("formats today's date in Korea time", () => {
    expect(kstToday(new Date("2026-12-05T15:30:00Z"))).toBe("2026-12-06");
  });
});
