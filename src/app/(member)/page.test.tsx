import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ redirect: vi.fn((path: string) => { throw new Error(`redirect:${path}`); }) }));
vi.mock("@/services/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("@/services/supabase/admin", () => ({ createSupabaseAdminClient: vi.fn() }));
vi.mock("@/services/supabase/access", () => ({ getUserAccess: vi.fn() }));
vi.mock("@/services/supabase/repo", () => ({ getConversation: vi.fn(), getSearch: vi.fn() }));
import { createSupabaseServerClient } from "@/services/supabase/server";
import { createSupabaseAdminClient } from "@/services/supabase/admin";
import { getUserAccess } from "@/services/supabase/access";
import { getConversation, getSearch } from "@/services/supabase/repo";
import Home from "./page";

const conversation = { id: "c1", userId: "u1", query: { destination: { name: "도쿄", airportCodes: ["NRT"] } }, messages: [{ role: "user", content: "도쿄 가요" }, { role: "assistant", content: "언제 출발하시나요?" }] } as const;
const search = { id: "s1", userId: "u1", query: conversation.query, results: { flights: [], hotels: [], combos: [], searchedAt: "2026-12-05T05:30:00Z" }, createdAt: "2026-12-05T05:30:00Z" } as const;

describe("Home", () => {
  afterEach(cleanup);
  beforeEach(() => {
    vi.clearAllMocks();
    Element.prototype.scrollIntoView = vi.fn();
    vi.mocked(createSupabaseServerClient).mockResolvedValue({ auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: "u1" } } }) } } as unknown as Awaited<ReturnType<typeof createSupabaseServerClient>>);
    vi.mocked(createSupabaseAdminClient).mockReturnValue({} as never);
    vi.mocked(getUserAccess).mockResolvedValue({ userId: "u1", email: "user@example.com", role: "user", approved: true });
  });

  it("shows search to an approved user", async () => {
    vi.mocked(getUserAccess).mockResolvedValue({ userId: "u1", email: "user@example.com", role: "user", approved: true });
    render(await Home());
    expect(screen.getByRole("heading", { name: /떠나세요/, level: 1 })).toBeInTheDocument();
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    expect(getConversation).not.toHaveBeenCalled();
  });

  it("restores the user's messages and conditions", async () => {
    vi.mocked(getConversation).mockResolvedValue(conversation as never);
    render(await Home({ searchParams: Promise.resolve({ c: "c1" }) }));
    expect(screen.getByText("도쿄 가요")).toBeInTheDocument();
    expect(screen.getByText("언제 출발하시나요?")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "지금까지 들은 조건" })).toHaveTextContent("도쿄");
    expect(getSearch).not.toHaveBeenCalled();
  });

  it("restores only an owned search snapshot and its saved price time", async () => {
    vi.mocked(getConversation).mockResolvedValue({ ...conversation, messages: [...conversation.messages, { role: "assistant", content: "검색 결과를 찾았어요." }], lastSearchId: "s1" } as never);
    vi.mocked(getSearch).mockResolvedValue(search as never);
    render(await Home({ searchParams: Promise.resolve({ c: "c1" }) }));
    expect(screen.getByText("검색 결과를 찾았어요. 바로 아래에서 확인해 보세요.")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "검색 조건" })).toHaveTextContent("도쿄");
    expect(screen.queryByRole("region", { name: "지금까지 들은 조건" })).not.toBeInTheDocument();
    expect(getSearch).toHaveBeenCalledWith(expect.anything(), "s1");
  });

  it.each([null, { ...conversation, userId: "u2" }])("starts fresh for missing or foreign conversation: %s", async (saved) => {
    vi.mocked(getConversation).mockResolvedValue(saved as never);
    render(await Home({ searchParams: Promise.resolve({ c: "c1" }) }));
    expect(screen.getByRole("heading", { name: /떠나세요/, level: 1 })).toBeInTheDocument();
    expect(getSearch).not.toHaveBeenCalled();
  });

  it("ignores a foreign search snapshot", async () => {
    vi.mocked(getConversation).mockResolvedValue({ ...conversation, lastSearchId: "s1" } as never);
    vi.mocked(getSearch).mockResolvedValue({ ...search, userId: "u2" } as never);
    render(await Home({ searchParams: Promise.resolve({ c: "c1" }) }));
    expect(screen.getByText("도쿄 가요")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "검색 조건" })).not.toBeInTheDocument();
  });

  it.each([null, new Error("snapshot unavailable")])("restores the conversation when the search snapshot is unavailable: %s", async (snapshot) => {
    vi.mocked(getConversation).mockResolvedValue({ ...conversation, lastSearchId: "s1" } as never);
    if (snapshot instanceof Error) vi.mocked(getSearch).mockRejectedValue(snapshot);
    else vi.mocked(getSearch).mockResolvedValue(null);
    render(await Home({ searchParams: Promise.resolve({ c: "c1" }) }));
    expect(screen.getByText("도쿄 가요")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "검색 조건" })).not.toBeInTheDocument();
  });

  it("redirects an unapproved user to pending", async () => {
    vi.mocked(getUserAccess).mockResolvedValue({ userId: "u1", email: "user@example.com", role: "user", approved: false });
    await expect(Promise.resolve().then(() => Home())).rejects.toThrow("redirect:/pending");
  });
});
