import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ShareButton } from "./ShareButton";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });

it("Web Share API가 있으면 공유 제목과 링크를 보낸다", async () => {
  const share = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { share });
  render(<ShareButton path="/s/abcdefghijklmnop" title="여행 검색 결과" />);
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "가족에게 공유하기" })); });
  expect(share).toHaveBeenCalledWith({ title: "여행 검색 결과", url: `${window.location.origin}/s/abcdefghijklmnop` });
});

it("Web Share API가 없으면 링크를 복사하고 안내를 3초 후 지운다", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  vi.useFakeTimers();
  render(<ShareButton path="/s/abcdefghijklmnop" title="여행 검색 결과" />);
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "가족에게 공유하기" })); });
  expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/s/abcdefghijklmnop`);
  expect(screen.getByText("링크를 복사했어요")).toBeInTheDocument();
  act(() => { vi.advanceTimersByTime(3000); });
  expect(screen.queryByText("링크를 복사했어요")).not.toBeInTheDocument();
});
