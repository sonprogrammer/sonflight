import { describe, expect, it, vi } from "vitest";
import flightsFixture from "../../../../tests/fixtures/serpapi/google-flights.json";
import hotelsFixture from "../../../../tests/fixtures/serpapi/google-hotels.json";
import propertyFixture from "../../../../tests/fixtures/serpapi/google-hotels-property.json";
import { ProviderError } from "../types";
import { createSerpApiProviders } from "./index";

const flightParams = { originCodes: ["ICN", "GMP"], destinationCodes: ["NRT", "HND"], departDate: "2026-12-27", returnDate: "2026-12-30", adults: 2, directOnly: true };
const hotelParams = { query: "도쿄 신주쿠 호텔", checkIn: "2026-12-27", checkOut: "2026-12-30", adults: 2 };
const response = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

describe("SerpApi providers", () => {
  it("passes round-trip flight parameters and maps sorted offers", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => response(flightsFixture));
    const { flights } = createSerpApiProviders({ apiKey: "test-key", fetchFn });
    const offers = await flights.searchFlights(flightParams);
    const url = new URL(String(fetchFn.mock.calls[0][0]));
    expect(url.origin).toBe("https://serpapi.com");
    expect(url.pathname).toBe("/search.json");
    expect(Object.fromEntries(url.searchParams)).toMatchObject({ api_key: "test-key", engine: "google_flights", currency: "KRW", hl: "ko", gl: "kr", departure_id: "ICN,GMP", arrival_id: "NRT,HND", outbound_date: "2026-12-27", return_date: "2026-12-30", type: "1", adults: "2", stops: "1" });
    expect(offers).toHaveLength(6);
    expect(offers.map((offer) => offer.totalPriceKrw)).toEqual([330000, 350000, 390000, 480000, 520000, 600000]);
    expect(offers[0].outbound).toEqual({ departAirport: "ICN", departTime: "2026-12-27 07:00", arriveAirport: "NRT", arriveTime: "2026-12-27 11:20", durationMinutes: 260, stops: 1 });
    expect(offers[0].airlines).toEqual(["Peach", "Jetstar"]);
    expect(offers[0].bookingUrl).toBe("https://www.google.com/travel/flights?tokyo=1");
    expect(offers[0].id).toBe((await flights.searchFlights(flightParams))[0].id);
  });

  it("retries a single airport pair when a multi-airport flight search returns no results", async () => {
    const fetchFn = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(response({ error: "Google Flights hasn't returned any results for this query." }))
      .mockResolvedValueOnce(response(flightsFixture));
    const { flights } = createSerpApiProviders({ apiKey: "test-key", fetchFn });

    expect(await flights.searchFlights(flightParams)).toHaveLength(6);
    expect(fetchFn).toHaveBeenCalledTimes(2);
    const retry = new URL(String(fetchFn.mock.calls[1][0]));
    expect(retry.searchParams.get("departure_id")).toBe("ICN");
    expect(retry.searchParams.get("arrival_id")).toBe("NRT");
  });

  it("returns no flights when SerpApi reports no flights for a single airport pair", async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(response({ error: "Google Flights hasn't returned any results for this query." }));
    const { flights } = createSerpApiProviders({ apiKey: "test-key", fetchFn });

    expect(await flights.searchFlights({ ...flightParams, originCodes: ["ICN"], destinationCodes: ["NRT"] })).toEqual([]);
    expect(fetchFn).toHaveBeenCalledOnce();
  });

  it("passes hotel parameters and excludes properties without prices", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => response(hotelsFixture));
    const { hotels } = createSerpApiProviders({ apiKey: "test-key", fetchFn });
    const offers = await hotels.searchHotels(hotelParams);
    const url = new URL(String(fetchFn.mock.calls[0][0]));
    expect(Object.fromEntries(url.searchParams)).toMatchObject({ api_key: "test-key", engine: "google_hotels", currency: "KRW", hl: "ko", gl: "kr", q: "도쿄 신주쿠 호텔", check_in_date: "2026-12-27", check_out_date: "2026-12-30", adults: "2" });
    expect(offers).toHaveLength(5);
    expect(offers.map((offer) => offer.totalPriceKrw)).toEqual([210000, 270000, 330000, 420000, 660000]);
    expect(offers[3]).toMatchObject({ name: "Shinjuku Granbell", propertyToken: "tokyo-1", rating: 4.2, reviewCount: 530, hotelClass: 4, pricePerNightKrw: 140000, thumbnailUrl: "https://image.example/1.jpg", url: "https://hotel.example/1" });
    expect(offers[0].url).toBe("https://www.google.com/travel/hotels?tokyo=1");
  });

  it("maps hotel booking sources from property details", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => response(propertyFixture));
    const { hotels } = createSerpApiProviders({ apiKey: "test-key", fetchFn });
    const prices = await hotels.getHotelPrices("tokyo-1", hotelParams);
    expect(new URL(String(fetchFn.mock.calls[0][0])).searchParams.get("property_token")).toBe("tokyo-1");
    expect(prices).toEqual([
      { source: "Official", totalPriceKrw: 420000, pricePerNightKrw: 140000, url: "https://hotel.example/book" },
      { source: "Booking.com", totalPriceKrw: 390000, pricePerNightKrw: 130000, url: "https://booking.example/book" },
    ]);
  });

  it.each([new Response("bad", { status: 500 }), new Response("not json"), response({ error: "invalid key" })])("wraps failed responses in ProviderError", async (badResponse) => {
    const { flights } = createSerpApiProviders({ apiKey: "test-key", fetchFn: async () => badResponse.clone() });
    await expect(flights.searchFlights(flightParams)).rejects.toBeInstanceOf(ProviderError);
  });
});
