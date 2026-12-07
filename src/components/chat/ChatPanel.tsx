"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatResponse } from "@/types/chat";
import type { TripQuery } from "@/types/trip";
import { newConditionValues } from "@/lib/conditions";
import { Logo } from "@/components/layout/AppHeader";
import { HeroShell } from "@/components/layout/HeroShell";
import { ResultsView } from "@/components/results/ResultsView";
import { ShareButton } from "@/components/results/ShareButton";
import { ConditionStrip } from "./ConditionStrip";

const examples = ["다음주 일본 여행 3박 4일 일정", "3월에 오사카, 혼자, 80만원", "설 연휴에 다낭, 가족 4명"];

type Message = { role: "user" | "assistant"; text: string; stamps?: string[] };
type Initial = { conversationId: string; messages: { role: "user" | "assistant"; text: string }[]; query: TripQuery; results: Extract<ChatResponse, { type: "results" }> | null };

function AssistantBubble({ children }: { children: React.ReactNode }) {
  return <div className="flex items-start gap-2.5">
    <span aria-hidden="true" className="mt-7 flex size-9 flex-none items-center justify-center rounded-full border border-line bg-card"><Logo className="size-9" /></span>
    <div className="min-w-0 max-w-[85%] space-y-1.5">
      <p className="text-sm font-medium text-muted">Son Flight</p>
      <div className="space-y-2.5 rounded-3xl rounded-tl-md border border-line bg-card px-5 py-3.5 shadow-sm">{children}</div>
    </div>
  </div>;
}

