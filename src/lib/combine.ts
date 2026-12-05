import type { Combo, ComboLabel, FlightOffer, HotelOffer } from "../types/offers";
import type { TripQuery } from "../types/trip";
import { getFlightHotelLimitKrw } from "./budget";

export function buildCombos(flights: FlightOffer[], hotels: HotelOffer[], q: TripQuery): Combo[] {
  if (flights.length === 0 || hotels.length === 0) return [];

  const limit = getFlightHotelLimitKrw(q);
  const pairs = flights.flatMap((flight) => hotels.map((hotel) => ({
    flight, hotel, totalKrw: flight.totalPriceKrw + hotel.totalPriceKrw,
  })));
  const eligible = limit === null ? pairs : pairs.filter((pair) => pair.totalKrw <= limit);
  const cheapest = (items: typeof pairs) => [...items].sort((a, b) => a.totalKrw - b.totalKrw)[0];

  if (eligible.length === 0) {
    const pair = cheapest(pairs);
    return [{ label: "최저가", ...pair, perPersonKrw: Math.round(pair.totalKrw / (q.adults ?? 1)), withinBudget: false }];
  }

  const selections: { label: ComboLabel; pair: (typeof pairs)[number] | undefined }[] = [
    { label: "최저가", pair: cheapest(eligible) },
    { label: "평점 우선", pair: [...eligible].filter(({ hotel }) => hotel.rating !== undefined)
      .sort((a, b) => b.hotel.rating! - a.hotel.rating! || a.totalKrw - b.totalKrw)[0] },
    { label: "직항 우선", pair: cheapest(eligible.filter(({ flight }) => flight.outbound.stops === 0)) },
  ];
  const seen = new Set<string>();
  const result: Combo[] = [];
  for (const { label, pair } of selections) {
    if (!pair) continue;
    const key = JSON.stringify([pair.flight.id, pair.hotel.id]);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({ label, ...pair, perPersonKrw: Math.round(pair.totalKrw / (q.adults ?? 1)), withinBudget: limit === null ? null : true });
  }
  return result;
}
