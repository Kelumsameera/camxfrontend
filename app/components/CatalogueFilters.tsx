"use client";

import { useRouter } from "next/navigation";
import { useRef, useTransition, type FormEvent } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { FILTER_KEYS, SORTS, withParam } from "@/lib/catalogue";
import type { CategoryNode } from "@/lib/shop";

type Facets = { brands: { name: string; count: number }[]; minPrice: number; maxPrice: number };
type Props = { query: string; categories: CategoryNode[]; facets: Facets; total: number };

function Filters({ params, categories, facets, go }: { params: URLSearchParams; categories: CategoryNode[]; facets: Facets; go: (changes: Record<string, string | null>) => void }) {
  const brands = (params.get("brand") || "").split(",").filter(Boolean);
  const category = params.get("category");
  const setPrice = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    go({ minPrice: String(data.get("minPrice") || ""), maxPrice: String(data.get("maxPrice") || "") });
  };
  const options = categories.filter((node) => node.isActive !== false).flatMap((node) => [{ node, depth: 0 }, ...node.children.filter((child) => child.isActive !== false).map((child) => ({ node: child, depth: 1 }))]);
  const check = "flex min-h-10 items-center gap-3 text-sm";

  return (
    <div className="space-y-7">
      <fieldset>
        <legend className="mb-2 font-semibold">Category</legend>
        <button type="button" aria-pressed={!category} onClick={() => go({ category: null })} className={`block min-h-10 text-sm ${category ? "text-subtle hover:text-foreground" : "font-semibold"}`}>All products</button>
        {options.map(({ node, depth }) => <button key={node._id} type="button" aria-pressed={category === node.slug} onClick={() => go({ category: node.slug })} className={`block min-h-10 text-left text-sm ${depth ? "pl-4" : ""} ${category === node.slug ? "font-semibold" : "text-subtle hover:text-foreground"}`}>{node.name}</button>)}
      </fieldset>
      {facets.brands.length > 0 && (
        <fieldset>
          <legend className="mb-2 font-semibold">Brand</legend>
          {facets.brands.map((brand) => <label key={brand.name} className={check}><input type="checkbox" className="size-4 accent-secondary" checked={brands.includes(brand.name)} onChange={(event) => go({ brand: (event.target.checked ? [...brands, brand.name] : brands.filter((name) => name !== brand.name)).join(",") })} />{brand.name}<span className="text-subtle">({brand.count})</span></label>)}
        </fieldset>
      )}
      <form onSubmit={setPrice} key={`${params.get("minPrice")}-${params.get("maxPrice")}`}>
        <fieldset>
          <legend className="mb-2 font-semibold">Price (LKR)</legend>
          <div className="flex items-center gap-2">
            <input name="minPrice" type="number" min="0" inputMode="numeric" aria-label="Minimum price" placeholder={String(facets.minPrice)} defaultValue={params.get("minPrice") || ""} className="field min-w-0" />
            <span aria-hidden>–</span>
            <input name="maxPrice" type="number" min="0" inputMode="numeric" aria-label="Maximum price" placeholder={String(facets.maxPrice)} defaultValue={params.get("maxPrice") || ""} className="field min-w-0" />
          </div>
          <button className="btn btn-outline mt-3 w-full">Apply price</button>
        </fieldset>
      </form>
      <fieldset>
        <legend className="mb-2 font-semibold">Availability and offers</legend>
        <label className={check}><input type="checkbox" className="size-4 accent-secondary" checked={params.get("inStock") === "true"} onChange={(event) => go({ inStock: event.target.checked ? "true" : null })} />In stock</label>
        <label className={check}><input type="checkbox" className="size-4 accent-secondary" checked={params.get("onSale") === "true"} onChange={(event) => go({ onSale: event.target.checked ? "true" : null })} />On offer</label>
      </fieldset>
      <fieldset>
        <legend className="mb-2 font-semibold">Customer rating</legend>
        {[["", "Any"], ["4", "4 stars and up"], ["3", "3 stars and up"]].map(([value, label]) => <label key={label} className={check}><input type="radio" className="size-4 accent-secondary" checked={(params.get("minRating") || "") === value} onChange={() => go({ minRating: value })} />{label}</label>)}
      </fieldset>
    </div>
  );
}

export default function CatalogueFilters({ query, categories, facets, total, children }: Props & { children: React.ReactNode }) {
  const router = useRouter();
  const drawer = useRef<HTMLDialogElement>(null);
  const [pending, startTransition] = useTransition();
  const params = new URLSearchParams(query);
  const go = (changes: Record<string, string | null>) => startTransition(() => router.push(withParam(params, changes), { scroll: false }));
  const active = FILTER_KEYS.filter((key) => params.get(key));
  const clear = () => go(Object.fromEntries(FILTER_KEYS.map((key) => [key, null])));
  const filters = <Filters params={params} categories={categories} facets={facets} go={go} />;

  return (
    <div className="grid gap-10 lg:grid-cols-[15rem_1fr]">
      <aside aria-label="Filters" className="hidden lg:block">{filters}</aside>
      <div>
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <p role="status" className="mr-auto text-sm text-subtle">{pending ? "Updating…" : `${total} ${total === 1 ? "product" : "products"}`}</p>
          {active.length > 0 && <button type="button" onClick={clear} className="link min-h-11 text-sm">Clear filters</button>}
          <button type="button" onClick={() => drawer.current?.showModal()} className="btn btn-outline px-5 lg:hidden"><SlidersHorizontal size={16} />Filters{active.length > 0 && ` (${active.length})`}</button>
          <label className="flex items-center gap-2 text-sm"><span className="sr-only sm:not-sr-only">Sort by</span>
            <select aria-label="Sort by" value={params.get("sort") || "newest"} onChange={(event) => go({ sort: event.target.value })} className="field w-auto">{SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
          </label>
        </div>
        <div aria-busy={pending} className={pending ? "opacity-50 transition-opacity" : "transition-opacity"}>{children}</div>
      </div>
      <dialog ref={drawer} aria-label="Filters" onClick={(event) => { if (event.target === event.currentTarget) drawer.current?.close(); }} className="mx-0 mb-0 mt-auto max-h-[88dvh] w-full max-w-none rounded-t-3xl bg-card text-foreground backdrop:bg-black/50 lg:hidden">
        <div className="flex max-h-[88dvh] flex-col">
          <div className="flex items-center justify-between border-b border-border py-2 pl-5 pr-2"><h2 className="text-lg font-semibold">Filters</h2><button type="button" aria-label="Close filters" onClick={() => drawer.current?.close()} className="icon-btn"><X size={20} /></button></div>
          <div className="overflow-y-auto p-5">{filters}</div>
          <div className="border-t border-border p-4"><button type="button" onClick={() => drawer.current?.close()} className="btn btn-primary w-full">Show {total} {total === 1 ? "product" : "products"}</button></div>
        </div>
      </dialog>
    </div>
  );
}
