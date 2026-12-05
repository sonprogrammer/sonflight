import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/services/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("@/services/supabase/admin", () => ({ createSupabaseAdminClient: vi.fn() }));
vi.mock("@/services/supabase/repo", () => ({ isEmailAllowed: vi.fn() }));

import { createSupabaseServerClient } from "@/services/supabase/server";
import { createSupabaseAdminClient } from "@/services/supabase/admin";
import { isEmailAllowed } from "@/services/supabase/repo";
import { GET } from "./route";

const serverClient = { auth: { exchangeCodeForSession: vi.fn(), signOut: vi.fn() } };
const adminClient = {} as ReturnType<typeof createSupabaseAdminClient>;

describe("OAuth callback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createSupabaseServerClient).mockResolvedValue(serverClient as unknown as Awaited<ReturnType<typeof createSupabaseServerClient>>);
    vi.mocked(createSupabaseAdminClient).mockReturnValue(adminClient);
  });

  it("redirects an allowed email to home", async () => {
    serverClient.auth.exchangeCodeForSession.mockResolvedValue({ data: { user: { email: "family@example.com" } }, error: null });
    vi.mocked(isEmailAllowed).mockResolvedValue(true);

    const response = await GET(new Request("https://tour.example/auth/callback?code=valid"));

    expect(response.headers.get("location")).toBe("https://tour.example/");
    expect(isEmailAllowed).toHaveBeenCalledWith(adminClient, "family@example.com");
    expect(serverClient.auth.signOut).not.toHaveBeenCalled();
  });

  it("signs out an unlisted email and redirects to login", async () => {
    serverClient.auth.exchangeCodeForSession.mockResolvedValue({ data: { user: { email: "other@example.com" } }, error: null });
    vi.mocked(isEmailAllowed).mockResolvedValue(false);

    const response = await GET(new Request("https://tour.example/auth/callback?code=valid"));

    expect(response.headers.get("location")).toBe("https://tour.example/login?error=not_allowed");
    expect(serverClient.auth.signOut).toHaveBeenCalledOnce();
  });

  it("signs out a user without an email", async () => {
    serverClient.auth.exchangeCodeForSession.mockResolvedValue({ data: { user: { email: undefined } }, error: null });

    const response = await GET(new Request("https://tour.example/auth/callback?code=valid"));

    expect(response.headers.get("location")).toBe("https://tour.example/login?error=not_allowed");
    expect(isEmailAllowed).not.toHaveBeenCalled();
    expect(serverClient.auth.signOut).toHaveBeenCalledOnce();
  });

  it("redirects a failed code exchange to the auth error", async () => {
    serverClient.auth.exchangeCodeForSession.mockResolvedValue({ data: { user: null }, error: { message: "bad code" } });

    const response = await GET(new Request("https://tour.example/auth/callback?code=invalid"));

    expect(response.headers.get("location")).toBe("https://tour.example/login?error=auth_failed");
    expect(isEmailAllowed).not.toHaveBeenCalled();
  });
});
