import { describe, expect, it } from "vitest";
import { conditionCells, newConditionValues } from "./conditions";

describe("conditionCells", () => {
  it("marks every condition unknown without a query", () => {
    expect(conditionCells(undefined)).toEqual([
      { key: "destination", label: "목적지", value: null },
      { key: "dates", label: "날짜", value: null },
      { key: "adults", label: "인원", value: null },
      { key: "budget", label: "예산", value: null },
    ]);
  });

  it("formats known conditions and needs both dates for a range", () => {
    expect(conditionCells({
      destination: { name: "도쿄", airportCodes: ["NRT"] },
      departDate: "2026-12-27",
      adults: 2,
      budget: { amountKrw: 2000000, scope: "flight_hotel_total" },
    }).map((cell) => cell.value)).toEqual(["도쿄", null, "2명", "200만원"]);
    expect(conditionCells({ departDate: "2026-12-27", returnDate: "2026-12-30" })[1].value).toBe("12월 27일~30일");
  });
});

describe("newConditionValues", () => {
  it("lists values that appeared or changed since the previous query", () => {
    const before = { destination: { name: "도쿄", airportCodes: ["NRT"] }, adults: 2 };
    expect(newConditionValues(undefined, before)).toEqual(["도쿄", "2명"]);
    expect(newConditionValues(before, { ...before, adults: 3, departDate: "2026-12-27", returnDate: "2026-12-30" })).toEqual(["12월 27일~30일", "3명"]);
    expect(newConditionValues(before, before)).toEqual([]);
  });
});
