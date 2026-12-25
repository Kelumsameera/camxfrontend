"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { ShoppingBag, X } from "lucide-react";
import { OPEN_CART, useCart } from "@/lib/bag";
import { formatPrice } from "@/lib/shop";
import CartLine from "./CartLine";

export default function MiniCart() {
  const pathname = usePathname();
  const drawer = useRef<HTMLDialogElement>(null);
  const cart = useCart();
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  const close = () => drawer.current?.close();

  useEffect(() => {
    const open = () => { if (!drawer.current?.open) drawer.current?.showModal(); };
    window.addEventListener(OPEN_CART, open);
    return () => window.removeEventListener(OPEN_CART, open);
  }, []);
  useEffect(() => { drawer.current?.close(); }, [pathname]);

  return (
    <>
      <button type="button" aria-label={`Cart, ${count} items`} onClick={() => drawer.current?.showModal()} className="icon-btn"><ShoppingBag size={21} />{count > 0 && <span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-secondary px-1 text-[11px] font-semibold text-white">{count > 99 ? "99+" : count}</span>}</button>
      <dialog ref={drawer} aria-label="Cart" onClick={(event) => { if (event.target === event.currentTarget) close(); }} className="mb-0 ml-auto mr-0 mt-0 h-dvh max-h-none w-full max-w-md bg-card text-foreground backdrop:bg-black/50">
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-border py-3 pl-5 pr-3"><h2 className="text-lg font-semibold">Your cart</h2><button type="button" aria-label="Close cart" onClick={close} className="icon-btn"><X size={20} /></button></div>
          {cart.length ? (
            <>
              <ul className="flex-1 divide-y divide-border overflow-y-auto px-5">{cart.map((item) => <CartLine key={`${item._id}${item.variantSku || ""}`} item={item} onNavigate={close} />)}</ul>
              <div className="border-t border-border p-5"><p className="mb-4 flex justify-between font-semibold"><span>Subtotal</span><span>{formatPrice(cart.reduce((sum, item) => sum + item.price * item.quantity, 0))}</span></p><Link href="/checkout" onClick={close} className="btn btn-primary w-full">Checkout</Link><Link href="/cart" onClick={close} className="btn btn-outline mt-2 w-full">View cart</Link></div>
            </>
          ) : <div className="flex flex-1 flex-col items-center justify-center p-8 text-center"><p className="text-lg font-semibold">Your cart is empty</p><Link href="/products" onClick={close} className="btn btn-primary mt-5">Browse products</Link></div>}
        </div>
      </dialog>
    </>
  );
}
