import type { TripQuery, TripQueryPatch } from "../types/trip";
import type { TripTurn } from "../types/turn";
import { addDays, resolveCalendarDate, resolveDateExpr } from "./dates";
import { mergeTripQuery, resolveDates } from "./trip-query";

/** LLM이 옮긴 사용자 발화(TripTurn)를 현재 조건에 반영한다. 날짜 계산은 모두 여기서 한다. */
export function applyTurn(query: TripQuery, turn: TripTurn, today: string): TripQuery {
  const patch: TripQueryPatch = {};

  for (const field of turn.clear) {
    if (field === "dates") Object.assign(patch, { departDate: null, returnDate: null, nights: null, dateHint: null });
    else patch[field] = null;
  }

  if (turn.destination?.kind === "city") {
    patch.destination = { name: turn.destination.name, airportCodes: turn.destination.airportCodes };
    patch.destinationCountry = null;
  } else if (turn.destination?.kind === "country") {
    patch.destination = null;
    patch.destinationCountry = { name: turn.destination.name, cities: turn.destination.cities };
  }
  if (turn.origin) patch.origin = turn.origin;
  if (turn.adults !== null) patch.adults = turn.adults;
  if (turn.hotelArea !== null) patch.hotelArea = turn.hotelArea;
  if (turn.directOnly !== null) patch.directOnly = turn.directOnly;
  if (turn.budget) patch.budget = turn.budget.scope ? { amountKrw: turn.budget.amountKrw, scope: turn.budget.scope } : { amountKrw: turn.budget.amountKrw };

  if (turn.nights !== null) {
    patch.nights = turn.nights;
    if (!turn.returnDate) patch.returnDate = null;
  }

  const departure = turn.departure ? resolveDateExpr(turn.departure, today) : null;
  if (departure && "date" in departure) {
    patch.departDate = departure.date;
    patch.dateHint = null;
    // 출발일만 바뀌면 박수를 유지하고 귀국일을 다시 계산한다.
    if (!turn.returnDate && (turn.nights ?? query.nights)) patch.returnDate = null;
  } else if (departure) {
    Object.assign(patch, { dateHint: departure, departDate: null, returnDate: null });
  }

  if (turn.returnDate) {
    const onOrAfter = patch.departDate ?? query.departDate ?? today;
    const returnDate = resolveCalendarDate(turn.returnDate, onOrAfter);
    if (returnDate) {
      patch.returnDate = returnDate;
      if (turn.nights === null) patch.nights = null;
    }
  }

  let result = resolveDates(mergeTripQuery(query, patch));

  if (turn.shiftDays && result.departDate) {
    result = { ...result, departDate: addDays(result.departDate, turn.shiftDays) };
    if (result.returnDate) result.returnDate = addDays(result.returnDate, turn.shiftDays);
  }
  if (turn.nightsDelta && result.nights) {
    result = { ...result, nights: Math.max(1, result.nights + turn.nightsDelta) };
    delete result.returnDate;
  }
  return resolveDates(result);
}
