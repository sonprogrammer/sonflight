import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SavedSearch } from "@/types/store";

const { getSearch, createSupabaseAdminClient, notFound, getUser, getUserAccess } = vi.hoisted(() => ({
  getSearch: vi.fn(),
  createSupabaseAdminClient: vi.fn(() => ({ role: "admin" })),
  notFound: vi.fn(() => { throw new Error("notFound"); }),
  getUser: vi.fn(),
  getUserAccess: vi.fn(),
}));
vi.mock("@/services/supabase/repo", () => ({ getSearch }));
vi.mock("@/services/supabase/admin", () => ({ createSupabaseAdminClient }));
vi.mock("@/services/supabase/server", () => ({ createSupabaseServerClient: async () => ({ auth: { getUser } }) }));
vi.mock("@/services/supabase/access", () => ({ getUserAccess }));
vi.mock("next/navigation", () => ({ notFound }));

import SharePage, { generateMetadata } from "./page";

const id = "abcdefghijklmnop12345678";
const saved: SavedSearch = {
  id,
  userId: "private-user-id",
  createdAt: "2026-12-05T05:30:00Z",
  query: {
    destination: { name: "도쿄", airportCodes: ["NRT"] },
    origin: { name: "인천", airportCodes: ["ICN"] },
    departDate: "2026-12-27", returnDate: "2026-12-30", nights: 3, adults: 2,
  },
  results: {
    flights: [], hotels: [], searchedAt: "2026-12-05T05:30:00Z",
    combos: [{
      label: "최저가", totalKrw: 1234000, perPersonKrw: 617000, withinBudget: true,
      flight: { id: "f1", airlines: ["대한항공"], totalPriceKrw: 934000, bookingUrl: "https://example.com/flight", outbound: { departAirport: "인천", departTime: "2026-12-27T09:10", arriveAirport: "나리타", arriveTime: "2026-12-27T11:35", durationMinutes: 145, stops: 0 } },
      hotel: { id: "h1", name: "도쿄 호텔", propertyToken: "secret-token", pricePerNightKrw: 100000, totalPriceKrw: 300000, url: "https://example.com/hotel" },
    }],
  },
};

beforeEach(() => {
  vi.clearAllMocks();
  getSearch.mockResolvedValue(saved);
  getUser.mockResolvedValue({ data: { user: null } });
  getUserAccess.mockResolvedValue(null);
});

describe("SharePage", () => {
  it("저장된 검색 결과와 조회 시각을 공개 화면에 표시한다", async () => {
    render(await SharePage({ params: Promise.resolve({ id }) }));
    expect(screen.getByRole("heading", { name: "여행 검색 결과", level: 1 })).toBeInTheDocument();
    expect(screen.getByText("12월 5일 14:30 기준 가격이에요. 실제 가격은 예약 사이트에서 확인해 주세요.")).toBeInTheDocument();
    expect(screen.getByText("1,234,000원")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "나도 검색해 보기" })).toHaveAttribute("href", "/");
    expect(screen.queryByText("private-user-id")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "예약 사이트별 가격 비교" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "가족에게 공유하기" })).not.toBeInTheDocument();
    expect(getSearch).toHaveBeenCalledWith(createSupabaseAdminClient.mock.results[0].value, id);
  });

  it("로그인하지 않은 사람에게는 저장 버튼을 보여주지 않는다", async () => {
    render(await SharePage({ params: Promise.resolve({ id }) }));
    expect(screen.queryByRole("button", { name: "저장" })).not.toBeInTheDocument();
  });

  it("승인된 사용자는 공유 페이지에서도 저장할 수 있다", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ items: [] })));
    getUser.mockResolvedValue({ data: { user: { id: "viewer" } } });
    getUserAccess.mockResolvedValue({ userId: "viewer", email: "v@example.com", role: "user", approved: true });
    render(await SharePage({ params: Promise.resolve({ id }) }));
    expect(screen.getByRole("button", { name: "저장" })).toBeInTheDocument();
    expect(getUserAccess).toHaveBeenCalledWith(createSupabaseAdminClient.mock.results[0].value, "viewer");
    vi.unstubAllGlobals();
  });

  it("없는 검색 결과는 notFound로 처리한다", async () => {
    getSearch.mockResolvedValue(null);
    await expect(SharePage({ params: Promise.resolve({ id }) })).rejects.toThrow("notFound");
    expect(notFound).toHaveBeenCalledOnce();
  });

  it.each(["short", "abcdefghijklmnop!", "abcdefghijklmnop/"])("잘못된 ID %s는 DB를 조회하지 않는다", async (badId) => {
    await expect(SharePage({ params: Promise.resolve({ id: badId }) })).rejects.toThrow("notFound");
    expect(getSearch).not.toHaveBeenCalled();
    expect(createSupabaseAdminClient).not.toHaveBeenCalled();
  });

  it("카카오톡 미리보기용 제목과 최저 추천 가격을 만든다", async () => {
    const metadata = await generateMetadata({ params: Promise.resolve({ id }) });
    expect(metadata).toMatchObject({
      title: "도쿄 여행 · 12월 27일~30일 · 2명",
      description: "추천 조합 최저 1,234,000원",
      openGraph: { title: "도쿄 여행 · 12월 27일~30일 · 2명", description: "추천 조합 최저 1,234,000원" },
    });
  });
});
