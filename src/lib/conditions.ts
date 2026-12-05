import type { TripQuery } from "../types/trip";
import { formatDateRangeShort, formatManwon } from "./format";

export type ConditionCell = { key: "destination" | "dates" | "adults" | "budget"; label: string; value: string | null };

export function conditionCells(q: TripQuery | undefined): ConditionCell[] {
  return [
    { key: "destination", label: "목적지", value: q?.destination?.name ?? null },
    { key: "dates", label: "날짜", value: q?.departDate && q.returnDate ? formatDateRangeShort(q.departDate, q.returnDate) : null },
    { key: "adults", label: "인원", value: q?.adults !== undefined ? `${q.adults}명` : null },
    { key: "budget", label: "예산", value: q?.budget ? formatManwon(q.budget.amountKrw) : null },
  ];
}

export function newConditionValues(previous: TripQuery | undefined, next: TripQuery): string[] {
  const before = conditionCells(previous);
  return conditionCells(next)
    .filter((cell, index) => cell.value !== null && cell.value !== before[index].value)
    .map((cell) => cell.value!);
}
