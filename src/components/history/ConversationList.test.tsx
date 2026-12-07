import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { ConversationSummary } from "@/types/store";
import { ConversationList } from "./ConversationList";

afterEach(cleanup);

const items: ConversationSummary[] = [
  {
    id: "conversation-1",
    query: { destination: { name: "도쿄", airportCodes: ["NRT"] }, departDate: "2026-12-27", returnDate: "2026-12-30", adults: 2 },
    lastMessage: "신주쿠 쪽으로 찾아줘",
    hasResults: true,
    updatedAt: "2026-12-05T15:30:00Z",
  },
  {
    id: "conversation-2",
    query: {},
    lastMessage: "어디로 갈까?",
    hasResults: false,
    updatedAt: "2026-12-04T15:30:00Z",
  },
];

describe("ConversationList", () => {
  it("shows each conversation as a full-card link with its summary and Korean date", () => {
    render(<ConversationList items={items} />);
    const list = screen.getByRole("list", { name: "지난 대화" });
    const links = within(list).getAllByRole("link");
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute("href", "/?c=conversation-1");
    expect(links[0]).toHaveClass("min-h-12");
    expect(within(links[0]).getByRole("heading", { name: "도쿄 · 12월 27일 ~ 12월 30일 · 2명" })).toBeInTheDocument();
    expect(within(links[0]).getByText("신주쿠 쪽으로 찾아줘")).toBeInTheDocument();
    expect(within(links[0]).getByText("12월 6일")).toBeInTheDocument();
    expect(within(links[0]).getByText("결과 있음")).toBeInTheDocument();
    expect(links[1]).toHaveAttribute("href", "/?c=conversation-2");
    expect(within(links[1]).getByRole("heading", { name: "조건을 정하는 중인 대화" })).toBeInTheDocument();
    expect(within(links[1]).queryByText("결과 있음")).not.toBeInTheDocument();
  });
});
