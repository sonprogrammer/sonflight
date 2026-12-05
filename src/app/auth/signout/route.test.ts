import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/services/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
import { createSupabaseServerClient } from "@/services/supabase/server";
import { POST } from "./route";

describe("signout", () => {
  it("signs out and redirects POST as GET to login", async () => {
    const signOut = vi.fn().mockResolvedValue({ error: null });
    vi.mocked(createSupabaseServerClient).mockResolvedValue({ auth: { signOut } } as unknown as Awaited<ReturnType<typeof createSupabaseServerClient>>);

    const response = await POST(new Request("https://tour.example/auth/signout", { method: "POST" }));

    expect(signOut).toHaveBeenCalledOnce();
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("https://tour.example/login");
  });
});
