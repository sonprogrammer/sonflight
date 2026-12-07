import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ChatPanel } from "./ChatPanel";

const scrollIntoView = vi.fn();
beforeEach(() => { scrollIntoView.mockClear(); Element.prototype.scrollIntoView = scrollIntoView; });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

function send(text: string) {
  fireEvent.change(screen.getByRole("textbox"), { target: { value: text } });
  fireEvent.click(screen.getByRole("button", { name: /^(찾아보기|보내기)$/ }));
}

const results = (destination: string) => ({ type: "results", conversationId: "c1", shareId: "s1", query: { destination: { name: destination, airportCodes: ["NRT"] } }, results: { flights: [], hotels: [], combos: [], searchedAt: "2026-12-05T05:30:00Z" } });

describe("ChatPanel", () => {
  it("shows the conversation screen for an empty restored conversation", () => {
    render(<ChatPanel initial={{ conversationId: "c1", messages: [], query: {}, results: null }} />);
    expect(screen.queryByRole("heading", { name: /떠나세요/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "보내기" })).toBeInTheDocument();
  });
  it("restores messages and results without showing the hero", () => {
    const saved = results("도쿄");
    render(<ChatPanel initial={{ conversationId: "c1", messages: [{ role: "user", text: "도쿄 여행" }, { role: "assistant", text: "검색 결과를 찾았어요. 바로 아래에서 확인해 보세요." }], query: saved.query, results: saved as never }} />);
    expect(screen.getByText("도쿄 여행")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "검색 조건" })).toHaveTextContent("도쿄");
    expect(screen.queryByRole("heading", { name: /떠나세요/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "지금까지 들은 조건" })).not.toBeInTheDocument();
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "start" });
  });

  it("sends the restored conversation ID on the next turn", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ json: async () => ({ type: "question", conversationId: "c1", text: "언제 출발하시나요?", query: {} }) });
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatPanel initial={{ conversationId: "c1", messages: [{ role: "user", text: "도쿄 여행" }], query: {}, results: null }} />);
    send("내일이요");
    await screen.findByText("언제 출발하시나요?");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ conversationId: "c1", message: "내일이요" });
  });

  it("puts the first conversation ID in the URL without navigation", async () => {
    const replaceState = vi.spyOn(window.history, "replaceState");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ json: async () => ({ type: "question", conversationId: "c1", text: "언제 출발하시나요?", query: {} }) }));
    render(<ChatPanel />);
    send("도쿄 여행");
    await screen.findByText("언제 출발하시나요?");
    expect(replaceState).toHaveBeenCalledWith(null, "", "/?c=c1");
    replaceState.mockRestore();
  });
  it("대화 전에는 첫 화면을 보여주고 예시를 누르면 입력창에 채운다", () => {
    render(<ChatPanel />);
    expect(screen.getByRole("heading", { level: 1, name: /떠나세요/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "찾아보기" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "3월에 오사카, 혼자, 80만원" }));
    expect(screen.getByRole("textbox", { name: "여행 조건 입력" })).toHaveValue("3월에 오사카, 혼자, 80만원");
  });

  it("질문 응답을 말풍선으로 표시하고 대화 ID를 다음 요청에 보낸다", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({ json: async () => ({ type: "question", conversationId: "c1", text: "언제 출발하시나요?", query: {} }) })
      .mockResolvedValueOnce({ json: async () => ({ type: "error", conversationId: "c1", text: "다시 시도해 주세요." }) });
    vi.stubGlobal("fetch", fetchMock);
    render(<ChatPanel />);
    send("도쿄 가요");
    expect(await screen.findByText("언제 출발하시나요?")).toBeInTheDocument();
    send("내일이요");
    await screen.findByText("다시 시도해 주세요.");
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ conversationId: "c1", message: "내일이요" });
  });

  it("알아들은 조건을 조건 띠와 도장으로 보여준다", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ json: async () => ({ type: "question", conversationId: "c1", text: "언제 출발하시나요?", query: { destination: { name: "도쿄", airportCodes: ["NRT"] }, adults: 2 } }) }));
    render(<ChatPanel />);
    send("엄마랑 도쿄 가요");
    await screen.findByText("언제 출발하시나요?");
    const strip = screen.getByRole("region", { name: "지금까지 들은 조건" });
    expect(within(strip).getByText("도쿄")).toBeInTheDocument();
    expect(within(strip).getByText("2명")).toBeInTheDocument();
    expect(within(strip).getAllByText("아직 몰라요")).toHaveLength(2);
    const stamps = screen.getByRole("list", { name: "새로 알아들은 조건" });
    expect(within(stamps).getAllByRole("listitem").map((item) => item.textContent)).toEqual(["도쿄", "2명"]);
  });

  it("결과 응답을 표시한다", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ json: async () => results("도쿄") }));
    render(<ChatPanel />);
    send("여행 검색");
    expect(await screen.findByText("검색 결과를 찾았어요. 바로 아래에서 확인해 보세요.")).toBeInTheDocument();
    expect(screen.getByText("조건에 맞는 항공권이 없어요.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "가족에게 공유하기" })).toBeInTheDocument();
  });

  it("새 말풍선이 생기면 그 말풍선까지 화면을 내린다", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ json: async () => ({ type: "question", conversationId: "c1", text: "언제 출발하시나요?", query: {} }) }));
    render(<ChatPanel />);
    send("도쿄 가요");
    await screen.findByText("언제 출발하시나요?");
    const answer = screen.getByText("언제 출발하시나요?");
    await waitFor(() => expect(scrollIntoView.mock.contexts.at(-1)).toContainElement(answer));
    expect(scrollIntoView).toHaveBeenLastCalledWith({ block: "start" });
  });

  it("결과가 나오면 조건 카드를 숨기고, 대화를 이어 가면 다시 보여준다", async () => {
    const chat = vi.fn().mockResolvedValueOnce({ json: async () => results("도쿄") })
      .mockResolvedValueOnce({ json: async () => ({ type: "question", conversationId: "c1", text: "몇 명이 가세요?", query: { destination: { name: "오사카", airportCodes: ["KIX"] } } }) });
    vi.stubGlobal("fetch", vi.fn((url: string) => url === "/api/chat" ? chat() : Promise.resolve({ ok: false })));
    render(<ChatPanel />);
    send("도쿄 여행");
    await screen.findByText("검색 결과를 찾았어요. 바로 아래에서 확인해 보세요.");
    expect(screen.queryByRole("region", { name: "지금까지 들은 조건" })).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "검색 조건" }).nextElementSibling).toContainElement(screen.getByRole("button", { name: "가족에게 공유하기" }));
    send("오사카로 바꿀래요");
    await screen.findByText("몇 명이 가세요?");
    expect(within(screen.getByRole("region", { name: "지금까지 들은 조건" })).getByText("오사카")).toBeInTheDocument();
  });

  it("전송 중에는 버튼을 막고 대기 안내를 보여준다", async () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
    render(<ChatPanel />);
    send("도쿄");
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
    const chat = vi.fn().mockResolvedValueOnce({ json: async () => results("도쿄") }).mockResolvedValueOnce({ json: async () => results("오사카") });
    vi.stubGlobal("fetch", vi.fn((url: string) => url.startsWith("/api/saved") ? Promise.resolve(Response.json({ items: [] })) : chat()));
    render(<ChatPanel />);
    send("도쿄");
    expect(await screen.findByRole("region", { name: "검색 조건" })).toHaveTextContent("도쿄");
    send("오사카");
    await waitFor(() => expect(screen.getByRole("region", { name: "검색 조건" })).toHaveTextContent("오사카"));
    expect(screen.getAllByRole("region", { name: "검색 조건" })).toHaveLength(1);
    expect(screen.getByRole("region", { name: "검색 조건" })).not.toHaveTextContent("도쿄");
  });
});
