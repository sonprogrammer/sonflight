import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const pathname = vi.hoisted(() => ({ value: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.value }));

import { MemberNav } from "./MemberNav";

afterEach(cleanup);

describe("MemberNav", () => {
  it("검색·저장함 메뉴와 POST 로그아웃을 보여주고, 사용자 관리는 관리자에게만 보여준다", () => {
    const { rerender } = render(<MemberNav isAdmin={false} />);
    const nav = within(screen.getByRole("navigation", { name: "메뉴" }));
    expect(nav.getByRole("link", { name: "검색" })).toHaveAttribute("href", "/");
    expect(nav.getByRole("link", { name: "저장함" })).toHaveAttribute("href", "/saved");
    expect(nav.getByRole("link", { name: "대화 기록" })).toHaveAttribute("href", "/history");
    expect(nav.queryByRole("link", { name: "사용자 관리" })).not.toBeInTheDocument();
    const form = nav.getByRole("button", { name: "로그아웃" }).closest("form");
    expect(form).toHaveAttribute("action", "/auth/signout");
    expect(form).toHaveAttribute("method", "post");
    rerender(<MemberNav isAdmin />);
    expect(screen.getByRole("link", { name: "사용자 관리" })).toHaveAttribute("href", "/admin/users");
  });

  it.each([
    ["/", "검색"],
    ["/saved", "저장함"],
    ["/history", "대화 기록"],
    ["/admin/users", "사용자 관리"],
  ])("%s에서는 %s 메뉴만 현재 페이지로 표시한다", (path, name) => {
    pathname.value = path;
    render(<MemberNav isAdmin />);
    expect(screen.getAllByRole("link").filter((link) => link.getAttribute("aria-current") === "page").map((link) => link.textContent)).toEqual([name]);
  });
});
