import { describe, expect, it } from "vitest";
import { formatDateKo, formatDateRangeShort, formatDuration, formatKrw, formatManwon, formatStops, formatTime } from "./format";

describe("display formatters", () => {
  it("formats won with grouping and zero", () => {
    expect(formatKrw(1850000)).toBe("1,850,000원");
    expect(formatKrw(0)).toBe("0원");
  });

  it("formats whole and fractional ten-thousands of won", () => {
    expect(formatManwon(1850000)).toBe("185만원");
    expect(formatManwon(1855000)).toBe("185.5만원");
    expect(formatManwon(10000)).toBe("1만원");
  });

  it("computes weekdays from UTC across a year boundary", () => {
    expect(formatDateKo("2026-12-27")).toBe("12월 27일(일)");
    expect(formatDateKo("2027-01-01")).toBe("1월 1일(금)");
  });

  it("extracts local clock time without timezone conversion", () => {
    expect(formatTime("2026-12-27T09:10")).toBe("09:10");
    expect(formatTime("2026-12-27T00:05")).toBe("00:05");
  });

  it("formats durations around the hour boundary", () => {
    expect(formatDuration(145)).toBe("2시간 25분");
    expect(formatDuration(60)).toBe("1시간");
    expect(formatDuration(45)).toBe("45분");
    expect(formatDuration(0)).toBe("0분");
  });

  it("distinguishes direct flights from one or multiple stops", () => {
    expect(formatStops(0)).toBe("직항");
    expect(formatStops(1)).toBe("경유 1회");
    expect(formatStops(2)).toBe("경유 2회");
  });

  it("formats a short date range, repeating the month only when it changes", () => {
    expect(formatDateRangeShort("2026-12-27", "2026-12-30")).toBe("12월 27일~30일");
    expect(formatDateRangeShort("2026-12-30", "2027-01-02")).toBe("12월 30일~1월 2일");
  });
});
