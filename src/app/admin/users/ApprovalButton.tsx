"use client";

import { useState } from "react";

export default function ApprovalButton({ userId, approved }: { userId: string; approved: boolean }) {
  const [isApproved, setApproved] = useState(approved);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function update() {
    setBusy(true);
    setError(false);
    try {
      const next = !isApproved;
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approved: next }),
      });
      if (!response.ok) throw new Error("approval failed");
      setApproved(next);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="flex items-center gap-2">
      <span className="text-base text-muted">{isApproved ? "승인됨" : "승인 대기"}</span>
      <button type="button" disabled={busy} onClick={update} className={`min-h-12 rounded-full px-5 text-lg font-semibold whitespace-nowrap disabled:opacity-60 ${isApproved ? "border border-line-strong bg-card text-ink hover:border-ink" : "bg-accent text-white hover:bg-ask"}`}>
        {isApproved ? "승인 취소" : "승인"}
      </button>
      {error && <span role="alert" className="text-bad">변경에 실패했어요.</span>}
    </span>
  );
}
