"use client";

import axios from "axios";
import Link from "next/link";
import { use, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import OrderDetails, { StatusPill } from "@/app/components/OrderDetails";
import { apiUrl, buildApiHeaders } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import type { Order } from "@/lib/orders";
import { REASONS } from "@/lib/support";
import { useApi } from "@/lib/useApi";

export default function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const id = encodeURIComponent(decodeURIComponent(use(params).id));
  const { data: order, error, loading, reload } = useApi<Order>(`/api/orders/${id}`);
  const [action, setAction] = useState<"cancel" | "return" | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const { reason, category } = Object.fromEntries(form);
    const items = order!.items.map((item, index) => ({ productId: item.productId, variantSku: item.variantSku || "", quantity: Number(form.get(`quantity-${index}`) ?? 0) })).filter((item) => item.quantity > 0);
    if (action === "return" && !items.length) return void toast.error("Choose what you are returning.");
    setBusy(true);
    try { const { data } = await axios.post(apiUrl(`/api/orders/${id}/${action}`), action === "return" ? { reason, category, items } : {}, { headers: buildApiHeaders() }); toast.success(data.message || "Return requested. You can follow it under Support."); setAction(null); await reload(); }
    catch (problem) { toast.error(errorMessage(problem, "Unable to update this order.")); }
    finally { setBusy(false); }
  }

  return (
    <main className="page print:p-0">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <Link href="/orders" className="link text-sm print:hidden">My orders</Link>
        {loading && !order ? <div role="status" aria-label="Loading order" className="mt-6 h-96 animate-pulse rounded-3xl bg-muted" /> : !order ? <p role="alert" className="mt-6">{error}</p> : (
          <>
            <p className="hidden text-2xl font-semibold print:block">CAMX.lk invoice</p>
            <div className="mb-8 mt-3 flex flex-wrap items-center gap-4"><div className="mr-auto min-w-0"><h1 className="break-all text-2xl font-semibold tracking-tight">Order {order.orderId}</h1><p className="mt-1 text-subtle">Placed {new Date(order.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</p></div><StatusPill status={order.status} /></div>
            <OrderDetails order={order} />
            <div className="mt-10 flex flex-wrap gap-3 border-t border-border pt-6 print:hidden">
              <button type="button" onClick={() => window.print()} className="btn btn-outline">Print invoice</button>
              {order.canCancel && <button type="button" onClick={() => setAction("cancel")} className="btn btn-outline">Cancel order</button>}
              {order.canReturn && <button type="button" onClick={() => setAction("return")} className="btn btn-outline">Request a return</button>}
              {["delivered", "COMPLETED", "fulfilled"].includes(order.status) && <Link href={`/support?type=warranty&order=${encodeURIComponent(order.orderId)}`} className="btn btn-outline">Warranty claim</Link>}<Link href={`/support?type=order&order=${encodeURIComponent(order.orderId)}&subject=${encodeURIComponent(`Order ${order.orderId}`)}`} className="btn btn-outline">Get help</Link>
            </div>
            {action && (
              <form onSubmit={submit} className="panel mt-6 p-6 print:hidden">
                <h2 className="text-lg font-semibold">{action === "cancel" ? "Cancel this order?" : "Request a return"}</h2>
                {action === "cancel" ? <p className="mt-2 text-subtle">This cannot be undone.{order.paymentMethod === "BANK_TRANSFER" && " If you have already transferred the money, contact us about the refund."}</p> : <><fieldset className="mt-4"><legend className="field-label">What are you returning?</legend><ul className="mt-2 space-y-2">{order.items.map((item, index) => { const max = item.quantity - (item.restockedQuantity || 0); const name = [item.name, item.variantName].filter(Boolean).join(", "); return <li key={index} className="flex items-center justify-between gap-4"><span className="min-w-0">{name}</span><select name={`quantity-${index}`} aria-label={`Quantity of ${name}`} defaultValue={max} className="field w-24 shrink-0">{Array.from({ length: max + 1 }, (_, amount) => <option key={amount}>{amount}</option>)}</select></li>; })}</ul></fieldset><label className="field-label mt-4">Why are you returning it?<select name="category" className="field mt-1.5">{Object.entries(REASONS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label className="field-label mt-4">Tell us more<textarea name="reason" required minLength={5} maxLength={500} className="field mt-1.5" /></label></>}
                <div className="mt-5 flex flex-wrap gap-3"><button disabled={busy} className={`btn ${action === "cancel" ? "btn-danger" : "btn-primary"}`}>{busy ? "Please wait…" : action === "cancel" ? "Cancel order" : "Send request"}</button><button type="button" onClick={() => setAction(null)} className="btn btn-outline">Go back</button></div>
              </form>
            )}
          </>
        )}
      </div>
    </main>
  );
}
