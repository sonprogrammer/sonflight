import { describe, expect, it } from "vitest";
import { buildQuestion } from "./questions";

describe("buildQuestion", () => {
  it("asks only about the first missing field", () => {
    expect(buildQuestion(["destination", "origin"], {})).toBe("어디로 가시나요?");
  });

  it("asks for nights when only the departure is known", () => {
    expect(buildQuestion(["dates"], { departDate: "2026-12-30" })).toBe("며칠 묵으실 예정인가요?");
  });

  it("asks for both dates when the departure is unknown", () => {
    expect(buildQuestion(["dates"], {})).toBe("언제 출발해서 언제 돌아오시나요?");
  });

  it("asks for the origin airport", () => {
    expect(buildQuestion(["origin"], {})).toBe("어느 공항에서 출발하시나요? (예: 인천, 김포, 김해)");
  });

  it("asks for the number of adults", () => {
    expect(buildQuestion(["adults"], {})).toBe("몇 분이서 가시나요?");
  });

  it("asks for budget scope with a formatted amount", () => {
    expect(buildQuestion(["budgetScope"], { budget: { amountKrw: 1850000 } })).toBe(
      "예산 1,850,000원은 어디까지 포함인가요? 항공+숙소 합계 / 여행 전체 / 1인 기준 중에 골라주세요.",
    );
  });

  it("throws when nothing is missing", () => {
    expect(() => buildQuestion([], {})).toThrow();
  });
});
