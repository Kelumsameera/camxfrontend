"use client";

import { Printer } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import BankTransferVerification, { type BankTransferOrder } from "@/app/components/BankTransferVerification";
import CashCollection, { type CashOrder } from "@/app/components/CashCollection";
import OrderDetails, { StatusPill } from "@/app/components/OrderDetails";
import { hasPermission, useUser } from "@/lib/auth";
import { dateTime, send } from "@/lib/admin";
import { statusLabel, type Order } from "@/lib/orders";
import { useApi } from "@/lib/useApi";
import SerialAssignment from "../SerialAssignment";
import { OrderPayments } from "../../payments-ui";
import { locationName, useLocations } from "../../LocationSelect";
import { AdminPage, Check, Field, LoadState } from "../../ui";

type AdminOrder = Order & BankTransferOrder & CashOrder & { customerPhone?: string };

function StatusForm({ order, onDone }: { order: AdminOrder; onDone: () => void }) {
  const [form, setForm] = useState({ status: "", note: "", courier: "", trackingNumber: "", restock: false });
  const [saving, setSaving] = useState(false);
  const next = order.nextStatuses || [];
  const reversal = form.status === "returned";
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (form.status === "cancelled" && !window.confirm(`Mark this order as ${form.status}? This cannot be undone.`)) return;
    setSaving(true);
    if (await send("put", `/api/orders/${encodeURIComponent(order.orderId)}`, form, `Order marked as ${statusLabel(form.status).toLowerCase()}.`)) { setForm({ status: "", note: "", courier: "", trackingNumber: "", restock: false }); onDone(); }
    setSaving(false);
  }
  if (!next.length) return <p className="text-sm text-subtle">{["BANK_TRANSFER", "CARD"].includes(order.paymentMethod) && order.paymentStatus !== "Paid" ? "Waiting for payment." : "No further status changes."}</p>;
  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Move to"><select required value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} className="field"><option value="" disabled>Choose a status</option>{next.map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}</select></Field>
      {form.status === "shipped" && <><Field label="Courier"><input maxLength={100} value={form.courier} onChange={(event) => setForm({ ...form, courier: event.target.value })} className="field" /></Field><Field label="Tracking number"><input maxLength={100} value={form.trackingNumber} onChange={(event) => setForm({ ...form, trackingNumber: event.target.value })} className="field" /></Field></>}
      {reversal && <Check label="Put the items back in stock" checked={form.restock} onChange={(restock) => setForm({ ...form, restock })} />}
      {form.status && !["cancelled"].includes(form.status) && <Field label="Internal note (optional)"><textarea maxLength={500} value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} className="field min-h-20" /></Field>}
      <button disabled={saving || !form.status} className="btn btn-primary w-full">{saving ? "Saving…" : "Update status"}</button>
    </form>
  );
}

export default function AdminOrderPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const user = useUser();
  const locations = useLocations();
  const path = `/api/orders/${orderId}`;
  const { data: order, loading, error, reload } = useApi<AdminOrder>(path);
  if (!order) return <AdminPage title="Order"><LoadState loading={loading} error={error} retry={reload} /></AdminPage>;
  const phone = order.phone || order.customerPhone;
  return (
    <AdminPage title={order.orderId} actions={<Link href={`/admin/orders/${orderId}/invoice`} className="btn btn-outline print:hidden"><Printer size={16} aria-hidden />Invoice</Link>}>
      <p className="flex flex-wrap items-center gap-3 text-subtle print:hidden"><Link href="/admin/orders" className="link">All orders</Link><StatusPill status={order.status} />{dateTime(order.createdAt)}</p>
      {error && <p role="alert">{error}</p>}
      <div className="grid gap-8 xl:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-8"><OrderDetails order={{ ...order, name: order.name || order.customerName || "" }} placeName={locations.length > 1 ? (code) => locationName(locations, code) : undefined} />{order.notes && <section><h2 className="font-semibold">Customer note</h2><p className="mt-1 whitespace-pre-line text-subtle">{order.notes}</p></section>}</div>
        <div className="space-y-6 print:hidden">
          <section className="panel p-5"><h2 className="mb-3 font-semibold">Customer</h2><p>{order.name || order.customerName}</p>{order.email && !order.email.endsWith("@store.local") && <a href={`mailto:${order.email}`} className="link block break-all">{order.email}</a>}{phone && phone !== "N/A" && <a href={`tel:${phone}`} className="link block">{phone}</a>}</section>
          {order.returnRequest?.status === "Requested" && <section className="panel p-5"><h2 className="font-semibold">Return requested</h2><p className="mt-2 text-sm">{order.returnRequest.reason}</p><p className="mt-2 text-sm text-subtle">Accept or decline it in <Link href={`/admin/support?q=${order.orderId}`} className="link">Support</Link>, so the customer gets a return number and instructions.</p><button type="button" onClick={async () => { if (await send("patch", `${path}/return/reject`, {}, "Return declined.")) reload(); }} className="btn btn-outline mt-4 w-full">Decline return</button></section>}
          <section className="panel p-5"><h2 className="mb-4 font-semibold">Status</h2><StatusForm order={order} onDone={reload} /></section>
          {hasPermission(user, "orders") && <SerialAssignment order={order} onDone={reload} />}
          <BankTransferVerification order={order} onDone={reload} />
          <CashCollection order={order} onDone={reload} />
          <OrderPayments key={`${order.paymentStatus}-${order.status}`} order={order} onDone={reload} />
          <section className="panel p-5"><h2 className="font-semibold">History</h2><ol className="mt-3 space-y-3 text-sm">{[{ status: "pending", at: order.createdAt, note: "Order placed", actorEmail: "" }, ...(order.statusHistory || []).filter((entry) => entry.status !== "pending")].map((entry, index) => <li key={index}><span className="font-medium">{statusLabel(entry.status)}</span> <span className="text-subtle">{dateTime(entry.at)}</span>{entry.note && <span className="block">{entry.note}</span>}{entry.actorEmail && <span className="block break-all text-subtle">{entry.actorEmail}</span>}</li>)}</ol></section>
        </div>
      </div>
    </AdminPage>
  );
}
