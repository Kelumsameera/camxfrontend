"use client";

import axios from "axios";
import { Minus, Plus, Printer, X } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { apiUrl, buildApiHeaders } from "@/lib/api";
import { checkoutHeaders, clearCheckoutAttempt } from "@/lib/checkout";
import { getCollection } from "@/lib/collections";
import { errorMessage } from "@/lib/errors";
import type { Order } from "@/lib/orders";
import { formatPrice, isRemoteUnknown, nameOf, safeImage, type Product } from "@/lib/shop";
import { Field, LoadState } from "../ui";
import POSReceipt from "./POSReceipt";

// One sellable thing: a product, or one option of a product.
type Item = { key: string; productId: string; variantSku?: string; name: string; option: string; price: number; stock: number; image: string; category: string; codes: string[] };
type PaidOrder = Order & { customerPhone?: string; discountPercent?: number };

const itemsOf = (product: Product): Item[] => {
  const base = { productId: product.productId, name: product.name, category: nameOf(product.category) || "Other" };
  if (product.variants?.length) return product.variants.map((option) => ({ ...base, key: `${product.productId}/${option.sku}`, variantSku: option.sku, option: option.name, price: option.price, stock: option.stock, image: option.image || product.images[0], codes: [option.sku] }));
  return [{ ...base, key: product.productId, option: "", price: product.price, stock: product.stock, image: product.images[0], codes: [product.sku, product.barcode, product.productId].filter((code): code is string => Boolean(code)) }];
};

