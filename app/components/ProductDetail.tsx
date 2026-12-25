"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Heart, Store, Truck, X } from "lucide-react";
import { track } from "@/lib/analytics";
import { addToCart, OPEN_CART, toBagItem, toggleWishlist, useWishlist } from "@/lib/bag";
import { conditionOf, discountOf, formatDay, formatPrice, isRemoteUnknown, preorderable, safeImage, warrantyOf, type Product, type Settings } from "@/lib/shop";
import CompareButton from "./CompareButton";
import QuantityPicker from "./QuantityPicker";
import Stars from "./Stars";
import StockAlert from "./StockAlert";

export default function ProductDetail({ product, shipping }: { product: Product; shipping: Settings["shipping"] }) {
  const router = useRouter();
  const zoom = useRef<HTMLDialogElement>(null);
  const variants = product.variants || [];
  const [sku, setSku] = useState(() => (variants.find((item) => item.stock > 0) || variants[0])?.sku);
  const variant = variants.find((item) => item.sku === sku);
  const images = [...new Set([...(product.images || []), ...variants.map((item) => item.image || "")].filter(Boolean).map(safeImage))];
  if (!images.length) images.push("/placeholder.jpg");
  const [selected, setSelected] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const saved = useWishlist().some((item) => item._id === product._id);

  useEffect(() => { track("view_item", [product]); }, [product]);

  const { price, labelPrice, stock } = variant || product;
  const discount = discountOf(price, labelPrice);
  const preorder = preorderable(product);
  const available = preorder || (stock > 0 && product.isAvailable !== false);
  const most = preorder ? product.preorder!.remaining : stock;
  const amount = Math.min(quantity, Math.max(1, most));
  const facts = [["Condition", conditionOf(product)], ["Warranty", [warrantyOf(product), product.warranty?.note].filter(Boolean).join(". ")]].filter(([, value]) => value);
  const image = images[Math.min(selected, images.length - 1)];
  const options = product.shippingOptions;

  function choose(next: (typeof variants)[number]) {
    setSku(next.sku);
    setQuantity(1);
    const index = next.image ? images.indexOf(safeImage(next.image)) : -1;
    if (index >= 0) setSelected(index);
  }
  function add(buyNow: boolean) {
    const added = addToCart(toBagItem(product, variant), amount);
    if (buyNow) return router.push("/checkout");
    if (!added) return toast.error("You already have all available stock in your cart.");
    window.dispatchEvent(new Event(OPEN_CART));
  }

  return (
    <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
      <div>
        <button type="button" onClick={() => zoom.current?.showModal()} aria-label="Open larger image" className="relative block aspect-square w-full cursor-zoom-in overflow-hidden rounded-3xl border border-border bg-white">
          <Image src={image} alt={product.name} fill priority unoptimized={isRemoteUnknown(image)} sizes="(min-width: 1024px) 50vw, 100vw" className="object-contain p-6" />
        </button>
        {images.length > 1 && (
          <ul className="mt-4 flex gap-3 overflow-x-auto p-1">
            {images.map((src, index) => <li key={src}><button type="button" aria-label={`Show image ${index + 1}`} aria-pressed={index === selected} onClick={() => setSelected(index)} className={`relative block size-18 overflow-hidden rounded-xl border bg-white ${index === selected ? "border-secondary ring-1 ring-secondary" : "border-border"}`}><Image src={src} alt="" fill unoptimized={isRemoteUnknown(src)} sizes="72px" className="object-contain p-1.5" /></button></li>)}
          </ul>
        )}
      </div>

      <div className="lg:pt-4">
        {product.brand && <p className="text-subtle">{product.brand}</p>}
        <h1 className="mt-1 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{product.name}</h1>
        <a href="#reviews" className="mt-3 inline-block">{product.reviews ? <Stars rating={product.rating || 0} count={product.reviews} /> : <span className="link text-sm">Be the first to review</span>}</a>

        <p className="mt-6 flex flex-wrap items-baseline gap-3"><span className="text-3xl font-semibold">{formatPrice(price)}</span>{discount > 0 && <><s className="text-lg text-subtle">{formatPrice(labelPrice)}</s><span className="text-sm font-semibold text-red-700 dark:text-red-400">You save {formatPrice((labelPrice || 0) - price)}</span></>}</p>

        {variants.length > 0 && (
          <fieldset className="mt-7">
            <legend className="mb-3 text-sm font-medium">Option: {variant?.name}</legend>
            <div className="flex flex-wrap gap-2">{variants.map((item) => <button key={item.sku} type="button" aria-pressed={item.sku === sku} onClick={() => choose(item)} className={`min-h-11 rounded-full border px-5 text-sm ${item.sku === sku ? "border-secondary bg-secondary/10 font-semibold" : "border-border hover:border-foreground/40"} ${item.stock > 0 ? "" : "text-subtle line-through"}`}>{item.name}</button>)}</div>
          </fieldset>
        )}

        <p role="status" className={`mt-6 text-sm font-medium ${available ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400"}`}>{!available ? "Out of stock" : preorder ? `Pre-order${product.preorder!.availableFrom ? `, expected ${formatDay(product.preorder!.availableFrom)}` : ""}` : stock <= 5 ? `Only ${stock} left` : "In stock"}</p>
        {preorder && product.preorder!.note && <p className="mt-1 text-sm text-subtle">{product.preorder!.note}</p>}
        <div className="mt-4 flex flex-wrap gap-3">
          {available && <QuantityPicker value={amount} max={most} label={product.name} onChange={setQuantity} />}
          <button type="button" disabled={!available} onClick={() => add(false)} className="btn btn-primary flex-1">{preorder ? "Pre-order" : "Add to cart"}</button>
          <button type="button" aria-pressed={saved} aria-label={saved ? "Remove from wishlist" : "Save to wishlist"} onClick={() => toggleWishlist({ ...toBagItem(product), hasVariants: variants.length > 0 })} className="icon-btn border border-border"><Heart size={20} className={saved ? "fill-red-600 text-red-600" : ""} /></button>
        </div>
        <button type="button" disabled={!available} onClick={() => add(true)} className="btn btn-outline mt-3 w-full">Buy now</button>
        {!available && <StockAlert key={sku || "product"} productId={product.productId} variantSku={sku} />}
        <div className="mt-3 flex flex-wrap gap-x-6"><CompareButton product={product} /><Link href={`/quote?product=${encodeURIComponent(product.productId)}${sku ? `&option=${encodeURIComponent(sku)}` : ""}`} className="link flex min-h-11 items-center text-sm">Price for a larger quantity</Link></div>
        {facts.length > 0 && <dl className="mt-4 space-y-2 text-sm">{facts.map(([name, value]) => <div key={name} className="flex gap-3"><dt className="w-24 shrink-0 text-subtle">{name}</dt><dd>{value}</dd></div>)}</dl>}

        <ul className="mt-8 space-y-4 border-y border-border py-6 text-sm">
          <li className="flex gap-3"><Truck size={20} aria-hidden className="shrink-0" /><span><strong className="font-medium">{options?.freeDelivery ? "Free delivery on this product" : "Island-wide delivery"}</strong><span className="block text-subtle">{options?.deliveryDaysMin && options?.deliveryDaysMax ? `Usually ${options.deliveryDaysMin}–${options.deliveryDaysMax} days. ` : ""}{shipping?.freeThreshold ? `Free on orders over ${formatPrice(shipping.freeThreshold)}. ` : ""}<Link href="/shipping-policy" className="link">Delivery details</Link></span></span></li>
          {options?.pickupAvailable && <li className="flex gap-3"><Store size={20} aria-hidden className="shrink-0" /><span><strong className="font-medium">Store pickup available</strong>{options.pickupTime && <span className="block text-subtle">{options.pickupTime}</span>}</span></li>}
          {options?.priceMatch && <li>Price match: found it cheaper elsewhere? <Link href="/contact" className="link">Tell us</Link></li>}
          {options?.protectionPlan && <li>A protection plan is available for this product. <Link href="/contact" className="link">Ask for details</Link></li>}
          <li>Returns within 7 days, subject to our <Link href="/refund-policy" className="link">refund policy</Link>.</li>
        </ul>
        {product.description && <div className="mt-7"><h2 className="font-semibold">About this product</h2><p className="mt-2 whitespace-pre-line leading-7 text-subtle">{product.description}</p></div>}
        <p className="mt-6 text-sm text-subtle">SKU: {variant?.sku || product.sku || product.productId}</p>
      </div>

      <dialog ref={zoom} aria-label={`${product.name} image`} className="m-auto h-[92dvh] w-[94vw] max-w-6xl rounded-2xl bg-white backdrop:bg-black/80">
        <Image src={image} alt={product.name} fill unoptimized={isRemoteUnknown(image)} sizes="94vw" loading="lazy" className="object-contain p-6" />
        <button type="button" aria-label="Close image" onClick={() => zoom.current?.close()} className="absolute right-3 top-3 flex size-11 items-center justify-center rounded-full bg-[#0b1220] text-white"><X size={20} /></button>
      </dialog>
    </div>
  );
}
