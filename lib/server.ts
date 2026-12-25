import "server-only";
import type { Metadata } from "next";
import { cookies, draftMode } from "next/headers";
import { cache } from "react";
import { apiUrl } from "./api";
import { defaultContent } from "./content/defaults";
import type { Slot } from "./builder";
import type { ContentKey, ContentOf, PageKey } from "./content/types";
import type { CategoryNode, HomeReview, Product, RelatedProducts, Settings } from "./shop";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://camx.lk").replace(/\/+$/, "");

// Public data only: these responses are cached and shared between visitors.
async function read<T>(path: string, fallback: T, revalidate = 60, tags: string[] = []): Promise<T> {
  try {
    const response = await fetch(apiUrl(path), { next: { revalidate, tags }, headers: process.env.STOREFRONT_KEY ? { "x-storefront-key": process.env.STOREFRONT_KEY } : undefined, signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error(`${response.status}`);
    return (await response.json()) as T;
  } catch (error) {
    console.error(`Storefront data unavailable: ${path}`, error instanceof Error ? error.message : error);
    return fallback;
  }
}

const NO_SETTINGS: Settings = { announcement: "", promoTitle: "", promoText: "", promoLink: "", contactPhone: "", contactEmail: "", contactAddress: "", facebook: "", instagram: "", youtube: "", linkedin: "", shipping: null, marketing: { ga4: "", googleAds: "", googleAdsPurchase: "", metaPixel: "", googleVerification: "", metaVerification: "" } };

export type HomeProducts = { featured: Product[]; newArrivals: Product[]; onSale: Product[]; bestSellers: Product[]; trending: Product[] };
export type ProductPage = { products: Product[]; page: number; total: number; totalPages: number };
export type Facets = { brands: { name: string; count: number }[]; minPrice: number; maxPrice: number };

// Filled up with the defaults, so a page still renders while the API is one version behind.
export const getSettings = cache(async () => ({ ...NO_SETTINGS, ...(await read<Partial<Settings>>("/api/settings", {}, 60, ["content"])) }));
export const getBuilderSlots = cache(async () => (await read<{ slots: Slot[] }>("/api/builder", { slots: [] }, 60, ["content"])).slots);
export const getCategories = cache(() => read<CategoryNode[]>("/api/categories/tree", []));
// Published content for everyone; the latest draft for an editor who opened a preview (see app/preview).
export const getContent = cache(async <K extends ContentKey>(key: K): Promise<ContentOf<K>> => {
  const path = `/api/content/${key}`;
  let data: ContentOf<K> | null = null;
  if ((await draftMode()).isEnabled) {
    const token = (await cookies()).get("camx_preview")?.value || "";
    data = await fetch(apiUrl(path), { cache: "no-store", headers: { "x-preview-token": token }, signal: AbortSignal.timeout(10000) }).then((response) => (response.ok ? response.json() : null)).then((body) => body?.data ?? null).catch(() => null);
  } else data = (await read<{ data: ContentOf<K> | null }>(path, { data: null }, 60, ["content"])).data;
  return data || defaultContent(key, await getSettings());
});
export const getProductsById = async (ids: string[]): Promise<Product[]> => {
  if (!ids.length) return [];
  const found = await read<Product[]>(`/api/products?ids=${ids.map(encodeURIComponent).join(",")}&limit=100`, []);
  return ids.flatMap((id) => found.find((product) => product.productId === id) || []);
};
export const getRelated = (id: string) => read<RelatedProducts>(`/api/products/${encodeURIComponent(id)}/related`, { accessories: [], boughtTogether: [], bundle: [] });
export const getHome = () => read<HomeProducts>("/api/products/home", { featured: [], newArrivals: [], onSale: [], bestSellers: [], trending: [] });
export const getHomeReviews = () => read<HomeReview[]>("/api/reviews/featured", [], 300);
export const getFacets = () => read<Facets>("/api/products/facets", { brands: [], minPrice: 0, maxPrice: 0 });
export const getProductPage = (query: URLSearchParams) => read<ProductPage | null>(`/api/products?${query}`, null);

// null = the API could not answer, which must not look like a shop without products.
export async function getAllProducts(): Promise<Product[] | null> {
  const products: Product[] = [];
  for (let page = 1; ; page += 1) {
    const result = await getProductPage(new URLSearchParams({ paginated: "true", limit: "100", page: String(page) }));
    if (!result) return null;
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

export async function pageMetadata(key: PageKey): Promise<Metadata> {
  const { title, seoTitle, seoDescription } = await getContent(key);
  return { title: seoTitle || title, description: seoDescription || undefined, alternates: { canonical: `/${key}` } };
}
