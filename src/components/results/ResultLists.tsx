"use client";

import { useState, type ReactNode } from "react";
import type { FlightOffer, HotelOffer } from "@/types/offers";
import type { TripQuery } from "@/types/trip";
import { formatKrw } from "@/lib/format";
import { HotelPrices } from "./HotelPrices";
import { flightSummary } from "@/lib/flight-summary";

const cardClass = "rounded-3xl border border-line bg-card shadow-sm";
const cardBodyClass = "flex flex-wrap items-end gap-x-4 gap-y-2 p-6";

function CardFooter({ children }: { children?: ReactNode }) {
  return children ? <div className="border-t border-line px-6 py-4">{children}</div> : null;
}
export const linkClass = "inline-flex min-h-12 items-center text-lg font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink";

export function FlightCard({ flight, footer }: { flight: FlightOffer; footer?: ReactNode }) {
  return <article className={cardClass}>
    <div className={cardBodyClass}>
      <div className="flex min-w-0 flex-[1_1_14rem] flex-col gap-2">
        <h3 className="text-xl font-semibold">{flight.airlines.join(", ")}</h3>
        <p className="text-lg text-body">{flightSummary(flight.outbound)}</p>
        <p className="order-first text-2xl font-bold tracking-[-0.03em] tabular-nums">왕복 {formatKrw(flight.totalPriceKrw)}</p>
      </div>
      <a className={`${linkClass} ml-auto`} href={flight.bookingUrl} target="_blank" rel="noopener noreferrer">항공권 예약</a>
    </div>
    <CardFooter>{footer}</CardFooter>
  </article>;
}

export function FlightList({ flights, footer }: { flights: FlightOffer[]; footer?: (flight: FlightOffer) => ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  return <section className="space-y-4">
    <h2 className="sr-only">항공권</h2>
    {flights.length === 0 ? <p className="text-lg text-body">조건에 맞는 항공권이 없어요.</p> : <>
      <div className="grid gap-4">{(expanded ? flights : flights.slice(0, 5)).map((flight) => <FlightCard key={flight.id} flight={flight} footer={footer?.(flight)} />)}</div>
      {!expanded && flights.length > 5 && <button className={linkClass} type="button" onClick={() => setExpanded(true)}>항공권 더 보기</button>}
    </>}
  </section>;
}

function hotelLink(hotel: HotelOffer) {
  return hotel.url && <a className={linkClass} href={hotel.url} target="_blank" rel="noopener noreferrer">숙소 보기</a>;
}

export function HotelCard({ hotel, query, hotelPricesEnabled, footer }: { hotel: HotelOffer; query: TripQuery; hotelPricesEnabled: boolean; footer?: ReactNode }) {
  return <article className={cardClass}>
    <div className={cardBodyClass}>
      <div className="flex min-w-0 flex-[1_1_14rem] flex-col gap-2">
        {/* Step 8 requires a lazy native image for hotel thumbnails. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {hotel.thumbnailUrl && <img src={hotel.thumbnailUrl} alt="" width={160} height={120} loading="lazy" className="order-first h-[120px] w-[160px] rounded-2xl object-cover" />}
        <h3 className="text-xl font-semibold">{hotel.name}</h3>
        {(hotel.hotelClass !== undefined || hotel.rating !== undefined) && <p className="text-base text-muted">{hotel.hotelClass !== undefined && `${hotel.hotelClass}성급`}{hotel.hotelClass !== undefined && hotel.rating !== undefined && " · "}{hotel.rating !== undefined && `평점 ${hotel.rating}${hotel.reviewCount !== undefined ? ` (리뷰 ${hotel.reviewCount.toLocaleString("ko-KR")}개)` : ""}`}</p>}
        <p className="order-first flex flex-wrap items-baseline gap-x-2">
          <strong className="text-2xl font-bold tracking-[-0.03em] tabular-nums">총 {formatKrw(hotel.totalPriceKrw)}</strong>
          <span className="text-base text-muted">(1박 {formatKrw(hotel.pricePerNightKrw)})</span>
        </p>
      </div>
      {hotelPricesEnabled && hotel.propertyToken && query.departDate && query.returnDate && query.adults && query.destination
        ? <HotelPrices token={hotel.propertyToken} query={query} actions={hotelLink(hotel)} />
        : hotel.url && <div className="ml-auto">{hotelLink(hotel)}</div>}
    </div>
    <CardFooter>{footer}</CardFooter>
  </article>;
}

export function HotelList({ hotels, query, hotelPricesEnabled, footer }: { hotels: HotelOffer[]; query: TripQuery; hotelPricesEnabled: boolean; footer?: (hotel: HotelOffer) => ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  return <section className="space-y-4">
    <h2 className="sr-only">숙소</h2>
    {hotels.length === 0 ? <p className="text-lg text-body">조건에 맞는 숙소가 없어요.</p> : <>
      <div className="grid gap-4">{(expanded ? hotels : hotels.slice(0, 5)).map((hotel) => <HotelCard key={hotel.id} hotel={hotel} query={query} hotelPricesEnabled={hotelPricesEnabled} footer={footer?.(hotel)} />)}</div>
      {!expanded && hotels.length > 5 && <button className={linkClass} type="button" onClick={() => setExpanded(true)}>숙소 더 보기</button>}
    </>}
  </section>;
}
