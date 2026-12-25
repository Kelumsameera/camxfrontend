"use client";

import { useState, type FormEvent } from "react";
import { dateTime, send } from "@/lib/admin";
import { hasPermission, useUser } from "@/lib/auth";
import type { Order } from "@/lib/orders";
import { formatPrice } from "@/lib/shop";
import { useApi } from "@/lib/useApi";
import { Badge, Field, Modal } from "./ui";

export type Transaction = { _id: string; orderId: string; provider: string; kind: string; status: string; amount: number; providerRef: string; method: string; note: string; actorEmail: string | null; refundId: string | null; createdAt: string };
export type Refund = { _id: string; refundId: string; orderId: string; amount: number; reason: string; method: string; status: string; reference: string; problem: string; requestedBy: string; createdAt: string };
type Payments = { transactions: Transaction[]; refunds: Refund[]; refundable: number; refundedAmount: number; gatewayRefunds: boolean; canReconcile: boolean };

export const TONES: Record<string, "good" | "warn" | "bad" | "plain"> = { completed: "good", requested: "warn", approved: "warn", processing: "warn", pending: "warn", failed: "bad", unexpected: "bad" };
export const PROVIDERS: Record<string, string> = { payhere: "PayHere", bank_transfer: "Bank transfer", cod: "Cash on delivery", cash: "Cash at till", card_terminal: "Card machine", manual: "Recorded by staff" };
export const KINDS: Record<string, string> = { payment: "Payment", refund: "Refund", chargeback: "Chargeback", notice: "Notice" };
const METHODS: Record<string, string> = { gateway: "Through PayHere", bank: "Bank transfer", cash: "Cash", other: "Other" };

export function RefundActions({ refund, onDone }: { refund: Refund; onDone: () => void }) {
  const user = useUser();
  const [open, setOpen] = useState<"" | "complete" | "reject">("");
  const [busy, setBusy] = useState(false);
  if (!hasPermission(user, "refunds.approve") || !["requested", "approved", "processing"].includes(refund.status)) return null;
  const run = async (action: string, body: object, success: string) => { setBusy(true); const done = await send("post", `/api/payments/refunds/${refund.refundId}/${action}`, body, success); setBusy(false); setOpen(""); onDone(); return done; };
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("value"));
    await run(open, open === "complete" ? { reference: value } : { reason: value }, open === "complete" ? "Refund recorded." : "Refund closed.");
  }
  return (
    <>
      <span className="flex flex-wrap gap-x-4">
        {refund.status === "requested" ? <button type="button" disabled={busy} onClick={() => { if (window.confirm(refund.method === "gateway" ? `Send ${formatPrice(refund.amount)} back through PayHere now?` : `Approve a refund of ${formatPrice(refund.amount)}?`)) void run("approve", {}, "Refund approved."); }} className="link min-h-10">Approve</button>
          : <button type="button" onClick={() => setOpen("complete")} className="link min-h-10">Record as sent</button>}
        <button type="button" onClick={() => setOpen("reject")} className="link min-h-10">Close without refund</button>
      </span>
      {open && <Modal title={open === "complete" ? "Record the refund" : "Close without refund"} onClose={() => setOpen("")}>
        <form onSubmit={submit} className="space-y-4">
          <p className="text-sm">{open === "complete" ? `Only record this after ${formatPrice(refund.amount)} has really been sent.` : refund.status === "processing" ? "Check in the PayHere portal that the money was not sent before closing this." : "The amount becomes available to refund again."}</p>
          <Field label={open === "complete" ? "Bank, PayHere or receipt reference" : "Reason"}><input name="value" required minLength={3} maxLength={open === "complete" ? 120 : 500} className="field" /></Field>
          <button disabled={busy} className="btn btn-primary">{open === "complete" ? "Record refund" : "Close"}</button>
        </form>
      </Modal>}
    </>
  );
}

