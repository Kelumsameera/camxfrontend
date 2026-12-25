"use client";

import axios from "axios";
import { useEffect } from "react";
import { apiUrl } from "@/lib/api";
import { isSignedIn } from "@/lib/auth";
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
      // Stays the same for one sign-in, so the guest bag is merged once per sign-in.
      const mark = /XSRF-TOKEN=(\w{24})/.exec(document.cookie)?.[1];
      if (!isSignedIn() || !mark || busy) return;
      const merge = localStorage.getItem(MERGED) !== mark;
      const before = snapshot();
      if (!merge && before === saved) return;
      busy = true;
      try {
        const { data } = await axios.put(apiUrl("/api/users/bag"), { cart: cartLines(getCart()).slice(0, 50), wishlist: wishlistIds().slice(0, 200), merge });
        if (merge) localStorage.setItem(MERGED, mark);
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
