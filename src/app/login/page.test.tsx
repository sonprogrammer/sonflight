import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/login-buttons", () => ({ default: () => <div>로그인 버튼</div> }));
import LoginPage from "./page";

describe("LoginPage", () => {
  it("explains approval after login", async () => {
    render(await LoginPage({ searchParams: Promise.resolve({ error: "not_allowed" }) }));
    expect(screen.getByText(/로그인 후 관리자의 승인을 받으면/)).toBeInTheDocument();
    expect(screen.queryByText(/등록되지 않은 계정/)).not.toBeInTheDocument();
  });

  it("shows the authentication failure message", async () => {
    render(await LoginPage({ searchParams: Promise.resolve({ error: "auth_failed" }) }));
    expect(screen.getByText("로그인에 실패했습니다. 다시 시도해 주세요.")).toBeInTheDocument();
  });
});
