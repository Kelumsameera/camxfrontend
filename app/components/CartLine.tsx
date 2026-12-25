"use client";

import Image from "next/image";
import Link from "next/link";
import toast from "react-hot-toast";
import { getWishlist, removeFromCart, setQuantity, toggleWishlist, type CartItem } from "@/lib/bag";
import { formatPrice, isRemoteUnknown, productHref, safeImage } from "@/lib/shop";
import QuantityPicker from "./QuantityPicker";

export default function CartLine({ item, onNavigate }: { item: CartItem; onNavigate?: () => void }) {
  const image = safeImage(item.image);
  const problem = item.stock === undefined ? "" : item.stock <= 0 ? "Out of stock. Remove it to continue." : item.quantity > item.stock ? `Only ${item.stock} left. Lower the quantity.` : "";
  function later() {
    if (!getWishlist().some((entry) => entry._id === item._id)) toggleWishlist({ _id: item._id, productId: item.productId, name: item.name, price: item.price, labelPrice: item.labelPrice, image: item.image, stock: item.stock, brand: item.brand, hasVariants: Boolean(item.variantSku) });
    removeFromCart(item);
    toast.success("Moved to your wishlist");
  }
  return (
    <li className="flex gap-4 py-5">
      <Image src={image} alt="" width={88} height={88} unoptimized={isRemoteUnknown(image)} className="size-22 shrink-0 rounded-xl border border-border bg-white object-contain p-1.5" />
      <div className="min-w-0 flex-1">
        <div className="flex justify-between gap-3"><div className="min-w-0"><Link href={productHref(item)} onClick={onNavigate} className="line-clamp-2 font-medium hover:underline">{item.name}</Link>{item.variantName && <p className="text-sm text-subtle">{item.variantName}</p>}</div><p className="shrink-0 font-semibold">{formatPrice(item.price * item.quantity)}</p></div>
        {problem && <p role="alert" className="mt-1 text-sm text-red-700 dark:text-red-400">{problem}</p>}
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1"><QuantityPicker value={item.quantity} max={item.stock} label={item.name} onChange={(quantity) => setQuantity(item, quantity)} /><button type="button" onClick={later} className="min-h-11 text-sm text-subtle hover:text-foreground">Save for later</button><button type="button" aria-label={`Remove ${item.name}`} onClick={() => removeFromCart(item)} className="min-h-11 text-sm text-subtle hover:text-foreground">Remove</button></div>
      </div>
    </li>
  );
}
