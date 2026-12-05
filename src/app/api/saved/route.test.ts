import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/services/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("@/services/supabase/admin", () => ({ createSupabaseAdminClient: vi.fn(() => ({ role: "admin" })) }));
vi.mock("@/services/supabase/access", () => ({ getUserAccess: vi.fn() }));
vi.mock("@/services/supabase/repo", () => ({ getSearch: vi.fn() }));
vi.mock("@/services/supabase/saved", () => ({ saveItem: vi.fn(), getSavedStatus: vi.fn() }));

import { createSupabaseServerClient } from "@/services/supabase/server";
import { getUserAccess } from "@/services/supabase/access";
import { getSearch } from "@/services/supabase/repo";
import { getSavedStatus, saveItem } from "@/services/supabase/saved";
import { GET, POST } from "./route";

const searchId = "abcdefghijklmnop12345678";
const search = { id: searchId, userId: "other", createdAt: "", query: { adults: 2 }, results: { flights: [], hotels: [], combos: [], searchedAt: "" } };
const db = { auth: { getUser: vi.fn() } };

function post(body: unknown) {
  return POST(new Request("https://tour.example/api/saved", { method: "POST", body: JSON.stringify(body) }));
}

beforeEach(() => {
  vi.clearAllMocks();
  db.auth.getUser.mockResolvedValue({ data: { user: { id: "u" } }, error: null });
  vi.mocked(createSupabaseServerClient).mockResolvedValue(db as never);
  vi.mocked(getUserAccess).mockResolvedValue({ userId: "u", email: "a@example.com", role: "user", approved: true });
  vi.mocked(getSearch).mockResolvedValue(search);
  vi.mocked(saveItem).mockResolvedValue({ id: "item-1" });
  vi.mocked(getSavedStatus).mockResolvedValue([{ id: "item-1", kind: "hotel", itemKey: "token:tok" }]);
});

describe("POST /api/saved", () => {
  it("rejects an invalid body with 400", async () => {
    expect((await post({ searchId, kind: "car", itemKey: "x" })).status).toBe(400);
    expect((await post({ searchId: "bad", kind: "hotel", itemKey: "x" })).status).toBe(400);
    expect(saveItem).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated and unapproved users", async () => {
    db.auth.getUser.mockResolvedValueOnce({ data: { user: null }, error: null });
    expect((await post({ searchId, kind: "hotel", itemKey: "x" })).status).toBe(401);
    vi.mocked(getUserAccess).mockResolvedValueOnce({ userId: "u", email: "a@example.com", role: "user", approved: false });
    expect((await post({ searchId, kind: "hotel", itemKey: "x" })).status).toBe(403);
    expect(saveItem).not.toHaveBeenCalled();
  });

  it("saves the item from the stored search, including another user's shared search", async () => {
    const response = await post({ searchId, kind: "hotel", itemKey: "token:tok" });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: "item-1" });
    expect(getSearch).toHaveBeenCalledWith({ role: "admin" }, searchId);
    expect(saveItem).toHaveBeenCalledWith(db, { userId: "u", search, kind: "hotel", itemKey: "token:tok" });
  });

  it("returns 404 for a missing search or item", async () => {
    vi.mocked(getSearch).mockResolvedValueOnce(null);
    expect((await post({ searchId, kind: "hotel", itemKey: "x" })).status).toBe(404);
    vi.mocked(saveItem).mockResolvedValueOnce(null);
    expect((await post({ searchId, kind: "hotel", itemKey: "x" })).status).toBe(404);
  });

  it("hides internal errors", async () => {
    vi.mocked(saveItem).mockRejectedValueOnce(new Error("internal secret"));
    const response = await post({ searchId, kind: "hotel", itemKey: "x" });
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain("internal secret");
  });
});

describe("GET /api/saved", () => {
  it("returns the saved status for the search's trip", async () => {
    const response = await GET(new Request(`https://tour.example/api/saved?searchId=${searchId}`));
    expect(await response.json()).toEqual({ items: [{ id: "item-1", kind: "hotel", itemKey: "token:tok" }] });
    expect(getSavedStatus).toHaveBeenCalledWith(db, "u", search.query);
  });

  it("validates the search id and access", async () => {
    expect((await GET(new Request("https://tour.example/api/saved?searchId=bad"))).status).toBe(400);
    vi.mocked(getUserAccess).mockResolvedValueOnce(null);
    expect((await GET(new Request(`https://tour.example/api/saved?searchId=${searchId}`))).status).toBe(403);
  });
});
