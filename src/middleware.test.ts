import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/services/supabase/server", () => ({ createSupabaseMiddlewareClient: vi.fn() }));
import { createSupabaseMiddlewareClient } from "@/services/supabase/server";
import { middleware } from "./middleware";

const getUser = vi.fn();

describe("middleware", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createSupabaseMiddlewareClient).mockImplementation((request) => ({
      client: { auth: { getUser } },
      getResponse: () => NextResponse.next({ request }),
    }) as unknown as ReturnType<typeof createSupabaseMiddlewareClient>);
  });

  it("redirects an anonymous page request to login", async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    const response = await middleware(new NextRequest("https://tour.example/"));
    expect(response.headers.get("location")).toBe("https://tour.example/login");
  });

  it("returns a 401 JSON response for an anonymous API request", async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    const response = await middleware(new NextRequest("https://tour.example/api/chat"));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "unauthorized" });
  });

  it("allows an anonymous shared result", async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    const response = await middleware(new NextRequest("https://tour.example/s/share-id"));
    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
  });

  it("allows an authenticated page request", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "user-id" } } });
    const response = await middleware(new NextRequest("https://tour.example/"));
    expect(response.status).toBe(200);
  });
});
