import { weekdays, type CalendarDate, type DateExpr } from "../types/turn";

export type ResolvedDate = { date: string } | { from: string; to: string };

const dayMs = 24 * 60 * 60 * 1000;
const parse = (date: string) => Date.parse(`${date}T00:00:00Z`);
const format = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function addDays(date: string, days: number): string {
  return format(parse(date) + days * dayMs);
}

function makeDate(year: number, month: number, day: number): string | null {
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCMonth() === month - 1 && d.getUTCDate() === day ? format(d.getTime()) : null;
}

/** 연도가 없으면 onOrAfter 이후 가장 가까운 날짜를 고른다. */
export function resolveCalendarDate(d: CalendarDate, onOrAfter: string): string | null {
  if (d.year !== null) return makeDate(d.year, d.month, d.day);
  const year = Number(onOrAfter.slice(0, 4));
  const thisYear = makeDate(year, d.month, d.day);
  return thisYear && thisYear >= onOrAfter ? thisYear : makeDate(year + 1, d.month, d.day);
}

function mondayOf(date: string): string {
  return addDays(date, -((new Date(parse(date)).getUTCDay() + 6) % 7));
}

function periodRange(year: number, month: number, part: NonNullable<DateExpr["part"]>) {
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const [start, end] = { early: [1, 10], mid: [11, 20], late: [21, last], whole: [1, last] }[part];
  return { from: makeDate(year, month, start)!, to: makeDate(year, month, end)! };
}

export function resolveDateExpr(expr: DateExpr, today: string): ResolvedDate | null {
  const week = mondayOf(today);
  const offset = (expr.weekOffset ?? 0) * 7;
  switch (expr.kind) {
    case "date": {
      if (expr.month === null || expr.day === null) return null;
      const date = resolveCalendarDate({ year: expr.year, month: expr.month, day: expr.day }, today);
      return date ? { date } : null;
    }
    case "weekday":
      return expr.weekday ? { date: addDays(week, offset + weekdays.indexOf(expr.weekday)) } : null;
    case "weekend":
      return { date: addDays(week, offset + 5) };
    case "week": {
      const from = addDays(week, offset);
      return { from: from < today ? today : from, to: addDays(from, 6) };
    }
    case "period": {
      if (expr.month === null || expr.month < 1 || expr.month > 12) return null;
      const part = expr.part ?? "whole";
      const thisYear = Number(today.slice(0, 4));
      let range = periodRange(expr.year ?? thisYear, expr.month, part);
      if (expr.year === null && range.to < today) range = periodRange(thisYear + 1, expr.month, part);
      return { from: range.from < today ? today : range.from, to: range.to };
    }
  }
}
