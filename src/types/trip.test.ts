import { describe, expect, it } from "vitest";
import { tripQueryPatchSchema, tripQuerySchema } from "./trip";

describe("trip query schemas", () => {
  it("accepts a valid trip and rejects invalid dates", () => {
    expect(tripQuerySchema.safeParse({
      destination: { name: "도쿄", airportCodes: ["NRT", "HND"] },
      departDate: "2026-12-30",
      returnDate: "2027-01-02",
      nights: 3,
      adults: 2,
      budget: { amountKrw: 1850000, scope: "flight_hotel_total" },
    }).success).toBe(true);
    expect(tripQuerySchema.safeParse({ departDate: "2026/12/30" }).success).toBe(false);
  });

  it("rejects invalid counts, prices, and airport codes", () => {
    for (const value of [
      { nights: 0 }, { nights: 1.5 }, { adults: 0 }, { adults: 10 },
      { budget: { amountKrw: 0 } },
      { origin: { name: "인천", airportCodes: [] } },
      { origin: { name: "인천", airportCodes: ["icn"] } },
    ]) {
      expect(tripQuerySchema.safeParse(value).success).toBe(false);
    }
  });

  it("accepts null to clear a patch field and validates non-null values", () => {
    expect(tripQueryPatchSchema.safeParse({ destination: null, budget: null }).success).toBe(true);
    expect(tripQueryPatchSchema.safeParse({ adults: 10 }).success).toBe(false);
  });
});
