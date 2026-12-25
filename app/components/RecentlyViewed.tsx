"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { Product } from "@/lib/shop";
import ProductSection from "./ProductSection";

const KEY = "CAMX_RECENT";
let snapshot: { raw: string | null; value: Product[] } = { raw: null, value: [] };
const EMPTY: Product[] = [];

// Read once per page visit, so the list does not shift while the shopper is on the page.
function read() {
  if (snapshot.raw !== null) return snapshot.value;
  let value = EMPTY;
  try { value = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { /* Ignore corrupt history. */ }
  snapshot = { raw: "", value: Array.isArray(value) ? value : EMPTY };
  return snapshot.value;
}

// Declared once: a new function on every render would resubscribe and re-read forever.
const subscribe = () => () => { snapshot = { raw: null, value: EMPTY }; };

export default function RecentlyViewed({ current }: { current?: Product }) {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);
  useEffect(() => {
    if (!current) return;
    // Only what a card shows; the full page data would fill storage quickly.
    const { _id, productId, name, price, labelPrice, images, brand, stock, isAvailable, rating, reviews, variants } = current;
    const entry = { _id, productId, name, price, labelPrice, images: images?.slice(0, 1), brand, stock, isAvailable, rating, reviews, variants };
    try {
      const list = JSON.parse(localStorage.getItem(KEY) || "[]") as Product[];
      localStorage.setItem(KEY, JSON.stringify([entry, ...list.filter((item) => item._id !== _id)].slice(0, 9)));
    } catch { /* History is optional. */ }
  }, [current]);
  return <ProductSection title="Recently viewed" products={items.filter((item) => item._id !== current?._id).slice(0, 4)} />;
}
