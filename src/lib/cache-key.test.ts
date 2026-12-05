import { describe, expect, it } from "vitest";
import { buildCacheKey } from "./cache-key";

describe("buildCacheKey", () => {
  it("ignores object key order, including nested keys", () => {
    expect(buildCacheKey("flights", { dates: { depart: "2026-12-27", return: "2026-12-30" }, adults: 2 }))
      .toBe(buildCacheKey("flights", { adults: 2, dates: { return: "2026-12-30", depart: "2026-12-27" } }));
  });

  it("distinguishes kinds and parameter values", () => {
    const key = buildCacheKey("hotels", { adults: 2 });
    expect(key).not.toBe(buildCacheKey("hotels", { adults: 3 }));
    expect(key).not.toBe(buildCacheKey("hotel-prices", { adults: 2 }));
  });
});
