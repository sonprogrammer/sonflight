"use client";

import { useEffect, useRef, useState } from "react";

export function ShareButton({ shareId }: { shareId: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  async function share() {
    const url = `${window.location.origin}/s/${shareId}`;
    if (navigator.share) {
      await navigator.share({ title: "여행 검색 결과", url });
      return;
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 3000);
  }

  return <div className="space-y-2">
    <button type="button" onClick={() => { void share(); }} className="min-h-14 w-full rounded-full bg-accent px-5 text-lg font-semibold text-white hover:bg-ask">가족에게 공유하기</button>
    {copied && <p role="status" className="text-center text-lg font-medium text-ok">링크를 복사했어요</p>}
  </div>;
}
