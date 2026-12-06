"use client";

import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import type { TripQuery } from "@/types/trip";
import type { SearchResults } from "@/types/store";
import type { Combo } from "@/types/offers";
import { formatDateKo, formatKrw } from "@/lib/format";
import { getBudgetUsage } from "@/lib/budget";
import { FlightList, HotelList, linkClass } from "./ResultLists";
import { flightSummary } from "@/lib/flight-summary";
import { savedItemKey } from "@/lib/saved";
import { SaveButton, useSavedIds } from "./SaveButton";

const budgetScopeNames = {
  flight_hotel_total: "항공+숙소",
  trip_total: "여행 전체",
  per_person: "1인",
};

function BudgetLine({ combo, query }: { combo: Combo; query: TripQuery }) {
  const usage = getBudgetUsage(query, combo.totalKrw);
  const tone = combo.withinBudget ? "text-ok" : "text-bad";
  return <div className="space-y-1.5">
    {usage && <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-chip"><div className={`h-full rounded-full ${combo.withinBudget ? "bg-ok" : "bg-bad"}`} style={{ width: `${usage.usedRatio * 100}%` }} /></div>}
    <p className={`flex flex-wrap gap-x-2 text-base font-medium ${tone}`}>
      <span>{combo.withinBudget ? "예산 안" : "예산 초과"}</span>
      {usage && <span>{usage.remainingKrw >= 0 ? `${formatKrw(usage.remainingKrw)} 남아요` : `${formatKrw(-usage.remainingKrw)} 넘어요`}</span>}
    </p>
  </div>;
}

export function ComboCard({ combo, query, featured, footer }: { combo: Combo; query: TripQuery; featured: boolean; footer?: ReactNode }) {
  const hotelInfo = [combo.hotel.hotelClass !== undefined && `${combo.hotel.hotelClass}성급`, combo.hotel.rating !== undefined && `평점 ${combo.hotel.rating}`].filter(Boolean).join(" · ");
  return (
    <article className="rounded-3xl border border-line bg-card shadow-sm">
      <div className="space-y-3 p-6">
        <h3 className={featured ? "w-fit rounded-full bg-accent px-3 py-1 text-sm font-semibold text-white" : "w-fit rounded-full bg-chip px-3 py-1 text-sm font-semibold text-body"}>{combo.label}</h3>
        <p className="flex flex-wrap items-baseline gap-x-2">
          <strong className={`font-bold tracking-[-0.03em] tabular-nums ${featured ? "text-4xl" : "text-3xl"}`}>{formatKrw(combo.totalKrw)}</strong>
          <span className="text-base text-muted">(1인 {formatKrw(combo.perPersonKrw)})</span>
        </p>
        {combo.withinBudget !== null && <BudgetLine combo={combo} query={query} />}
      </div>
      <div className="space-y-4 border-t border-dashed border-line-strong p-6">
        <div className="flex flex-wrap items-end gap-x-4">
          <div className="min-w-0 flex-[1_1_14rem]">
            <p className="text-sm font-medium text-muted">항공 · {formatKrw(combo.flight.totalPriceKrw)}</p>
            <p className="text-lg font-semibold">{combo.flight.airlines.join(", ")}</p>
            <p className="text-lg text-body">{flightSummary(combo.flight.outbound)}</p>
          </div>
          <a href={combo.flight.bookingUrl} target="_blank" rel="noopener noreferrer" className={`${linkClass} ml-auto`}>항공권 예약</a>
        </div>
        <div className="flex flex-wrap items-end gap-x-4">
          <div className="min-w-0 flex-[1_1_14rem]">
            <p className="text-sm font-medium text-muted">숙소 · {formatKrw(combo.hotel.totalPriceKrw)}</p>
            <p className="text-lg font-semibold">{combo.hotel.name}</p>
            {hotelInfo && <p className="text-base text-muted">{hotelInfo}</p>}
          </div>
          {combo.hotel.url && <a href={combo.hotel.url} target="_blank" rel="noopener noreferrer" className={`${linkClass} ml-auto`}>숙소 보기</a>}
        </div>
      </div>
      {footer && <div className="border-t border-line px-6 py-4">{footer}</div>}
    </article>
  );
}

type TabKey = "combos" | "flights" | "hotels";

export function ResultsView({ query, results, hotelPricesEnabled, saveSearchId }: { query: TripQuery; results: SearchResults; hotelPricesEnabled: boolean; saveSearchId?: string }) {
  const id = useId();
  const [savedIds, setSavedIds] = useSavedIds(saveSearchId);
  const saveButton = (kind: "combo" | "flight" | "hotel", itemKey: string) => saveSearchId
    ? <SaveButton searchId={saveSearchId} kind={kind} itemKey={itemKey} ids={savedIds} setIds={setSavedIds} />
    : undefined;
  const hasCombos = results.combos.length > 0;
  const [tab, setTab] = useState<TabKey>(hasCombos ? "combos" : "flights");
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
  const tabs: { key: TabKey; label: string }[] = [
    ...(hasCombos ? [{ key: "combos" as const, label: "추천 조합" }] : []),
    { key: "flights", label: `항공권 ${results.flights.length}` },
    { key: "hotels", label: `숙소 ${results.hotels.length}` },
  ];
  const moveTab = (event: KeyboardEvent) => {
    const index = tabs.findIndex((item) => item.key === tab);
    const nextIndex = { ArrowRight: index + 1, ArrowLeft: index - 1 + tabs.length, Home: 0, End: tabs.length - 1 }[event.key];
    if (nextIndex === undefined) return;
    event.preventDefault();
    const next = tabs[nextIndex % tabs.length].key;
    setTab(next);
    document.getElementById(`${id}-${next}-tab`)?.focus();
  };
  const panelProps = (key: TabKey) => ({ role: "tabpanel", id: `${id}-${key}-panel`, "aria-labelledby": `${id}-${key}-tab`, hidden: tab !== key });

  return (
    <div className="space-y-6">
      <section aria-labelledby={`${id}-summary`} className="space-y-2 rounded-3xl bg-ink p-6 text-white">
        <h2 id={`${id}-summary`} className="sr-only">검색 조건</h2>
        {query.origin && query.destination && <p className="text-3xl font-semibold tracking-[-0.03em]">{query.origin.name} → {query.destination.name}</p>}
        <p className="text-lg leading-relaxed text-white/85">{summary}</p>
        <p className="text-sm text-white/60">{searchedAt} 조회 기준 가격</p>
      </section>

      <div role="tablist" aria-label="결과 종류" className="grid auto-cols-fr grid-flow-col gap-1 rounded-full bg-chip p-1">
          {tabs.map((item) => <button key={item.key} type="button" role="tab" id={`${id}-${item.key}-tab`} aria-controls={`${id}-${item.key}-panel`} aria-selected={tab === item.key} tabIndex={tab === item.key ? 0 : -1} onClick={() => setTab(item.key)} onKeyDown={moveTab}
            className={`min-h-12 rounded-full px-2 text-base whitespace-nowrap sm:text-lg ${tab === item.key ? "bg-card font-semibold text-ink shadow-sm" : "font-medium text-muted hover:text-ink"}`}>{item.label}</button>)}
      </div>

      {hasCombos && <div {...panelProps("combos")} className="space-y-4">
        {results.combos.length === 1 && results.combos[0].withinBudget === false && <p className="text-lg text-body">예산 안에 맞는 조합이 없어 가장 저렴한 조합을 보여드려요.</p>}
        {query.budget?.scope === "trip_total" && <p className="text-lg text-body">현지 경비는 1인 하루 10만원으로 계산했어요.</p>}
        <div className="grid gap-4">{results.combos.slice(0, 3).map((combo, index) => <ComboCard key={`${combo.flight.id}-${combo.hotel.id}-${combo.label}`} combo={combo} query={query} featured={index === 0} footer={saveButton("combo", savedItemKey("combo", combo))} />)}</div>
      </div>}
      <div {...panelProps("flights")}><FlightList flights={results.flights} footer={saveSearchId ? (flight) => saveButton("flight", savedItemKey("flight", flight)) : undefined} /></div>
      <div {...panelProps("hotels")}><HotelList hotels={results.hotels} query={query} hotelPricesEnabled={hotelPricesEnabled} footer={saveSearchId ? (hotel) => saveButton("hotel", savedItemKey("hotel", hotel)) : undefined} /></div>
    </div>
  );
}
