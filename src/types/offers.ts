export interface FlightSegmentSummary {
  departAirport: string;
  departTime: string;
  arriveAirport: string;
  arriveTime: string;
  durationMinutes: number;
  stops: number;
}

export interface FlightOffer {
  id: string;
  airlines: string[];
  outbound: FlightSegmentSummary;
  totalPriceKrw: number;
  bookingUrl: string;
}

export interface HotelOffer {
  id: string;
  name: string;
  propertyToken?: string;
  rating?: number;
  reviewCount?: number;
  hotelClass?: number;
  pricePerNightKrw: number;
  totalPriceKrw: number;
  thumbnailUrl?: string;
  url?: string;
}

export interface HotelPriceSource {
  source: string;
  totalPriceKrw?: number;
  pricePerNightKrw?: number;
  url: string;
}

export type ComboLabel = "최저가" | "평점 우선" | "직항 우선";

export interface Combo {
  label: ComboLabel;
  flight: FlightOffer;
  hotel: HotelOffer;
  totalKrw: number;
  perPersonKrw: number;
  withinBudget: boolean | null;
}
