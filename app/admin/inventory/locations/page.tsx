"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { send } from "@/lib/admin";
import { hasPermission, useUser } from "@/lib/auth";
import type { Location, Page, StockLevel } from "@/lib/stock";
import { useApi } from "@/lib/useApi";
import { AdminPage, Badge, Check, DataTable, Field, LoadState, Modal, Pager, Tabs } from "../../ui";

type Form = Omit<Location, "_id"> & { isNew: boolean };
const BLANK: Form = { isNew: true, code: "", name: "", kind: "store", address: "", phone: "", active: true };

function LocationForm({ initial, onClose, onSaved }: { initial: Form; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState(initial);
  const main = form.code === "main" && !form.isNew;
  async function save(event: FormEvent) {
    event.preventDefault();
    if (await send(form.isNew ? "post" : "put", `/api/inventory/locations${form.isNew ? "" : `/${form.code}`}`, form)) onSaved();
  }
  return <Modal title={form.isNew ? "Add a location" : form.name} onClose={onClose}><form onSubmit={save} className="space-y-4">
    <Field label="Name"><input required maxLength={80} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="field" /></Field>
    {form.isNew && <Field label="Short code" hint="Small letters, numbers and dashes, such as kandy. It cannot be changed later."><input required maxLength={20} pattern="[a-z0-9][a-z0-9\-]{1,19}" value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.toLowerCase() })} className="field" /></Field>}
    {!main && <Field label="Kind"><select value={form.kind} onChange={(event) => setForm({ ...form, kind: event.target.value as Location["kind"] })} className="field"><option value="store">Shop, with tills</option><option value="warehouse">Warehouse, no tills</option></select></Field>}
    <Field label="Address"><input maxLength={200} value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} className="field" /></Field>
    <Field label="Phone"><input type="tel" maxLength={30} value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} className="field" /></Field>
    {!main && !form.isNew && <Check label="In use" checked={form.active} onChange={(active) => setForm({ ...form, active })} />}
    <button className="btn btn-primary">Save</button>
  </form></Modal>;
}

function Levels({ locations }: { locations: Location[] }) {
  const [q, setQ] = useState("");
  const [place, setPlace] = useState("");
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useApi<Page<StockLevel>>(`/api/inventory/levels?page=${page}&q=${encodeURIComponent(q.trim())}&location=${place}`);
  return <>
    <div className="flex flex-wrap gap-3"><input type="search" aria-label="Search stock" placeholder="Name, SKU or barcode" value={q} onChange={(event) => { setQ(event.target.value); setPage(1); }} className="field min-w-0 flex-1 basis-60" /><select aria-label="Held at" value={place} onChange={(event) => { setPlace(event.target.value); setPage(1); }} className="field w-auto max-w-full"><option value="">Every product</option>{locations.filter((entry) => entry.code !== "main").map((entry) => <option key={entry.code} value={entry.code}>Held at {entry.name}</option>)}</select></div>
    <LoadState loading={loading && !data} error={error} retry={reload} />
    {data && <><DataTable label="Stock by location" head={["Product", ...locations.map((entry) => entry.name), "Total"]} empty={!data.entries.length && "No products here."}>{data.entries.map((row) => <tr key={`${row.productId}|${row.variantSku}`}><td><Link href={`/admin/products/${encodeURIComponent(row.productId)}`} className="font-medium hover:underline">{row.name}</Link><span className="block text-subtle">{[row.option, row.sku].filter(Boolean).join(", ")}</span></td>{locations.map((entry) => <td key={entry.code} className={`tabular-nums ${row.locations[entry.code] ? "" : "text-subtle"}`}>{row.locations[entry.code] || 0}</td>)}<td className="font-medium tabular-nums">{row.total}</td></tr>)}</DataTable><Pager page={page} totalPages={data.totalPages} onPage={setPage} /></>}
  </>;
}

export default function LocationsPage() {
  const mayEdit = hasPermission(useUser(), "settings");
  const { data, loading, error, reload } = useApi<Location[]>("/api/inventory/locations");
  const [view, setView] = useState<"stock" | "places">("stock");
  const [form, setForm] = useState<Form | null>(null);
  return (
    <AdminPage title="Branches and warehouses" actions={<><Link href="/admin/inventory/transfers" className="btn btn-outline">Transfers</Link>{mayEdit && <button type="button" onClick={() => setForm(BLANK)} className="btn btn-primary">Add a location</button>}</>}>
      <p className="max-w-3xl text-subtle">The online store sells the stock of every location together. Each till sells only what its own branch has.</p>
      <Tabs label="Show" value={view} onChange={setView} options={[{ value: "stock", label: "Stock by location" }, { value: "places", label: "Locations" }]} />
      <LoadState loading={loading && !data} error={error} retry={reload} />
      {data && (view === "stock" ? <Levels locations={data} /> : <DataTable label="Locations" head={["Name", "Kind", "Address", "Phone", "Status", "Action"]}>{data.map((entry) => <tr key={entry.code}><td className="font-medium">{entry.name}<span className="block font-normal text-subtle">{entry.code}</span></td><td>{entry.kind === "store" ? "Shop" : "Warehouse"}</td><td>{entry.address}</td><td className="whitespace-nowrap">{entry.phone}</td><td><Badge tone={entry.active ? "good" : "plain"}>{entry.active ? "In use" : "Closed"}</Badge></td><td>{mayEdit && <button type="button" onClick={() => setForm({ ...entry, isNew: false })} className="link min-h-10">Edit</button>}</td></tr>)}</DataTable>)}
      {form && <LocationForm initial={form} onClose={() => setForm(null)} onSaved={() => { setForm(null); setView("places"); void reload(); }} />}
    </AdminPage>
  );
}
