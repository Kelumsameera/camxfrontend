import type { Metadata } from "next";
import Link from "next/link";
import CatalogueFilters from "@/app/components/CatalogueFilters";
import EmptyState from "@/app/components/EmptyState";
import ProductCard from "@/app/components/ProductCard";
import ProductSection from "@/app/components/ProductSection";
import { catalogueParams, withParam, type RawParams } from "@/lib/catalogue";
import { getCategories, getFacets, getHome, getProductPage } from "@/lib/server";
import type { CategoryNode } from "@/lib/shop";

type Props = { searchParams: Promise<RawParams> };

const flatten = (nodes: CategoryNode[]): CategoryNode[] => nodes.flatMap((node) => [node, ...flatten(node.children)]);
const findCategory = async (slug: string | null) => (slug ? flatten(await getCategories()).find((node) => node.slug === slug) : undefined);

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const params = catalogueParams(await searchParams);
  const category = await findCategory(params.get("category"));
  const page = Number(params.get("page")) || 1;
  // Category pages are worth indexing; search results and filter combinations are near-duplicates.
  const filtered = [...params.keys()].some((key) => !["category", "page"].includes(key));
  const canonical = new URLSearchParams({ ...(category ? { category: category.slug } : {}), ...(page > 1 ? { page: String(page) } : {}) }).toString();
  return {
    title: category?.name || "All products",
    description: category?.description || `Shop ${category?.name || "CCTV cameras and security products"} online at CAMX.lk with delivery across Sri Lanka.`,
    alternates: { canonical: canonical ? `/products?${canonical}` : "/products" },
    robots: filtered ? { index: false, follow: true } : undefined,
  };
}

export default async function ProductsPage({ searchParams }: Props) {
  const params = catalogueParams(await searchParams);
  const request = new URLSearchParams(params);
  request.set("paginated", "true");
  request.set("limit", "24");
  const [result, categories, facets, category] = await Promise.all([getProductPage(request), getCategories(), getFacets(), findCategory(params.get("category"))]);
  const query = params.get("q");
  const suggestions = result && !result.total ? await getHome() : null;

  return (
    <main className="page">
      <div className="shell">
        <nav aria-label="Breadcrumb" className="mb-4 text-sm text-subtle"><Link href="/" className="hover:underline">Home</Link> / {category ? <><Link href="/products" className="hover:underline">Products</Link> / <span aria-current="page">{category.name}</span></> : <span aria-current="page">Products</span>}</nav>
        <h1 className="title">{query ? `Results for “${query}”` : category?.name || "All products"}</h1>
        {category?.description && !query && <p className="mt-3 max-w-2xl text-subtle">{category.description}</p>}
        <div className="mt-8">
          {!result ? <EmptyState title="Products are unavailable right now" text="We could not reach the catalogue. Please try again in a moment." href="/products" action="Try again" /> : (
            <CatalogueFilters query={params.toString()} categories={categories} facets={facets} total={result.total}>
              {result.products.length ? (
                <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:gap-x-6">{result.products.map((product, index) => <li key={product._id}><ProductCard product={product} priority={index < 2} /></li>)}</ul>
              ) : <EmptyState title="Nothing matches yet" text={query ? "Check the spelling, try a brand name, or use fewer words." : "Try removing a filter or widening the price range."} href="/products" action="See all products" />}
              {result.totalPages > 1 && (
                <nav aria-label="Pages" className="mt-14 flex items-center justify-center gap-4">
                  {result.page > 1 && <Link href={withParam(params, { page: String(result.page - 1) })} className="btn btn-outline">Previous</Link>}
                  <span className="text-sm">Page {result.page} of {result.totalPages}</span>
                  {result.page < result.totalPages && <Link href={withParam(params, { page: String(result.page + 1) })} className="btn btn-outline">Next</Link>}
                </nav>
              )}
            </CatalogueFilters>
          )}
        </div>
      </div>
      {suggestions && <ProductSection title="You may like these" products={(suggestions.featured.length ? suggestions.featured : suggestions.newArrivals).slice(0, 4)} />}
    </main>
  );
}
