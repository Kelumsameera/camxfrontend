import "server-only";
import { cache } from "react";
import { apiUrl } from "./api";
import type { CategoryNode, HomeReview, Product, Settings } from "./shop";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://camx.lk").replace(/\/+$/, "");

// Public data only: these responses are cached and shared between visitors.
async function read<T>(path: string, fallback: T, revalidate = 60): Promise<T> {
  try {
    const response = await fetch(apiUrl(path), { next: { revalidate }, headers: process.env.STOREFRONT_KEY ? { "x-storefront-key": process.env.STOREFRONT_KEY } : undefined, signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error(`${response.status}`);
    return (await response.json()) as T;
  } catch (error) {
    console.error(`Storefront data unavailable: ${path}`, error instanceof Error ? error.message : error);
    return fallback;
  }
}

const NO_SETTINGS: Settings = { announcement: "", promoTitle: "", promoText: "", promoLink: "", contactPhone: "", contactEmail: "", contactAddress: "", facebook: "", instagram: "", youtube: "", linkedin: "", shipping: null };

export type HomeProducts = { featured: Product[]; newArrivals: Product[]; onSale: Product[]; bestSellers: Product[]; trending: Product[] };
export type ProductPage = { products: Product[]; page: number; total: number; totalPages: number };
export type Facets = { brands: { name: string; count: number }[]; minPrice: number; maxPrice: number };

export const getSettings = cache(() => read<Settings>("/api/settings", NO_SETTINGS));
export const getCategories = cache(() => read<CategoryNode[]>("/api/categories/tree", []));
export const getHome = () => read<HomeProducts>("/api/products/home", { featured: [], newArrivals: [], onSale: [], bestSellers: [], trending: [] });
export const getHomeReviews = () => read<HomeReview[]>("/api/reviews/featured", [], 300);
export const getFacets = () => read<Facets>("/api/products/facets", { brands: [], minPrice: 0, maxPrice: 0 });
export const getProductPage = (query: URLSearchParams) => read<ProductPage | null>(`/api/products?${query}`, null);

export async function getAllProducts(): Promise<Product[]> {
  const products: Product[] = [];
  for (let page = 1; ; page += 1) {
    const result = await getProductPage(new URLSearchParams({ paginated: "true", limit: "100", page: String(page) }));
    if (!result) return products;
    products.push(...result.products);
    if (page >= result.totalPages) return products;
  }
}

// null = no such product. Any other failure throws so an outage is never shown (or indexed) as a missing page.
export const getProduct = cache(async (id: string): Promise<Product | null> => {
  const response = await fetch(apiUrl(`/api/products/${encodeURIComponent(id)}`), { next: { revalidate: 30 }, headers: process.env.STOREFRONT_KEY ? { "x-storefront-key": process.env.STOREFRONT_KEY } : undefined, signal: AbortSignal.timeout(10000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Product request failed: ${response.status}`);
  return response.json();
});
