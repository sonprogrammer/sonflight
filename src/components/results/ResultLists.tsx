"use client";

import { useState } from "react";
import type { FlightOffer, HotelOffer } from "@/types/offers";
import type { TripQuery } from "@/types/trip";
import { formatKrw } from "@/lib/format";
import { HotelPrices } from "./HotelPrices";
import { flightSummary } from "@/lib/flight-summary";

const cardClass = "rounded-lg border border-neutral-300 bg-white p-5";
const linkClass = "inline-flex min-h-12 items-center text-lg text-[#1d5fd1] underline-offset-4 hover:underline";

export function FlightList({ flights }: { flights: FlightOffer[] }) {
  const [expanded, setExpanded] = useState(false);
  return <section className="space-y-4">
    <h2 className="text-2xl font-bold text-neutral-900">항공권</h2>
    {flights.length === 0 ? <p className="text-lg text-neutral-800">조건에 맞는 항공권이 없어요.</p> : <>
      <div className="grid gap-4">{(expanded ? flights : flights.slice(0, 5)).map((flight) => <article key={flight.id} className={`${cardClass} space-y-2`}>
        <h3 className="text-xl font-semibold text-neutral-900">{flight.airlines.join(", ")}</h3>
        <p className="text-lg text-neutral-800">{flightSummary(flight.outbound)}</p>
        <p className="text-2xl font-bold tabular-nums text-neutral-900">왕복 {formatKrw(flight.totalPriceKrw)}</p>
        <a className={linkClass} href={flight.bookingUrl} target="_blank" rel="noopener noreferrer">예약하러 가기</a>
      </article>)}</div>
      {!expanded && flights.length > 5 && <button className={linkClass} type="button" onClick={() => setExpanded(true)}>항공권 더 보기</button>}
    </>}
  </section>;
}

export function HotelList({ hotels, query, hotelPricesEnabled }: { hotels: HotelOffer[]; query: TripQuery; hotelPricesEnabled: boolean }) {
  const [expanded, setExpanded] = useState(false);
  return <section className="space-y-4">
    <h2 className="text-2xl font-bold text-neutral-900">숙소</h2>
    {hotels.length === 0 ? <p className="text-lg text-neutral-800">조건에 맞는 숙소가 없어요.</p> : <>
      <div className="grid gap-4">{(expanded ? hotels : hotels.slice(0, 5)).map((hotel) => <article key={hotel.id} className={`${cardClass} space-y-2`}>
        {/* Step 8 requires a lazy native image for hotel thumbnails. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {hotel.thumbnailUrl && <img src={hotel.thumbnailUrl} alt="" width={160} height={120} loading="lazy" className="h-[120px] w-[160px] object-cover" />}
        <h3 className="text-xl font-semibold text-neutral-900">{hotel.name}</h3>
        {(hotel.hotelClass !== undefined || hotel.rating !== undefined) && <p className="text-base text-neutral-600">{hotel.hotelClass !== undefined && `${hotel.hotelClass}성급`}{hotel.hotelClass !== undefined && hotel.rating !== undefined && " · "}{hotel.rating !== undefined && `평점 ${hotel.rating}${hotel.reviewCount !== undefined ? ` (리뷰 ${hotel.reviewCount.toLocaleString("ko-KR")}개)` : ""}`}</p>}
        <p className="text-lg text-neutral-800">1박 {formatKrw(hotel.pricePerNightKrw)}</p>
        <p className="text-2xl font-bold tabular-nums text-neutral-900">총 {formatKrw(hotel.totalPriceKrw)}</p>
        {hotel.url && <a className={linkClass} href={hotel.url} target="_blank" rel="noopener noreferrer">사이트 보기</a>}
        {hotelPricesEnabled && hotel.propertyToken && query.departDate && query.returnDate && query.adults && query.destination && <HotelPrices token={hotel.propertyToken} query={query} />}
      </article>)}</div>
      {!expanded && hotels.length > 5 && <button className={linkClass} type="button" onClick={() => setExpanded(true)}>숙소 더 보기</button>}
    </>}
  </section>;
}
