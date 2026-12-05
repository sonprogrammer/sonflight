import type { TripQuery } from "../types/trip";
import type { MissingField } from "./trip-query";
import { formatKrw } from "./format";

export function buildQuestion(missing: MissingField[], q: TripQuery): string {
  switch (missing[0]) {
    case "destination": return "어디로 가시나요?";
    case "dates": return q.departDate && !q.returnDate
      ? "며칠 묵으실 예정인가요?"
      : "언제 출발해서 언제 돌아오시나요?";
    case "origin": return "어느 공항에서 출발하시나요? (예: 인천, 김포, 김해)";
    case "adults": return "몇 분이서 가시나요?";
    case "budgetScope": return `예산 ${formatKrw(q.budget!.amountKrw)}은 어디까지 포함인가요? 항공+숙소 합계 / 여행 전체 / 1인 기준 중에 골라주세요.`;
    default: throw new Error("누락된 여행 조건이 없습니다.");
  }
}
