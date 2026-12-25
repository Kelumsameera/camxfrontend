"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Printer, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import QuoteSheet from "@/app/components/QuoteSheet";
import { send } from "@/lib/admin";
import { DISTRICTS, formatPrice, type Product, type Settings } from "@/lib/shop";
import { QUOTE_STATUS, type Quotation } from "@/lib/quotation";
import { useApi } from "@/lib/useApi";
import { AdminPage, Badge, Field, LoadState } from "../../ui";

export default function QuotePage() {
  const { number } = useParams<{ number: string }>();
  const path = `/api/quotes/${number}`;
  const { data: quote, loading, error, reload, setData } = useApi<Quotation>(path);
  const settings = useApi<Settings>("/api/settings");
  const [revising, setRevising] = useState(false);
  if (!quote) return <AdminPage title="Quotation"><LoadState loading={loading} error={error} retry={reload} /></AdminPage>;
  const open = !["ordered", "closed"].includes(quote.status);
  const editing = quote.status === "requested" || revising;
  const saved = (next: Quotation | null) => { if (next) { setData(next); setRevising(false); } };
  return (
    <AdminPage title={quote.number} actions={<><Badge tone={quote.expired ? "bad" : QUOTE_STATUS[quote.status].tone}>{quote.expired ? "Expired" : QUOTE_STATUS[quote.status].label}</Badge>
      {!editing && <button type="button" onClick={() => window.print()} className="btn btn-outline print:hidden"><Printer size={16} aria-hidden />Print</button>}
      {["sent", "declined"].includes(quote.status) && !revising && <button type="button" onClick={() => setRevising(true)} className="btn btn-outline print:hidden">Change and send again</button>}
      {quote.status === "accepted" && <button type="button" onClick={async () => { if (await send(`post`, `${path}/order`, {}, "Order created")) void reload(); }} className="btn btn-primary print:hidden">Create the order</button>}
      {open && <button type="button" onClick={async () => { if (window.confirm("Close this quotation? The customer can no longer accept it.")) saved(await send<Quotation>("post", `${path}/close`, {}, "Quotation closed")); }} className="btn btn-outline print:hidden">Close</button>}</>}>
      {quote.orderId && <p>Order: <Link href={`/admin/orders/${quote.orderId}`} className="link">{quote.orderId}</Link></p>}
      {editing ? <Editor key={quote.status} quote={quote} onSaved={saved} /> : <div className="max-w-3xl"><p className="mb-4 text-sm text-subtle print:hidden">{quote.customer.email}, {quote.customer.phone}</p><QuoteSheet quote={quote} shop={{ phone: settings.data?.contactPhone || "", email: settings.data?.contactEmail || "", address: settings.data?.contactAddress || "" }} /></div>}
    </AdminPage>
  );
}

