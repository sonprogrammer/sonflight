import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ApprovalButton from "./ApprovalButton";

describe("ApprovalButton", () => {
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

  it("sends approval for a pending account and shows the new state", async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetch);
    render(<ApprovalButton userId="user-1" approved={false} />);
    expect(screen.getByText("승인 대기")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "승인" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "승인 취소" })).toBeInTheDocument());
    expect(screen.getByText("승인됨")).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith("/api/admin/users/user-1", expect.objectContaining({ method: "POST", body: JSON.stringify({ approved: true }) }));
  });

  it("shows the revoked state after approval is cancelled", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
    render(<ApprovalButton userId="user-1" approved />);
    fireEvent.click(screen.getByRole("button", { name: "승인 취소" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "승인" })).toBeInTheDocument());
    expect(screen.getByText("승인 대기")).toBeInTheDocument();
  });
});
