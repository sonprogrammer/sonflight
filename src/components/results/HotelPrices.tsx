"use client";

import { useState } from "react";
import type { HotelPriceSource } from "@/types/offers";
import type { TripQuery } from "@/types/trip";
import { formatKrw } from "@/lib/format";

export function HotelPrices({ token, query, actions }: { token: string; query: TripQuery; actions?: React.ReactNode }) {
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

  return <>
    <div className="ml-auto flex flex-wrap items-center justify-end gap-x-4">
      {actions}
      <button type="button" onClick={toggle} aria-expanded={open} className="min-h-12 text-lg font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">예약 사이트별 가격 비교</button>
    </div>
    <div className="w-full space-y-2 empty:hidden">
      {open && loading && <p role="status" className="flex items-center gap-2 text-lg text-body"><svg className="size-5 flex-none animate-spin motion-reduce:animate-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 3a9 9 0 1 0 9 9" /></svg>가격 확인 중이에요</p>}
      {open && error && <p className="text-lg text-bad">가격을 확인하지 못했어요. 다시 시도해 주세요.</p>}
      {open && prices && (prices.length === 0 ? <p className="text-lg text-body">예약 사이트별 가격이 없어요.</p> : <ul className="divide-y divide-line border-t border-line">{prices.map((price) => <li key={`${price.source}-${price.url}`} className="flex flex-wrap items-center justify-between gap-x-3 text-lg">{price.source} · {formatKrw(price.totalPriceKrw ?? price.pricePerNightKrw ?? 0)} <a href={price.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">사이트 보기</a></li>)}</ul>)}
    </div>
  </>;
}
