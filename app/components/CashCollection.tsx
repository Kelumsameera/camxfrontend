"use client";
import { useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { apiUrl, buildApiHeaders } from "@/lib/api";
export type CashOrder = { orderId: string; status: string; paymentMethod?: string; paymentStatus?: string; total: number; paymentAudit?: { actorEmail: string; reason: string; verifiedAmount: number; at: string }[] };
export default function CashCollection({ order, onDone }: { order: CashOrder; onDone: () => void }) {
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [saving, setSaving] = useState(false);
  if (order.paymentMethod !== "COD") return null;
  const canCollect = order.paymentStatus === "Pending" && ["pending", "paid", "confirmed", "processing", "packed", "shipped", "delivered", "fulfilled"].includes(order.status);
  async function collect() {
    if (!confirmed || saving) return;
    setSaving(true);
    try {
      await axios.patch(apiUrl(`/api/orders/${encodeURIComponent(order.orderId)}/payment/collect`), { verifiedAmount: Number(amount), reason }, { headers: buildApiHeaders() });
      toast.success("Cash collection recorded.");
      onDone();
    } catch (error) { toast.error(axios.isAxiosError(error) ? error.response?.data?.message || "Unable to record payment." : "Unable to record payment."); }
    finally { setSaving(false); }
  }
  return <section className="panel p-5">
    <h3 className="font-semibold">Cash on delivery</h3>
    <p className="mt-2 text-sm">Payment: {order.paymentStatus || "Pending"} · Total: LKR {order.total.toLocaleString()}</p>
    {canCollect && <div className="mt-4 space-y-3">
      <label className="block text-sm">Collected amount (LKR)<input type="number" min="0.01" step="0.01" value={amount} onChange={event => setAmount(event.target.value)} className="field mt-1" /></label>
      <label className="block text-sm">Collection note<textarea maxLength={500} value={reason} onChange={event => setReason(event.target.value)} className="field mt-1" /></label>
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} />I received the full cash payment.</label>
      <button type="button" disabled={saving || !confirmed || Number(amount) !== order.total || Number(amount) <= 0 || reason.trim().length < 3} onClick={collect} className="btn btn-primary w-full">{saving ? "Saving..." : "Record collected payment"}</button>
    </div>}
    {order.paymentAudit?.map((entry, index) => <p key={index} className="mt-3 border-t border-border pt-3 text-sm">LKR {entry.verifiedAmount.toLocaleString()} collected by {entry.actorEmail} on {new Date(entry.at).toLocaleString()}: {entry.reason}</p>)}
  </section>;
}
