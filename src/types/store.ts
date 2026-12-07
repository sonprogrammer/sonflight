import type { Combo, FlightOffer, HotelOffer } from "./offers";
import type { TripQuery } from "./trip";

export interface Conversation {
  id?: string;
  userId: string;
  query: TripQuery;
  messages: { role: "user" | "assistant"; content: string }[];
  lastSearchId?: string;
  updatedAt?: string;
}

export interface ConversationSummary {
  id: string;
  query: TripQuery;
  lastMessage: string;
  hasResults: boolean;
  updatedAt: string;
}

export interface SearchResults {
  flights: FlightOffer[];
  hotels: HotelOffer[];
  combos: Combo[];
  searchedAt: string;
}

export interface NewSearch {
  userId: string;
  query: TripQuery;
  results: SearchResults;
}

export interface SavedSearch extends NewSearch {
  id: string;
  createdAt: string;
}
