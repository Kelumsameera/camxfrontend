"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import CartLine from "../components/CartLine";
import CouponField from "../components/CouponField";
import EmptyState from "../components/EmptyState";
import Totals from "../components/Totals";
import { track } from "@/lib/analytics";
import { lineKey, useCart, useHydrated } from "@/lib/bag";
import { useQuote } from "@/lib/quote";
import { DISTRICTS } from "@/lib/shop";
import { useStoredText } from "@/lib/storedText";

export default function CartPage() {
  const cart = useCart();
  const hydrated = useHydrated();
  const [district, setDistrict] = useState("Colombo");
  const [coupon, setCoupon] = useStoredText("CAMX_COUPON");
  const { quote, error, ready, refresh } = useQuote(cart, district, coupon);
  const tracked = useRef(false);

  useEffect(() => { if (cart.length && !tracked.current) { tracked.current = true; track("view_cart", cart); } }, [cart]);

  return (
    <main className="page">
      <div className="shell">
        <h1 className="title">Cart</h1>
        {!hydrated ? <div className="mt-8 h-64 animate-pulse rounded-3xl bg-muted" /> : !cart.length ? <div className="mt-8"><EmptyState title="Your cart is empty" text="Items you add will wait here, even if you close the browser." href="/products" action="Browse products" /></div> : (
          <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_22rem]">
            <ul className="divide-y divide-border border-y border-border">{cart.map((item) => <CartLine key={lineKey(item)} item={item} />)}</ul>
            <section aria-label="Summary" className="self-start rounded-2xl bg-muted p-6 lg:sticky lg:top-28">
              <label className="field-label" htmlFor="district">Deliver to</label>
              <select id="district" value={district} onChange={(event) => setDistrict(event.target.value)} className="field mb-5">{DISTRICTS.map((name) => <option key={name}>{name}</option>)}</select>
              <CouponField code={coupon} quote={ready ? quote : null} onChange={setCoupon} />
              <div aria-busy={!ready} className={`mt-6 border-t border-border pt-6 ${ready || error ? "" : "opacity-60"}`}>
                {error ? <div role="alert"><p className="text-sm text-red-700 dark:text-red-400">{error}</p><button type="button" onClick={refresh} className="link min-h-11 text-sm">Check again</button></div> : quote ? <Totals subtotal={quote.subtotal} shipping={quote.shipping} discount={quote.discountGiven} total={quote.total} shippingLabel={`Delivery to ${district}`} /> : <p className="text-sm">Checking current prices…</p>}
              </div>
              <Link href="/checkout" className="btn btn-primary mt-6 w-full">Checkout</Link>
              <Link href="/products" className="link mt-4 block text-center text-sm">Continue shopping</Link>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
