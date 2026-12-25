"use client";

import Image from "next/image";
import Link from "next/link";
import toast from "react-hot-toast";
import { Heart, ShoppingBag } from "lucide-react";
import { addToCart, toBagItem, toggleWishlist, useWishlist } from "@/lib/bag";
import { discountOf, formatPrice, isRemoteUnknown, nameOf, preorderable, productHref, safeImage, type Product } from "@/lib/shop";
import Stars from "./Stars";

export default function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const saved = useWishlist().some((item) => item._id === product._id);
  const image = safeImage(product.images?.[0]);
  const discount = discountOf(product.price, product.labelPrice);
  const hasVariants = Boolean(product.variants?.length);
  const preorder = preorderable(product);
  const available = preorder || (product.stock > 0 && product.isAvailable !== false);

  return (
    <article className="group relative flex h-full flex-col">
      <div className="relative aspect-square overflow-hidden rounded-2xl border border-border bg-white">
        <Image src={image} alt="" fill priority={priority} unoptimized={isRemoteUnknown(image)} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw" className={`object-contain p-4 transition-transform duration-300 group-hover:scale-[1.03] ${available ? "" : "opacity-50"}`} />
        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5 text-xs font-semibold">
          {!available && <span className="rounded-full bg-[#0b1220] px-2.5 py-1 text-white">Sold out</span>}
          {preorder && <span className="rounded-full bg-[#0b1220] px-2.5 py-1 text-white">Pre-order</span>}
          {available && discount > 0 && <span className="rounded-full bg-red-600 px-2.5 py-1 text-white">Save {discount}%</span>}
        </div>
      </div>
      <button type="button" aria-pressed={saved} aria-label={`${saved ? "Remove" : "Save"} ${product.name} ${saved ? "from" : "to"} wishlist`}
        onClick={() => toast.success(toggleWishlist({ ...toBagItem(product), hasVariants }) ? "Saved to wishlist" : "Removed from wishlist")}
        className="absolute right-2 top-2 z-10 flex size-11 items-center justify-center rounded-full bg-white/90 text-[#0b1220] hover:bg-white">
        <Heart size={19} className={saved ? "fill-red-600 text-red-600" : ""} />
      </button>
      <div className="flex flex-1 flex-col pt-4">
        <p className="text-sm text-subtle">{product.brand || nameOf(product.category)}</p>
        <h3 className="mt-0.5 line-clamp-2 text-sm font-medium leading-6 sm:text-base">
          <Link href={productHref(product)} className="after:absolute after:inset-0">{product.name}</Link>
        </h3>
        {Boolean(product.reviews) && <div className="mt-1.5"><Stars rating={product.rating || 0} count={product.reviews} size={14} /></div>}
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <p className="leading-tight">
            {hasVariants && <span className="block text-xs text-subtle">From</span>}
            <span className="font-semibold">{formatPrice(product.price)}</span>
            {discount > 0 && <s className="block text-sm text-subtle">{formatPrice(product.labelPrice)}</s>}
          </p>
          {available && !hasVariants && (
            <button type="button" aria-label={`Add ${product.name} to cart`} onClick={() => (addToCart(toBagItem(product)) ? toast.success("Added to cart") : toast.error("You already have all available stock in your cart."))}
              className="relative z-10 flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-white hover:bg-[#0f33c9]"><ShoppingBag size={18} /></button>
          )}
        </div>
      </div>
    </article>
  );
}
