function sortValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortValue);
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => [key, sortValue(item)]));
  }
  return value;
}

export function buildCacheKey(kind: "flights" | "hotels" | "hotel-prices", params: object): string {
  return `${kind}:${JSON.stringify(sortValue(params))}`;
}
