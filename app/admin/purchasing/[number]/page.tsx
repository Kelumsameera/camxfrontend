"use client";

import { Printer } from "lucide-react";
import { useParams } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { dateTime, send } from "@/lib/admin";
import { formatDay, formatPrice } from "@/lib/shop";
import { PURCHASE_STATUS, splitSerials, type Purchase, type Supplier } from "@/lib/stock";
import { useApi } from "@/lib/useApi";
import LocationSelect, { useLocations } from "../../LocationSelect";
import { AdminPage, Badge, DataTable, Field, LoadState } from "../../ui";
import PurchaseForm from "../PurchaseForm";

function Receive({ order, onDone }: { order: Purchase; onDone: () => void }) {
  const left = order.items.filter((item) => item.received < item.quantity);
  const [lines, setLines] = useState(() => left.map((item) => ({ quantity: String(item.quantity - item.received), unitCost: String(item.unitCost), serials: "" })));
  const [form, setForm] = useState({ supplierInvoice: "", note: "", location: "main" });
  const locations = useLocations();
  const [busy, setBusy] = useState(false);
  const key = useRef(""); // Kept until it succeeds, so a retry after a lost answer cannot add the goods twice.
  const edit = (index: number, change: Partial<(typeof lines)[number]>) => setLines(lines.map((line, at) => (at === index ? { ...line, ...change } : line)));
  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    key.current ||= crypto.randomUUID();
    const items = left.map((item, index) => ({ productId: item.productId, variantSku: item.variantSku, quantity: Number(lines[index].quantity) || 0, unitCost: Number(lines[index].unitCost), serials: splitSerials(lines[index].serials) })).filter((item) => item.quantity);
    if (await send("post", `/api/purchasing/orders/${order.number}/receive`, { ...form, key: key.current, items }, "Stock updated")) onDone();
    setBusy(false);
  }
  return (
    <form onSubmit={save} className="panel space-y-5 p-5 print:hidden"><h2 className="text-lg font-semibold">Receive goods</h2>
      <ul className="space-y-3">{left.map((item, index) => { const tracked = order.tracked?.includes(item.productId); return <li key={`${item.productId}|${item.variantSku}`} className="grid gap-3 rounded-xl bg-muted p-3 sm:grid-cols-[1fr_8rem_10rem]"><p className="self-center">{item.name}<span className="block text-sm text-subtle">{item.quantity - item.received} still to come</span></p><Field label="Arrived"><input type="number" min="0" max={item.quantity - item.received} step="1" value={lines[index].quantity} onChange={(event) => edit(index, { quantity: event.target.value })} className="field" /></Field><Field label="Unit cost (LKR)"><input type="number" min="0" step="0.01" required value={lines[index].unitCost} onChange={(event) => edit(index, { unitCost: event.target.value })} className="field" /></Field>
        {tracked && <Field label={`Serial numbers (${splitSerials(lines[index].serials).length} of ${Number(lines[index].quantity) || 0})`} hint="One per line. You can scan them." className="sm:col-span-3"><textarea value={lines[index].serials} onChange={(event) => edit(index, { serials: event.target.value })} className="field" /></Field>}</li>; })}</ul>
      <div className="grid gap-4 sm:grid-cols-2"><LocationSelect label="Put into the stock of" value={form.location} onChange={(location) => setForm({ ...form, location })} locations={locations} /><Field label="Supplier's invoice number"><input maxLength={100} value={form.supplierInvoice} onChange={(event) => setForm({ ...form, supplierInvoice: event.target.value })} className="field" /></Field><Field label="Note"><input maxLength={1000} value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} className="field" /></Field></div>
      <button disabled={busy} className="btn btn-primary">Add to stock</button>
    </form>
  );
}

export default function PurchasePage() {
  const { number } = useParams<{ number: string }>();
  const path = `/api/purchasing/orders/${number}`;
  const { data: order, loading, error, reload } = useApi<Purchase>(path);
  const suppliers = useApi<Supplier[]>("/api/purchasing/suppliers");
  if (!order) return <AdminPage title="Purchase order"><LoadState loading={loading} error={error} retry={reload} /></AdminPage>;
  const move = async (status: string, question?: string) => { if ((!question || window.confirm(question)) && await send("post", `${path}/status`, { status })) void reload(); };
  const open = ["ordered", "partial"].includes(order.status);
  return (
    <AdminPage title={order.number} actions={<><Badge tone={PURCHASE_STATUS[order.status].tone}>{PURCHASE_STATUS[order.status].label}</Badge>
      <button type="button" onClick={() => window.print()} className="btn btn-outline print:hidden"><Printer size={16} aria-hidden />Print</button>
      {(open || order.status === "draft") && <button type="button" onClick={() => move("cancelled", "Cancel this purchase order? Goods already received stay in stock.")} className="btn btn-outline print:hidden">Cancel order</button>}
      {order.status === "draft" && <button type="button" onClick={() => move("ordered", "Mark as ordered? It can no longer be edited.")} className="btn btn-primary print:hidden">Mark as ordered</button>}</>}>
      {order.status === "draft" && suppliers.data ? <PurchaseForm suppliers={suppliers.data} order={order} onSaved={() => void reload()} /> : <>
        <p>{order.supplierName}{order.expectedAt && <span className="text-subtle">, expected {formatDay(order.expectedAt)}</span>}</p>{order.notes && <p className="whitespace-pre-line text-subtle">{order.notes}</p>}
        <DataTable label="Ordered products" head={["Product", "Ordered", "Received", "Unit cost", "Amount"]}>{order.items.map((item) => <tr key={`${item.productId}|${item.variantSku}`}><td>{item.name}</td><td>{item.quantity}</td><td>{item.received}</td><td>{formatPrice(item.unitCost)}</td><td>{formatPrice(item.unitCost * item.quantity)}</td></tr>)}</DataTable>
      </>}
      {open && <Receive key={order.receipts?.length} order={order} onDone={() => void reload()} />}
      {Boolean(order.receipts?.length) && <section><h2 className="mb-3 text-lg font-semibold">Goods received</h2><ul className="space-y-3">{order.receipts!.map((receipt) => <li key={receipt.number} className="panel p-5 text-sm"><p><strong className="font-semibold">{receipt.number}</strong> <span className="text-subtle">{dateTime(receipt.createdAt)}, {receipt.receivedBy}{receipt.supplierInvoice && `, invoice ${receipt.supplierInvoice}`}</span></p><ul className="mt-2 space-y-1">{receipt.items.map((item, index) => <li key={index}>{item.quantity} × {item.name} at {formatPrice(item.unitCost)}{item.serials.length > 0 && <span className="block break-words text-subtle">{item.serials.join(", ")}</span>}</li>)}</ul>{receipt.note && <p className="mt-2 text-subtle">{receipt.note}</p>}</li>)}</ul></section>}
    </AdminPage>
  );
}
