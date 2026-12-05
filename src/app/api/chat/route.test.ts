import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/services/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("@/services/supabase/admin", () => ({ createSupabaseAdminClient: vi.fn() }));
vi.mock("@/services/supabase/access", () => ({ getUserAccess: vi.fn() }));
vi.mock("@/services/llm/client", () => ({ createLlmClient: vi.fn() }));
vi.mock("@/services/providers/serpapi", () => ({ createSerpApiProviders: vi.fn() }));
vi.mock("@/services/chat", () => ({ handleChatTurn: vi.fn() }));

import { createSupabaseServerClient } from "@/services/supabase/server";
import { getUserAccess } from "@/services/supabase/access";
import { handleChatTurn } from "@/services/chat";
import { POST } from "./route";

describe("POST /api/chat", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createSupabaseServerClient).mockResolvedValue({ auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: "u", email: "family@example.com" } }, error: null }) } } as never);
    vi.mocked(getUserAccess).mockResolvedValue({ userId: "u", email: "family@example.com", role: "user", approved: true });
    vi.mocked(handleChatTurn).mockResolvedValue({ type: "question", conversationId: "c", query: {}, text: "언제 출발해서 언제 돌아오시나요?" });
  });

  it("rejects an empty message with 400 before authentication or LLM use", async () => {
    const response = await POST(new Request("https://tour.example/api/chat", { method: "POST", body: JSON.stringify({ message: "" }) }));
    expect(response.status).toBe(400);
    expect(handleChatTurn).not.toHaveBeenCalled();
  });

  it("rejects an unauthenticated user with 401", async () => {
    vi.mocked(createSupabaseServerClient).mockResolvedValue({ auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }) } } as never);
    const response = await POST(new Request("https://tour.example/api/chat", { method: "POST", body: JSON.stringify({ message: "검색" }) }));
    expect(response.status).toBe(401);
    expect(handleChatTurn).not.toHaveBeenCalled();
  });

  it("rejects a pending user before search", async () => {
    vi.mocked(getUserAccess).mockResolvedValue({ userId: "u", email: "family@example.com", role: "user", approved: false });
    const response = await POST(new Request("https://tour.example/api/chat", { method: "POST", body: JSON.stringify({ message: "검색" }) }));
    expect(response.status).toBe(403);
    expect(handleChatTurn).not.toHaveBeenCalled();
  });

  it("rejects a user without an access record before search", async () => {
    vi.mocked(getUserAccess).mockResolvedValue(null);
    const response = await POST(new Request("https://tour.example/api/chat", { method: "POST", body: JSON.stringify({ message: "다시 검색" }) }));
    expect(response.status).toBe(403);
    expect(handleChatTurn).not.toHaveBeenCalled();
  });

  it("returns the turn result for an allowed user", async () => {
    const response = await POST(new Request("https://tour.example/api/chat", { method: "POST", body: JSON.stringify({ conversationId: "c", message: "검색" }) }));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ type: "question", conversationId: "c" });
    expect(handleChatTurn).toHaveBeenCalledWith(expect.anything(), { userId: "u", conversationId: "c", message: "검색" });
  });

  it("does not expose an unexpected exception to the client", async () => {
    vi.mocked(handleChatTurn).mockRejectedValue(new Error("internal secret"));
    const response = await POST(new Request("https://tour.example/api/chat", { method: "POST", body: JSON.stringify({ message: "검색" }) }));
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain("internal secret");
  });
});
