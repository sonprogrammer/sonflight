import Link from "next/link";
import { conversationTitle } from "@/lib/history";
import type { ConversationSummary } from "@/types/store";

export function ConversationList({ items }: { items: ConversationSummary[] }) {
  return <ul aria-label="지난 대화" className="grid gap-4">
    {items.map((item) => <li key={item.id}>
      <Link href={`/?c=${item.id}`} className="block min-h-12 rounded-3xl border border-line bg-card p-6 shadow-sm">
        <h2 className="text-xl font-semibold">{conversationTitle(item.query)}</h2>
        <p className="mt-2 truncate text-base text-muted">{item.lastMessage}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-base text-muted">
          <span>{new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric" }).format(new Date(item.updatedAt))}</span>
          {item.hasResults && <span className="rounded-full bg-ok-bg px-2.5 py-1 text-sm font-medium text-ok">결과 있음</span>}
        </div>
      </Link>
    </li>)}
  </ul>;
}
