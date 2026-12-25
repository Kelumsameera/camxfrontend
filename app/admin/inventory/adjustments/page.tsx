"use client";

import { useState, type FormEvent } from "react";
import { dateTime, send } from "@/lib/admin";
import { hasPermission, useUser } from "@/lib/auth";
import { ADJUSTMENTS, splitSerials, type Adjustment, type Page } from "@/lib/stock";
import { useApi } from "@/lib/useApi";
import LocationSelect, { locationName, useLocations } from "../../LocationSelect";
import ProductPicker, { type Picked } from "../../ProductPicker";
import { AdminPage, Badge, DataTable, Field, LoadState, Modal, Pager, Tabs } from "../../ui";

const BLANK = { type: "damaged" as Adjustment["type"], amount: "", direction: "out", reason: "", serials: "", location: "main" };
export default function AdjustmentsPage() {
  const user = useUser();
  const locations = useLocations();
  const [status, setStatus] = useState<Adjustment["status"] | "">("pending");
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useApi<Page<Adjustment>>(`/api/inventory/adjustments?page=${page}&status=${status}`);
  const [form, setForm] = useState<typeof BLANK | null>(null);
  const [picked, setPicked] = useState<Picked | null>(null);
  const out = form && (["damaged", "supplier_return"].includes(form.type) || (form.type === "correction" && form.direction === "out"));
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!form || !picked) return;
    if (await send("post", "/api/inventory/adjustments", { type: form.type, productId: picked.productId, variantSku: picked.variantSku, location: form.location, change: Number(form.amount) * (out ? -1 : 1), reason: form.reason, serials: splitSerials(form.serials) }, "Sent for approval")) { setForm(null); setPicked(null); setStatus("pending"); void reload(); }
  }
  const decide = async (item: Adjustment, action: "approve" | "reject") => { if (await send("post", `/api/inventory/adjustments/${item.number}/${action}`, {}, action === "approve" ? "Stock updated" : "Rejected")) void reload(); };
  return (
    <AdminPage title="Stock adjustments" actions={<button type="button" onClick={() => setForm(BLANK)} className="btn btn-primary">New adjustment</button>}>
      <Tabs label="Status" value={status} onChange={(value) => { setStatus(value); setPage(1); }} options={[{ value: "pending", label: "Waiting for approval" }, { value: "approved", label: "Approved" }, { value: "rejected", label: "Rejected" }, { value: "", label: "All" }]} />
      <LoadState loading={loading && !data} error={error} retry={reload} />
      {data && <DataTable label="Stock adjustments" head={["When", "Product", "Change", "Why", "Asked by", "Decision"]} empty={!data.entries.length && "Nothing here."}>{data.entries.map((item) => <tr key={item.number}><td className="whitespace-nowrap">{dateTime(item.createdAt)}<span className="block text-subtle">{item.number}</span></td><td>{item.name}{locations.length > 1 && <span className="block text-subtle">{locationName(locations, item.location)}</span>}{item.serials.length > 0 && <span className="block text-subtle">{item.serials.join(", ")}</span>}</td><td className="font-medium">{item.change > 0 ? `+${item.change}` : item.change}</td><td>{ADJUSTMENTS[item.type]}<span className="block text-subtle">{item.reason}</span></td><td className="break-all">{item.requestedBy}</td><td className="whitespace-nowrap">{item.status !== "pending" ? <><Badge tone={item.status === "approved" ? "good" : "bad"}>{item.status === "approved" ? "Approved" : "Rejected"}</Badge><span className="block text-subtle">{item.decidedBy}</span></> : !hasPermission(user, "inventory.approve") || (item.requestedBy === user?.email && user?.role !== "admin") ? <span className="text-subtle">Waiting for someone else</span> : <><button type="button" onClick={() => decide(item, "approve")} className="link mr-4 min-h-10">Approve</button><button type="button" onClick={() => decide(item, "reject")} className="link min-h-10">Reject</button></>}</td></tr>)}</DataTable>}
      {data && <Pager page={page} totalPages={data.totalPages} onPage={setPage} />}
      {form && <Modal title="New adjustment" onClose={() => { setForm(null); setPicked(null); }}><form onSubmit={save} className="space-y-4">
        {picked ? <p className="flex items-center justify-between gap-3 rounded-xl bg-muted px-4 py-2">{picked.name}<button type="button" onClick={() => setPicked(null)} className="link min-h-10">Change</button></p> : <ProductPicker label="Search for the product" onPick={setPicked} />}
        <LocationSelect label="Where" value={form.location} onChange={(location) => setForm({ ...form, location })} locations={locations} />
        <Field label="What happened"><select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value as Adjustment["type"] })} className="field">{Object.entries(ADJUSTMENTS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
        <div className="grid grid-cols-2 gap-4">{form.type === "correction" && <Field label="Direction"><select value={form.direction} onChange={(event) => setForm({ ...form, direction: event.target.value })} className="field"><option value="out">Remove from stock</option><option value="in">Add to stock</option></select></Field>}<Field label={out ? "How many to remove" : "How many to add"}><input required type="number" min="1" step="1" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} className="field" /></Field></div>
        {picked?.product.trackSerials && <Field label="Serial numbers" hint="One per line, or leave empty when they are not known."><textarea value={form.serials} onChange={(event) => setForm({ ...form, serials: event.target.value })} className="field" /></Field>}
        <Field label="Reason"><textarea required maxLength={500} value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} className="field" /></Field>
        <button disabled={!picked} className="btn btn-primary">Send for approval</button></form></Modal>}
    </AdminPage>
  );
}
