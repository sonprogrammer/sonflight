import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import initial from "../../tests/fixtures/llm/initial.json";
import dates from "../../tests/fixtures/llm/dates.json";
import scope from "../../tests/fixtures/llm/budget-scope.json";
import type { ChatCompleter } from "./llm/client";
import type { TripQuery } from "@/types/trip";
import { ProviderError, type FlightProvider, type HotelProvider } from "./providers/types";

vi.mock("server-only", () => ({}));
vi.mock("./supabase/repo", () => ({
  getConversation: vi.fn(), saveConversation: vi.fn(), tryConsumeUsage: vi.fn(),
  getCache: vi.fn(), setCache: vi.fn(), createSearch: vi.fn(),
}));

import { handleChatTurn } from "./chat";
import { getConversation, saveConversation, tryConsumeUsage, getCache, setCache, createSearch } from "./supabase/repo";

const db = {} as SupabaseClient;
const admin = {} as SupabaseClient;
const origin = { name: "인천", airportCodes: ["ICN"] };
const flight = { id: "f", airlines: ["항공"], outbound: { departAirport: "ICN", departTime: "09:00", arriveAirport: "NRT", arriveTime: "11:00", durationMinutes: 120, stops: 0 }, totalPriceKrw: 500000, bookingUrl: "https://example.com/flight" };
const hotel = { id: "h", name: "호텔", pricePerNightKrw: 100000, totalPriceKrw: 300000 };
const ready: TripQuery = { ...initial, ...dates, budget: { amountKrw: scope.budget.amountKrw, scope: "flight_hotel_total" }, origin, returnDate: "2026-12-30" };

function setup(patch: object = initial, date = "2026-12-05T00:00:00.000Z") {
  const llm: ChatCompleter = { completeJson: vi.fn().mockResolvedValue(JSON.stringify(patch)) };
  const flights: FlightProvider = { searchFlights: vi.fn().mockResolvedValue([flight]) };
  const hotels: HotelProvider = { searchHotels: vi.fn().mockResolvedValue([hotel]), getHotelPrices: vi.fn() };
  return { llm, flights, hotels, db, admin, now: () => new Date(date), dailyLimit: 20 };
}

