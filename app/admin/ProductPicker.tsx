"use client";

import axios from "axios";
import { useState, type KeyboardEvent } from "react";
import toast from "react-hot-toast";
import { apiUrl } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { sameCode, searchCode } from "@/lib/scanner";
import type { Product } from "@/lib/shop";
import { useApi } from "@/lib/useApi";

export type Picked = { productId: string; variantSku: string; name: string; product: Product };
const optionsOf = (product: Product): Picked[] => (product.variants?.length ? product.variants.map((variant) => ({ productId: product.productId, variantSku: variant.sku, name: `${product.name}, ${variant.name}`, product })) : [{ productId: product.productId, variantSku: "", name: product.name, product }]);

// Search for one sellable thing: a product, or one option of a product.
export default function ProductPicker({ label = "Search products to add", onPick }: { label?: string; onPick: (item: Picked) => void }) {
  const [q, setQ] = useState("");
  const term = q.trim();
  const { data } = useApi<{ products: Product[] }>(term.length > 1 ? `/api/products?paginated=true&limit=8&q=${encodeURIComponent(searchCode(term))}` : "");
  const found = data?.products.flatMap(optionsOf) || [];
  const isCode = ({ product, variantSku }: Picked, code: string) => (variantSku ? [variantSku] : [product.sku, product.barcode, product.productId]).some((value) => value && sameCode(value, code));
  const pick = (item: Picked) => { onPick(item); setQ(""); };
  // A scanner's Enter arrives before the search does, so an exact code is looked up at once.
  async function scan(event: KeyboardEvent) {
    if (event.key !== "Enter") return;
    event.preventDefault(); // It must not submit the form around this field.
    if (term.length < 2) return;
    try {
      const answer = await axios.get<{ products: Product[] }>(apiUrl(`/api/products?paginated=true&limit=8&q=${encodeURIComponent(searchCode(term))}`));
      const match = answer.data.products.flatMap(optionsOf).find((item) => isCode(item, term));
      if (match) pick(match);
    } catch (problem) { toast.error(errorMessage(problem, "Unable to search.")); }
  }
  return (
    <div><input type="search" aria-label={label} placeholder={label} value={q} onChange={(event) => setQ(event.target.value)} onKeyDown={scan} className="field" />
      {term.length > 1 && data && <ul className="mt-1">{found.map((item) => <li key={`${item.productId}|${item.variantSku}`}><button type="button" onClick={() => pick(item)} className="link min-h-10 text-left text-sm">Add {item.name}</button></li>)}{!data.products.length && <li className="py-2 text-sm text-subtle">Nothing found.</li>}</ul>}</div>
  );
}
