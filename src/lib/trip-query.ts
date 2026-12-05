import type { TripQuery, TripQueryPatch } from "../types/trip";

export type MissingField = "destination" | "dates" | "origin" | "adults" | "budgetScope";

const dayMs = 24 * 60 * 60 * 1000;

export function mergeTripQuery(prev: TripQuery, patch: TripQueryPatch): TripQuery {
  const result = { ...prev };
  for (const key of Object.keys(patch) as (keyof TripQuery)[]) {
    const value = patch[key];
    if (value === null) {
      delete result[key];
    } else if (value !== undefined) {
      if (key === "budget" && patch.budget) {
        result.budget = { ...result.budget, ...patch.budget };
      } else {
        Object.assign(result, { [key]: value });
      }
    }
  }
  return result;
}

export function resolveDates(q: TripQuery): TripQuery {
  if (!q.departDate) return { ...q };
  const departure = Date.parse(`${q.departDate}T00:00:00Z`);
  if (q.returnDate) {
    const nights = (Date.parse(`${q.returnDate}T00:00:00Z`) - departure) / dayMs;
    return { ...q, nights };
  }
  if (q.nights) {
    const returnDate = new Date(departure + q.nights * dayMs).toISOString().slice(0, 10);
    return { ...q, returnDate };
  }
  return { ...q };
}

export function validateDates(q: TripQuery, today: string): string | null {
  if (q.departDate && q.departDate < today) return "출발일은 과거일 수 없습니다.";
  if (q.departDate && q.returnDate && q.returnDate <= q.departDate) {
    return "귀국일은 출발일보다 늦어야 합니다.";
  }
  return null;
}

export function getMissingFields(q: TripQuery): MissingField[] {
  const resolved = resolveDates(q);
  const missing: MissingField[] = [];
  if (!q.destination) missing.push("destination");
  if (!resolved.departDate || !resolved.returnDate) missing.push("dates");
  if (!q.origin) missing.push("origin");
  if (!q.adults) missing.push("adults");
  if (q.budget && !q.budget.scope) missing.push("budgetScope");
  return missing;
}

export function isSearchReady(q: TripQuery): boolean {
  return getMissingFields(q).length === 0;
}
