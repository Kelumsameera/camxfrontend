"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { dateTime, send } from "@/lib/admin";
import { apiUrl, buildApiHeaders } from "@/lib/api";
import { getCollection } from "@/lib/collections";
import { errorMessage } from "@/lib/errors";
import { formatPrice, nameOf, type Product } from "@/lib/shop";
import { useApi } from "@/lib/useApi";
import { locationName, useLocations } from "../LocationSelect";
import { AdminPage, Badge, DataTable, LoadState, Pager, Tabs } from "../ui";

type View = "all" | "low" | "out" | "history";
type Entry = { _id: string; productId: string; productName: string; variantSku: string; location?: string; change: number; reason: string; orderId: string | null; reference?: string; actorEmail: string | null; createdAt: string };
const REASONS: Record<string, string> = { order: "Sold", cancelled: "Order cancelled", returned: "Returned", refunded: "Refunded", adjustment: "Changed by admin", created: "Product added", bundle: "Bundle packed", preorder: "Pre-order sent", received: "Received from supplier", damaged: "Damaged", supplier_return: "Sent back to supplier", warranty: "Warranty replacement", transfer_out: "Sent to another location", transfer_in: "Arrived from another location" };
const isLow = (item: Product) => item.stock > 0 && item.stock <= (item.reorderLevel ?? 5);
const SIZE = 50;

function StockCell({ product, onSaved }: { product: Product; onSaved: (stock: number) => void }) {
  const [value, setValue] = useState(String(product.stock));
  const href = `/admin/products/${encodeURIComponent(product.productId)}`;
  if (product.variants?.length) return <span>{product.stock} <Link href={href} className="link ml-2">Edit options</Link></span>;
  const changed = value !== String(product.stock);
  return <form className="flex items-center gap-2" onSubmit={async (event) => { event.preventDefault(); if (await send("put", `/api/products/${encodeURIComponent(product.productId)}`, { stock: Number(value), stockBefore: product.stock }, "Stock updated.")) onSaved(Number(value)); }}><input type="number" required min="0" step="1" aria-label={`Stock of ${product.name}`} value={value} onChange={(event) => setValue(event.target.value)} className="field w-24" />{changed && <button className="btn btn-primary px-4">Save</button>}</form>;
}

function History() {
  const locations = useLocations();
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useApi<{ entries: Entry[]; totalPages: number }>(`/api/logs/inventory?page=${page}`);
  return <><LoadState loading={loading && !data} error={error} retry={reload} />{data && <><DataTable label="Stock history" head={["When", "Product", "Change", "Reason", "By"]} empty={!data.entries.length && "No stock changes recorded yet."}>{data.entries.map((entry) => <tr key={entry._id}><td className="whitespace-nowrap">{dateTime(entry.createdAt)}</td><td>{entry.productName}{entry.variantSku && <span className="block text-subtle">{entry.variantSku}</span>}</td><td className="font-medium tabular-nums">{entry.change > 0 ? `+${entry.change}` : entry.change}</td><td>{REASONS[entry.reason] || entry.reason}{locations.length > 1 && <span className="block text-subtle">{locationName(locations, entry.location)}</span>}{entry.orderId && <Link href={`/admin/orders/${encodeURIComponent(entry.orderId)}`} className="link block">{entry.orderId}</Link>}{entry.reference && <span className="block text-subtle">{entry.reference}</span>}</td><td>{entry.actorEmail || "Guest"}</td></tr>)}</DataTable><Pager page={page} totalPages={data.totalPages} onPage={setPage} /></>}</>;
}

export default function InventoryPage() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState("");
  const [view, setView] = useState<View>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const load = useCallback(async () => {
    try { setProducts((await getCollection<Product>(apiUrl("/api/products"), { headers: buildApiHeaders() })).data); setError(""); }
    catch (failure) { setError(errorMessage(failure, "Unable to load inventory.")); }
  }, []);
  useEffect(() => { queueMicrotask(load); }, [load]);
  const counts = useMemo(() => ({ low: products?.filter((item) => isLow(item)).length || 0, out: products?.filter((item) => item.stock <= 0).length || 0 }), [products]);
  const found = useMemo(() => { const q = search.trim().toLowerCase(); return (products || []).filter((item) => `${item.name} ${item.sku || ""} ${item.barcode || ""} ${item.brand || ""}`.toLowerCase().includes(q) && (view === "low" ? isLow(item) : view === "out" ? item.stock <= 0 : true)).sort((a, b) => a.stock - b.stock || a.name.localeCompare(b.name)); }, [products, search, view]);
  const value = useApi<{ units: number; cost: number; retail: number; withoutCost: number; inTransit: { units: number } }>("/api/inventory/valuation").data;
  return (
    <AdminPage title="Inventory">
      {value && <p className="text-subtle"><strong className="font-semibold text-foreground">{formatPrice(value.cost)}</strong> of stock at cost, {formatPrice(value.retail)} at selling prices, {value.units} items.{value.inTransit.units > 0 && ` ${value.inTransit.units} more on the way between locations.`}{value.withoutCost > 0 && ` ${value.withoutCost} product${value.withoutCost === 1 ? " has" : "s have"} no cost price, so the cost is higher than shown.`}</p>}
      <Tabs<View> label="Show" value={view} onChange={(value) => { setView(value); setPage(1); }} options={[{ value: "all", label: "All" }, { value: "low", label: `Low stock (${counts.low})` }, { value: "out", label: `Out of stock (${counts.out})` }, { value: "history", label: "History" }]} />
      {view === "history" ? <History /> : <>
        <input type="search" aria-label="Search inventory" placeholder="Name, SKU or barcode" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} className="field max-w-md" />
        <LoadState loading={!products} error={error} retry={load} />
        {products && <><DataTable label="Inventory" head={["Product", "Category", "Stock", "Level"]} empty={!found.length && "No products here."}>{found.slice((page - 1) * SIZE, page * SIZE).map((product) => <tr key={product.productId}><td><Link href={`/admin/products/${encodeURIComponent(product.productId)}`} className="font-medium hover:underline">{product.name}</Link><span className="block text-subtle">{product.sku}</span></td><td>{nameOf(product.category)}</td><td><StockCell key={product.stock} product={product} onSaved={(stock) => setProducts((list) => list && list.map((item) => (item.productId === product.productId ? { ...item, stock } : item)))} /></td><td><Badge tone={product.stock <= 0 ? "bad" : isLow(product) ? "warn" : "good"}>{product.stock <= 0 ? "Out of stock" : isLow(product) ? "Low" : "In stock"}</Badge></td></tr>)}</DataTable><Pager page={page} totalPages={Math.ceil(found.length / SIZE)} onPage={setPage} /></>}
      </>}
    </AdminPage>
  );
}
