import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ redirect: vi.fn((path: string) => { throw new Error(`redirect:${path}`); }) }));
vi.mock("@/services/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("@/services/supabase/admin", () => ({ createSupabaseAdminClient: vi.fn() }));
vi.mock("@/services/supabase/access", () => ({ getUserAccess: vi.fn() }));
import { createSupabaseServerClient } from "@/services/supabase/server";
import { getUserAccess } from "@/services/supabase/access";
import Home from "./page";

describe("Home", () => {
  afterEach(cleanup);
  beforeEach(() => {
    vi.mocked(createSupabaseServerClient).mockResolvedValue({ auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: "u1" } } }) } } as unknown as Awaited<ReturnType<typeof createSupabaseServerClient>>);
  });

  it("shows search to an approved user", async () => {
    vi.mocked(getUserAccess).mockResolvedValue({ userId: "u1", email: "user@example.com", role: "user", approved: true });
    render(await Home());
    expect(screen.getByRole("heading", { name: /떠나세요/, level: 1 })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "사용자 관리" })).not.toBeInTheDocument();
  });

  it("shows the user management link to an administrator", async () => {
    vi.mocked(getUserAccess).mockResolvedValue({ userId: "u1", email: "admin@example.com", role: "admin", approved: true });
    render(await Home());
    expect(screen.getByRole("link", { name: "사용자 관리" })).toHaveAttribute("href", "/admin/users");
  });

  it("redirects an unapproved user to pending", async () => {
    vi.mocked(getUserAccess).mockResolvedValue({ userId: "u1", email: "user@example.com", role: "user", approved: false });
    await expect(Promise.resolve().then(() => Home())).rejects.toThrow("redirect:/pending");
  });
});
