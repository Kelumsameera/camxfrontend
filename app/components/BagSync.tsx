"use client";

import axios from "axios";
import { useEffect } from "react";
import { apiUrl, buildApiHeaders } from "@/lib/api";
import { readStoredToken } from "@/lib/auth";
import { cartLines, getCart, getWishlist, setCart, setWishlist } from "@/lib/bag";

const MERGED = "CAMX_BAG_MERGED";
const wishlistIds = () => getWishlist().map((item) => item.productId).filter((id): id is string => Boolean(id));
const snapshot = () => JSON.stringify([cartLines(getCart()), wishlistIds()]);

// Keeps a signed-in customer's cart and wishlist on their account.
export default function BagSync() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let saved = "";
    let busy = false;

    async function sync() {
      const token = readStoredToken();
      if (!token || busy) return;
      const merge = localStorage.getItem(MERGED) !== token.slice(-24);
      const before = snapshot();
      if (!merge && before === saved) return;
      busy = true;
      try {
        const { data } = await axios.put(apiUrl("/api/users/bag"), { cart: cartLines(getCart()).slice(0, 50), wishlist: wishlistIds().slice(0, 200), merge }, { headers: buildApiHeaders() });
        if (merge) localStorage.setItem(MERGED, token.slice(-24));
        // Keep changes made while the request was in flight; they are sent next.
        if (snapshot() === before) { setCart(data.cart); setWishlist(data.wishlist); saved = snapshot(); }
      } catch { /* The local bag still works; the next change retries. */ }
      finally { busy = false; }
      if (saved && snapshot() !== saved) schedule();
    }
    function schedule() { clearTimeout(timer); timer = setTimeout(sync, 800); }

    schedule();
    window.addEventListener("storage", schedule);
    return () => { clearTimeout(timer); window.removeEventListener("storage", schedule); };
  }, []);
  return null;
}
