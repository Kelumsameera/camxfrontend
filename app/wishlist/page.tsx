"use client";

import ProductCard from "../components/ProductCard";
import EmptyState from "../components/EmptyState";
import { useHydrated, useWishlist } from "@/lib/bag";

export default function WishlistPage() {
  const items = useWishlist();
  const hydrated = useHydrated();
  return (
    <main className="page">
      <div className="shell">
        <h1 className="title">Wishlist</h1>
        <div className="mt-8">
          {!hydrated ? <div className="h-64 animate-pulse rounded-3xl bg-muted" /> : !items.length ? <EmptyState title="Nothing saved yet" text="Tap the heart on a product to keep it here." href="/products" action="Browse products" /> : (
            <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
              {items.map((item) => <li key={item._id}><ProductCard product={{ _id: item._id, productId: item.productId || item._id, name: item.name, price: item.price, labelPrice: item.labelPrice, images: [item.image], stock: item.stock ?? 0, brand: item.brand, variants: item.hasVariants ? [{ sku: "", name: "", price: item.price, stock: item.stock ?? 0 }] : [] }} /></li>)}
            </ul>
          )}
        </div>
      </div>
    </main>
  );
}
