"use client";

import axios from "axios";
import { useState, type FormEvent } from "react";
import { trackPurchase } from "@/lib/analytics";
import { apiUrl } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import type { Order } from "@/lib/orders";
import { startCardPayment } from "@/lib/cardPayment";
import OrderDetails, { StatusPill } from "./OrderDetails";

export default function TrackOrder({ initialId, payment }: { initialId: string; payment: "return" | "cancelled" | null }) {
  const [orderId, setOrderId] = useState(initialId);
  const [email, setEmail] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    setBusy(true); setError("");
    try { const { data } = await axios.post(apiUrl("/api/orders/track"), { orderId, email }); setOrder(data.order); if (payment === "return" && data.order.paymentMethod === "CARD" && data.order.paymentStatus === "Paid") trackPurchase(data.order); }
    catch (problem) { setOrder(null); setError(errorMessage(problem, "Unable to look up this order.")); }
    finally { setBusy(false); }
  }
  async function pay() {
    setBusy(true); setError("");
    try { await startCardPayment(orderId, email); }
    catch (problem) { setError(errorMessage(problem, "Unable to start the payment.")); setBusy(false); }
  }

  return (
    <main className="page">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <h1 className="title">Track an order</h1>
        {payment && <p role="status" className="mt-5 rounded-2xl bg-muted p-5">{payment === "return" ? "Thank you. PayHere confirms the payment to us directly, which can take a minute. Enter your email to check the order." : "The payment was cancelled and you have not been charged. Enter your email to try again."}</p>}
        <form onSubmit={submit} className="mt-7 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="field-label mb-0">Order number<input required maxLength={100} value={orderId} onChange={(event) => setOrderId(event.target.value)} className="field mt-1.5" /></label>
          <label className="field-label mb-0">Email used for the order<input type="email" required maxLength={254} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="field mt-1.5" /></label>
          <button disabled={busy} className="btn btn-primary">{busy ? "Checking…" : "Track"}</button>
        </form>
        {error && <p role="alert" className="mt-4 text-red-700 dark:text-red-400">{error}</p>}
        {order && <section aria-label="Order" className="mt-10 border-t border-border pt-8"><div className="mb-8 flex flex-wrap items-center justify-between gap-3"><h2 className="break-all text-xl font-semibold">Order {order.orderId}</h2><StatusPill status={order.status} /></div>{order.paymentMethod === "CARD" && order.status === "pending" && order.paymentStatus === "Pending" && <button type="button" onClick={pay} disabled={busy} className="btn btn-primary mb-8">Pay now</button>}<OrderDetails order={order} /></section>}
      </div>
    </main>
  );
}
