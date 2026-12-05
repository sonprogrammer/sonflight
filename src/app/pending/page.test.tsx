import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/services/supabase/server", () => ({ createSupabaseServerClient: vi.fn().mockResolvedValue({ auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: "u1" } } }) } }) }));
vi.mock("@/services/supabase/admin", () => ({ createSupabaseAdminClient: vi.fn() }));
vi.mock("@/services/supabase/access", () => ({ getUserAccess: vi.fn().mockResolvedValue({ userId: "u1", role: "user", approved: false }) }));
import { getUserAccess } from "@/services/supabase/access";
import PendingPage from "./page";

describe("Pending page", () => {
  beforeEach(() => vi.mocked(getUserAccess).mockResolvedValue({ userId: "u1", email: "user@example.com", role: "user", approved: false }));
  afterEach(cleanup);

  it("explains that an authenticated account needs administrator approval", async () => {
    render(await PendingPage());
    expect(screen.getByRole("heading", { name: /승인 대기/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /새로고침/ })).toHaveAttribute("href", "/pending");
  });

  it("submits logout using the sign-out route's POST method", async () => {
    render(await PendingPage());
    expect(screen.getByRole("button", { name: "로그아웃" }).closest("form")).toHaveAttribute("method", "post");
    expect(screen.getByRole("button", { name: "로그아웃" }).closest("form")).toHaveAttribute("action", "/auth/signout");
  });

  it("asks a signed-in user without an access record to log in again", async () => {
    vi.mocked(getUserAccess).mockResolvedValue(null);
    render(await PendingPage());
    expect(screen.getByText(/계정 등록을 마치려면/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "다시 로그인" }).closest("form")).toHaveAttribute("action", "/auth/signout");
  });
});
