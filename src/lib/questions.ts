import type { TripQuery } from "../types/trip";
import type { MissingField } from "./trip-query";
import { formatDateRangeShort, formatKrw } from "./format";

export function buildQuestion(missing: MissingField[], q: TripQuery): string {
  switch (missing[0]) {
    case "destination": {
      const country = q.destinationCountry;
      if (!country) return "어디로 가시나요?";
      return country.cities.length
        ? `${country.name} 어느 도시로 가시나요? ${country.cities.join(", ")} 중에 골라주세요.`
        : `${country.name} 어느 도시로 가시나요?`;
    }
    case "dates":
      if (q.departDate && !q.returnDate) return "며칠 묵으실 예정인가요?";
      if (!q.departDate && q.dateHint) return `${formatDateRangeShort(q.dateHint.from, q.dateHint.to)} 중 며칠에 출발하시나요?`;
      return "언제 출발해서 언제 돌아오시나요?";
    case "origin": return "어느 공항에서 출발하시나요? (예: 인천, 김포, 김해)";
    case "adults": return "몇 분이서 가시나요?";
    case "budgetScope": return `예산 ${formatKrw(q.budget!.amountKrw)}은 어디까지 포함인가요? 항공+숙소 합계 / 여행 전체 / 1인 기준 중에 골라주세요.`;
    default: throw new Error("누락된 여행 조건이 없습니다.");
  }
}
