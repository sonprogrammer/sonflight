import { describe, expect, it } from "vitest";
import initial from "../../../tests/fixtures/llm/initial.json";
import dates from "../../../tests/fixtures/llm/dates.json";
import budgetScope from "../../../tests/fixtures/llm/budget-scope.json";
import hotelArea from "../../../tests/fixtures/llm/hotel-area.json";
import nextWeekJapan from "../../../tests/fixtures/llm/next-week-japan.json";
import recommend from "../../../tests/fixtures/llm/recommend.json";
import oneMoreNight from "../../../tests/fixtures/llm/one-more-night.json";
import emptyTurn from "../../../tests/fixtures/llm/empty-turn.json";
import type { TripQuery } from "../../types/trip";
import type { ChatCompleter, JsonSchema } from "./client";
import { ExtractError, extractTripTurn } from "./extract";

const input = (message: string, currentQuery: TripQuery = {}) => ({ currentQuery, history: [], message, today: "2026-12-07" });

describe("extractTripTurn", () => {
  it.each([
    ["12월 말 도쿄 갈 건데 예산 200만원 예상해. 엄마랑 둘이 갈 거고 숙박이랑 비행기표 보여줘", initial],
    ["12월 27일부터 3박", dates],
    ["항공이랑 숙소 합쳐서", budgetScope],
    ["신주쿠 쪽으로", hotelArea],
    ["다음주 3박 4일 일본", nextWeekJapan],
    ["12월 말에 일본 가려는데 어디 갈지 추천해줘", recommend],
    ["하루 더 있을래", oneMoreNight],
  ])("parses the turn for %s", async (message, turn) => {
    const llm: ChatCompleter = { completeJson: async () => JSON.stringify(turn) };
    expect(await extractTripTurn(llm, input(message))).toEqual(turn);
  });

  it("requests a strict JSON schema describing the turn", async () => {
    let requested: JsonSchema | undefined;
    const llm: ChatCompleter = { completeJson: async (_system, _user, schema) => { requested = schema; return JSON.stringify(emptyTurn); } };
    await extractTripTurn(llm, input("안녕"));
    expect(requested?.name).toBe("trip_turn");
    expect(requested?.schema).not.toHaveProperty("$schema");
    expect(requested?.schema).toMatchObject({ type: "object", additionalProperties: false });
    expect(Object.keys((requested?.schema as { properties: object }).properties)).toEqual(Object.keys(emptyTurn));
  });

  it("retries once after malformed JSON and adds the error to the retry", async () => {
    const users: string[] = [];
    const llm: ChatCompleter = { completeJson: async (_system, user) => {
      users.push(user);
      return users.length === 1 ? "not json" : JSON.stringify(hotelArea);
    } };
    expect(await extractTripTurn(llm, input("신주쿠 쪽으로"))).toEqual(hotelArea);
    expect(users).toHaveLength(2);
    expect(users[1]).toContain("SyntaxError");
    expect(users[1]).toContain("신주쿠 쪽으로");
  });

  it("retries an invalid turn and rejects after two failures", async () => {
    let calls = 0;
    const llm: ChatCompleter = { completeJson: async () => { calls++; return JSON.stringify({ ...emptyTurn, adults: 0 }); } };
    await expect(extractTripTurn(llm, input("혼자"))).rejects.toBeInstanceOf(ExtractError);
    expect(calls).toBe(2);
  });

  it("rejects a city without airport codes", async () => {
    const city = { ...emptyTurn, destination: { kind: "city", name: "오사카", airportCodes: [], cities: [] } };
    const llm: ChatCompleter = { completeJson: async () => JSON.stringify(city) };
    await expect(extractTripTurn(llm, input("오사카"))).rejects.toBeInstanceOf(ExtractError);
  });

  it("provides the date with weekday, the current query, and the rules in the system prompt", async () => {
    let system = "";
    const currentQuery: TripQuery = { destination: { name: "도쿄", airportCodes: ["NRT", "HND"] }, budget: { amountKrw: 2000000 } };
    const llm: ChatCompleter = { completeJson: async (prompt) => { system = prompt; return JSON.stringify(emptyTurn); } };
    await extractTripTurn(llm, input("더 싼 데", currentQuery));
    expect(system).toContain("오늘 날짜: 2026-12-07 (12월 7일(월))");
    expect(system).toContain(JSON.stringify(currentQuery));
    for (const token of [
      "intent", "recommend", "reply", "destination", "country", "cities", "airportCodes", "origin",
      "departure", "weekOffset", "weekend", "period", "returnDate", "nights", "nightsDelta", "shiftDays",
      "adults", "budget", "flight_hotel_total", "trip_total", "per_person", "hotelArea", "directOnly", "clear",
      "다음주", "12월 말", "일본", "하루 더", "하루 당겨", "엄마랑 둘이", "더 싼 데", "설날",
    ]) {
      expect(system).toContain(token);
    }
  });

  it("passes only the newest six history entries with their roles", async () => {
    let user = "";
    const llm: ChatCompleter = { completeJson: async (_system, prompt) => { user = prompt; return JSON.stringify(emptyTurn); } };
    const history = Array.from({ length: 8 }, (_, n) => ({ role: (n % 2 ? "assistant" : "user") as "user" | "assistant", content: `unique-entry-${n}` }));
    await extractTripTurn(llm, { ...input("새 요청"), history });
    expect(user).not.toContain("unique-entry-0");
    expect(user).not.toContain("unique-entry-1");
    for (let n = 2; n < 8; n++) expect(user).toContain(`unique-entry-${n}`);
    expect(user).toContain("assistant");
    expect(user).toContain("새 요청");
  });
});
