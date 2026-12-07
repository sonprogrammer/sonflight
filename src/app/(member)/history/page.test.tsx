import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ redirect: vi.fn((path: string) => { throw new Error(`redirect:${path}`); }) }));
vi.mock("@/services/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("@/services/supabase/admin", () => ({ createSupabaseAdminClient: vi.fn() }));
vi.mock("@/services/supabase/access", () => ({ getUserAccess: vi.fn() }));
vi.mock("@/services/supabase/repo", () => ({ listConversations: vi.fn() }));
import { createSupabaseServerClient } from "@/services/supabase/server";
import { getUserAccess } from "@/services/supabase/access";
import { listConversations } from "@/services/supabase/repo";
import type { ConversationSummary } from "@/types/store";
import HistoryPage from "./page";

const db = { auth: { getUser: vi.fn() } };
const conversation: ConversationSummary = {
  id: "conversation-1",
  query: { destination: { name: "도쿄", airportCodes: ["NRT"] }, adults: 2 },
  lastMessage: "더 싼 데 찾아줘",
  hasResults: true,
  updatedAt: "2026-12-05T15:30:00Z",
};

describe("HistoryPage", () => {
  afterEach(cleanup);
  beforeEach(() => {
    vi.clearAllMocks();
    db.auth.getUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    vi.mocked(createSupabaseServerClient).mockResolvedValue(db as never);
    vi.mocked(getUserAccess).mockResolvedValue({ userId: "u1", email: "user@example.com", role: "user", approved: true });
    vi.mocked(listConversations).mockResolvedValue([conversation]);
  });

  it("lists approved user's conversations", async () => {
    render(await HistoryPage());
    expect(screen.getByRole("heading", { name: "대화 기록", level: 1 })).toBeInTheDocument();
    expect(screen.getByText("여행 날짜가 지난 대화는 자동으로 지워져요.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /도쿄/ })).toHaveAttribute("href", "/?c=conversation-1");
    expect(listConversations).toHaveBeenCalledWith(db, "u1", expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/));
  });

  it("guides an empty list back to search", async () => {
    vi.mocked(listConversations).mockResolvedValue([]);
    render(await HistoryPage());
    expect(screen.getByText("아직 이어 갈 대화가 없어요.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "여행 검색하러 가기" })).toHaveAttribute("href", "/");
  });

  it("redirects signed-out users before listing", async () => {
    db.auth.getUser.mockResolvedValueOnce({ data: { user: null } });
    await expect(HistoryPage()).rejects.toThrow("redirect:/login");
    expect(listConversations).not.toHaveBeenCalled();
  });

  it("redirects unapproved users before listing", async () => {
    vi.mocked(getUserAccess).mockResolvedValueOnce(null);
    await expect(HistoryPage()).rejects.toThrow("redirect:/pending");
    expect(listConversations).not.toHaveBeenCalled();
  });
});
