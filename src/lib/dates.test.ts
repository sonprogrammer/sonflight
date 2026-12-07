import { describe, expect, it } from "vitest";
import type { DateExpr } from "../types/turn";
import { addDays, resolveCalendarDate, resolveDateExpr } from "./dates";

const today = "2026-12-07"; // 월요일
const expr = (partial: Partial<DateExpr> & Pick<DateExpr, "kind">): DateExpr => ({
  year: null, month: null, day: null, weekOffset: null, weekday: null, part: null, ...partial,
});

describe("resolveDateExpr", () => {
  it.each([
    ["올해 남은 날짜", expr({ kind: "date", month: 12, day: 27 }), { date: "2026-12-27" }],
    ["연도 없는 다음 해 날짜", expr({ kind: "date", month: 1, day: 3 }), { date: "2027-01-03" }],
    ["연도가 있는 날짜", expr({ kind: "date", year: 2027, month: 3, day: 1 }), { date: "2027-03-01" }],
    ["다음주 금요일", expr({ kind: "weekday", weekOffset: 1, weekday: "fri" }), { date: "2026-12-18" }],
    ["이번주 수요일", expr({ kind: "weekday", weekOffset: 0, weekday: "wed" }), { date: "2026-12-09" }],
    ["다음주", expr({ kind: "week", weekOffset: 1 }), { from: "2026-12-14", to: "2026-12-20" }],
    ["이번주는 오늘부터", expr({ kind: "week", weekOffset: 0 }), { from: "2026-12-07", to: "2026-12-13" }],
    ["이번 주말은 토요일", expr({ kind: "weekend", weekOffset: 0 }), { date: "2026-12-12" }],
    ["다음 주말", expr({ kind: "weekend", weekOffset: 1 }), { date: "2026-12-19" }],
    ["12월 말", expr({ kind: "period", month: 12, part: "late" }), { from: "2026-12-21", to: "2026-12-31" }],
    ["12월 초는 오늘부터", expr({ kind: "period", month: 12, part: "early" }), { from: "2026-12-07", to: "2026-12-10" }],
    ["1월 중순", expr({ kind: "period", month: 1, part: "mid" }), { from: "2027-01-11", to: "2027-01-20" }],
    ["2월 말", expr({ kind: "period", month: 2, part: "late" }), { from: "2027-02-21", to: "2027-02-28" }],
    ["1월 전체", expr({ kind: "period", month: 1, part: "whole" }), { from: "2027-01-01", to: "2027-01-31" }],
  ])("%s", (_name, input, expected) => {
    expect(resolveDateExpr(input, today)).toEqual(expected);
  });

  it.each([
    ["없는 날짜", expr({ kind: "date", month: 2, day: 30 })],
    ["월이 없는 날짜", expr({ kind: "date", day: 3 })],
    ["요일이 없는 weekday", expr({ kind: "weekday", weekOffset: 1 })],
    ["월이 없는 period", expr({ kind: "period", part: "late" })],
  ])("필요한 값이 없으면 null: %s", (_name, input) => {
    expect(resolveDateExpr(input, today)).toBeNull();
  });
});

describe("resolveCalendarDate", () => {
  it("연도가 없으면 기준일 이후 가장 가까운 날짜를 고른다", () => {
    expect(resolveCalendarDate({ year: null, month: 1, day: 2 }, "2026-12-30")).toBe("2027-01-02");
    expect(resolveCalendarDate({ year: null, month: 12, day: 31 }, "2026-12-30")).toBe("2026-12-31");
  });

  it("없는 날짜는 null", () => {
    expect(resolveCalendarDate({ year: 2027, month: 2, day: 29 }, today)).toBeNull();
  });
});

describe("addDays", () => {
  it("adds days across a year boundary", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2026-12-01", -1)).toBe("2026-11-30");
  });
});
