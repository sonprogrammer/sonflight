import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import type { HotelOffer } from "@/types/offers";
import type { SavedSearch } from "@/types/store";
import { savedItemKey } from "@/lib/saved";
import { deleteSavedItem, getSavedStatus, getSharedTrip, listSavedTrips, saveItem, updateSavedMemo } from "./saved";

type Result = { data?: unknown; error: null };
type Call = { table: string; method: string; args: unknown[] };

// 호출 순서대로 결과를 돌려주는 가짜 Supabase 클라이언트. 각 from() 체인이 await될 때 다음 결과를 꺼낸다.
function fakeDb(results: Result[]) {
  const calls: Call[] = [];
  const from = vi.fn((table: string) => {
    const chain: Record<string, unknown> = {};
    for (const method of ["select", "eq", "lt", "gte", "insert", "upsert", "update", "delete", "order", "maybeSingle", "single"]) {
      chain[method] = (...args: unknown[]) => { calls.push({ table, method, args }); return chain; };
    }
    chain.then = (resolve: (value: Result) => unknown) => resolve(results.shift() ?? { data: null, error: null });
    return chain;
  });
  return { client: { from } as unknown as SupabaseClient, calls };
}

const hotel: HotelOffer = { id: "tok", name: "도쿄 호텔", propertyToken: "tok", pricePerNightKrw: 100000, totalPriceKrw: 300000 };
const search: SavedSearch = {
  id: "search-id-1234567890", userId: "other-user", createdAt: "2026-12-05T05:30:00Z",
  query: { destination: { name: "도쿄", airportCodes: ["NRT"] }, departDate: "2026-12-27", returnDate: "2026-12-30", adults: 2 },
  results: { flights: [], hotels: [hotel], combos: [], searchedAt: "2026-12-05T05:30:00Z" },
};
const tripRow = {
  id: "trip-1", query: search.query, depart_date: "2026-12-27", share_id: "share-id-1234567890",
  saved_items: [
    { id: "i2", kind: "hotel", item_key: "b", search_id: "s", payload: { ...hotel, totalPriceKrw: 500000 }, price_krw: 500000, searched_at: "2026-12-05T05:30:00Z", memo: "" },
    { id: "i1", kind: "hotel", item_key: "a", search_id: "s", payload: hotel, price_krw: 300000, searched_at: "2026-12-05T05:30:00Z", memo: "창가" },
  ],
};

describe("saveItem", () => {
  it("creates the trip and stores the server-side snapshot of the item", async () => {
    const db = fakeDb([{ error: null }, { data: { id: "trip-1" }, error: null }, { error: null }, { data: { id: "item-1" }, error: null }]);
    expect(await saveItem(db.client, { userId: "u", search, kind: "hotel", itemKey: savedItemKey("hotel", hotel) })).toEqual({ id: "item-1" });
    const tripUpsert = db.calls.find((c) => c.table === "saved_trips" && c.method === "upsert")!;
    expect(tripUpsert.args[0]).toMatchObject({ user_id: "u", query: search.query, depart_date: "2026-12-27", share_id: expect.stringMatching(/^[A-Za-z0-9_-]{16,}$/) });
    expect(tripUpsert.args[1]).toEqual({ onConflict: "user_id,trip_key", ignoreDuplicates: true });
    const itemUpsert = db.calls.find((c) => c.table === "saved_items" && c.method === "upsert")!;
    expect(itemUpsert.args[0]).toEqual({
      trip_id: "trip-1", user_id: "u", kind: "hotel", item_key: "token:tok", search_id: search.id,
      payload: hotel, price_krw: 300000, searched_at: "2026-12-05T05:30:00Z",
    });
    expect(itemUpsert.args[1]).toEqual({ onConflict: "trip_id,kind,item_key", ignoreDuplicates: true });
  });

  it("returns null without writing when the item is not in the search", async () => {
    const db = fakeDb([]);
    expect(await saveItem(db.client, { userId: "u", search, kind: "hotel", itemKey: "token:missing" })).toBeNull();
    expect(db.calls).toEqual([]);
  });

  it("returns null when the search has no trip grouping fields", async () => {
    const db = fakeDb([]);
    expect(await saveItem(db.client, { userId: "u", search: { ...search, query: {} }, kind: "hotel", itemKey: "token:tok" })).toBeNull();
    expect(db.calls).toEqual([]);
  });
});

