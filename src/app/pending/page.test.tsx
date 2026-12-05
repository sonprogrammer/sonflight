import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/services/supabase/server", () => ({ createSupabaseServerClient: vi.fn().mockResolvedValue({ auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: "u1" } } }) } }) }));
vi.mock("@/services/supabase/admin", () => ({ createSupabaseAdminClient: vi.fn() }));
vi.mock("@/services/supabase/access", () => ({ getUserAccess: vi.fn().mockResolvedValue({ userId: "u1", role: "user", approved: false }) }));
import PendingPage from "./page";

describe("Pending page", () => {
  it("explains that an authenticated account needs administrator approval", async () => {
    render(await PendingPage());
    expect(screen.getByRole("heading", { name: /승인 대기/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /새로고침/ })).toHaveAttribute("href", "/pending");
  });
});
