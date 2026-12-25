"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useHydrated } from "@/lib/bag";
import { setCompared, useCompared } from "@/lib/compare";
import { conditionOf, formatPrice, isRemoteUnknown, preorderable, productHref, safeImage, warrantyOf, type Product } from "@/lib/shop";
import { useApi } from "@/lib/useApi";

export default function CompareTable() {
  const ids = useCompared();
  const ready = useHydrated();
  const [onlyDifferent, setOnlyDifferent] = useState(false);
  const { data, error, reload } = useApi<Product[]>(ids.length ? `/api/products?ids=${ids.map(encodeURIComponent).join(",")}&limit=10` : "");
  if (!ready || (ids.length > 0 && !data && !error)) return <div role="status" aria-label="Loading comparison" className="h-96 animate-pulse rounded-3xl bg-muted" />;
  if (error) return <p role="alert">{error} <button type="button" onClick={reload} className="link">Try again</button></p>;
  const products = ids.flatMap((id) => data?.find((product) => product.productId === id) || []);
  if (!products.length) return <div className="rounded-3xl bg-muted px-6 py-20 text-center"><p>Choose “Compare” on a product page to see products side by side.</p><Link href="/products" className="btn btn-primary mt-6">Browse products</Link></div>;

  const names = [...new Set(products.flatMap((product) => (product.attributes || []).map((row) => row.name)))];
  const items = [...new Set(products.flatMap((product) => (product.compatibility || []).map((row) => row.item)))];
  // A value nobody entered is shown as unknown rather than guessed.
  const rows: [string, string[]][] = ([
    ["Price", products.map((product) => `${product.variants?.length ? "From " : ""}${formatPrice(product.price)}`)],
    ["Availability", products.map((product) => (preorderable(product) ? "Pre-order" : product.stock > 0 ? "In stock" : "Out of stock"))],
    ["Brand", products.map((product) => product.brand || "")],
    ["Rating", products.map((product) => (product.reviews ? `${product.rating} of 5 (${product.reviews})` : "No reviews yet"))],
    ["Condition", products.map(conditionOf)], ["Warranty", products.map(warrantyOf)],
    ...names.map((name): [string, string[]] => [name, products.map((product) => product.attributes?.find((row) => row.name === name)?.value || "")]),
    ...items.map((item): [string, string[]] => [`Works with ${item}`, products.map((product) => ({ yes: "Yes", no: "No", unknown: "Not confirmed" })[product.compatibility?.find((row) => row.item === item)?.status || "unknown"])]),
  ] as [string, string[]][]).filter(([, values]) => values.some(Boolean) && (!onlyDifferent || new Set(values).size > 1));
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={onlyDifferent} onChange={(event) => setOnlyDifferent(event.target.checked)} className="size-5 accent-secondary" />Only show differences</label><button type="button" onClick={() => setCompared([])} className="link min-h-11 text-sm">Clear all</button></div>
      <div role="region" aria-label="Product comparison" tabIndex={0} className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm" style={{ minWidth: `${7 + products.length * 11}rem` }}>
          <thead><tr><td className="w-28 sm:w-44" />{products.map((product) => { const image = safeImage(product.images?.[0]); return <th key={product._id} scope="col" className="min-w-40 p-3 align-top font-normal">
            <Image src={image} alt="" width={200} height={200} unoptimized={isRemoteUnknown(image)} className="aspect-square w-full max-w-48 rounded-2xl border border-border bg-white object-contain p-3" />
            <Link href={productHref(product)} className="mt-3 block font-medium hover:underline">{product.name}</Link>
            <button type="button" aria-label={`Remove ${product.name}`} onClick={() => setCompared(ids.filter((id) => id !== product.productId))} className="link min-h-10">Remove</button>
          </th>; })}</tr></thead>
          <tbody>{rows.map(([name, values]) => <tr key={name} className="border-t border-border"><th scope="row" className="p-3 pl-0 align-top font-normal text-subtle">{name}</th>{values.map((value, index) => <td key={products[index]._id} className="p-3 align-top">{value || <span className="text-subtle">Not stated</span>}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </>
  );
}
