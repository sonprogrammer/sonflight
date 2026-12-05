import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/services/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("@/services/supabase/admin", () => ({ createSupabaseAdminClient: vi.fn() }));
vi.mock("@/services/supabase/access", () => ({ getUserAccess: vi.fn(), setUserApproved: vi.fn() }));
import { createSupabaseServerClient } from "@/services/supabase/server";
import { createSupabaseAdminClient } from "@/services/supabase/admin";
import { getUserAccess, setUserApproved } from "@/services/supabase/access";
import { POST } from "./route";

const url = "https://tour.example/api/admin/users/user-1";
const context = { params: Promise.resolve({ id: "user-1" }) };
const request = (approved: unknown) => new Request(url, { method: "POST", body: JSON.stringify({ approved }) });
const adminClient = {} as ReturnType<typeof createSupabaseAdminClient>;

describe("POST /api/admin/users/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createSupabaseAdminClient).mockReturnValue(adminClient);
    vi.mocked(createSupabaseServerClient).mockResolvedValue({ auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: "admin-1" } } }) } } as never);
    vi.mocked(getUserAccess).mockResolvedValue({ userId: "admin-1", email: "owner@example.com", role: "admin", approved: true });
  });

  it.each([true, false])("lets an administrator set approved=%s", async (approved) => {
    const response = await POST(request(approved), context);
    expect(response.status).toBe(200);
    expect(setUserApproved).toHaveBeenCalledWith(adminClient, "user-1", approved);
  });

  it("rejects a non-administrator without changing approval", async () => {
    vi.mocked(getUserAccess).mockResolvedValue({ userId: "admin-1", email: "user@example.com", role: "user", approved: true });
    const response = await POST(request(true), context);
    expect(response.status).toBe(403);
    expect(setUserApproved).not.toHaveBeenCalled();
  });

  it("rejects a malformed approval value", async () => {
    const response = await POST(request("yes"), context);
    expect(response.status).toBe(400);
    expect(setUserApproved).not.toHaveBeenCalled();
  });
});
