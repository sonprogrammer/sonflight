import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ChatPanel } from "./ChatPanel";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("ChatPanel", () => {
  it("질문 응답을 말풍선으로 표시하고 대화 ID를 다음 요청에 보낸다", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({ json: async () => ({ type: "question", conversationId: "c1", text: "언제 출발하시나요?", query: {} }) })
      .mockResolvedValueOnce({ json: async () => ({ type: "error", conversationId: "c1", text: "다시 시도해 주세요." }) });
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatPanel />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "도쿄 가요" } });
    fireEvent.click(screen.getByRole("button", { name: "보내기" }));
    expect(await screen.findByText("언제 출발하시나요?")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "내일이요" } });
    fireEvent.click(screen.getByRole("button", { name: "보내기" }));
    await screen.findByText("다시 시도해 주세요.");
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ conversationId: "c1", message: "내일이요" });
  });

  it("결과 응답을 표시한다", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ json: async () => ({ type: "results", conversationId: "c1", shareId: "s1", query: { destination: { name: "도쿄", airportCodes: ["NRT"] } }, results: { flights: [], hotels: [], combos: [], searchedAt: "2026-12-05T05:30:00Z" } }) }));
    render(<ChatPanel />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "여행 검색" } });
    fireEvent.click(screen.getByRole("button", { name: "보내기" }));
    expect(await screen.findByText("검색 결과를 찾았어요.")).toBeInTheDocument();
    expect(screen.getByText("조건에 맞는 항공권이 없어요.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "가족에게 공유하기" })).toBeInTheDocument();
  });

  it("전송 중에는 버튼을 막고 대기 안내를 보여준다", async () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
    render(<ChatPanel />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "도쿄" } });
    fireEvent.click(screen.getByRole("button", { name: "보내기" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "보내기" })).toBeDisabled());
    expect(screen.getByText("검색 중이에요. 10초 정도 걸릴 수 있어요.")).toBeInTheDocument();
  });

  it("IME 조합 중 Enter는 전송하지 않는다", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatPanel />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "도쿄" } });
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter", isComposing: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("후속 검색의 결과로 이전 결과를 교체한다", async () => {
    const response = (destination: string) => ({ type: "results", conversationId: "c1", shareId: "s1", query: { destination: { name: destination, airportCodes: ["NRT"] } }, results: { flights: [], hotels: [], combos: [], searchedAt: "2026-12-05T05:30:00Z" } });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce({ json: async () => response("도쿄") }).mockResolvedValueOnce({ json: async () => response("오사카") }));
    render(<ChatPanel />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "도쿄" } });
    fireEvent.click(screen.getByRole("button", { name: "보내기" }));
    expect(await screen.findByText("도쿄")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "오사카" } });
    fireEvent.click(screen.getByRole("button", { name: "보내기" }));
    expect(await screen.findByText("오사카")).toBeInTheDocument();
    expect(screen.getAllByText("도쿄")).toHaveLength(1);
  });
});
