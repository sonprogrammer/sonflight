import { z } from "zod";

export type BudgetScope = "flight_hotel_total" | "trip_total" | "per_person";

export interface Place {
  name: string;
  airportCodes: string[];
}

export interface TripQuery {
  destination?: Place;
  origin?: Place;
  departDate?: string;
  returnDate?: string;
  nights?: number;
  adults?: number;
  budget?: { amountKrw: number; scope?: BudgetScope };
  hotelArea?: string;
  directOnly?: boolean;
  /** "다음주", "12월 말"처럼 범위로만 말한 출발 시기. 출발일이 정해지면 지운다. */
  dateHint?: { from: string; to: string };
  /** "일본"처럼 나라만 말했을 때. 도시가 정해지면 지운다. */
  destinationCountry?: { name: string; cities: string[] };
}

export type TripQueryPatch = { [K in keyof TripQuery]?: TripQuery[K] | null };

const placeSchema = z.object({
  name: z.string(),
  airportCodes: z.array(z.string().regex(/^[A-Z]{3}$/)).min(1),
});

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const budgetSchema = z.object({
  amountKrw: z.number().positive(),
  scope: z.enum(["flight_hotel_total", "trip_total", "per_person"]).optional(),
});

const dateHintSchema = z.object({ from: dateSchema, to: dateSchema });
const countrySchema = z.object({ name: z.string(), cities: z.array(z.string()) });

const queryShape = {
  destination: placeSchema.optional(),
  origin: placeSchema.optional(),
  departDate: dateSchema.optional(),
  returnDate: dateSchema.optional(),
  nights: z.number().int().min(1).optional(),
  adults: z.number().int().min(1).max(9).optional(),
  budget: budgetSchema.optional(),
  hotelArea: z.string().optional(),
  directOnly: z.boolean().optional(),
  dateHint: dateHintSchema.optional(),
  destinationCountry: countrySchema.optional(),
};

export const tripQuerySchema: z.ZodType<TripQuery> = z.object(queryShape);
