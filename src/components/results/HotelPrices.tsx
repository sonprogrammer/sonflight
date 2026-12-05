"use client";

import { useState } from "react";
import type { HotelPriceSource } from "@/types/offers";
import type { TripQuery } from "@/types/trip";
import { formatKrw } from "@/lib/format";

export function HotelPrices({ token, query }: { token: string; query: TripQuery }) {
  const [prices, setPrices] = useState<HotelPriceSource[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [open, setOpen] = useState(false);

  async function toggle() {
    if (open) { setOpen(false); return; }
    setOpen(true);
    if (prices) return;
    setLoading(true);
    setError(false);
    try {
      const params = new URLSearchParams({ checkIn: query.departDate!, checkOut: query.returnDate!, adults: String(query.adults), q: `${query.destination!.name} ${query.hotelArea ?? ""} 호텔`.trim() });
      const response = await fetch(`/api/hotels/${encodeURIComponent(token)}?${params}`);
      if (!response.ok) throw new Error("가격 조회 실패");
      const data: HotelPriceSource[] = await response.json();
      if (!Array.isArray(data)) throw new Error("잘못된 응답");
      setPrices(data);
    } catch { setError(true); }
    finally { setLoading(false); }
  }

  return <div className="space-y-2">
    <button type="button" onClick={toggle} className="min-h-12 text-lg text-[#1d5fd1] underline-offset-4 hover:underline">예약 사이트별 가격 비교</button>
    {open && loading && <p className="text-lg text-neutral-800">가격 확인 중...</p>}
    {open && error && <p className="text-lg text-[#b91c1c]">가격을 확인하지 못했어요. 다시 시도해 주세요.</p>}
    {open && prices && (prices.length === 0 ? <p className="text-lg text-neutral-800">예약 사이트별 가격이 없어요.</p> : <ul className="space-y-2">{prices.map((price) => <li key={`${price.source}-${price.url}`} className="text-lg text-neutral-800">{price.source} · {formatKrw(price.totalPriceKrw ?? price.pricePerNightKrw ?? 0)} <a href={price.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center text-[#1d5fd1] underline-offset-4 hover:underline">사이트 보기</a></li>)}</ul>)}
  </div>;
}
