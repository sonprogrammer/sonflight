import { describe, expect, it } from "vitest";
import { conversationTitle, isExpiredConversation } from "./history";

describe("conversationTitle", () => {
  it("joins the known destination, dates, and traveler count", () => {
    expect(conversationTitle({ destination: { name: "도쿄", airportCodes: ["NRT"] }, departDate: "2026-12-27", returnDate: "2026-12-30", adults: 2 }))
      .toBe("도쿄 · 12월 27일 ~ 12월 30일 · 2명");
  });

  it("omits unknown conditions and names an empty conversation", () => {
    expect(conversationTitle({ adults: 1 })).toBe("1명");
    expect(conversationTitle({})).toBe("조건을 정하는 중인 대화");
  });
});

describe("isExpiredConversation", () => {
  it("expires a conversation whose departure has passed", () => {
    expect(isExpiredConversation({ departDate: "2026-12-06" }, "2026-12-07T00:00:00Z", "2026-12-07")).toBe(true);
    expect(isExpiredConversation({ departDate: "2026-12-07" }, "2026-01-01T00:00:00Z", "2026-12-07")).toBe(false);
  });

  it("expires a dateless conversation only after 30 full KST calendar days", () => {
    expect(isExpiredConversation({}, "2026-11-07T14:59:00Z", "2026-12-07")).toBe(false);
    expect(isExpiredConversation({}, "2026-11-06T14:59:00Z", "2026-12-07")).toBe(true);
    expect(isExpiredConversation({}, "2026-11-06T15:00:00Z", "2026-12-07")).toBe(false);
  });
});
