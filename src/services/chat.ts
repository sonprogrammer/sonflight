import type { SupabaseClient } from "@supabase/supabase-js";
import type { ChatResponse } from "@/types/chat";
import type { FlightOffer, HotelOffer } from "@/types/offers";
import type { Conversation, SearchResults } from "@/types/store";
import { buildCacheKey } from "@/lib/cache-key";
import { buildCombos } from "@/lib/combine";
import { buildQuestion } from "@/lib/questions";
import { getMissingFields, validateDates } from "@/lib/trip-query";
import { applyTurn } from "@/lib/trip-turn";
import type { ChatCompleter } from "./llm/client";
import { ExtractError, extractTripTurn } from "./llm/extract";
import { ProviderError, type FlightProvider, type HotelProvider } from "./providers/types";
import { createSearch, getCache, getConversation, saveConversation, setCache, tryConsumeUsage } from "./supabase/repo";

export interface ChatDeps {
  llm: ChatCompleter;
  flights: FlightProvider;
  hotels: HotelProvider;
  db: SupabaseClient;
  admin: SupabaseClient;
  now: () => Date;
  dailyLimit: number;
}

const cacheTtlMs = 6 * 60 * 60 * 1000;

export async function handleChatTurn(
  deps: ChatDeps,
  input: { userId: string; conversationId?: string; message: string },
): Promise<ChatResponse> {
  const previous = input.conversationId ? await getConversation(deps.db, input.conversationId) : null;
  const conversation: Conversation = previous && previous.userId === input.userId
    ? { ...previous, messages: [...previous.messages] }
    : { userId: input.userId, query: {}, messages: [] };
  const history = [...conversation.messages];
  conversation.messages.push({ role: "user", content: input.message });
  const now = deps.now();
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

  async function finish(text: string): Promise<string> {
    conversation.messages.push({ role: "assistant", content: text });
    const saved = await saveConversation(deps.db, conversation);
    return saved.id!;
  }

  let recommendation: string | null = null;
  try {
    const turn = await extractTripTurn(deps.llm, { currentQuery: conversation.query, history, message: input.message, today });
    conversation.query = applyTurn(conversation.query, turn, today);
    if (turn.intent === "recommend") recommendation = turn.reply;
  } catch (error) {
    if (!(error instanceof ExtractError)) throw error;
    const text = "말씀을 잘 이해하지 못했어요. 다시 한번 말씀해 주시겠어요?";
    return { type: "error", conversationId: await finish(text), text };
  }

  const dateError = validateDates(conversation.query, today);
  if (dateError) {
    if (conversation.query.departDate && conversation.query.departDate < today) {
      delete conversation.query.departDate;
      delete conversation.query.returnDate;
      delete conversation.query.nights;
    } else {
      delete conversation.query.returnDate;
      delete conversation.query.nights;
    }
    return { type: "question", conversationId: await finish(dateError), text: dateError, query: conversation.query };
  }

  if (recommendation) {
    return { type: "question", conversationId: await finish(recommendation), text: recommendation, query: conversation.query };
  }

  const missing = getMissingFields(conversation.query);
  if (missing.length) {
    const text = buildQuestion(missing, conversation.query);
    return { type: "question", conversationId: await finish(text), text, query: conversation.query };
  }

  const allowed = await tryConsumeUsage(deps.admin, input.userId, today, deps.dailyLimit);
  if (!allowed) {
    const text = `오늘 검색 횟수(${deps.dailyLimit}회)를 모두 사용했어요. 내일 다시 이용해 주세요.`;
    return { type: "error", conversationId: await finish(text), text };
  }

  const query = conversation.query;
  const flightParams = {
    originCodes: query.origin!.airportCodes,
    destinationCodes: query.destination!.airportCodes,
    departDate: query.departDate!,
    returnDate: query.returnDate!,
    adults: query.adults!,
    directOnly: query.directOnly,
  };
  const hotelParams = {
    query: `${query.destination!.name} ${query.hotelArea ?? ""} 호텔`.trim(),
    checkIn: query.departDate!,
    checkOut: query.returnDate!,
    adults: query.adults!,
  };

  async function cached<T>(kind: "flights" | "hotels", params: object, search: () => Promise<T>): Promise<T> {
    const key = buildCacheKey(kind, params);
    const hit = await getCache<T>(deps.admin, key, now);
    if (hit !== null) return hit;
    const result = await search();
    await setCache(deps.admin, key, result, cacheTtlMs, now);
    return result;
  }

  let flights: FlightOffer[];
  let hotels: HotelOffer[];
  try {
    [flights, hotels] = await Promise.all([
      cached("flights", flightParams, () => deps.flights.searchFlights(flightParams)),
      cached("hotels", hotelParams, () => deps.hotels.searchHotels(hotelParams)),
    ]);
  } catch (error) {
    if (!(error instanceof ProviderError)) throw error;
    const text = "항공·숙소 정보를 가져오지 못했어요. 잠시 후 다시 시도해 주세요.";
    return { type: "error", conversationId: await finish(text), text };
  }

  const results: SearchResults = { flights, hotels, combos: buildCombos(flights, hotels, query), searchedAt: now.toISOString() };
  const shareId = await createSearch(deps.db, { userId: input.userId, query, results });
  conversation.lastSearchId = shareId;
  const conversationId = await finish("검색 결과를 찾았어요.");
  return { type: "results", conversationId, query, shareId, results };
}
