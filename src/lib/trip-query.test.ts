import { describe, expect, it } from "vitest";
import type { TripQuery } from "../types/trip";
import {
  getMissingFields, isSearchReady, mergeTripQuery, resolveDates, validateDates,
} from "./trip-query";

const complete: TripQuery = {
  destination: { name: "도쿄", airportCodes: ["NRT"] },
  origin: { name: "인천", airportCodes: ["ICN"] },
  departDate: "2026-12-30",
  returnDate: "2027-01-02",
  adults: 2,
};

describe("mergeTripQuery", () => {
  it("deletes null fields and preserves absent fields without mutating the previous query", () => {
    const prev: TripQuery = { ...complete, hotelArea: "신주쿠" };
    expect(mergeTripQuery(prev, { hotelArea: null, adults: undefined })).toEqual(complete);
    expect(prev.hotelArea).toBe("신주쿠");
  });

  it("merges a budget amount while keeping its scope", () => {
    expect(mergeTripQuery({ budget: { amountKrw: 1000000, scope: "per_person" } },
      { budget: { amountKrw: 1850000 } }).budget).toEqual({ amountKrw: 1850000, scope: "per_person" });
  });
});

describe("resolveDates", () => {
  it("calculates the return date from nights across a month and year boundary", () => {
    expect(resolveDates({ departDate: "2026-12-30", nights: 3 })).toEqual({
      departDate: "2026-12-30", nights: 3, returnDate: "2027-01-02",
    });
  });

  it("recalculates nights from dates when the old nights disagree", () => {
    expect(resolveDates({ departDate: "2026-12-30", returnDate: "2027-01-02", nights: 5 }).nights).toBe(3);
  });
});

describe("validateDates", () => {
  it("returns a Korean error for a past departure", () => {
    expect(validateDates({ departDate: "2026-12-04" }, "2026-12-05")).toMatch(/출발일.*과거/);
  });

  it("returns a Korean error when return is not after departure", () => {
    expect(validateDates({ departDate: "2026-12-05", returnDate: "2026-12-05" }, "2026-12-05")).toMatch(/귀국일.*출발일/);
  });

  it("accepts a future trip", () => {
    expect(validateDates(complete, "2026-12-05")).toBeNull();
  });
});

describe("missing fields", () => {
  it("reports fields in the required order and recognizes dates resolved from nights", () => {
    expect(getMissingFields({ budget: { amountKrw: 1850000 } })).toEqual([
      "destination", "dates", "origin", "adults", "budgetScope",
    ]);
    expect(getMissingFields({ ...complete, returnDate: undefined, nights: 3 })).toEqual([]);
  });

  it("requires budget scope only when a budget exists", () => {
    expect(getMissingFields(complete)).toEqual([]);
    expect(getMissingFields({ ...complete, budget: { amountKrw: 1850000 } })).toEqual(["budgetScope"]);
  });

  it("marks a query ready only when required fields are present", () => {
    expect(isSearchReady(complete)).toBe(true);
    expect(isSearchReady({ ...complete, adults: undefined })).toBe(false);
  });
});
