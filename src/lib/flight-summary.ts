import type { FlightSegmentSummary } from "@/types/offers";
import { formatDuration, formatStops, formatTime } from "./format";

export function flightSummary(outbound: FlightSegmentSummary): string {
  return `${formatTime(outbound.departTime)} ${outbound.departAirport} → ${formatTime(outbound.arriveTime)} ${outbound.arriveAirport} · ${formatStops(outbound.stops)} · ${formatDuration(outbound.durationMinutes)}`;
}