describe("getSavedStatus", () => {
  it("lists saved keys of the user's matching trip", async () => {
    const db = fakeDb([{ data: { saved_items: [{ id: "i1", kind: "hotel", item_key: "token:tok" }] }, error: null }]);
    expect(await getSavedStatus(db.client, "u", search.query)).toEqual([{ id: "i1", kind: "hotel", itemKey: "token:tok" }]);
    expect(db.calls).toContainEqual({ table: "saved_trips", method: "eq", args: ["user_id", "u"] });
  });

  it("returns nothing for a trip that was never saved", async () => {
    expect(await getSavedStatus(fakeDb([{ data: null, error: null }]).client, "u", search.query)).toEqual([]);
  });
});

describe("listSavedTrips", () => {
  it("deletes past trips, then returns trips with items sorted by price", async () => {
    const db = fakeDb([{ error: null }, { data: [tripRow], error: null }]);
    const trips = await listSavedTrips(db.client, "u", "2026-12-06");
    expect(db.calls.slice(0, 3)).toEqual([
      { table: "saved_trips", method: "delete", args: [] },
      { table: "saved_trips", method: "eq", args: ["user_id", "u"] },
      { table: "saved_trips", method: "lt", args: ["depart_date", "2026-12-06"] },
    ]);
    expect(trips).toHaveLength(1);
    expect(trips[0]).toMatchObject({ id: "trip-1", departDate: "2026-12-27", shareId: "share-id-1234567890" });
    expect(trips[0].items.map((item) => item.id)).toEqual(["i1", "i2"]);
    expect(trips[0].items[0]).toMatchObject({ kind: "hotel", itemKey: "a", memo: "창가", priceKrw: 300000, payload: hotel });
  });
});

describe("getSharedTrip", () => {
  it("returns an upcoming trip by share id", async () => {
    const db = fakeDb([{ data: tripRow, error: null }]);
    expect(await getSharedTrip(db.client, "share-id-1234567890", "2026-12-06")).toMatchObject({ id: "trip-1" });
    expect(db.calls).toContainEqual({ table: "saved_trips", method: "gte", args: ["depart_date", "2026-12-06"] });
  });

  it("returns null when not found", async () => {
    expect(await getSharedTrip(fakeDb([{ data: null, error: null }]).client, "share-id-1234567890", "2026-12-06")).toBeNull();
  });
});

describe("updateSavedMemo", () => {
  it("updates only the user's item and reports whether it existed", async () => {
    const db = fakeDb([{ data: { id: "i1" }, error: null }]);
    expect(await updateSavedMemo(db.client, "u", "i1", "창가")).toBe(true);
    expect(db.calls).toContainEqual({ table: "saved_items", method: "update", args: [{ memo: "창가" }] });
    expect(db.calls).toContainEqual({ table: "saved_items", method: "eq", args: ["user_id", "u"] });
    expect(await updateSavedMemo(fakeDb([{ data: null, error: null }]).client, "u", "x", "")).toBe(false);
  });
});

describe("deleteSavedItem", () => {
  it("deletes the trip when its last item is removed", async () => {
    const db = fakeDb([{ data: { trip_id: "trip-1" }, error: null }, { data: [], error: null }, { error: null }]);
    expect(await deleteSavedItem(db.client, "u", "i1")).toBe(true);
    expect(db.calls.filter((c) => c.method === "delete").map((c) => c.table)).toEqual(["saved_items", "saved_trips"]);
  });

  it("keeps the trip when items remain", async () => {
    const db = fakeDb([{ data: { trip_id: "trip-1" }, error: null }, { data: [{ id: "i2" }], error: null }]);
    expect(await deleteSavedItem(db.client, "u", "i1")).toBe(true);
    expect(db.calls.filter((c) => c.method === "delete").map((c) => c.table)).toEqual(["saved_items"]);
  });

  it("reports a missing item", async () => {
    expect(await deleteSavedItem(fakeDb([{ data: null, error: null }]).client, "u", "x")).toBe(false);
  });
});
