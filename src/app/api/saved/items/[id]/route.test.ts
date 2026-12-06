import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/services/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("@/services/supabase/admin", () => ({ createSupabaseAdminClient: vi.fn(() => ({ role: "admin" })) }));
vi.mock("@/services/supabase/access", () => ({ getUserAccess: vi.fn() }));
vi.mock("@/services/supabase/saved", () => ({ updateSavedMemo: vi.fn(), deleteSavedItem: vi.fn() }));

import { createSupabaseServerClient } from "@/services/supabase/server";
import { getUserAccess } from "@/services/supabase/access";
import { deleteSavedItem, updateSavedMemo } from "@/services/supabase/saved";
import { DELETE, PATCH } from "./route";

const id = "6f1c2a52-6c0f-4b5f-9a7e-2f6f3c1d9a10";
const db = { auth: { getUser: vi.fn() } };
const context = (value = id) => ({ params: Promise.resolve({ id: value }) });

beforeEach(() => {
  vi.clearAllMocks();
  db.auth.getUser.mockResolvedValue({ data: { user: { id: "u" } }, error: null });
  vi.mocked(createSupabaseServerClient).mockResolvedValue(db as never);
  vi.mocked(getUserAccess).mockResolvedValue({ userId: "u", email: "a@example.com", role: "user", approved: true });
  vi.mocked(updateSavedMemo).mockResolvedValue(true);
  vi.mocked(deleteSavedItem).mockResolvedValue(true);
});

function patch(body: unknown, value = id) {
  return PATCH(new Request("https://tour.example/api/saved/items/x", { method: "PATCH", body: JSON.stringify(body) }), context(value));
}

describe("PATCH /api/saved/items/[id]", () => {
  it("updates the memo of the user's item", async () => {
    expect((await patch({ memo: "  창가 자리  " })).status).toBe(200);
    expect(updateSavedMemo).toHaveBeenCalledWith(db, "u", id, "창가 자리");
  });

  it("rejects long memos and bad ids", async () => {
    expect((await patch({ memo: "가".repeat(201) })).status).toBe(400);
    expect((await patch({ memo: "" }, "not-a-uuid")).status).toBe(400);
    expect(updateSavedMemo).not.toHaveBeenCalled();
  });

  it("returns 404 for another user's or missing item, 403 for unapproved", async () => {
    vi.mocked(updateSavedMemo).mockResolvedValueOnce(false);
    expect((await patch({ memo: "" })).status).toBe(404);
    vi.mocked(getUserAccess).mockResolvedValueOnce({ userId: "u", email: "a@example.com", role: "user", approved: false });
    expect((await patch({ memo: "" })).status).toBe(403);
  });
});

describe("DELETE /api/saved/items/[id]", () => {
  it("deletes the user's item", async () => {
    const response = await DELETE(new Request("https://tour.example/api/saved/items/x", { method: "DELETE" }), context());
    expect(response.status).toBe(200);
    expect(deleteSavedItem).toHaveBeenCalledWith(db, "u", id);
  });

  it("returns 404 for a missing item and 401 when signed out", async () => {
    vi.mocked(deleteSavedItem).mockResolvedValueOnce(false);
    expect((await DELETE(new Request("https://tour.example/api/saved/items/x", { method: "DELETE" }), context())).status).toBe(404);
    db.auth.getUser.mockResolvedValueOnce({ data: { user: null }, error: null });
    expect((await DELETE(new Request("https://tour.example/api/saved/items/x", { method: "DELETE" }), context())).status).toBe(401);
  });
});
