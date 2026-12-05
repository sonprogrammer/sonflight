import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ redirect: vi.fn((path: string) => { throw new Error(`redirect:${path}`); }) }));
vi.mock("@/services/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("@/services/supabase/admin", () => ({ createSupabaseAdminClient: vi.fn() }));
vi.mock("@/services/supabase/access", () => ({ getUserAccess: vi.fn() }));
import { createSupabaseServerClient } from "@/services/supabase/server";
import { getUserAccess } from "@/services/supabase/access";
import Home from "./page";

describe("Home", () => {
  beforeEach(() => {
    vi.mocked(createSupabaseServerClient).mockResolvedValue({ auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: "u1" } } }) } } as unknown as Awaited<ReturnType<typeof createSupabaseServerClient>>);
  });

  it("shows search to an approved user", async () => {
    vi.mocked(getUserAccess).mockResolvedValue({ userId: "u1", email: "user@example.com", role: "user", approved: true });
    render(await Home());
    expect(screen.getByRole("heading", { name: "여행 검색", level: 1 })).toBeInTheDocument();
  });

  it("redirects an unapproved user to pending", async () => {
    vi.mocked(getUserAccess).mockResolvedValue({ userId: "u1", email: "user@example.com", role: "user", approved: false });
    await expect(Promise.resolve().then(() => Home())).rejects.toThrow("redirect:/pending");
  });
});