export function ChatPanel({ initial }: { initial?: Initial }) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>(initial?.messages ?? []);
  const [conversationId, setConversationId] = useState<string | undefined>(initial?.conversationId);
  const [query, setQuery] = useState<TripQuery | undefined>(initial?.query);
  const [results, setResults] = useState<Extract<ChatResponse, { type: "results" }> | null>(initial?.results ?? null);
  const [loading, setLoading] = useState(false);
  const messageList = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messageList.current?.lastElementChild?.scrollIntoView({ block: "start" });
  }, [messages.length, loading]);

  async function send() {
    const message = input.trim();
    if (!message || loading) return;
    setInput("");
    setLoading(true);
    setMessages((current) => [...current, { role: "user", text: message }]);
    try {
      const response = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message, ...(conversationId ? { conversationId } : {}) }) });
      const data: ChatResponse = await response.json();
      if (data.conversationId) {
        if (!conversationId) window.history.replaceState(null, "", "/?c=" + data.conversationId);
        setConversationId(data.conversationId);
      }
      const stamps = data.type === "error" ? undefined : newConditionValues(query, data.query);
      if (data.type !== "error") setQuery(data.query);
      setMessages((current) => [...current, { role: "assistant", text: data.type === "results" ? "검색 결과를 찾았어요. 바로 아래에서 확인해 보세요." : data.text, stamps }]);
      if (data.type === "results") setResults(data);
    } catch {
      setMessages((current) => [...current, { role: "assistant", text: "문제가 생겼어요. 잠시 후 다시 시도해 주세요." }]);
    } finally { setLoading(false); }
  }

  const inputProps = {
    id: "trip-input",
    value: input,
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => setInput(event.target.value),
    onKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => { if (event.key === "Enter" && event.nativeEvent.isComposing) event.preventDefault(); },
  };
  const onSubmit = (event: React.FormEvent) => { event.preventDefault(); void send(); };
  const label = <label htmlFor="trip-input" className="sr-only">여행 조건 입력</label>;

  if (messages.length === 0 && !initial) {
    return <HeroShell
      footer="가격은 조회한 시점 기준이에요. 예약과 결제는 각 항공사·숙소 사이트에서 진행돼요."
    >
      <h1 className="text-[clamp(2.25rem,6vw,4.25rem)] leading-[1.15] font-semibold tracking-[-0.03em] text-balance">어디로, 누구와<br /><span className="font-serif text-accent-soft">떠나세요?</span></h1>
      <p className="max-w-xl text-lg leading-relaxed text-pretty text-white/80">가고 싶은 곳, 날짜, 인원, 예산을 편하게 말씀해 주세요. 항공권과 숙소를 묶어서 예산에 맞는 조합을 찾아드려요.</p>
      <form onSubmit={onSubmit} className="w-full max-w-[640px]">
        {label}
        <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-black/45 p-1.5 pl-4 focus-within:border-white/40">
          <input {...inputProps} placeholder="예: 다음주 일본 여행 3박 4일 일정" className="min-h-13 min-w-0 flex-1 bg-transparent text-lg text-white placeholder:text-white/50 focus:outline-none" />
          <button type="submit" disabled={!input.trim()} className="min-h-13 flex-none rounded-xl bg-white px-5 text-lg font-semibold whitespace-nowrap text-ink hover:bg-paper disabled:bg-white/70">찾아보기</button>
        </div>
      </form>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <span className="text-base text-white/70">이렇게 말해 보세요</span>
        {examples.map((example) => <button key={example} type="button" onClick={() => setInput(example)} className="min-h-11 rounded-full border border-white/25 bg-white/5 px-4 text-base text-white/90 hover:border-white/50 hover:text-white">{example}</button>)}
      </div>
    </HeroShell>;
  }

  return <div className="flex flex-1 flex-col">
    {(!results || JSON.stringify(query) !== JSON.stringify(results.query)) && <ConditionStrip query={query} />}
    <main className="mx-auto w-full max-w-3xl flex-1 space-y-8 px-4 py-6">
      <div ref={messageList} aria-live="polite" className="space-y-5 *:scroll-mt-4">
        {messages.map((message, index) => message.role === "user"
          ? <div key={index} className="flex justify-end"><p className="max-w-[85%] rounded-3xl rounded-br-md bg-ink px-5 py-3.5 text-lg leading-relaxed text-white">{message.text}</p></div>
          : <AssistantBubble key={index}>
            {message.stamps && message.stamps.length > 0 && <ul aria-label="새로 알아들은 조건" className="flex flex-wrap gap-1.5">
              {message.stamps.map((stamp) => <li key={stamp} className="flex items-center gap-1 rounded-full bg-ok-bg px-2.5 py-0.5 text-sm font-medium text-ok"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>{stamp}</li>)}
            </ul>}
            <p className="text-lg leading-relaxed">{message.text}</p>
          </AssistantBubble>)}
        {loading && <AssistantBubble>
          <p role="status" className="flex items-center gap-2 text-lg"><svg className="size-5 flex-none animate-spin motion-reduce:animate-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 3a9 9 0 1 0 9 9" /></svg>검색 중이에요. 10초 정도 걸릴 수 있어요.</p>
        </AssistantBubble>}
      </div>
      {results && <ResultsView query={results.query} results={results.results} hotelPricesEnabled saveSearchId={results.shareId}
        share={<ShareButton path={`/s/${results.shareId}`} title="여행 검색 결과" />} />}
    </main>
    <form onSubmit={onSubmit} className="sticky bottom-0 border-t border-line bg-card">
      <div className="mx-auto max-w-3xl px-4 py-3">
        {label}
        <div className="flex items-center gap-2 rounded-full border border-line-strong bg-card py-1 pr-1 pl-5 shadow-sm focus-within:border-ink">
          <input {...inputProps} placeholder="더 알려주실 내용을 적어 주세요" className="min-h-12 min-w-0 flex-1 bg-transparent text-lg placeholder:text-muted focus:outline-none" />
          <button type="submit" disabled={loading || !input.trim()} className="flex min-h-12 flex-none items-center gap-1.5 rounded-full bg-accent px-5 text-lg font-semibold whitespace-nowrap text-white hover:bg-ask disabled:bg-line-strong disabled:text-muted">
            보내기
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </button>
        </div>
      </div>
    </form>
  </div>;
}
