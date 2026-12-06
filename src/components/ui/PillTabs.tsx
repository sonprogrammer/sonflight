"use client";

import type { KeyboardEvent } from "react";

export function PillTabs<K extends string>({ label, idBase, tabs, selected, onSelect }: {
  label: string; idBase: string; tabs: { key: K; label: string }[]; selected: K; onSelect: (key: K) => void;
}) {
  const move = (event: KeyboardEvent) => {
    const index = tabs.findIndex((item) => item.key === selected);
    const nextIndex = { ArrowRight: index + 1, ArrowLeft: index - 1 + tabs.length, Home: 0, End: tabs.length - 1 }[event.key];
    if (nextIndex === undefined) return;
    event.preventDefault();
    const next = tabs[nextIndex % tabs.length].key;
    onSelect(next);
    document.getElementById(`${idBase}-${next}-tab`)?.focus();
  };

  return <div role="tablist" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-1 rounded-full bg-chip p-1">
    {tabs.map((item) => <button key={item.key} type="button" role="tab" id={`${idBase}-${item.key}-tab`} aria-controls={`${idBase}-${item.key}-panel`}
      aria-selected={selected === item.key} tabIndex={selected === item.key ? 0 : -1} onClick={() => onSelect(item.key)} onKeyDown={move}
      className={`min-h-12 rounded-full px-2 text-base whitespace-nowrap sm:text-lg ${selected === item.key ? "bg-card font-semibold text-ink shadow-sm" : "font-medium text-muted hover:text-ink"}`}>{item.label}</button>)}
  </div>;
}
