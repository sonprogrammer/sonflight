"use client";

import { useState } from "react";
import type { ChatResponse } from "@/types/chat";
import { ResultsView } from "@/components/results/ResultsView";
import { ShareButton } from "@/components/results/ShareButton";

const example = "12월 말에 엄마랑 둘이 도쿄 가요. 예산은 200만원이에요.";

export function ChatPanel() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; text: string }[]>([]);
  const [conversationId, setConversationId] = useState<string>();
  const [results, setResults] = useState<Extract<ChatResponse, { type: "results" }> | null>(null);
  const [loading, setLoading] = useState(false);

  async function send() {
    const message = input.trim();
    if (!message || loading) return;
    setInput("");
    setLoading(true);
    setMessages((current) => [...current, { role: "user", text: message }]);
    try {
      const response = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message, ...(conversationId ? { conversationId } : {}) }) });
      const data: ChatResponse = await response.json();
      if (data.conversationId) setConversationId(data.conversationId);
      setMessages((current) => [...current, { role: "assistant", text: data.type === "results" ? "검색 결과를 찾았어요." : data.text }]);
      if (data.type === "results") setResults(data);
    } catch {
      setMessages((current) => [...current, { role: "assistant", text: "문제가 생겼어요. 잠시 후 다시 시도해 주세요." }]);
    } finally { setLoading(false); }
  }

  return <div className="space-y-8">
    <div className="flex justify-end"><form action="/auth/signout" method="post"><button type="submit" className="min-h-12 text-lg text-[#1d5fd1] underline-offset-4 hover:underline">로그아웃</button></form></div>
    {messages.length === 0 && <div className="space-y-4"><p className="text-lg leading-relaxed text-neutral-800">가고 싶은 곳과 날짜, 인원과 예산을 편하게 말씀해 주세요.</p><button type="button" onClick={() => setInput(example)} className="min-h-12 rounded-lg border border-neutral-300 bg-white p-4 text-left text-lg text-[#1d5fd1]">{example}</button></div>}
    <div aria-live="polite" className="space-y-4">{messages.map((message, index) => <div key={index} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}><p className={`max-w-[90%] rounded-lg p-4 text-lg leading-relaxed text-neutral-800 ${message.role === "user" ? "bg-neutral-200" : "border border-neutral-300 bg-white"}`}>{message.text}</p></div>)}</div>
    {results && <div className="space-y-4"><ShareButton shareId={results.shareId} /><ResultsView query={results.query} results={results.results} hotelPricesEnabled /></div>}
    <form onSubmit={(event) => { event.preventDefault(); void send(); }} className="flex flex-col gap-3 sm:flex-row">
      <input aria-label="여행 조건 입력" value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && event.nativeEvent.isComposing) event.preventDefault(); }} className="min-h-14 min-w-0 flex-1 rounded-md border-2 border-neutral-400 bg-white px-4 text-lg focus:border-[#1d5fd1] focus:outline-none" />
      <button type="submit" disabled={loading || !input.trim()} className="min-h-12 rounded-md bg-[#1d5fd1] px-5 text-lg font-semibold text-white hover:bg-[#174ea8] disabled:bg-neutral-500">보내기</button>
    </form>
    {loading && <p role="status" className="text-lg text-neutral-800">검색 중이에요. 10초 정도 걸릴 수 있어요.</p>}
  </div>;
}
