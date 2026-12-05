const weekdays = ["일", "월", "화", "수", "목", "금", "토"];

export function formatKrw(n: number): string {
  return `${n.toLocaleString("ko-KR")}원`;
}

export function formatManwon(n: number): string {
  return `${n / 10000}만원`;
}

export function formatDateKo(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const weekday = weekdays[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  return `${month}월 ${day}일(${weekday})`;
}

export function formatTime(localDateTime: string): string {
  return localDateTime.slice(11, 16);
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  if (hours === 0) return `${remaining}분`;
  return remaining === 0 ? `${hours}시간` : `${hours}시간 ${remaining}분`;
}

export function formatStops(stops: number): string {
  return stops === 0 ? "직항" : `경유 ${stops}회`;
}

export function formatDateRangeShort(startIsoDate: string, endIsoDate: string): string {
  const [, startMonth, startDay] = startIsoDate.split("-").map(Number);
  const [, endMonth, endDay] = endIsoDate.split("-").map(Number);
  return `${startMonth}월 ${startDay}일~${startMonth === endMonth ? "" : `${endMonth}월 `}${endDay}일`;
}
