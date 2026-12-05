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
};

export const tripQuerySchema: z.ZodType<TripQuery> = z.object(queryShape);
export const tripQueryPatchSchema: z.ZodType<TripQueryPatch> = z.object({
  destination: placeSchema.nullable().optional(),
  origin: placeSchema.nullable().optional(),
  departDate: dateSchema.nullable().optional(),
  returnDate: dateSchema.nullable().optional(),
  nights: z.number().int().min(1).nullable().optional(),
  adults: z.number().int().min(1).max(9).nullable().optional(),
  budget: budgetSchema.nullable().optional(),
  hotelArea: z.string().nullable().optional(),
  directOnly: z.boolean().nullable().optional(),
});
