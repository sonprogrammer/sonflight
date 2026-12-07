import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { createSearch, getCache, getConversation, listConversations, saveConversation, tryConsumeUsage } from "./repo";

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
  it("reads a conversation's latest search and update time", async () => {
    const db = fakeClient({ data: { id: "c", user_id: "u", query: {}, messages: [], last_search_id: "s", updated_at: "2026-12-07T00:00:00Z" }, error: null });
    expect(await getConversation(db.client, "c")).toEqual({ id: "c", userId: "u", query: {}, messages: [], lastSearchId: "s", updatedAt: "2026-12-07T00:00:00Z" });
    expect(db.chain.select).toHaveBeenCalledWith("id, user_id, query, messages, last_search_id, updated_at");
  });

  it("saves a latest search when supplied and leaves it untouched when absent", async () => {
    const row = { id: "c", user_id: "u", query: {}, messages: [], last_search_id: "s", updated_at: "2026-12-07T00:00:00Z" };
    const chain = { update: vi.fn(), select: vi.fn(), eq: vi.fn(), single: vi.fn().mockResolvedValue({ data: row, error: null }) };
    chain.update.mockReturnValue(chain); chain.eq.mockReturnValue(chain); chain.select.mockReturnValue(chain);
    const from = vi.fn().mockReturnValue(chain);
    const db = { from } as unknown as SupabaseClient;
    expect(await saveConversation(db, { id: "c", userId: "u", query: {}, messages: [], lastSearchId: "s" })).toMatchObject({ lastSearchId: "s", updatedAt: row.updated_at });
    expect(chain.update).toHaveBeenCalledWith(expect.objectContaining({ last_search_id: "s" }));
    await saveConversation(db, { id: "c", userId: "u", query: {}, messages: [] });
    expect(chain.update).toHaveBeenLastCalledWith(expect.not.objectContaining({ last_search_id: expect.anything() }));
  });

  it("lists recent nonempty conversations and deletes expired ones in one scoped call", async () => {
    const rows = [
      { id: "past", user_id: "u", query: { departDate: "2026-12-06" }, messages: [{ role: "user", content: "지난 여행" }], last_search_id: null, updated_at: "2026-12-07T00:00:00Z" },
      { id: "old", user_id: "u", query: {}, messages: [{ role: "user", content: "오래된 대화" }], last_search_id: null, updated_at: "2026-11-06T14:59:00Z" },
      { id: "empty", user_id: "u", query: {}, messages: [], last_search_id: null, updated_at: "2026-12-07T00:00:00Z" },
      { id: "current", user_id: "u", query: { adults: 2 }, messages: [{ role: "user", content: "도쿄" }, { role: "assistant", content: "언제요?" }, { role: "user", content: "이번 달" }, { role: "assistant", content: "알겠습니다" }], last_search_id: "search-id", updated_at: "2026-12-07T00:00:00Z" },
    ];
    const selected = { select: vi.fn(), eq: vi.fn(), order: vi.fn(), limit: vi.fn().mockResolvedValue({ data: rows, error: null }) };
    selected.select.mockReturnValue(selected); selected.eq.mockReturnValue(selected); selected.order.mockReturnValue(selected);
    const deleted = { delete: vi.fn(), eq: vi.fn(), in: vi.fn().mockResolvedValue({ error: null }) };
    deleted.delete.mockReturnValue(deleted); deleted.eq.mockReturnValue(deleted);
    const from = vi.fn().mockReturnValueOnce(selected).mockReturnValueOnce(deleted);
    const db = { from } as unknown as SupabaseClient;
    expect(await listConversations(db, "u", "2026-12-07")).toEqual([{ id: "current", query: { adults: 2 }, lastMessage: "이번 달", hasResults: true, updatedAt: "2026-12-07T00:00:00Z" }]);
    expect(selected.eq).toHaveBeenCalledWith("user_id", "u");
    expect(selected.order).toHaveBeenCalledWith("updated_at", { ascending: false });
    expect(selected.limit).toHaveBeenCalledWith(50);
    expect(deleted.eq).toHaveBeenCalledWith("user_id", "u");
    expect(deleted.in).toHaveBeenCalledExactlyOnceWith("id", ["past", "old"]);
  });
  it("returns null for an expired cache entry", async () => {
    const db = fakeClient({ data: { payload: { price: 1 }, expires_at: "2026-12-05T00:00:00.000Z" }, error: null });
    expect(await getCache(db.client, "key", new Date("2026-12-05T00:00:00.000Z"))).toBeNull();
    expect(db.from).toHaveBeenCalledWith("search_cache");
    expect(db.chain.eq).toHaveBeenCalledWith("key", "key");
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
