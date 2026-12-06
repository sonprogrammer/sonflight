import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ usePathname: () => "/saved" }));
vi.mock("@/services/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("@/services/supabase/admin", () => ({ createSupabaseAdminClient: vi.fn() }));
vi.mock("@/services/supabase/access", () => ({ getUserAccess: vi.fn() }));

import { createSupabaseServerClient } from "@/services/supabase/server";
import { getUserAccess } from "@/services/supabase/access";
import MemberLayout from "./layout";

afterEach(cleanup);

function signIn(role: "user" | "admin") {
  vi.mocked(createSupabaseServerClient).mockResolvedValue({ auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: "u1" } } }) } } as never);
  vi.mocked(getUserAccess).mockResolvedValue({ userId: "u1", email: "u@example.com", role, approved: true });
}

describe("MemberLayout", () => {
  it("모든 회원 페이지 위에 같은 헤더와 메뉴를 한 번 그린다", async () => {
    signIn("user");
    render(await MemberLayout({ children: <p>본문</p> }));
    expect(screen.getByRole("link", { name: "Son Flight" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "저장함" })).toHaveAttribute("aria-current", "page");
    expect(screen.queryByRole("link", { name: "사용자 관리" })).not.toBeInTheDocument();
    expect(screen.getByText("본문")).toBeInTheDocument();
  });

  it("관리자에게는 어느 페이지에서나 사용자 관리 메뉴를 보여준다", async () => {
    signIn("admin");
    render(await MemberLayout({ children: null }));
    expect(screen.getByRole("link", { name: "사용자 관리" })).toHaveAttribute("href", "/admin/users");
  });
});
