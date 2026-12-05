import type { FlightOffer, HotelOffer, HotelPriceSource } from "@/types/offers";

export interface FlightSearchParams {
  originCodes: string[];
  destinationCodes: string[];
  departDate: string;
  returnDate: string;
  adults: number;
  directOnly?: boolean;
}

export interface HotelSearchParams {
  query: string;
  checkIn: string;
  checkOut: string;
  adults: number;
}

export interface FlightProvider {
  searchFlights(p: FlightSearchParams): Promise<FlightOffer[]>;
}

export interface HotelProvider {
  searchHotels(p: HotelSearchParams): Promise<HotelOffer[]>;
  getHotelPrices(propertyToken: string, p: HotelSearchParams): Promise<HotelPriceSource[]>;
}

export class ProviderError extends Error {}
