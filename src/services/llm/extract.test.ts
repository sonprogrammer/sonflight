import { describe, expect, it } from "vitest";
import initial from "../../../tests/fixtures/llm/initial.json";
import dates from "../../../tests/fixtures/llm/dates.json";
import budgetScope from "../../../tests/fixtures/llm/budget-scope.json";
import hotelArea from "../../../tests/fixtures/llm/hotel-area.json";
import type { TripQuery } from "../../types/trip";
import type { ChatCompleter } from "./client";
import { ExtractError, extractTripPatch } from "./extract";

const input = (message: string, currentQuery: TripQuery = {}) => ({ currentQuery, history: [], message, today: "2026-12-05" });

describe("extractTripPatch", () => {
  it.each([
    ["12월 말 도쿄 갈 건데 예산 200만원 예상해. 엄마랑 둘이 갈 거고 숙박이랑 비행기표 보여줘", initial],
    ["12월 27일부터 3박", dates],
    ["항공이랑 숙소 합쳐서", budgetScope],
    ["신주쿠 쪽으로", hotelArea],
  ])("parses the patch for %s", async (message, patch) => {
    const llm: ChatCompleter = { completeJson: async () => JSON.stringify(patch) };
    expect(await extractTripPatch(llm, input(message))).toEqual(patch);
  });

  it("retries once after malformed JSON and adds the error to the retry", async () => {
    const users: string[] = [];
    const llm: ChatCompleter = { completeJson: async (_system, user) => {
      users.push(user);
      return users.length === 1 ? "not json" : JSON.stringify(hotelArea);
    } };
    expect(await extractTripPatch(llm, input("신주쿠 쪽으로"))).toEqual(hotelArea);
    expect(users).toHaveLength(2);
    expect(users[1]).toContain("SyntaxError");
    expect(users[1]).toContain("신주쿠 쪽으로");
  });

  it("retries an invalid schema response and rejects after two failures", async () => {
    let calls = 0;
    const llm: ChatCompleter = { completeJson: async () => { calls++; return JSON.stringify({ adults: 0 }); } };
    await expect(extractTripPatch(llm, input("혼자"))).rejects.toBeInstanceOf(ExtractError);
    expect(calls).toBe(2);
  });

  it("provides the date, current query, patch rules, and examples in the system prompt", async () => {
    let system = "";
    const currentQuery: TripQuery = { destination: { name: "도쿄", airportCodes: ["NRT", "HND"] }, budget: { amountKrw: 2000000 } };
    const llm: ChatCompleter = { completeJson: async (prompt) => { system = prompt; return JSON.stringify({}); } };
    await extractTripPatch(llm, input("더 싼 데", currentQuery));
    expect(system).toContain("2026-12-05");
    expect(system).toContain(JSON.stringify(currentQuery));
    for (const token of ["YYYY-MM-DD", "destination", "origin", "departDate", "returnDate", "nights", "adults", "budget", "hotelArea", "directOnly", "airportCodes", "NRT", "HND", "KIX", "ICN", "null", "엄마랑 둘이", "12월 말", "flight_hotel_total", "trip_total", "per_person", "더 싼 데"]) {
      expect(system).toContain(token);
    }
  });

  it("passes only the newest six history entries with their roles", async () => {
    let user = "";
    const llm: ChatCompleter = { completeJson: async (_system, prompt) => { user = prompt; return "{}"; } };
    const history = Array.from({ length: 8 }, (_, n) => ({ role: (n % 2 ? "assistant" : "user") as "user" | "assistant", content: `unique-entry-${n}` }));
    await extractTripPatch(llm, { ...input("새 요청"), history });
    expect(user).not.toContain("unique-entry-0");
    expect(user).not.toContain("unique-entry-1");
    for (let n = 2; n < 8; n++) expect(user).toContain(`unique-entry-${n}`);
    expect(user).toContain("assistant");
    expect(user).toContain("새 요청");
  });

  it("accepts a structurally valid date without calculating or validating it", async () => {
    const llm: ChatCompleter = { completeJson: async () => '{"departDate":"2026-01-01"}' };
    expect(await extractTripPatch(llm, input("1월 1일"))).toEqual({ departDate: "2026-01-01" });
  });
});
