import type { TripQuery } from "@/types/trip";
import type { SearchResults } from "@/types/store";
import type { Combo } from "@/types/offers";
import { formatDateKo, formatKrw } from "@/lib/format";
import { FlightList, HotelList } from "./ResultLists";
import { flightSummary } from "@/lib/flight-summary";

const budgetScopeNames = {
  flight_hotel_total: "항공+숙소",
  trip_total: "여행 전체",
  per_person: "1인",
};

function ComboCard({ combo }: { combo: Combo }) {
  return (
    <article className="space-y-2 rounded-lg border border-neutral-300 bg-[#f0f6ff] p-5">
      <h3 className="text-xl font-semibold text-neutral-900">{combo.label}</h3>
      <p><strong className="text-2xl font-bold tabular-nums text-neutral-900">{formatKrw(combo.totalKrw)}</strong> <span className="text-base text-neutral-600">(1인 {formatKrw(combo.perPersonKrw)})</span></p>
      {combo.withinBudget !== null && <p className={`text-lg font-semibold ${combo.withinBudget ? "text-[#15803d]" : "text-[#b91c1c]"}`}>{combo.withinBudget ? "예산 안" : "예산 초과"}</p>}
      <p className="text-lg text-neutral-800">항공 · {combo.flight.airlines.join(", ")} · {flightSummary(combo.flight.outbound)}</p>
      <p className="text-lg text-neutral-800">숙소 · {combo.hotel.name} · {formatKrw(combo.hotel.totalPriceKrw)}</p>
    </article>
  );
}
export function ResultsView({ query, results, hotelPricesEnabled }: { query: TripQuery; results: SearchResults; hotelPricesEnabled: boolean }) {
  const summary = [
    query.destination?.name,
    query.departDate && query.returnDate ? `${formatDateKo(query.departDate)} ~ ${formatDateKo(query.returnDate)}` : undefined,
    query.nights !== undefined ? `${query.nights}박` : undefined,
    query.adults !== undefined ? `${query.adults}명` : undefined,
    query.origin ? `${query.origin.name} 출발` : undefined,
    query.budget ? `예산 ${formatKrw(query.budget.amountKrw)}(${query.budget.scope ? budgetScopeNames[query.budget.scope] : ""})` : undefined,
  ].filter(Boolean).join(" · ");
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(results.searchedAt));
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value;
  const searchedAt = `${part("month")}월 ${part("day")}일 ${part("hour")}:${part("minute")}`;

  return (
    <div className="space-y-8">
      <section className="space-y-2">
        <h2 className="text-2xl font-bold text-neutral-900">검색 조건</h2>
        <p className="text-lg leading-relaxed text-neutral-800">{summary}</p>
        <p className="text-base text-neutral-600">{searchedAt} 조회 기준 가격</p>
      </section>
      {results.combos.length > 0 && <section className="space-y-4">
        <h2 className="text-2xl font-bold text-neutral-900">추천 조합</h2>
        {results.combos.length === 1 && results.combos[0].withinBudget === false && <p className="text-lg text-neutral-800">예산 안에 맞는 조합이 없어 가장 저렴한 조합을 보여드려요.</p>}
        {query.budget?.scope === "trip_total" && <p className="text-lg text-neutral-800">현지 경비는 1인 하루 10만원으로 계산했어요.</p>}
        <div className="grid gap-4">{results.combos.slice(0, 3).map((combo) => <ComboCard key={`${combo.flight.id}-${combo.hotel.id}-${combo.label}`} combo={combo} />)}</div>
      </section>}
      <FlightList flights={results.flights} />
      <HotelList hotels={results.hotels} query={query} hotelPricesEnabled={hotelPricesEnabled} />
    </div>
  );
}
