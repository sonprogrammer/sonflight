import type { TripQuery } from "@/types/trip";
import { conditionCells } from "@/lib/conditions";

const cellBorders = ["border-r max-sm:border-b", "max-sm:border-b sm:border-r", "border-r", ""];

export function ConditionStrip({ query }: { query: TripQuery | undefined }) {
  return (
    <section aria-label="지금까지 들은 조건" className="mx-auto w-full max-w-3xl px-4 pt-4">
      <dl className="grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-card shadow-sm sm:grid-cols-4">
        {conditionCells(query).map((cell, index) => (
          <div key={cell.key} className={`border-line px-4 py-3 ${cellBorders[index]} ${cell.value === null ? "bg-ask-bg" : ""}`}>
            <dt className={`text-sm font-medium ${cell.value === null ? "text-ask" : "text-muted"}`}>{cell.label}</dt>
            <dd className={cell.value === null ? "text-base font-medium text-ask" : "text-lg font-semibold tracking-tight"}>{cell.value ?? "아직 몰라요"}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
