"use client";

import Link from "next/link";
import { useId, useState } from "react";
import type { SavedItem, SavedKind, SavedTrip } from "@/types/saved";
import { formatDateKo } from "@/lib/format";
import { priceAgeLabel } from "@/lib/saved";
import { ComboCard } from "@/components/results/ResultsView";
import { FlightCard, HotelCard, linkClass } from "@/components/results/ResultLists";
import { ShareButton } from "@/components/results/ShareButton";

const kinds: { kind: SavedKind; label: string; empty: string }[] = [
  { kind: "combo", label: "추천 조합", empty: "저장한 추천 조합이 없어요." },
  { kind: "flight", label: "항공권", empty: "저장한 항공권이 없어요." },
  { kind: "hotel", label: "숙소", empty: "저장한 숙소가 없어요." },
];

function MemoEditor({ item }: { item: SavedItem }) {
  const id = useId();
  const [memo, setMemo] = useState(item.memo);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "failed">("idle");

  async function save() {
    setStatus("saving");
    const response = await fetch(`/api/saved/items/${item.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ memo }) }).catch(() => null);
    setStatus(response?.ok ? "saved" : "failed");
  }

  return <div className="space-y-2">
    <label htmlFor={id} className="block text-base font-medium text-muted">메모</label>
    <textarea id={id} value={memo} maxLength={200} rows={2} onChange={(event) => { setMemo(event.target.value); setStatus("idle"); }}
      className="w-full rounded-2xl border border-line-strong bg-card px-4 py-3 text-lg focus:border-ink focus:outline-none" />
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" disabled={status === "saving"} onClick={() => { void save(); }} className="min-h-12 rounded-full border border-line-strong px-4 text-lg font-medium hover:border-ink disabled:opacity-60">메모 저장</button>
      {status === "saved" && <p role="status" className="text-base font-medium text-ok">메모를 저장했어요</p>}
      {status === "failed" && <p role="alert" className="text-base font-medium text-bad">메모를 저장하지 못했어요.</p>}
    </div>
  </div>;
}

function ItemFooter({ item, now, editable, onDelete }: { item: SavedItem; now: string; editable: boolean; onDelete: () => void }) {
  return <div className="space-y-3">
    <p className="text-base text-muted"><span className="font-semibold text-body">{priceAgeLabel(item.searchedAt, new Date(now))}</span> · 실제 가격은 예약 사이트에서 확인해 주세요.</p>
    {editable ? <MemoEditor item={item} /> : item.memo && <p className="text-lg text-body">메모: {item.memo}</p>}
    <div className="flex flex-wrap items-center gap-x-4">
      <Link href={`/s/${item.searchId}`} className={linkClass}>원래 검색 보기</Link>
      {editable && <button type="button" onClick={onDelete} className={`${linkClass} ml-auto text-bad`}>저장 해제</button>}
    </div>
  </div>;
}

export function SavedTripView({ trip, now, editable }: { trip: SavedTrip; now: string; editable: boolean }) {
  const id = useId();
  const [items, setItems] = useState(trip.items);
  const [tab, setTab] = useState<SavedKind>(kinds.find(({ kind }) => trip.items.some((item) => item.kind === kind))?.kind ?? "combo");
  const [deleteFailed, setDeleteFailed] = useState(false);
  if (items.length === 0) return null;

  async function remove(itemId: string) {
    setDeleteFailed(false);
    const response = await fetch(`/api/saved/items/${itemId}`, { method: "DELETE" }).catch(() => null);
    if (response?.ok || response?.status === 404) setItems((current) => current.filter((item) => item.id !== itemId));
    else setDeleteFailed(true);
  }

  const { destination, departDate, returnDate, adults } = trip.query;
  const title = [destination?.name, departDate && returnDate ? `${formatDateKo(departDate)} ~ ${formatDateKo(returnDate)}` : undefined, adults ? `${adults}명` : undefined].filter(Boolean).join(" · ");
  const queryWithoutBudget = { ...trip.query, budget: undefined };

  function card(item: SavedItem) {
    const footer = <ItemFooter item={item} now={now} editable={editable} onDelete={() => { void remove(item.id); }} />;
    // 저장한 검색마다 예산이 다를 수 있어 예산 막대는 숨긴다.
    if (item.kind === "combo") return <ComboCard key={item.id} combo={{ ...item.payload, withinBudget: null }} query={queryWithoutBudget} featured={false} footer={footer} />;
    if (item.kind === "flight") return <FlightCard key={item.id} flight={item.payload} footer={footer} />;
    return <HotelCard key={item.id} hotel={item.payload} query={queryWithoutBudget} hotelPricesEnabled={false} footer={footer} />;
  }

  return <section aria-labelledby={`${id}-title`} className="space-y-5">
    <div className="space-y-3 rounded-3xl bg-ink p-6 text-white">
      <h2 id={`${id}-title`} className="text-2xl font-semibold tracking-[-0.03em]">{title}</h2>
      {editable && <p className="text-base text-white/80">공유하면 메모도 함께 보여요.</p>}
    </div>
    {editable && <ShareButton path={`/t/${trip.shareId}`} title={`${title} 여행 후보`} />}
    {deleteFailed && <p role="alert" className="text-lg font-medium text-bad">저장 해제하지 못했어요. 다시 시도해 주세요.</p>}
    <div role="tablist" aria-label="저장한 종류" className="grid auto-cols-fr grid-flow-col gap-1 rounded-full bg-chip p-1">
      {kinds.map(({ kind, label }) => <button key={kind} type="button" role="tab" id={`${id}-${kind}-tab`} aria-controls={`${id}-${kind}-panel`} aria-selected={tab === kind} onClick={() => setTab(kind)}
        className={`min-h-12 rounded-full px-2 text-base whitespace-nowrap sm:text-lg ${tab === kind ? "bg-card font-semibold text-ink shadow-sm" : "font-medium text-muted hover:text-ink"}`}>{label} {items.filter((item) => item.kind === kind).length}</button>)}
    </div>
    {kinds.map(({ kind, empty }) => {
      const list = items.filter((item) => item.kind === kind);
      return <div key={kind} role="tabpanel" id={`${id}-${kind}-panel`} aria-labelledby={`${id}-${kind}-tab`} hidden={tab !== kind} className="grid gap-4">
        {list.length === 0 ? <p className="text-lg text-body">{empty}</p> : list.map(card)}
      </div>;
    })}
  </section>;
}
