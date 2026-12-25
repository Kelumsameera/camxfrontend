export type RawParams = Record<string, string | string[] | undefined>;

const KEYS = ["q", "category", "brand", "minPrice", "maxPrice", "minRating", "inStock", "onSale", "sort", "page"] as const;
export const SORTS = [["newest", "Newest"], ["priceLow", "Price: low to high"], ["priceHigh", "Price: high to low"], ["name", "Name"]] as const;
export const FILTER_KEYS = ["category", "brand", "minPrice", "maxPrice", "minRating", "inStock", "onSale"];

// Keeps only the parameters the catalogue understands, so any shared link stays valid.
export function catalogueParams(raw: RawParams): URLSearchParams {
  const params = new URLSearchParams();
  for (const key of KEYS) {
    const value = raw[key];
    const text = (Array.isArray(value) ? value[0] : value)?.trim().slice(0, 100);
    if (text) params.set(key, text);
  }
  return params;
}

// Changing a filter always returns to page 1.
export function withParam(current: URLSearchParams, changes: Record<string, string | null>): string {
  const params = new URLSearchParams(current);
  if (!("page" in changes)) params.delete("page");
  for (const [key, value] of Object.entries(changes)) if (value) params.set(key, value); else params.delete(key);
  const query = params.toString();
  return query ? `/products?${query}` : "/products";
}