function RefundForm({ order, data, payment, onClose, onDone }: { order: Order; data: Payments; payment?: Transaction; onClose: () => void; onDone: () => void }) {
  const [amount, setAmount] = useState(String(payment?.amount ?? data.refundable));
  const [method, setMethod] = useState(data.gatewayRefunds ? "gateway" : "bank");
  const [lines, setLines] = useState(order.items.map((item) => ({ productId: item.productId, variantSku: item.variantSku || "", name: [item.name, item.variantName].filter(Boolean).join(", "), max: item.quantity, quantity: 0, restock: true })));
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const change = (index: number, patch: object) => setLines((list) => list.map((line, at) => (at === index ? { ...line, ...patch } : line)));
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true);
    const items = lines.filter((line) => line.quantity > 0).map(({ productId, variantSku, quantity, restock }) => ({ productId, variantSku, quantity, restock }));
    const done = await send("post", `/api/payments/orders/${encodeURIComponent(order.orderId)}/refunds`, payment ? { transactionId: payment._id, method, reason } : { amount: Number(amount), method, reason, items }, "Refund requested. It must be approved next.");
    setBusy(false);
    if (done) { onDone(); onClose(); }
  }
  return (
    <Modal title="Request a refund" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {payment ? <p>PayHere payment {payment.providerRef} of {formatPrice(payment.amount)} will be returned in full.</p> : <Field label="Amount (LKR)" hint={`Up to ${formatPrice(data.refundable)}`}><input type="number" required min={0.01} max={data.refundable} step={0.01} value={amount} onChange={(event) => setAmount(event.target.value)} className="field" /></Field>}
        <Field label="How the money goes back"><select value={method} onChange={(event) => setMethod(event.target.value)} className="field">{Object.entries(METHODS).filter(([key]) => key !== "gateway" || data.gatewayRefunds).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></Field>
        {!payment && <fieldset className="space-y-3"><legend className="field-label">Items coming back (optional)</legend>{lines.map((line, index) => <div key={index} className="flex flex-wrap items-center gap-3 text-sm"><span className="min-w-0 flex-1 basis-40">{line.name}</span><input type="number" aria-label={`Quantity of ${line.name}`} min={0} max={line.max} value={line.quantity} onChange={(event) => change(index, { quantity: Number(event.target.value) })} className="field w-20" /><label className="flex min-h-10 items-center gap-2"><input type="checkbox" checked={line.restock} onChange={(event) => change(index, { restock: event.target.checked })} className="size-5 accent-secondary" />Back in stock</label></div>)}</fieldset>}
        <Field label="Reason"><textarea required minLength={3} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} className="field min-h-20" /></Field>
        <button disabled={busy} className="btn btn-primary">{busy ? "Saving…" : "Request refund"}</button>
      </form>
    </Modal>
  );
}

export function OrderPayments({ order, onDone }: { order: Order; onDone: () => void }) {
  const user = useUser();
  const { data, error, reload } = useApi<Payments>(`/api/payments/orders/${encodeURIComponent(order.orderId)}`);
  const [form, setForm] = useState<{ payment?: Transaction } | null>(null);
  const done = () => { void reload(); onDone(); };
  if (!data) return error ? <section className="panel p-5"><h2 className="font-semibold">Payments</h2><p role="alert" className="mt-2 text-sm">{error}</p></section> : null;
  const mayRefund = hasPermission(user, "refunds.request");
  return (
    <section className="panel space-y-4 p-5">
      <h2 className="font-semibold">Payments and refunds</h2>
      {!data.transactions.length && <p className="text-sm text-subtle">{order.paymentStatus === "Paid" ? "Paid before payment records were kept." : "Nothing recorded yet."}</p>}
      <ul className="space-y-3 text-sm">{data.transactions.map((entry) => <li key={entry._id}><span className="flex flex-wrap items-center justify-between gap-2"><span className="font-medium">{KINDS[entry.kind]} {formatPrice(entry.amount)}</span><Badge tone={TONES[entry.status] || "plain"}>{entry.status}</Badge></span><span className="block break-all text-subtle">{[PROVIDERS[entry.provider], entry.providerRef, dateTime(entry.createdAt)].filter(Boolean).join(", ")}</span>{entry.note && <span className="block">{entry.note}</span>}{entry.status === "unexpected" && !entry.refundId && mayRefund && <button type="button" onClick={() => setForm({ payment: entry })} className="link min-h-10">Refund this payment</button>}</li>)}</ul>
      {data.refunds.length > 0 && <ul className="space-y-3 border-t border-border pt-4 text-sm">{data.refunds.map((refund) => <li key={refund._id}><span className="flex flex-wrap items-center justify-between gap-2"><span className="font-medium">Refund {formatPrice(refund.amount)}</span><Badge tone={TONES[refund.status] || "plain"}>{refund.status}</Badge></span><span className="block text-subtle">{METHODS[refund.method]}, {refund.reason}</span>{refund.problem && <span className="block text-red-700 dark:text-red-400">{refund.problem}</span>}<RefundActions refund={refund} onDone={done} /></li>)}</ul>}
      {data.refundedAmount > 0 && <p className="text-sm">Returned so far: {formatPrice(data.refundedAmount)}</p>}
      <div className="flex flex-wrap gap-3">
        {data.refundable > 0 && mayRefund && <button type="button" onClick={() => setForm({})} className="btn btn-outline">Request refund</button>}
        {data.canReconcile && hasPermission(user, "payments") && <button type="button" onClick={async () => { const result = await send<{ message: string }>("post", `/api/payments/orders/${encodeURIComponent(order.orderId)}/reconcile`, {}, "Checked with PayHere."); if (result) done(); }} className="btn btn-outline">Check with PayHere</button>}
      </div>
      {form && <RefundForm order={order} data={data} payment={form.payment} onClose={() => setForm(null)} onDone={done} />}
    </section>
  );
}
