import type { Combo, FlightOffer, HotelOffer } from "@/types/offers";
import type { SavedKind, SavedPayload } from "@/types/saved";
import type { SearchResults } from "@/types/store";
import type { TripQuery } from "@/types/trip";

function flightKey(flight: FlightOffer): string {
  const { departAirport, departTime, arriveAirport, arriveTime } = flight.outbound;
  return JSON.stringify([flight.airlines, departAirport, departTime, arriveAirport, arriveTime]);
}

function hotelKey(hotel: HotelOffer): string {
  return hotel.propertyToken ? `token:${hotel.propertyToken}` : `name:${hotel.name}`;
}

export function savedItemKey(kind: "combo", offer: Combo): string;
export function savedItemKey(kind: "flight", offer: FlightOffer): string;
export function savedItemKey(kind: "hotel", offer: HotelOffer): string;
export function savedItemKey(kind: SavedKind, offer: Combo | FlightOffer | HotelOffer): string {
  if (kind === "flight") return flightKey(offer as FlightOffer);
  if (kind === "hotel") return hotelKey(offer as HotelOffer);
  const combo = offer as Combo;
  return `${flightKey(combo.flight)}|${hotelKey(combo.hotel)}`;
}

export function tripKey(query: TripQuery): string | null {
  const name = query.destination?.name.trim();
  if (!name || !query.departDate || !query.returnDate || !query.adults) return null;
  return JSON.stringify([name, query.departDate, query.returnDate, query.adults]);
}

export function findSearchItem(results: SearchResults, kind: SavedKind, key: string): (SavedPayload & { priceKrw: number }) | null {
  if (kind === "combo") {
    const payload = results.combos.find((combo) => savedItemKey("combo", combo) === key);
    return payload ? { kind, payload, priceKrw: payload.totalKrw } : null;
  }
  if (kind === "flight") {
    const payload = results.flights.find((flight) => savedItemKey("flight", flight) === key);
    return payload ? { kind, payload, priceKrw: payload.totalPriceKrw } : null;
  }
  const payload = results.hotels.find((hotel) => savedItemKey("hotel", hotel) === key);
  return payload ? { kind, payload, priceKrw: payload.totalPriceKrw } : null;
}

export function kstToday(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function priceAgeLabel(searchedAt: string, now: Date): string {
  const days = Math.round((Date.parse(kstToday(now)) - Date.parse(kstToday(new Date(searchedAt)))) / 86_400_000);
  return days <= 0 ? "오늘 가격" : `${days}일 전 가격`;
}
