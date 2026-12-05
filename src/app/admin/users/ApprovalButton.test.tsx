import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ApprovalButton from "./ApprovalButton";

describe("ApprovalButton", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("sends approval for a pending account and shows the new state", async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetch);
    render(<ApprovalButton userId="user-1" approved={false} />);
    fireEvent.click(screen.getByRole("button", { name: "승인" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "승인 취소" })).toBeInTheDocument());
    expect(fetch).toHaveBeenCalledWith("/api/admin/users/user-1", expect.objectContaining({ method: "POST", body: JSON.stringify({ approved: true }) }));
  });
});