describe("handleChatTurn", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getConversation).mockResolvedValue(null);
    vi.mocked(saveConversation).mockImplementation(async (_db, c) => ({ ...c, id: c.id ?? "conversation-1" }));
    vi.mocked(tryConsumeUsage).mockResolvedValue(true);
    vi.mocked(getCache).mockResolvedValue(null);
    vi.mocked(setCache).mockResolvedValue();
    vi.mocked(createSearch).mockResolvedValue("share-1");
  });

  it("asks for dates and saves the user and assistant messages without searching", async () => {
    const deps = setup();
    const result = await handleChatTurn(deps, { userId: "u", message: "도쿄 둘이 예산 200만원" });
    expect(result).toMatchObject({ type: "question", conversationId: "conversation-1", text: "언제 출발해서 언제 돌아오시나요?" });
    expect(saveConversation).toHaveBeenCalledWith(db, expect.objectContaining({ messages: [
      { role: "user", content: "도쿄 둘이 예산 200만원" },
      { role: "assistant", content: "언제 출발해서 언제 돌아오시나요?" },
    ] }));
    expect(tryConsumeUsage).not.toHaveBeenCalled();
    expect(deps.flights.searchFlights).not.toHaveBeenCalled();
  });

  it("asks for budget scope after the date answer when other fields are present", async () => {
    vi.mocked(getConversation).mockResolvedValue({ id: "c", userId: "u", query: { ...initial, origin }, messages: [] });
    const result = await handleChatTurn(setup(dates), { userId: "u", conversationId: "c", message: "12월 27일부터 3박" });
    expect(result).toMatchObject({ type: "question", conversationId: "c", query: { returnDate: "2026-12-30" } });
    expect(result.type === "question" && result.text).toContain("어디까지 포함인가요?");
    expect(tryConsumeUsage).not.toHaveBeenCalled();
  });

  it("returns results, caches both searches, and saves a share snapshot", async () => {
    vi.mocked(getConversation).mockResolvedValue({ id: "c", userId: "u", query: ready, messages: [] });
    const deps = setup({});
    const result = await handleChatTurn(deps, { userId: "u", conversationId: "c", message: "검색해줘" });
    expect(result).toMatchObject({ type: "results", conversationId: "c", shareId: "share-1", results: { flights: [flight], hotels: [hotel], searchedAt: "2026-12-05T00:00:00.000Z" } });
    expect(deps.flights.searchFlights).toHaveBeenCalledOnce();
    expect(deps.hotels.searchHotels).toHaveBeenCalledWith({ query: "도쿄  호텔", checkIn: "2026-12-27", checkOut: "2026-12-30", adults: 2 });
    expect(setCache).toHaveBeenCalledTimes(2);
    expect(createSearch).toHaveBeenCalledWith(db, expect.objectContaining({ userId: "u", results: expect.objectContaining({ combos: expect.any(Array) }) }));
    expect(saveConversation).toHaveBeenCalledWith(db, expect.objectContaining({ lastSearchId: "share-1", messages: expect.arrayContaining([{ role: "assistant", content: "검색 결과를 찾았어요." }]) }));
  });

  it("uses cached results after consuming usage", async () => {
    vi.mocked(getConversation).mockResolvedValue({ id: "c", userId: "u", query: ready, messages: [] });
    vi.mocked(getCache).mockImplementation(async (_admin, key) => key.startsWith("flights:") ? [flight] : [hotel]);
    const deps = setup({});
    const result = await handleChatTurn(deps, { userId: "u", conversationId: "c", message: "다시 검색" });
    expect(result.type).toBe("results");
    expect(tryConsumeUsage).toHaveBeenCalledOnce();
    expect(deps.flights.searchFlights).not.toHaveBeenCalled();
    expect(deps.hotels.searchHotels).not.toHaveBeenCalled();
  });

  it("recalculates checkout when a follow-up changes only the number of nights", async () => {
    vi.mocked(getConversation).mockResolvedValue({ id: "c", userId: "u", query: ready, messages: [] });
    const deps = setup({ nights: 2 });
    const result = await handleChatTurn(deps, { userId: "u", conversationId: "c", message: "1박 줄여줘" });
    expect(result).toMatchObject({ type: "results", query: { nights: 2, returnDate: "2026-12-29" } });
    expect(deps.hotels.searchHotels).toHaveBeenCalledWith(expect.objectContaining({ checkOut: "2026-12-29" }));
  });

  it("stops at the daily limit before reading cache or calling providers", async () => {
    vi.mocked(getConversation).mockResolvedValue({ id: "c", userId: "u", query: ready, messages: [], lastSearchId: "earlier" });
    vi.mocked(tryConsumeUsage).mockResolvedValue(false);
    const deps = setup({});
    expect(await handleChatTurn(deps, { userId: "u", conversationId: "c", message: "검색" })).toMatchObject({ type: "error", text: "오늘 검색 횟수(20회)를 모두 사용했어요. 내일 다시 이용해 주세요." });
    expect(getCache).not.toHaveBeenCalled();
    expect(deps.flights.searchFlights).not.toHaveBeenCalled();
    expect(saveConversation).toHaveBeenCalledOnce();
    expect(saveConversation).toHaveBeenCalledWith(db, expect.objectContaining({ lastSearchId: "earlier" }));
  });

  it("returns a safe extraction error and saves the conversation", async () => {
    const deps = setup({ adults: 0 });
    expect(await handleChatTurn(deps, { userId: "u", message: "무슨 말" })).toMatchObject({ type: "error", text: "말씀을 잘 이해하지 못했어요. 다시 한번 말씀해 주시겠어요?" });
    expect(saveConversation).toHaveBeenCalledOnce();
    expect(deps.llm.completeJson).toHaveBeenCalledTimes(2);
  });

  it("returns a safe provider error and saves the conversation", async () => {
    vi.mocked(getConversation).mockResolvedValue({ id: "c", userId: "u", query: ready, messages: [] });
    const deps = setup({});
    vi.mocked(deps.flights.searchFlights).mockRejectedValue(new ProviderError("secret"));
    expect(await handleChatTurn(deps, { userId: "u", conversationId: "c", message: "검색" })).toMatchObject({ type: "error", text: "항공·숙소 정보를 가져오지 못했어요. 잠시 후 다시 시도해 주세요." });
    expect(saveConversation).toHaveBeenCalledOnce();
  });

  it("clears a past departure and asks for a corrected date", async () => {
    vi.mocked(getConversation).mockResolvedValue({ id: "c", userId: "u", query: ready, messages: [] });
    const result = await handleChatTurn(setup({ departDate: "2026-12-01" }), { userId: "u", conversationId: "c", message: "12월 1일 출발" });
    expect(result).toMatchObject({ type: "question", text: "출발일은 과거일 수 없습니다." });
    if (result.type === "question") expect(result.query.departDate).toBeUndefined();
    expect(tryConsumeUsage).not.toHaveBeenCalled();
  });

  it("uses the Seoul calendar date for extraction and usage", async () => {
    vi.mocked(getConversation).mockResolvedValue({ id: "c", userId: "u", query: ready, messages: [] });
    const deps = setup({}, "2026-12-05T16:00:00.000Z");
    await handleChatTurn(deps, { userId: "u", conversationId: "c", message: "검색" });
    expect(tryConsumeUsage).toHaveBeenCalledWith(admin, "u", "2026-12-06", 20);
    expect(vi.mocked(deps.llm.completeJson).mock.calls[0][0]).toContain("오늘 날짜: 2026-12-06");
  });
});
