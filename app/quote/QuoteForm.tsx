"use client";

import axios from "axios";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Trash2 } from "lucide-react";
import { apiUrl } from "@/lib/api";
import { useUser } from "@/lib/auth";
import { getCart, useCart } from "@/lib/bag";
import { errorMessage } from "@/lib/errors";
import { DISTRICTS, type Product } from "@/lib/shop";
import { QUOTE_KINDS } from "@/lib/quotation";
import { useApi } from "@/lib/useApi";

type Line = { productId: string; variantSku: string; name: string; quantity: number };
const same = (a: Line, b: Line) => a.productId === b.productId && a.variantSku === b.variantSku;

export default function QuoteForm({ first }: { first?: Line }) {
  const user = useUser();
  const cart = useCart();
  const [lines, setLines] = useState<Line[]>(first ? [first] : []);
  const [q, setQ] = useState("");
  const [state, setState] = useState<{ busy?: boolean; error?: string; done?: { number: string; key: string; email: string } }>({});
  const found = useApi<{ products: Product[] }>(q.trim().length > 1 ? `/api/products?paginated=true&limit=6&q=${encodeURIComponent(q.trim())}` : "");
  const add = (line: Line) => setLines((current) => (current.some((entry) => same(entry, line)) ? current : [...current, line].slice(0, 50)));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    if (!lines.length && values.message.trim().length < 10) return setState({ error: "Add products or describe what you need." });
    setState({ busy: true });
    try { const { data } = await axios.post<{ number: string; key: string }>(apiUrl("/api/quotes"), { ...values, items: lines.map(({ productId, variantSku, quantity }) => ({ productId, variantSku, quantity })) }); setState({ done: { ...data, email: values.email } }); window.scrollTo(0, 0); }
    catch (error) { setState({ error: errorMessage(error, "Unable to send your request. Please try again.") }); }
  }
  if (state.done) return <section role="status" className="mt-10 rounded-3xl bg-muted p-8"><h2 className="text-xl font-semibold">Your request was sent</h2><p className="mt-2 text-subtle">Number {state.done.number}. We will email {state.done.email} when the prices are ready.</p><Link href={`/quote/${state.done.number}?key=${state.done.key}`} className="btn btn-primary mt-6">View your request</Link></section>;
  const names = user?.name || "";
  return (
    <form onSubmit={submit} className="mt-10 space-y-10">
      <section><h2 className="mb-4 text-xl font-semibold">Products</h2>
        {lines.length > 0 && <ul className="mb-4 divide-y divide-border border-y border-border">{lines.map((line, index) => <li key={`${line.productId}|${line.variantSku}`} className="flex items-center gap-3 py-3"><span className="min-w-0 flex-1">{line.name}</span><input type="number" required min={1} max={100000} step={1} aria-label={`Quantity of ${line.name}`} value={line.quantity || ""} onChange={(event) => setLines(lines.map((entry, at) => (at === index ? { ...entry, quantity: Number(event.target.value) } : entry)))} className="field w-24" /><button type="button" aria-label={`Remove ${line.name}`} onClick={() => setLines(lines.filter((_, at) => at !== index))} className="icon-btn"><Trash2 size={18} aria-hidden /></button></li>)}</ul>}
        <label className="field-label" htmlFor="quote-search">Add a product</label><input id="quote-search" type="search" value={q} onChange={(event) => setQ(event.target.value)} placeholder="Search by name or brand" className="field" />
        {q.trim().length > 1 && found.data && <ul className="mt-2">{found.data.products.length ? found.data.products.flatMap((product) => (product.variants?.length ? product.variants.map((variant) => ({ productId: product.productId, variantSku: variant.sku, name: `${product.name}, ${variant.name}`, quantity: 1 })) : [{ productId: product.productId, variantSku: "", name: product.name, quantity: 1 }])).map((line) => <li key={`${line.productId}|${line.variantSku}`}><button type="button" onClick={() => { add(line); setQ(""); }} className="link min-h-10 text-left text-sm">Add {line.name}</button></li>) : <li className="py-2 text-sm text-subtle">Nothing found. Describe it in the message instead.</li>}</ul>}
        {cart.length > 0 && <button type="button" onClick={() => getCart().forEach((item) => add({ productId: item.productId || item._id, variantSku: item.variantSku || "", name: [item.name, item.variantName].filter(Boolean).join(", "), quantity: item.quantity }))} className="btn btn-outline mt-4">Add everything in my cart</button>}
      </section>
      <section key={user?.email || "guest"}><h2 className="mb-4 text-xl font-semibold">Your details</h2><div className="grid gap-4 sm:grid-cols-2">
        <label className="field-label">Type of request<select name="kind" className="field mt-1.5">{Object.entries(QUOTE_KINDS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label className="field-label">Company (optional)<input name="company" maxLength={150} autoComplete="organization" className="field mt-1.5" /></label>
        <label className="field-label">Name<input name="name" required maxLength={100} autoComplete="name" defaultValue={names} className="field mt-1.5" /></label>
        <label className="field-label">Email<input name="email" type="email" required maxLength={254} autoComplete="email" defaultValue={user?.email} className="field mt-1.5" /></label>
        <label className="field-label">Phone<input name="phone" type="tel" required maxLength={20} pattern="\+?[\d\s\(\)\-]{9,20}" title="Enter a phone number with at least 9 digits" autoComplete="tel" className="field mt-1.5" /></label>
        <label className="field-label">District (optional)<select name="district" defaultValue="" className="field mt-1.5"><option value="">Choose</option>{DISTRICTS.map((name) => <option key={name}>{name}</option>)}</select></label>
        <label className="field-label">Address (optional)<input name="address" maxLength={300} autoComplete="street-address" className="field mt-1.5" /></label>
        <label className="field-label">City (optional)<input name="city" maxLength={80} autoComplete="address-level2" className="field mt-1.5" /></label>
        <label className="field-label sm:col-span-2">Message<textarea name="message" maxLength={3000} placeholder="Site, quantities, installation or anything else we should know" className="field mt-1.5" /></label>
      </div></section>
      {state.error && <p role="alert" className="text-red-700 dark:text-red-400">{state.error}</p>}
      <button disabled={state.busy} className="btn btn-primary">{state.busy ? "Sending…" : "Send request"}</button>
    </form>
  );
}
