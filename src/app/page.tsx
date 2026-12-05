import { ChatPanel } from "@/components/chat/ChatPanel";

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl space-y-8 px-4 py-8">
      <h1 className="text-3xl font-bold text-neutral-900">여행 검색</h1>
      <ChatPanel />
    </main>
  );
}
