import { z } from "zod";

export const weekdays = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export const clearableFields = ["destination", "origin", "dates", "adults", "budget", "hotelArea", "directOnly"] as const;

const int = z.number().int();

// LLM은 사용자가 말한 날짜 표현만 옮긴다. 실제 날짜 계산은 src/lib/dates.ts가 한다.
export const dateExprSchema = z.strictObject({
  kind: z.enum(["date", "weekday", "week", "weekend", "period"]),
  year: int.nullable(),
  month: int.nullable(),
  day: int.nullable(),
  weekOffset: int.nullable(),
  weekday: z.enum(weekdays).nullable(),
  part: z.enum(["early", "mid", "late", "whole"]).nullable(),
});

export const calendarDateSchema = z.strictObject({
  year: int.nullable(),
  month: int,
  day: int,
});

const iataCodes = z.array(z.string()).refine((codes) => codes.every((code) => /^[A-Z]{3}$/.test(code)), "IATA 공항 코드는 대문자 3글자여야 합니다.");

export const tripTurnSchema = z.strictObject({
  intent: z.enum(["trip", "recommend"]),
  reply: z.string().nullable(),
  destination: z.strictObject({
    kind: z.enum(["city", "country"]),
    name: z.string(),
    airportCodes: iataCodes,
    cities: z.array(z.string()),
  }).refine((d) => d.kind === "country" || d.airportCodes.length > 0, "도시 목적지에는 airportCodes가 필요합니다.").nullable(),
  origin: z.strictObject({ name: z.string(), airportCodes: iataCodes }).refine((o) => o.airportCodes.length > 0, "출발지에는 airportCodes가 필요합니다.").nullable(),
  departure: dateExprSchema.nullable(),
  returnDate: calendarDateSchema.nullable(),
  nights: int.min(1).nullable(),
  adults: int.min(1).max(9).nullable(),
  budget: z.strictObject({
    amountKrw: z.number().positive(),
    scope: z.enum(["flight_hotel_total", "trip_total", "per_person"]).nullable(),
  }).nullable(),
  hotelArea: z.string().nullable(),
  directOnly: z.boolean().nullable(),
  nightsDelta: int.nullable(),
  shiftDays: int.nullable(),
  clear: z.array(z.enum(clearableFields)),
});

export type DateExpr = z.infer<typeof dateExprSchema>;
export type CalendarDate = z.infer<typeof calendarDateSchema>;
export type TripTurn = z.infer<typeof tripTurnSchema>;
