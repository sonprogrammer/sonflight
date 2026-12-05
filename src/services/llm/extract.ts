import { tripQueryPatchSchema, type TripQuery, type TripQueryPatch } from "../../types/trip";
import type { ChatCompleter } from "./client";

export interface ExtractInput {
  currentQuery: TripQuery;
  history: { role: "user" | "assistant"; content: string }[];
  message: string;
  today: string;
}

export class ExtractError extends Error {}

export async function extractTripPatch(llm: ChatCompleter, input: ExtractInput): Promise<TripQueryPatch> {
  const system = `여행 조건 변경분을 JSON 객체로만 추출하세요. JSON 외 다른 텍스트는 출력하지 마세요.
오늘 날짜: ${input.today}. 날짜는 YYYY-MM-DD로 작성하고, 연도가 없으면 오늘 이후 가장 가까운 날짜를 선택하세요.
현재 조건: ${JSON.stringify(input.currentQuery)}
현재 조건에서 바뀐 필드만 반환하세요. 지울 필드는 null, 바뀌지 않은 필드는 생략하세요.
TripQueryPatch JSON 필드와 형식:
- destination, origin: {"name": "장소명", "airportCodes": ["IATA 공항 코드"]} 또는 null. airportCodes는 IATA 공항 코드 배열입니다. 도쿄 → ["NRT","HND"], 오사카 → ["KIX"], 인천 → ["ICN"].
- departDate, returnDate: YYYY-MM-DD 문자열 또는 null.
- nights: 1 이상의 정수 또는 null. 날짜 차이나 박수를 계산하지 말고 명시된 박수만 추출하세요.
- adults: 1~9 정수 또는 null. 동행자 표현(예: "엄마랑 둘이")은 인원수 adults=2로만 변환하세요.
- budget: {"amountKrw": 양수, "scope": "flight_hotel_total" | "trip_total" | "per_person" (선택)} 또는 null. 금액을 계산하지 말고 사용자가 말한 값만 추출하세요.
- hotelArea: 문자열 또는 null.
- directOnly: boolean 또는 null.
"12월 말"처럼 정확한 날짜를 알 수 없으면 날짜 필드를 만들어내지 말고 비워두세요.
budget.scope는 사용자가 명시하거나 되묻기 질문에 답했을 때만 채우세요. "항공+숙소 합계"는 flight_hotel_total, "여행 전체"는 trip_total, "1인 기준"은 per_person입니다. scope만 변경하면 현재 budget.amountKrw를 그대로 포함하세요.
"더 싼 데"는 현재 budget이 있어도 amountKrw를 낮추지 말고 변경 없음 {}을 반환하세요. 가격순 정렬은 UI가 처리합니다.`;
  let user = JSON.stringify({ history: input.history.slice(-6), message: input.message });

  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await llm.completeJson(system, user);
    try {
      return tripQueryPatchSchema.parse(JSON.parse(response));
    } catch (error) {
      if (attempt === 1) throw new ExtractError(`LLM 응답을 TripQueryPatch로 검증할 수 없습니다: ${String(error)}`);
      user += `\n이전 응답 오류: ${String(error)}. 올바른 TripQueryPatch JSON 객체만 다시 반환하세요.`;
    }
  }
  throw new ExtractError("LLM 응답을 검증할 수 없습니다.");
}
