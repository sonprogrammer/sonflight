import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ redirect: vi.fn((path: string) => { throw new Error(`redirect:${path}`); }) }));
vi.mock("@/services/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("@/services/supabase/admin", () => ({ createSupabaseAdminClient: vi.fn() }));
vi.mock("@/services/supabase/access", () => ({ getUserAccess: vi.fn(), listUserAccess: vi.fn() }));
import { createSupabaseServerClient } from "@/services/supabase/server";
import { getUserAccess, listUserAccess } from "@/services/supabase/access";
import AdminUsersPage from "./page";

describe("Admin users page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createSupabaseServerClient).mockResolvedValue({ auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: "admin-1" } } }) } } as never);
    vi.mocked(getUserAccess).mockResolvedValue({ userId: "admin-1", email: "owner@example.com", role: "admin", approved: true });
    vi.mocked(listUserAccess).mockResolvedValue([
      { userId: "admin-1", email: "owner@example.com", role: "admin", approved: true },
      { userId: "user-1", email: "guest@example.com", role: "user", approved: false },
    ]);
  });

  it("shows pending accounts and an approval control to the administrator", async () => {
    render(await AdminUsersPage());
    expect(screen.getByText("guest@example.com")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "승인" })).toBeInTheDocument();
  });

  it("denies an ordinary user without listing accounts", async () => {
    vi.mocked(getUserAccess).mockResolvedValue({ userId: "admin-1", email: "user@example.com", role: "user", approved: true });
    await expect(AdminUsersPage()).rejects.toThrow("redirect:/");
    expect(listUserAccess).not.toHaveBeenCalled();
  });
});
