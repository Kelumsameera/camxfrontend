"use client";

import { useState, type FormEvent } from "react";
import { dateTime, download, send, toCsv } from "@/lib/admin";
import { formatPrice } from "@/lib/shop";
import type { Page, ReceiptSettings, Till } from "@/lib/stock";
import { useApi } from "@/lib/useApi";
import LocationSelect, { locationName, useLocations } from "../../LocationSelect";
import { AdminPage, Badge, Check, DataTable, Field, LoadState, Pager, Tabs } from "../../ui";
import POSReceipt from "../POSReceipt";

type Sum = { _id: string; sales: number; total: number; discount: number };
type Report = { locations: (Sum & { name: string })[]; totals: Omit<Sum, "_id">; methods: Sum[]; cashiers: Sum[]; days: Sum[]; products: { _id: { id: string; sku: string }; name: string; option: string; quantity: number; total: number }[] };
type View = "sales" | "tills" | "receipt";
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" });
const SAMPLE = { orderId: "ORD-SAMPLE00", name: "", email: "", status: "COMPLETED", paymentStatus: "Paid", paymentMethod: "CASH", customerName: "Walk-in customer", subtotal: 2500, shipping: 0, discountGiven: 250, total: 2250, createdAt: "2026-01-01T10:00:00+05:30", items: [{ productId: "x", name: "Example product", quantity: 1, unitPrice: 2500 }] };

