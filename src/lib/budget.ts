import type { TripQuery } from "../types/trip";

export const LOCAL_COST_PER_PERSON_PER_DAY_KRW = 100_000;

export function getFlightHotelLimitKrw(q: TripQuery): number | null {
  if (!q.budget?.scope) return null;

  const { amountKrw, scope } = q.budget;
  const adults = q.adults ?? 1;

  switch (scope) {
    case "flight_hotel_total": return amountKrw;
    case "per_person": return amountKrw * adults;
    case "trip_total": return Math.max(0, amountKrw - LOCAL_COST_PER_PERSON_PER_DAY_KRW * adults * ((q.nights ?? 0) + 1));
  }
}
