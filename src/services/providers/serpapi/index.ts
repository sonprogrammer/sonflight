import type { FlightOffer, HotelOffer, HotelPriceSource } from "@/types/offers";
import { ProviderError } from "../types";
import type { FlightProvider, FlightSearchParams, HotelProvider, HotelSearchParams } from "../types";

type Price = { extracted_display_price?: number };
type FlightLeg = {
  departure_airport: { id: string; time: string };
  arrival_airport: { id: string; time: string };
  airline: string;
};
type FlightResult = { flights: FlightLeg[]; total_duration: number; price: number };
type FlightsResponse = {
  search_metadata?: { google_flights_url?: string };
  best_flights?: FlightResult[];
  other_flights?: FlightResult[];
  error?: string;
};
type HotelResult = {
  name: string;
  property_token?: string;
  link?: string;
  rate_per_night?: Price;
  total_rate?: Price;
  overall_rating?: number;
  reviews?: number;
  extracted_hotel_class?: number;
  images?: { thumbnail?: string }[];
};
type HotelsResponse = {
  search_metadata?: { google_hotels_url?: string };
  properties?: HotelResult[];
  error?: string;
};
type PriceResult = { source: string; link?: string; rate_per_night?: Price; total_rate?: Price };
type PropertyResponse = { featured_prices?: PriceResult[]; prices?: PriceResult[]; error?: string };

export function createSerpApiProviders(opts: {
  apiKey: string;
  fetchFn?: typeof fetch;
}): { flights: FlightProvider; hotels: HotelProvider } {
  const fetchFn = opts.fetchFn ?? fetch;

  async function search<T extends { error?: string }>(params: Record<string, string>): Promise<T> {
    const url = new URL("https://serpapi.com/search.json");
    Object.entries({ api_key: opts.apiKey, currency: "KRW", hl: "ko", gl: "kr", ...params })
      .forEach(([key, value]) => url.searchParams.set(key, value));
    try {
      const response = await fetchFn(url.toString());
      if (!response.ok) throw new ProviderError(`SerpApi HTTP ${response.status}`);
      const data = (await response.json()) as T;
      if (data.error) throw new ProviderError(`SerpApi: ${data.error}`);
      return data;
    } catch (error) {
      if (error instanceof ProviderError) throw error;
      throw new ProviderError("SerpApi request failed", { cause: error });
    }
  }

  function hotelParams(p: HotelSearchParams): Record<string, string> {
    return { engine: "google_hotels", q: p.query, check_in_date: p.checkIn, check_out_date: p.checkOut, adults: String(p.adults) };
  }

  return {
    flights: {
      async searchFlights(p: FlightSearchParams): Promise<FlightOffer[]> {
        async function requestFlights(departureId: string, arrivalId: string): Promise<FlightsResponse | null> {
          try {
            return await search<FlightsResponse>({
              engine: "google_flights",
              departure_id: departureId,
              arrival_id: arrivalId,
              outbound_date: p.departDate,
              return_date: p.returnDate,
              type: "1",
              adults: String(p.adults),
              ...(p.directOnly ? { stops: "1" } : {}),
            });
          } catch (error) {
            if (error instanceof ProviderError && error.message === "SerpApi: Google Flights hasn't returned any results for this query.") return null;
            throw error;
          }
        }

        let data = await requestFlights(p.originCodes.join(","), p.destinationCodes.join(","));
        if (!data && (p.originCodes.length > 1 || p.destinationCodes.length > 1)) {
          data = await requestFlights(p.originCodes[0], p.destinationCodes[0]);
        }
        if (!data) return [];
        return [...(data.best_flights ?? []), ...(data.other_flights ?? [])]
          .filter((result) => result.flights.length > 0 && Number.isFinite(result.price))
          .map((result) => {
            const first = result.flights[0];
            const last = result.flights[result.flights.length - 1];
            const airlines = [...new Set(result.flights.map((leg) => leg.airline))];
            return {
              id: JSON.stringify([airlines, first.departure_airport.time, last.arrival_airport.time, result.price]),
              airlines,
              outbound: {
                departAirport: first.departure_airport.id,
                departTime: first.departure_airport.time,
                arriveAirport: last.arrival_airport.id,
                arriveTime: last.arrival_airport.time,
                durationMinutes: result.total_duration,
                stops: result.flights.length - 1,
              },
              totalPriceKrw: result.price,
              bookingUrl: data.search_metadata?.google_flights_url ?? "",
            };
          })
          .sort((a, b) => a.totalPriceKrw - b.totalPriceKrw)
          .slice(0, 20);
      },
    },
    hotels: {
      async searchHotels(p: HotelSearchParams): Promise<HotelOffer[]> {
        const data = await search<HotelsResponse>(hotelParams(p));
        return (data.properties ?? [])
          .filter((property) => Number.isFinite(property.rate_per_night?.extracted_display_price) && Number.isFinite(property.total_rate?.extracted_display_price))
          .map((property) => ({
            id: property.property_token ?? property.name,
            name: property.name,
            propertyToken: property.property_token,
            rating: property.overall_rating,
            reviewCount: property.reviews,
            hotelClass: property.extracted_hotel_class,
            pricePerNightKrw: property.rate_per_night!.extracted_display_price!,
            totalPriceKrw: property.total_rate!.extracted_display_price!,
            thumbnailUrl: property.images?.[0]?.thumbnail,
            url: property.link ?? data.search_metadata?.google_hotels_url,
          }))
          .sort((a, b) => a.totalPriceKrw - b.totalPriceKrw)
          .slice(0, 20);
      },
      async getHotelPrices(propertyToken: string, p: HotelSearchParams): Promise<HotelPriceSource[]> {
        const data = await search<PropertyResponse>({ ...hotelParams(p), property_token: propertyToken });
        return [...(data.featured_prices ?? []), ...(data.prices ?? [])]
          .filter((price) => Boolean(price.link))
          .map((price) => ({
            source: price.source,
            totalPriceKrw: price.total_rate?.extracted_display_price,
            pricePerNightKrw: price.rate_per_night?.extracted_display_price,
            url: price.link!,
          }));
      },
    },
  };
}
