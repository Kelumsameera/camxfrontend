"use client";

import { useState } from "react";
import type { Product } from "@/lib/shop";
import { useApi } from "@/lib/useApi";

export type Picked = { productId: string; variantSku: string; name: string; product: Product };
const optionsOf = (product: Product): Picked[] => (product.variants?.length ? product.variants.map((variant) => ({ productId: product.productId, variantSku: variant.sku, name: `${product.name}, ${variant.name}`, product })) : [{ productId: product.productId, variantSku: "", name: product.name, product }]);

// Search for one sellable thing: a product, or one option of a product.
export default function ProductPicker({ label = "Search products to add", onPick }: { label?: string; onPick: (item: Picked) => void }) {
  const [q, setQ] = useState("");
  const term = q.trim();
  const { data } = useApi<{ products: Product[] }>(term.length > 1 ? `/api/products?paginated=true&limit=8&q=${encodeURIComponent(term)}` : "");
  return (
    <div><input type="search" aria-label={label} placeholder={label} value={q} onChange={(event) => setQ(event.target.value)} className="field" />
      {term.length > 1 && data && <ul className="mt-1">{data.products.flatMap(optionsOf).map((item) => <li key={`${item.productId}|${item.variantSku}`}><button type="button" onClick={() => { onPick(item); setQ(""); }} className="link min-h-10 text-left text-sm">Add {item.name}</button></li>)}{!data.products.length && <li className="py-2 text-sm text-subtle">Nothing found.</li>}</ul>}</div>
  );
}
