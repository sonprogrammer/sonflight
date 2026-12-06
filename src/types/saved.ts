import type { Combo, FlightOffer, HotelOffer } from "./offers";
import type { TripQuery } from "./trip";

export type SavedKind = "combo" | "flight" | "hotel";

export type SavedPayload =
  | { kind: "combo"; payload: Combo }
  | { kind: "flight"; payload: FlightOffer }
  | { kind: "hotel"; payload: HotelOffer };

export type SavedItem = SavedPayload & {
  id: string;
  itemKey: string;
  searchId: string;
  priceKrw: number;
  searchedAt: string;
  memo: string;
};

export interface SavedTrip {
  id: string;
  query: TripQuery;
  departDate: string;
  shareId: string;
  items: SavedItem[];
}

export interface SavedStatus {
  kind: SavedKind;
  itemKey: string;
  id: string;
}
