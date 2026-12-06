"use client";

import { useEffect, useState } from "react";
import type { SavedKind, SavedStatus } from "@/types/saved";

export type SavedIds = Record<string, string>;

const idKey = (kind: SavedKind, itemKey: string) => `${kind}:${itemKey}`;

export function useSavedIds(searchId: string | undefined) {
  const [ids, setIds] = useState<SavedIds>({});
  useEffect(() => {
    if (!searchId) return;
    let active = true;
    fetch(`/api/saved?searchId=${searchId}`)
      .then((response) => response.ok ? response.json() as Promise<{ items: SavedStatus[] }> : { items: [] })
      .then(({ items }) => { if (active) setIds(Object.fromEntries(items.map((item) => [idKey(item.kind, item.itemKey), item.id]))); })
      .catch(() => {});
    return () => { active = false; };
  }, [searchId]);
  return [ids, setIds] as const;
}

export function SaveButton({ searchId, kind, itemKey, ids, setIds }: {
  searchId: string; kind: SavedKind; itemKey: string; ids: SavedIds; setIds: (update: (current: SavedIds) => SavedIds) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const key = idKey(kind, itemKey);
  const savedId = ids[key];

  async function toggle() {
    setBusy(true);
    setFailed(false);
    try {
      if (savedId) {
        const response = await fetch(`/api/saved/items/${savedId}`, { method: "DELETE" });
        if (!response.ok && response.status !== 404) throw new Error();
        setIds((current) => { const next = { ...current }; delete next[key]; return next; });
      } else {
        const response = await fetch("/api/saved", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ searchId, kind, itemKey }) });
        if (!response.ok) throw new Error();
        const { id } = await response.json() as { id: string };
        setIds((current) => ({ ...current, [key]: id }));
      }
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
    <button type="button" aria-pressed={Boolean(savedId)} disabled={busy} onClick={() => { void toggle(); }}
      className={`flex min-h-12 items-center gap-1.5 rounded-full border px-5 text-lg font-semibold whitespace-nowrap ${savedId ? "border-ink bg-ink text-white" : "border-line-strong text-ink hover:border-ink"} disabled:opacity-60`}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill={savedId ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z" /></svg>
      {savedId ? "저장됨" : "저장"}
    </button>
    {failed && <p role="alert" className="text-base font-medium text-bad">저장하지 못했어요. 다시 시도해 주세요.</p>}
  </div>;
}
