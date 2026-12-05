import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/services/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("@/services/supabase/admin", () => ({ createSupabaseAdminClient: vi.fn() }));
vi.mock("@/services/supabase/access", () => ({ ensureUserAccess: vi.fn() }));

import { createSupabaseServerClient } from "@/services/supabase/server";
import { createSupabaseAdminClient } from "@/services/supabase/admin";
import { ensureUserAccess } from "@/services/supabase/access";
import { GET } from "./route";

const serverClient = { auth: { exchangeCodeForSession: vi.fn(), signOut: vi.fn() } };
const adminClient = {} as ReturnType<typeof createSupabaseAdminClient>;

describe("OAuth callback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createSupabaseServerClient).mockResolvedValue(serverClient as unknown as Awaited<ReturnType<typeof createSupabaseServerClient>>);
    vi.mocked(createSupabaseAdminClient).mockReturnValue(adminClient);
  });

  it("redirects an approved account to home", async () => {
    serverClient.auth.exchangeCodeForSession.mockResolvedValue({ data: { user: { id: "u1", email: "family@example.com" } }, error: null });
    vi.mocked(ensureUserAccess).mockResolvedValue({ userId: "u1", email: "family@example.com", role: "user", approved: true });

    const response = await GET(new Request("https://tour.example/auth/callback?code=valid"));

    expect(response.headers.get("location")).toBe("https://tour.example/");
    expect(ensureUserAccess).toHaveBeenCalledWith(adminClient, expect.objectContaining({ id: "u1" }), process.env.INITIAL_ADMIN_EMAIL);
    expect(serverClient.auth.signOut).not.toHaveBeenCalled();
  });

  it("keeps a new pending account signed in and redirects to pending", async () => {
    serverClient.auth.exchangeCodeForSession.mockResolvedValue({ data: { user: { id: "u2", email: "other@example.com" } }, error: null });
    vi.mocked(ensureUserAccess).mockResolvedValue({ userId: "u2", email: "other@example.com", role: "user", approved: false });

    const response = await GET(new Request("https://tour.example/auth/callback?code=valid"));

    expect(response.headers.get("location")).toBe("https://tour.example/pending");
    expect(serverClient.auth.signOut).not.toHaveBeenCalled();
  });

  it("keeps a user without an email pending", async () => {
    serverClient.auth.exchangeCodeForSession.mockResolvedValue({ data: { user: { id: "u3", email: undefined } }, error: null });
    vi.mocked(ensureUserAccess).mockResolvedValue({ userId: "u3", email: "", role: "user", approved: false });

    const response = await GET(new Request("https://tour.example/auth/callback?code=valid"));

    expect(response.headers.get("location")).toBe("https://tour.example/pending");
    expect(serverClient.auth.signOut).not.toHaveBeenCalled();
  });

  it("redirects a failed code exchange to the auth error", async () => {
    serverClient.auth.exchangeCodeForSession.mockResolvedValue({ data: { user: null }, error: { message: "bad code" } });

    const response = await GET(new Request("https://tour.example/auth/callback?code=invalid"));

    expect(response.headers.get("location")).toBe("https://tour.example/login?error=auth_failed");
    expect(ensureUserAccess).not.toHaveBeenCalled();
  });
});
