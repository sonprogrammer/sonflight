import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/supabase/browser", () => ({ createSupabaseBrowserClient: vi.fn() }));
import { createSupabaseBrowserClient } from "@/services/supabase/browser";
import LoginButtons from "./login-buttons";

const signInWithOAuth = vi.fn();

describe("LoginButtons", () => {
  afterEach(cleanup);
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createSupabaseBrowserClient).mockReturnValue({ auth: { signInWithOAuth } } as unknown as ReturnType<typeof createSupabaseBrowserClient>);
  });

  it.each([["구글로 로그인", "google"], ["카카오로 로그인", "kakao"]])("starts %s OAuth", (label, provider) => {
    render(<LoginButtons />);
    fireEvent.click(screen.getByRole("button", { name: label }));
    expect(signInWithOAuth).toHaveBeenCalledWith({ provider, options: { redirectTo: "http://localhost:3000/auth/callback" } });
  });
});
