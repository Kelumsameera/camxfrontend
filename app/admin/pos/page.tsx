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
import { canvasDraw, encodeReceipt, receiptLines } from "@/lib/escpos";
import { getPrinter, printBytes } from "@/lib/printer";
import { sameCode, useScanner } from "@/lib/scanner";
import { formatPrice, isRemoteUnknown, nameOf, safeImage, type Product } from "@/lib/shop";
import { splitSerials, type ReceiptSettings, type Till } from "@/lib/stock";
import { useApi } from "@/lib/useApi";
import { locationName, useLocations } from "../LocationSelect";
import { Field, LoadState, Tabs } from "../ui";
import POSReceipt from "./POSReceipt";
import PrinterPanel from "./PrinterPanel";
import { OpenTill, TillModal, TillSummary } from "./TillPanel";

// One sellable thing: a product, or one option of a product.
type Item = { key: string; productId: string; variantSku?: string; name: string; option: string; price: number; stock: number; image: string; category: string; codes: string[]; trackSerials: boolean };
const LOADING = "The products are still loading. Scan again in a moment.";
type PaidOrder = Order & { customerPhone?: string; discountPercent?: number };

const itemsOf = (product: Product): Item[] => {
  const base = { productId: product.productId, name: product.name, category: nameOf(product.category) || "Other", trackSerials: Boolean(product.trackSerials) };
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
  const [serials, setSerials] = useState<Record<string, string>>({});
  const [method, setMethod] = useState<"CASH" | "CARD">("CASH");
  const session = useApi<{ session: Till | null }>("/api/pos/session");
  const receipt = useApi<ReceiptSettings>("/api/pos/receipt");
  const [panel, setPanel] = useState(false);
  const [ended, setEnded] = useState<Till | null>(null);
  const till = session.data?.session;
  const locations = useLocations();
  const branch = till?.location;
  const branchDetails = branch && branch !== "main" ? locations.find((entry) => entry.code === branch) : undefined;
  const [received, setReceived] = useState("");
  const [printing, setPrinting] = useState(false);
  const [paid, setPaid] = useState<PaidOrder | null>(null);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);

  const load = useCallback(async () => {
    if (!branch) return;
    try {
      const [products, held] = await Promise.all([getCollection<Product>(apiUrl("/api/products"), { headers: buildApiHeaders() }), axios.get<{ complete: boolean; levels: [string, string, number][] }>(apiUrl("/api/pos/stock"))]);
      // A till sells what its own branch has. For the main store only the products that are also elsewhere are listed.
      const levels = new Map(held.data.levels.map(([productId, sku, quantity]) => [`${productId}|${sku}`, quantity]));
      const here = (item: Item) => levels.get(`${item.productId}|${item.variantSku || ""}`) ?? (held.data.complete ? 0 : item.stock);
      setItems(products.data.filter((product) => product.isAvailable !== false && product.isPublished !== false).flatMap(itemsOf).map((item) => ({ ...item, stock: here(item) })).filter((item) => item.stock > 0));
      setError("");
    }
    catch (failure) { setError(errorMessage(failure, "Unable to load products.")); }
  }, [branch]);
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
  const add = (item: Item) => setQuantity(item, (cart[item.key] || 0) + 1);
  const withCode = (code: string) => items?.find((item) => item.codes.some((value) => sameCode(value, code)));
  // Works while no field is focused; the search field handles its own scans below.
  useScanner((code) => { if (!till || paid || ended) return; if (!items) return void toast.error(LOADING); const match = withCode(code); if (match) add(match); else toast.error(`No product here has the code ${code}.`); });
  function scan(event: FormEvent) {
    event.preventDefault();
    if (!items) return toast.error(LOADING);
    const code = search.trim();
    const match = withCode(code) || (shown.length === 1 ? shown[0] : undefined);
    if (!code || !match) return toast.error("No product has that code.");
    add(match);
    setSearch("");
  }
  async function printReceipt(order: PaidOrder, afterSale = false) {
    const printer = getPrinter();
    if (!printer || !receipt.data) { if (!afterSale) window.print(); return; }
    const { width } = receipt.data;
    const cash = order.paymentMethod === "CASH";
    const drawer = afterSale && cash && printer.drawer;
    if (afterSale && !printer.automatic && !drawer) return;
    const bytes = encodeReceipt(afterSale && !printer.automatic ? [] : receiptLines(order, receipt.data, { received: cash ? Number(received) : 0, branch: branchDetails }), width, { draw: canvasDraw(width), openDrawer: drawer });
    try { await printBytes(printer, bytes); }
    catch (problem) { toast.error(`${problem instanceof Error ? problem.message : "The receipt could not be printed."} The sale is saved.`); if (!afterSale) window.print(); }
  }
  async function checkout() {
    if (busy.current || !lines.length) return;
    busy.current = true;
    setSaving(true);
    try {
      const payload = { items: lines.map(({ key, productId, variantSku, quantity }) => ({ productId, variantSku, quantity, ...(serials[key] && { serials: splitSerials(serials[key]) }) })), expectedTotal: total, paymentMethod: method, customerName: customer.name.trim() || "Walk-in customer", customerPhone: customer.phone.trim(), discountPercent: percent };
      const { data } = await axios.post<{ order: PaidOrder }>(apiUrl("/api/orders/pos/checkout"), payload, { headers: await checkoutHeaders("pos", payload) });
      clearCheckoutAttempt("pos");
      setPaid(data.order);
      void printReceipt(data.order, true);
      void session.reload();
    } catch (failure) { toast.error(errorMessage(failure, "Unable to complete the sale.")); void load(); }
    finally { busy.current = false; setSaving(false); }
  }
  function newSale() { setPaid(null); setCart({}); setDiscount(""); setReceived(""); setSerials({}); setMethod("CASH"); setCustomer({ name: "", phone: "" }); void load(); }

  if (ended) return <div className="mx-auto max-w-md space-y-5 p-6"><h1 className="text-2xl font-semibold">Till closed</h1><TillSummary till={ended} /><button type="button" onClick={() => { setEnded(null); session.setData({ session: null }); }} className="btn btn-primary print:hidden">Done</button></div>;
  if (!session.data) return <div className="p-6"><LoadState loading={session.loading} error={session.error} retry={session.reload} /></div>;
  if (!till && !paid) return <OpenTill onOpen={(next) => session.setData({ session: next })} />;
  if (paid) return (
    <div className="mx-auto max-w-md space-y-6 p-6 print:p-0">
      <div role="status" className="text-center print:hidden"><h1 className="text-2xl font-semibold">Sale complete</h1><p className="mt-1 text-subtle">{paid.orderId}</p>{paid.paymentMethod === "CASH" && Number(received) >= paid.total && <p className="mt-3 text-xl">Change to give: <strong>{formatPrice(Number(received) - paid.total)}</strong></p>}<div className="mt-5 flex justify-center gap-3"><button type="button" onClick={() => printReceipt(paid)} className="btn btn-outline"><Printer size={16} aria-hidden />Print receipt</button><button type="button" autoFocus onClick={newSale} className="btn btn-primary">New sale</button></div></div>
      {receipt.data && <><style>{`@page { size: ${receipt.data.width}mm auto; margin: 4mm; }`}</style><POSReceipt order={paid} settings={receipt.data} branch={branchDetails} received={paid.paymentMethod === "CASH" ? Number(received) : 0} /></>}
    </div>
  );

  return (
    <div className="grid lg:h-dvh lg:grid-cols-[1fr_24rem]">
      <div className="min-w-0 space-y-4 p-4 sm:p-6 lg:overflow-y-auto">
        <div className="flex items-center justify-between gap-3"><h1 className="text-2xl font-semibold tracking-tight">Point of sale{locations.length > 1 && <span className="block text-sm font-normal text-subtle">{locationName(locations, branch)}</span>}</h1><div className="flex gap-2"><button type="button" onClick={() => setPrinting(true)} className="btn btn-outline"><Printer size={16} aria-hidden />Printer</button><button type="button" onClick={() => setPanel(true)} className="btn btn-outline">Till</button></div></div>
        {printing && <PrinterPanel width={receipt.data?.width || 80} onClose={() => setPrinting(false)} />}
        {panel && till && <TillModal till={till} onChange={(next) => session.setData({ session: next })} onClose={() => setPanel(false)} onEnded={(next) => { setPanel(false); setEnded(next); }} />}
        <form onSubmit={scan} className="flex flex-wrap gap-3"><input autoFocus type="search" aria-label="Search or scan" placeholder="Search, or scan a barcode" value={search} onChange={(event) => setSearch(event.target.value)} className="field min-w-0 flex-1 basis-60" /><select aria-label="Category" value={category} onChange={(event) => setCategory(event.target.value)} className="field w-auto max-w-full"><option value="">All categories</option>{categories.map((name) => <option key={name}>{name}</option>)}</select></form>
        <LoadState loading={!items} error={error} retry={load} />
        {items && (shown.length ? <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-5">{shown.map((item) => { const src = safeImage(item.image); return <li key={item.key}><button type="button" onClick={() => add(item)} className={`panel flex h-full w-full flex-col p-3 text-left hover:border-foreground/40 ${cart[item.key] ? "ring-2 ring-secondary" : ""}`}><Image src={src} alt="" width={200} height={200} unoptimized={isRemoteUnknown(src)} className="aspect-square w-full rounded-lg bg-white object-contain" /><span className="mt-2 flex-1 text-sm font-medium">{item.name}{item.option && <span className="block font-normal text-subtle">{item.option}</span>}</span><span className="mt-2 text-sm font-semibold">{formatPrice(item.price)}</span><span className="text-sm text-subtle">{item.stock} in stock</span></button></li>; })}</ul> : <p className="py-14 text-center text-subtle">No products match.</p>)}
      </div>
      <section aria-label="Current sale" className="flex flex-col border-t border-border bg-card lg:min-h-0 lg:border-l lg:border-t-0">
        <div className="flex items-center justify-between p-4"><h2 className="text-lg font-semibold">Current sale</h2>{lines.length > 0 && <button type="button" onClick={() => { if (window.confirm("Clear this sale?")) setCart({}); }} className="link min-h-10">Clear</button>}</div>
        <ul className="flex-1 divide-y divide-border overflow-y-auto border-y border-border px-4 lg:min-h-24">{lines.length ? lines.map((line) => <li key={line.key} className="py-3 text-sm"><div className="flex justify-between gap-3"><span className="font-medium">{line.name}{line.option && <span className="font-normal text-subtle">, {line.option}</span>}</span><span className="whitespace-nowrap font-medium tabular-nums">{formatPrice(line.price * line.quantity)}</span></div><div className="mt-1 flex items-center"><button type="button" aria-label={`One less ${line.name}`} onClick={() => setQuantity(line, line.quantity - 1)} className="icon-btn"><Minus size={16} /></button><span aria-label="Quantity" className="w-8 text-center">{line.quantity}</span><button type="button" aria-label={`One more ${line.name}`} onClick={() => setQuantity(line, line.quantity + 1)} className="icon-btn"><Plus size={16} /></button><button type="button" aria-label={`Remove ${line.name}`} onClick={() => setQuantity(line, 0)} className="icon-btn ml-auto"><X size={16} /></button></div>{line.trackSerials && <Field label={`Serial numbers (${splitSerials(serials[line.key] || "").length} of ${line.quantity})`}><input value={serials[line.key] || ""} onChange={(event) => setSerials({ ...serials, [line.key]: event.target.value })} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); setSerials({ ...serials, [line.key]: `${(serials[line.key] || "").replace(/[,\s]+$/, "")}, ` }); } }} placeholder="Scan or type, separated by commas" className="field" /></Field>}</li>) : <li className="py-10 text-center text-subtle">Choose a product to start.</li>}</ul>
        <div className="space-y-3 p-4">
          <div className="grid grid-cols-2 gap-3"><Field label="Customer"><input maxLength={100} placeholder="Walk-in" value={customer.name} onChange={(event) => setCustomer({ ...customer, name: event.target.value })} className="field" /></Field><Field label="Phone"><input type="tel" maxLength={20} value={customer.phone} onChange={(event) => setCustomer({ ...customer, phone: event.target.value })} className="field" /></Field><Field label="Discount (%)"><input type="number" min="0" max="100" step="0.01" value={discount} onChange={(event) => setDiscount(event.target.value)} className="field" /></Field>{method === "CASH" && <Field label="Cash received"><input type="number" min="0" step="0.01" value={received} onChange={(event) => setReceived(event.target.value)} className="field" /></Field>}</div>
          <Tabs<"CASH" | "CARD"> label="Payment" value={method} onChange={setMethod} options={[{ value: "CASH", label: "Cash" }, { value: "CARD", label: "Card machine" }]} />
          <dl className="space-y-1 text-sm"><div className="flex justify-between"><dt>Subtotal</dt><dd className="tabular-nums">{formatPrice(subtotal)}</dd></div>{discountAmount > 0 && <div className="flex justify-between"><dt>Discount</dt><dd className="tabular-nums">−{formatPrice(discountAmount)}</dd></div>}<div className="flex justify-between text-lg font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatPrice(total)}</dd></div>{method === "CASH" && received && lines.length > 0 && <div className="flex justify-between"><dt>{change >= 0 ? "Change" : "Still to pay"}</dt><dd className="tabular-nums">{formatPrice(Math.abs(change))}</dd></div>}</dl>
          <button type="button" disabled={saving || !lines.length || (method === "CASH" && received !== "" && change < 0)} onClick={checkout} className="btn btn-primary w-full">{saving ? "Saving…" : `${method === "CASH" ? "Take cash" : "Card paid"} ${formatPrice(total)}`}</button>
        </div>
      </section>
    </div>
  );
}
