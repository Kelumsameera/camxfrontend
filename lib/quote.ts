"use client";

import axios from "axios";
import { useEffect, useState } from "react";
import { apiUrl, buildApiHeaders } from "./api";
import { cartLines, type CartItem } from "./bag";
import { errorMessage } from "./errors";

export type Quote = { subtotal: number; shipping: number; discountGiven: number; total: number; couponCode: string | null; couponError?: string; items: { productId: string; variantSku?: string; unitPrice: number; quantity: number }[] };

// Prices, delivery and discounts always come from the server.
export function useQuote(cart: CartItem[], district: string, couponCode: string) {
  const [state, setState] = useState<{ key: string; quote: Quote | null; error: string }>({ key: "", quote: null, error: "" });
  const [attempt, setAttempt] = useState(0);
  const request = JSON.stringify({ items: cartLines(cart), district, couponCode: couponCode || undefined });
  const key = `${attempt}:${request}`;
  const empty = !cart.length;
  useEffect(() => {
    if (empty) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      axios.post(apiUrl("/api/orders/quote"), JSON.parse(request), { headers: buildApiHeaders(), signal: controller.signal })
        .then(({ data }) => setState({ key, quote: data, error: "" }))
        .catch((error) => { if (!axios.isCancel(error)) setState({ key, quote: null, error: errorMessage(error, "Unable to check current prices.") }); });
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [request, key, empty]);
  const ready = state.key === key;
  // The previous totals stay visible while a new quote loads; `ready` says whether they are current.
  return { quote: state.quote, error: ready ? state.error : "", ready: ready && Boolean(state.quote), refresh: () => setAttempt((value) => value + 1) };
}
