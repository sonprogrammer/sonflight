import { describe, expect, it } from "vitest";
import emptyTurn from "../../tests/fixtures/llm/empty-turn.json";
import type { TripQuery } from "../types/trip";
import type { DateExpr, TripTurn } from "../types/turn";
import { applyTurn } from "./trip-turn";

const today = "2026-12-07"; // 월요일
const turn = (partial: Partial<TripTurn>): TripTurn => ({ ...(emptyTurn as TripTurn), ...partial });
const expr = (partial: Partial<DateExpr> & Pick<DateExpr, "kind">): DateExpr => ({
  year: null, month: null, day: null, weekOffset: null, weekday: null, part: null, ...partial,
});
const tokyo = { name: "도쿄", airportCodes: ["NRT", "HND"] };
const trip: TripQuery = { destination: tokyo, departDate: "2026-12-27", returnDate: "2026-12-30", nights: 3, adults: 2 };

describe("applyTurn", () => {
  it("다음주 3박 4일 일본: 범위와 나라를 기억하고 날짜는 만들지 않는다", () => {
    const result = applyTurn({}, turn({
      destination: { kind: "country", name: "일본", airportCodes: [], cities: ["도쿄", "오사카", "후쿠오카"] },
      departure: expr({ kind: "week", weekOffset: 1 }),
      nights: 3,
    }), today);
    expect(result).toEqual({
      destinationCountry: { name: "일본", cities: ["도쿄", "오사카", "후쿠오카"] },
      dateHint: { from: "2026-12-14", to: "2026-12-20" },
      nights: 3,
    });
  });

  it("도시와 출발일이 정해지면 나라와 범위를 지우고 귀국일을 계산한다", () => {
    const prev: TripQuery = { destinationCountry: { name: "일본", cities: ["오사카"] }, dateHint: { from: "2026-12-14", to: "2026-12-20" }, nights: 3 };
    const result = applyTurn(prev, turn({
      destination: { kind: "city", name: "오사카", airportCodes: ["KIX"], cities: [] },
      departure: expr({ kind: "date", month: 12, day: 16 }),
    }), today);
    expect(result).toEqual({ destination: { name: "오사카", airportCodes: ["KIX"] }, departDate: "2026-12-16", returnDate: "2026-12-19", nights: 3 });
  });

  it("나라로 바꾸면 기존 도시를 지운다", () => {
    const result = applyTurn(trip, turn({ destination: { kind: "country", name: "베트남", airportCodes: [], cities: ["다낭"] } }), today);
    expect(result.destination).toBeUndefined();
    expect(result.destinationCountry).toEqual({ name: "베트남", cities: ["다낭"] });
  });

  it("범위로 출발 시기를 바꾸면 기존 날짜를 지우고 박수는 유지한다", () => {
    expect(applyTurn(trip, turn({ departure: expr({ kind: "period", month: 1, part: "mid" }) }), today))
      .toEqual({ destination: tokyo, adults: 2, nights: 3, dateHint: { from: "2027-01-11", to: "2027-01-20" } });
  });

  it("출발일만 바꾸면 박수를 유지하고 귀국일을 다시 계산한다", () => {
    expect(applyTurn(trip, turn({ departure: expr({ kind: "date", month: 12, day: 28 }) }), today))
      .toMatchObject({ departDate: "2026-12-28", returnDate: "2026-12-31", nights: 3 });
  });

  it("이번 주말 1박 2일은 토요일 출발이다", () => {
    expect(applyTurn({}, turn({ departure: expr({ kind: "weekend", weekOffset: 0 }), nights: 1 }), today))
      .toEqual({ departDate: "2026-12-12", returnDate: "2026-12-13", nights: 1 });
  });

  it("연도 없는 귀국일은 출발일 이후로 해석한다", () => {
    const result = applyTurn({}, turn({ departure: expr({ kind: "date", month: 12, day: 30 }), returnDate: { year: null, month: 1, day: 2 } }), today);
    expect(result).toEqual({ departDate: "2026-12-30", returnDate: "2027-01-02", nights: 3 });
  });

  it("귀국일만 바꾸면 박수를 다시 계산한다", () => {
    expect(applyTurn(trip, turn({ returnDate: { year: null, month: 12, day: 31 } }), today))
      .toMatchObject({ departDate: "2026-12-27", returnDate: "2026-12-31", nights: 4 });
  });

  it("박수만 바꾸면 귀국일을 다시 계산한다", () => {
    expect(applyTurn(trip, turn({ nights: 2 }), today)).toMatchObject({ returnDate: "2026-12-29", nights: 2 });
  });

  it("하루 더: 박수를 늘리고 귀국일을 다시 계산한다", () => {
    expect(applyTurn(trip, turn({ nightsDelta: 1 }), today)).toMatchObject({ departDate: "2026-12-27", returnDate: "2026-12-31", nights: 4 });
  });

  it("박수는 1 미만으로 줄지 않는다", () => {
    expect(applyTurn({ ...trip, departDate: "2026-12-27", returnDate: "2026-12-28", nights: 1 }, turn({ nightsDelta: -1 }), today).nights).toBe(1);
  });

  it("하루 당겨서: 출발일과 귀국일을 함께 옮긴다", () => {
    expect(applyTurn(trip, turn({ shiftDays: -1 }), today)).toMatchObject({ departDate: "2026-12-26", returnDate: "2026-12-29", nights: 3 });
  });

  it("clear에 있는 조건을 지운다", () => {
    const prev: TripQuery = { ...trip, budget: { amountKrw: 1000000 }, hotelArea: "신주쿠", dateHint: { from: "2026-12-21", to: "2026-12-31" } };
    expect(applyTurn(prev, turn({ clear: ["budget", "dates", "hotelArea"] }), today)).toEqual({ destination: tokyo, adults: 2 });
  });

  it("예산 금액만 바꾸면 기존 범위를 유지하고, 범위를 주면 바꾼다", () => {
    const prev: TripQuery = { budget: { amountKrw: 1000000, scope: "per_person" } };
    expect(applyTurn(prev, turn({ budget: { amountKrw: 1500000, scope: null } }), today).budget).toEqual({ amountKrw: 1500000, scope: "per_person" });
    expect(applyTurn(prev, turn({ budget: { amountKrw: 1000000, scope: "trip_total" } }), today).budget).toEqual({ amountKrw: 1000000, scope: "trip_total" });
  });

  it("출발지·인원·숙소 지역·직항을 반영한다", () => {
    const result = applyTurn({}, turn({ origin: { name: "김포", airportCodes: ["GMP"] }, adults: 1, hotelArea: "난바", directOnly: true }), today);
    expect(result).toEqual({ origin: { name: "김포", airportCodes: ["GMP"] }, adults: 1, hotelArea: "난바", directOnly: true });
  });

  it("해석할 수 없는 날짜 표현은 무시한다", () => {
    expect(applyTurn(trip, turn({ departure: expr({ kind: "date", month: 2, day: 30 }) }), today)).toEqual(trip);
  });

  it("이전 조건을 바꾸지 않는다", () => {
    const prev: TripQuery = { ...trip };
    applyTurn(prev, turn({ nightsDelta: 1, clear: ["adults"] }), today);
    expect(prev).toEqual(trip);
  });
});
