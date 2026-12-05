import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { createSearch, getCache, isEmailAllowed, tryConsumeUsage } from "./repo";

function fakeClient(result: { data: unknown; error: null }) {
  const chain = {
    select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn().mockResolvedValue(result), insert: vi.fn().mockResolvedValue({ error: null }),
  };
  chain.select.mockReturnValue(chain);
  chain.eq.mockReturnValue(chain);
  const from = vi.fn().mockReturnValue(chain);
  const rpc = vi.fn().mockResolvedValue({ data: true, error: null });
  return { client: { from, rpc } as unknown as SupabaseClient, chain, from, rpc };
}

describe("Supabase repo", () => {
  it("returns null for an expired cache entry", async () => {
    const db = fakeClient({ data: { payload: { price: 1 }, expires_at: "2026-12-05T00:00:00.000Z" }, error: null });
    expect(await getCache(db.client, "key", new Date("2026-12-05T00:00:00.000Z"))).toBeNull();
    expect(db.from).toHaveBeenCalledWith("search_cache");
    expect(db.chain.eq).toHaveBeenCalledWith("key", "key");
  });

  it("normalizes an email before lookup", async () => {
    const db = fakeClient({ data: { email: "test@example.com" }, error: null });
    expect(await isEmailAllowed(db.client, "  Test@Example.COM  ")).toBe(true);
    expect(db.chain.eq).toHaveBeenCalledWith("email", "test@example.com");
  });

  it("calls the atomic usage function with all limit inputs", async () => {
    const db = fakeClient({ data: null, error: null });
    expect(await tryConsumeUsage(db.client, "user-id", "2026-12-05", 20)).toBe(true);
    expect(db.rpc).toHaveBeenCalledWith("increment_usage", { p_user_id: "user-id", p_date: "2026-12-05", p_limit: 20 });
  });

  it("creates a URL-safe unpredictable search id", async () => {
    const db = fakeClient({ data: null, error: null });
    const id = await createSearch(db.client, { userId: "user-id", query: {}, results: { flights: [], hotels: [], combos: [], searchedAt: "2026-12-05T00:00:00.000Z" } });
    expect(id).toMatch(/^[A-Za-z0-9_-]{16,}$/);
    expect(db.chain.insert).toHaveBeenCalledWith(expect.objectContaining({ id, user_id: "user-id" }));
  });
});