export default function PosPage() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [discount, setDiscount] = useState("");
  const [customer, setCustomer] = useState({ name: "", phone: "" });
  const [received, setReceived] = useState("");
  const [paid, setPaid] = useState<PaidOrder | null>(null);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);

  const load = useCallback(async () => {
    try { setItems((await getCollection<Product>(apiUrl("/api/products"), { headers: buildApiHeaders() })).data.filter((product) => product.isAvailable !== false && product.isPublished !== false).flatMap(itemsOf).filter((item) => item.stock > 0)); setError(""); }
    catch (failure) { setError(errorMessage(failure, "Unable to load products.")); }
  }, []);
  useEffect(() => { queueMicrotask(load); }, [load]);

  const categories = useMemo(() => [...new Set((items || []).map((item) => item.category))].sort(), [items]);
  const shown = useMemo(() => { const q = search.trim().toLowerCase(); return (items || []).filter((item) => (!category || item.category === category) && `${item.name} ${item.option} ${item.codes.join(" ")}`.toLowerCase().includes(q)); }, [items, search, category]);
  const lines = (items || []).filter((item) => cart[item.key]).map((item) => ({ ...item, quantity: cart[item.key] }));
  const percent = Math.min(100, Math.max(0, Number(discount) || 0));
  const subtotal = lines.reduce((sum, line) => sum + Math.round(line.price * 100) * line.quantity, 0) / 100;
  const discountAmount = Math.round((Math.round(subtotal * 100) * percent) / 100) / 100;
  const total = Math.round((subtotal - discountAmount) * 100) / 100;
  const change = Number(received) - total;

  function setQuantity(item: Item, quantity: number) {
    if (quantity > item.stock) return toast.error(`Only ${item.stock} of ${item.name} in stock.`);
    setCart((current) => ({ ...current, [item.key]: Math.max(0, quantity) }));
  }
  // A barcode scanner types the code and presses Enter.
  function scan(event: FormEvent) {
    event.preventDefault();
    const code = search.trim().toLowerCase();
    const match = items?.find((item) => item.codes.some((value) => value.toLowerCase() === code)) || (shown.length === 1 ? shown[0] : undefined);
    if (!code || !match) return toast.error("No product has that code.");
    setQuantity(match, (cart[match.key] || 0) + 1);
    setSearch("");
  }
  async function checkout() {
    if (busy.current || !lines.length) return;
    busy.current = true;
    setSaving(true);
    try {
      const payload = { items: lines.map(({ productId, variantSku, quantity }) => ({ productId, variantSku, quantity })), expectedTotal: total, paymentMethod: "CASH", customerName: customer.name.trim() || "Walk-in customer", customerPhone: customer.phone.trim(), discountPercent: percent };
      const { data } = await axios.post<{ order: PaidOrder }>(apiUrl("/api/orders/pos/checkout"), payload, { headers: await checkoutHeaders("pos", payload) });
      clearCheckoutAttempt("pos");
      setPaid(data.order);
    } catch (failure) { toast.error(errorMessage(failure, "Unable to complete the sale.")); void load(); }
    finally { busy.current = false; setSaving(false); }
  }
  function newSale() { setPaid(null); setCart({}); setDiscount(""); setReceived(""); setCustomer({ name: "", phone: "" }); void load(); }

  if (paid) return (
    <div className="mx-auto max-w-md space-y-6 p-6 print:p-0">
      <div role="status" className="text-center print:hidden"><h1 className="text-2xl font-semibold">Sale complete</h1><p className="mt-1 text-subtle">{paid.orderId}</p>{Number(received) >= paid.total && <p className="mt-3 text-xl">Change to give: <strong>{formatPrice(Number(received) - paid.total)}</strong></p>}<div className="mt-5 flex justify-center gap-3"><button type="button" onClick={() => window.print()} className="btn btn-outline"><Printer size={16} aria-hidden />Print receipt</button><button type="button" autoFocus onClick={newSale} className="btn btn-primary">New sale</button></div></div>
      <POSReceipt cart={paid.items.map((line) => ({ productId: `${line.productId}/${line.variantSku || ""}`, name: line.variantName ? `${line.name} (${line.variantName})` : line.name, price: line.unitPrice, cartQuantity: line.quantity }))} subTotal={paid.subtotal} discountAmount={paid.discountGiven || 0} grandTotal={paid.total} customerName={paid.customerName || ""} customerPhone={paid.customerPhone} paymentMethod={paid.paymentMethod} orderId={paid.orderId} discountPercent={paid.discountPercent} createdAt={paid.createdAt} />
    </div>
  );

  return (
    <div className="grid lg:h-dvh lg:grid-cols-[1fr_24rem]">
      <div className="min-w-0 space-y-4 p-4 sm:p-6 lg:overflow-y-auto">
        <h1 className="text-2xl font-semibold tracking-tight">Point of sale</h1>
        <form onSubmit={scan} className="flex flex-wrap gap-3"><input autoFocus type="search" aria-label="Search or scan" placeholder="Search, or scan a barcode" value={search} onChange={(event) => setSearch(event.target.value)} className="field min-w-0 flex-1 basis-60" /><select aria-label="Category" value={category} onChange={(event) => setCategory(event.target.value)} className="field w-auto max-w-full"><option value="">All categories</option>{categories.map((name) => <option key={name}>{name}</option>)}</select></form>
        <LoadState loading={!items} error={error} retry={load} />
        {items && (shown.length ? <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-5">{shown.map((item) => { const src = safeImage(item.image); return <li key={item.key}><button type="button" onClick={() => setQuantity(item, (cart[item.key] || 0) + 1)} className={`panel flex h-full w-full flex-col p-3 text-left hover:border-foreground/40 ${cart[item.key] ? "ring-2 ring-secondary" : ""}`}><Image src={src} alt="" width={200} height={200} unoptimized={isRemoteUnknown(src)} className="aspect-square w-full rounded-lg bg-white object-contain" /><span className="mt-2 flex-1 text-sm font-medium">{item.name}{item.option && <span className="block font-normal text-subtle">{item.option}</span>}</span><span className="mt-2 text-sm font-semibold">{formatPrice(item.price)}</span><span className="text-sm text-subtle">{item.stock} in stock</span></button></li>; })}</ul> : <p className="py-14 text-center text-subtle">No products match.</p>)}
      </div>
      <section aria-label="Current sale" className="flex flex-col border-t border-border bg-card lg:min-h-0 lg:border-l lg:border-t-0">
        <div className="flex items-center justify-between p-4"><h2 className="text-lg font-semibold">Current sale</h2>{lines.length > 0 && <button type="button" onClick={() => { if (window.confirm("Clear this sale?")) setCart({}); }} className="link min-h-10">Clear</button>}</div>
        <ul className="flex-1 divide-y divide-border overflow-y-auto border-y border-border px-4 lg:min-h-24">{lines.length ? lines.map((line) => <li key={line.key} className="py-3 text-sm"><div className="flex justify-between gap-3"><span className="font-medium">{line.name}{line.option && <span className="font-normal text-subtle">, {line.option}</span>}</span><span className="whitespace-nowrap font-medium tabular-nums">{formatPrice(line.price * line.quantity)}</span></div><div className="mt-1 flex items-center"><button type="button" aria-label={`One less ${line.name}`} onClick={() => setQuantity(line, line.quantity - 1)} className="icon-btn"><Minus size={16} /></button><span aria-label="Quantity" className="w-8 text-center">{line.quantity}</span><button type="button" aria-label={`One more ${line.name}`} onClick={() => setQuantity(line, line.quantity + 1)} className="icon-btn"><Plus size={16} /></button><button type="button" aria-label={`Remove ${line.name}`} onClick={() => setQuantity(line, 0)} className="icon-btn ml-auto"><X size={16} /></button></div></li>) : <li className="py-10 text-center text-subtle">Choose a product to start.</li>}</ul>
        <div className="space-y-3 p-4">
          <div className="grid grid-cols-2 gap-3"><Field label="Customer"><input maxLength={100} placeholder="Walk-in" value={customer.name} onChange={(event) => setCustomer({ ...customer, name: event.target.value })} className="field" /></Field><Field label="Phone"><input type="tel" maxLength={20} value={customer.phone} onChange={(event) => setCustomer({ ...customer, phone: event.target.value })} className="field" /></Field><Field label="Discount (%)"><input type="number" min="0" max="100" step="0.01" value={discount} onChange={(event) => setDiscount(event.target.value)} className="field" /></Field><Field label="Cash received"><input type="number" min="0" step="0.01" value={received} onChange={(event) => setReceived(event.target.value)} className="field" /></Field></div>
          <dl className="space-y-1 text-sm"><div className="flex justify-between"><dt>Subtotal</dt><dd className="tabular-nums">{formatPrice(subtotal)}</dd></div>{discountAmount > 0 && <div className="flex justify-between"><dt>Discount</dt><dd className="tabular-nums">−{formatPrice(discountAmount)}</dd></div>}<div className="flex justify-between text-lg font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatPrice(total)}</dd></div>{received && lines.length > 0 && <div className="flex justify-between"><dt>{change >= 0 ? "Change" : "Still to pay"}</dt><dd className="tabular-nums">{formatPrice(Math.abs(change))}</dd></div>}</dl>
          <button type="button" disabled={saving || !lines.length || (received !== "" && change < 0)} onClick={checkout} className="btn btn-primary w-full">{saving ? "Saving…" : `Take cash ${formatPrice(total)}`}</button>
        </div>
      </section>
    </div>
  );
}