function Editor({ quote, onSaved }: { quote: Quotation; onSaved: (quote: Quotation | null) => void }) {
  const [customer, setCustomer] = useState(quote.customer);
  const [items, setItems] = useState(() => quote.items.map((item) => ({ ...item, quantity: String(item.quantity), unitPrice: item.unitPrice === null ? "" : String(item.unitPrice) })));
  const [form, setForm] = useState({ discount: String(quote.discount), delivery: String(quote.delivery), validUntil: quote.validUntil && !quote.expired ? quote.validUntil.slice(0, 10) : "", terms: quote.terms });
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const found = useApi<{ products: Product[] }>(q.trim().length > 1 ? `/api/products?paginated=true&limit=8&q=${encodeURIComponent(q.trim())}` : "");
  const total = items.reduce((sum, item) => sum + (Number(item.unitPrice) || 0) * (Number(item.quantity) || 0), 0) - (Number(form.discount) || 0) + (Number(form.delivery) || 0);
  const edit = (index: number, change: Partial<(typeof items)[number]>) => setItems(items.map((item, at) => (at === index ? { ...item, ...change } : item)));
  const add = (item: { productId: string; variantSku: string; name: string; unitPrice: string }) => { setItems([...items, { ...item, quantity: "1" }]); setQ(""); };

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const sending = ((event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value === "send";
    if (sending && (!items.length || items.some((item) => item.unitPrice === "") || !form.validUntil)) return toast.error("Give every line a price and choose until when they are valid.");
    setBusy(true);
    onSaved(await send<Quotation>("put", `/api/quotes/${quote.number}`, { customer, items: items.map((item) => ({ ...item, quantity: Number(item.quantity), unitPrice: item.unitPrice === "" ? null : Number(item.unitPrice) })), discount: Number(form.discount) || 0, delivery: Number(form.delivery) || 0, terms: form.terms, validUntil: form.validUntil ? `${form.validUntil}T23:59:59+05:30` : null, send: sending }, sending ? "Quotation sent" : "Draft saved"));
    setBusy(false);
  }
  return (
    <form onSubmit={save} className="space-y-6">
      {quote.message && <section className="panel p-5"><h2 className="font-semibold">Message</h2><p className="mt-2 whitespace-pre-line break-words">{quote.message}</p></section>}
      <section className="panel p-5"><h2 className="mb-4 text-lg font-semibold">Items</h2>
        <ul className="space-y-3">{items.map((item, index) => <li key={index} className="grid grid-cols-2 items-end gap-3 rounded-xl bg-muted p-3 sm:grid-cols-[1fr_7rem_10rem_auto]">
          {item.productId ? <p className="col-span-2 self-center sm:col-span-1">{item.name}</p> : <Field label="Description" className="col-span-2 sm:col-span-1"><input required maxLength={200} value={item.name} onChange={(event) => edit(index, { name: event.target.value })} className="field" /></Field>}
          <Field label="Quantity"><input required type="number" min="1" step="1" value={item.quantity} onChange={(event) => edit(index, { quantity: event.target.value })} className="field" /></Field>
          <Field label="Unit price (LKR)"><input type="number" min="0" step="0.01" value={item.unitPrice} onChange={(event) => edit(index, { unitPrice: event.target.value })} className="field" /></Field>
          <button type="button" aria-label={`Remove ${item.name || "line"}`} onClick={() => setItems(items.filter((_, at) => at !== index))} className="icon-btn"><Trash2 size={18} aria-hidden /></button></li>)}</ul>
        <div className="mt-4 flex flex-wrap gap-3"><input type="search" aria-label="Search products to add" placeholder="Search products to add" value={q} onChange={(event) => setQ(event.target.value)} className="field min-w-0 flex-1 basis-60" /><button type="button" onClick={() => add({ productId: "", variantSku: "", name: "", unitPrice: "" })} className="btn btn-outline">Add another line</button></div>
        {q.trim().length > 1 && <ul className="mt-1">{found.data?.products.flatMap((product) => (product.variants?.length ? product.variants.map((variant) => ({ productId: product.productId, variantSku: variant.sku, name: `${product.name}, ${variant.name}`, unitPrice: String(variant.price) })) : [{ productId: product.productId, variantSku: "", name: product.name, unitPrice: String(product.price) }])).map((line) => <li key={`${line.productId}|${line.variantSku}`}><button type="button" onClick={() => add(line)} className="link min-h-10 text-left text-sm">Add {line.name}</button></li>)}</ul>}
      </section>
      <section className="panel p-5"><h2 className="mb-4 text-lg font-semibold">Terms</h2><div className="grid gap-4 sm:grid-cols-3"><Field label="Discount (LKR)"><input type="number" min="0" step="0.01" value={form.discount} onChange={(event) => setForm({ ...form, discount: event.target.value })} className="field" /></Field><Field label="Delivery (LKR)"><input type="number" min="0" step="0.01" value={form.delivery} onChange={(event) => setForm({ ...form, delivery: event.target.value })} className="field" /></Field><Field label="Valid until"><input type="date" value={form.validUntil} onChange={(event) => setForm({ ...form, validUntil: event.target.value })} className="field" /></Field><Field label="Terms and notes for the customer" className="sm:col-span-3"><textarea maxLength={3000} value={form.terms} onChange={(event) => setForm({ ...form, terms: event.target.value })} className="field" /></Field></div></section>
      <section className="panel p-5"><h2 className="mb-4 text-lg font-semibold">Customer</h2><div className="grid gap-4 sm:grid-cols-2">{([["name", "Name"], ["company", "Company"], ["email", "Email"], ["phone", "Phone"], ["address", "Address"], ["city", "City"]] as const).map(([name, label]) => <Field key={name} label={label}><input required={["name", "email", "phone"].includes(name)} type={name === "email" ? "email" : "text"} value={customer[name] || ""} onChange={(event) => setCustomer({ ...customer, [name]: event.target.value })} className="field" /></Field>)}<Field label="District" hint="An address, city and district are needed to create an order."><select value={customer.district || ""} onChange={(event) => setCustomer({ ...customer, district: event.target.value })} className="field"><option value="">Not given</option>{DISTRICTS.map((name) => <option key={name}>{name}</option>)}</select></Field></div></section>
      <div className="flex flex-wrap items-center gap-4"><p className="mr-auto text-lg font-semibold">Total {formatPrice(total)}</p>{quote.status === "requested" && <button disabled={busy} value="draft" className="btn btn-outline">Save draft</button>}<button disabled={busy} value="send" className="btn btn-primary">Send to customer</button></div>
    </form>
  );
}
