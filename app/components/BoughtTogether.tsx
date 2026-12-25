"use client";

import Link from "next/link";
import { useState } from "react";
import { addToCart, OPEN_CART, toBagItem } from "@/lib/bag";
import { formatPrice, productHref, type Product } from "@/lib/shop";

export default function BoughtTogether({ product, others }: { product: Product; others: Product[] }) {
  // Products with options need a choice first, so they link to their own page instead.
  const simple = [product, ...others].filter((item) => !item.variants?.length && item.stock > 0 && item.isAvailable !== false);
  const [left, setLeft] = useState<string[]>([]);
  const chosen = simple.filter((item) => !left.includes(item._id));
  return (
    <section>
      <h2 className="mb-5 text-2xl font-semibold tracking-tight">Often bought together</h2>
      <div className="panel p-5">
        <ul className="divide-y divide-border">{[product, ...others].map((item) => <li key={item._id} className="flex min-h-14 items-center justify-between gap-4 py-2">
          {simple.includes(item) ? <label className="flex min-w-0 cursor-pointer items-center gap-3"><input type="checkbox" checked={!left.includes(item._id)} onChange={(event) => setLeft(event.target.checked ? left.filter((id) => id !== item._id) : [...left, item._id])} className="size-5 shrink-0 accent-secondary" /><span className="min-w-0">{item.name}{item._id === product._id && <span className="text-subtle"> (this product)</span>}</span></label> : <Link href={productHref(item)} className="link min-w-0">{item.name}</Link>}
          <span className="shrink-0">{formatPrice(item.price)}</span>
        </li>)}</ul>
        {simple.length > 0 && <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p>Total <strong className="font-semibold">{formatPrice(chosen.reduce((sum, item) => sum + item.price, 0))}</strong></p><button type="button" disabled={!chosen.length} onClick={() => { chosen.forEach((item) => addToCart(toBagItem(item))); window.dispatchEvent(new Event(OPEN_CART)); }} className="btn btn-primary">Add {chosen.length} to cart</button></div>}
      </div>
    </section>
  );
}