function Sales() {
  const [range, setRange] = useState(() => ({ from: today(), to: today() }));
  const locations = useLocations();
  const [place, setPlace] = useState("");
  const { data, loading, error, reload } = useApi<Report>(range.from && range.to ? `/api/pos/report?from=${range.from}&to=${range.to}&location=${place}` : "");
  const table = (label: string, first: string, rows: Sum[], name = (id: string) => id) => <section><h2 className="mb-3 text-lg font-semibold">{label}</h2><DataTable label={label} head={[first, "Sales", "Discounts", "Total"]} empty={!rows.length && "No sales in this period."}>{rows.map((row) => <tr key={row._id}><td>{name(row._id)}</td><td>{row.sales}</td><td>{formatPrice(row.discount)}</td><td className="font-medium">{formatPrice(row.total)}</td></tr>)}</DataTable></section>;
  return <>
    <div className="flex flex-wrap items-end gap-3"><Field label="From"><input type="date" max={range.to} value={range.from} onChange={(event) => setRange({ ...range, from: event.target.value })} className="field" /></Field><Field label="To"><input type="date" min={range.from} value={range.to} onChange={(event) => setRange({ ...range, to: event.target.value })} className="field" /></Field><LocationSelect label="Branch" all="All branches" storesOnly value={place} onChange={setPlace} locations={locations} />{data && <button type="button" onClick={() => download(`till-sales-${range.from}-${range.to}.csv`, toCsv([["Day", "Sales", "Discounts", "Total"], ...data.days.map((row) => [row._id, row.sales, row.discount, row.total])]))} className="btn btn-outline">Download CSV</button>}</div>
    <LoadState loading={loading && !data} error={error} retry={reload} />
    {data && <><p className="text-lg"><strong className="text-3xl font-semibold">{formatPrice(data.totals.total)}</strong> <span className="text-subtle">from {data.totals.sales} sale{data.totals.sales === 1 ? "" : "s"}, after refunds</span></p>
      {locations.length > 1 && table("By branch", "Branch", data.locations, (id) => data.locations.find((row) => row._id === id)?.name || id)}{table("By payment", "Payment", data.methods, (id) => (id === "CARD" ? "Card" : "Cash"))}{table("By cashier", "Cashier", data.cashiers)}{table("By day", "Day", data.days)}
      <section><h2 className="mb-3 text-lg font-semibold">Products</h2><DataTable label="Products" head={["Product", "Sold", "Before discounts"]} empty={!data.products.length && "No sales in this period."}>{data.products.map((row) => <tr key={`${row._id.id}|${row._id.sku}`}><td>{row.name}{row.option && <span className="text-subtle">, {row.option}</span>}</td><td>{row.quantity}</td><td>{formatPrice(row.total)}</td></tr>)}</DataTable></section></>}
  </>;
}
function Tills() {
  const locations = useLocations();
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useApi<Page<Till>>(`/api/pos/sessions?page=${page}`);
  async function close(till: Till) {
    const counted = window.prompt(`Cash counted in the till of ${till.cashierEmail} (LKR)`);
    if (counted !== null && counted.trim() !== "" && await send("post", `/api/pos/sessions/${till._id}/close`, { countedCash: Number(counted), note: "Closed by a manager" }, "Till closed")) void reload();
  }
  return <><LoadState loading={loading && !data} error={error} retry={reload} />{data && <><DataTable label="Till sessions" head={["Cashier", "Opened", "Closed", "Sales", "Cash sales", "Card sales", "Should be", "Counted", "Difference"]} empty={!data.entries.length && "No till has been opened yet."}>{data.entries.map((till) => <tr key={till._id}><td>{till.cashierEmail}{locations.length > 1 && <span className="block text-subtle">{locationName(locations, till.location)}</span>}{till.note && <span className="block text-subtle">{till.note}</span>}</td><td className="whitespace-nowrap">{dateTime(till.openedAt)}</td><td className="whitespace-nowrap">{till.closedAt ? dateTime(till.closedAt) : <button type="button" onClick={() => close(till)} className="link min-h-10">Close now</button>}</td><td>{till.sales}</td><td>{formatPrice(till.cash)}</td><td>{formatPrice(till.card)}</td><td>{formatPrice(till.expected)}</td><td>{till.counted === null ? "" : formatPrice(till.counted)}</td><td>{till.difference === null ? "" : <Badge tone={till.difference === 0 ? "good" : "bad"}>{formatPrice(till.difference)}</Badge>}</td></tr>)}</DataTable><Pager page={page} totalPages={data.totalPages} onPage={setPage} /></>}</>;
}
function ReceiptEditor({ initial }: { initial: ReceiptSettings }) {
  const [form, setForm] = useState(initial);
  async function save(event: FormEvent) { event.preventDefault(); await send("put", "/api/pos/receipt", form, "Receipt saved"); }
  return <div className="grid gap-8 lg:grid-cols-2"><form onSubmit={save} className="panel space-y-4 p-5"><Field label="Paper width"><select value={form.width} onChange={(event) => setForm({ ...form, width: Number(event.target.value) as 58 | 80 })} className="field"><option value={80}>80 mm</option><option value={58}>58 mm</option></select></Field><Field label="Shop details at the top"><textarea maxLength={600} rows={5} value={form.header} onChange={(event) => setForm({ ...form, header: event.target.value })} className="field" /></Field><Field label="Text at the bottom"><textarea maxLength={600} rows={5} value={form.footer} onChange={(event) => setForm({ ...form, footer: event.target.value })} className="field" /></Field><Check label="Barcode with the order number" checked={form.showBarcode} onChange={(showBarcode) => setForm({ ...form, showBarcode })} /><button className="btn btn-primary">Save receipt</button></form><div className="self-start rounded-2xl bg-muted p-6"><POSReceipt order={SAMPLE} settings={form} received={3000} /></div></div>;
}

export default function TillReportPage() {
  const [view, setView] = useState<View>("sales");
  const receipt = useApi<ReceiptSettings>("/api/pos/receipt");
  return (
    <AdminPage title="Till reports">
      <Tabs<View> label="Show" value={view} onChange={setView} options={[{ value: "sales", label: "Sales" }, { value: "tills", label: "Till sessions" }, { value: "receipt", label: "Receipt design" }]} />
      {view === "sales" ? <Sales /> : view === "tills" ? <Tills /> : receipt.data ? <ReceiptEditor initial={receipt.data} /> : <LoadState loading={receipt.loading} error={receipt.error} retry={receipt.reload} />}
    </AdminPage>
  );
}
