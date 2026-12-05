import { describe, expect, it } from "vitest";
import { getFlightHotelLimitKrw } from "./budget";

describe("getFlightHotelLimitKrw", () => {
  it("returns null without a budget or scope", () => {
    expect(getFlightHotelLimitKrw({})).toBeNull();
    expect(getFlightHotelLimitKrw({ budget: { amountKrw: 1000000 } })).toBeNull();
  });

  it("uses the total flight and hotel budget unchanged", () => {
    expect(getFlightHotelLimitKrw({ budget: { amountKrw: 1850000, scope: "flight_hotel_total" } })).toBe(1850000);
  });

  it("multiplies a per-person budget by adults, defaulting to one", () => {
    expect(getFlightHotelLimitKrw({ adults: 2, budget: { amountKrw: 1000000, scope: "per_person" } })).toBe(2000000);
    expect(getFlightHotelLimitKrw({ budget: { amountKrw: 1000000, scope: "per_person" } })).toBe(1000000);
  });

  it("subtracts local costs for every day and person from a trip budget", () => {
    expect(getFlightHotelLimitKrw({ adults: 2, nights: 3, budget: { amountKrw: 2000000, scope: "trip_total" } })).toBe(1200000);
    expect(getFlightHotelLimitKrw({ nights: 1, budget: { amountKrw: 500000, scope: "trip_total" } })).toBe(300000);
  });

  it("clamps a trip budget below estimated local costs to zero", () => {
    expect(getFlightHotelLimitKrw({ adults: 2, nights: 3, budget: { amountKrw: 500000, scope: "trip_total" } })).toBe(0);
  });
});
