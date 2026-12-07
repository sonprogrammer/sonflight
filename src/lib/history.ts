import type { TripQuery } from "@/types/trip";
import { formatDateKo } from "./format";
import { kstToday } from "./saved";

export function conversationTitle(query: TripQuery): string {
  const parts: string[] = [];
  if (query.destination?.name) parts.push(query.destination.name);
  const date = [query.departDate, query.returnDate]
    .filter((value): value is string => Boolean(value))
    .map((value) => formatDateKo(value).split("(")[0])
    .join(" ~ ");
  if (date) parts.push(date);
  if (query.adults) parts.push(`${query.adults}명`);
  return parts.join(" · ") || "조건을 정하는 중인 대화";
}

export function isExpiredConversation(query: TripQuery, updatedAt: string, today: string): boolean {
  if (query.departDate) return query.departDate < today;
  const updatedDay = kstToday(new Date(updatedAt));
  return (Date.parse(today) - Date.parse(updatedDay)) / 86_400_000 > 30;
}
