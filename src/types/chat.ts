import type { TripQuery } from "./trip";
import type { SearchResults } from "./store";

export type ChatResponse =
  | { type: "question"; conversationId: string; text: string; query: TripQuery }
  | { type: "error"; conversationId?: string; text: string }
  | { type: "results"; conversationId: string; query: TripQuery; shareId: string; results: SearchResults };
