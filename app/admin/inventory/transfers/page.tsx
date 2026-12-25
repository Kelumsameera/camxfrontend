"use client";

import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { dateTime, send } from "@/lib/admin";
import { splitSerials, TRANSFER_STATUS, type Location, type Page, type Transfer } from "@/lib/stock";
import { useApi } from "@/lib/useApi";
import LocationSelect, { locationName, useLocations } from "../../LocationSelect";
import ProductPicker, { type Picked } from "../../ProductPicker";
import { AdminPage, Badge, DataTable, Field, LoadState, Modal, Pager, Tabs } from "../../ui";

function NewTransfer({ locations, onClose }: { locations: Location[]; onClose: () => void }) {
  const router = useRouter();
  const [from, setFrom] = useState("main");
  const [to, setTo] = useState(locations.find((entry) => entry.code !== "main" && entry.active)?.code || "");
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<(Picked & { quantity: string; serials: string })[]>([]);
  const [busy, setBusy] = useState(false);
  const edit = (index: number, change: { quantity?: string; serials?: string }) => setLines(lines.map((line, at) => (at === index ? { ...line, ...change } : line)));
  function add(item: Picked) {
    if (lines.some((line) => line.productId === item.productId && line.variantSku === item.variantSku)) return toast.error("That product is already on the list.");
    setLines([...lines, { ...item, quantity: "1", serials: "" }]);
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    const created = await send<Transfer>("post", "/api/inventory/transfers", { from, to, note, items: lines.map((line) => ({ productId: line.productId, variantSku: line.variantSku, quantity: Number(line.quantity), serials: splitSerials(line.serials) })) }, "Transfer prepared");
    if (created) router.push(`/admin/inventory/transfers/${created.number}`); else setBusy(false);
  }
  return <Modal title="New transfer" onClose={onClose}><form onSubmit={save} className="space-y-4">
    <div className="grid grid-cols-2 gap-4"><LocationSelect label="From" value={from} onChange={setFrom} locations={locations} /><LocationSelect label="To" value={to} onChange={setTo} locations={locations} /></div>
    <ProductPicker onPick={add} />
    <ul className="space-y-3">{lines.map((line, index) => <li key={`${line.productId}|${line.variantSku}`} className="rounded-xl bg-muted p-3"><div className="flex items-end gap-3"><p className="min-w-0 flex-1 self-center text-sm">{line.name}</p><Field label="Quantity" className="w-24"><input required type="number" min="1" step="1" value={line.quantity} onChange={(event) => edit(index, { quantity: event.target.value })} className="field" /></Field><button type="button" aria-label={`Remove ${line.name}`} onClick={() => setLines(lines.filter((_, at) => at !== index))} className="icon-btn"><Trash2 size={16} aria-hidden /></button></div>
      {line.product.trackSerials && <Field label={`Serial numbers (${splitSerials(line.serials).length} of ${Number(line.quantity) || 0})`} hint="One per line. You can scan them." className="mt-3"><textarea required value={line.serials} onChange={(event) => edit(index, { serials: event.target.value })} className="field" /></Field>}</li>)}</ul>
    <Field label="Note"><input maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} className="field" /></Field>
    <button disabled={busy || !lines.length || from === to} className="btn btn-primary">Prepare transfer</button>{from === to && <p className="text-sm text-subtle">Choose two different locations.</p>}
  </form></Modal>;
}

export default function TransfersPage() {
  const locations = useLocations();
  const [status, setStatus] = useState<Transfer["status"] | "">("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const { data, loading, error, reload } = useApi<Page<Transfer>>(`/api/inventory/transfers?page=${page}&status=${status}`);
  const ready = locations.filter((entry) => entry.active).length > 1;
  return (
    <AdminPage title="Stock transfers" actions={<button type="button" disabled={!ready} onClick={() => setOpen(true)} className="btn btn-primary">New transfer</button>}>
      {locations.length > 0 && !ready && <p className="panel p-5">You have one location. <Link href="/admin/inventory/locations" className="link">Add a branch or warehouse</Link> to move stock between them.</p>}
      <Tabs label="Status" value={status} onChange={(value) => { setStatus(value); setPage(1); }} options={[{ value: "", label: "All" }, ...(Object.keys(TRANSFER_STATUS) as Transfer["status"][]).map((value) => ({ value, label: TRANSFER_STATUS[value].label }))]} />
      <LoadState loading={loading && !data} error={error} retry={reload} />
      {data && <><DataTable label="Transfers" head={["Transfer", "From", "To", "Items", "Status", "Created"]} empty={!data.entries.length && "No transfers here."}>{data.entries.map((item) => <tr key={item.number}><td><Link href={`/admin/inventory/transfers/${item.number}`} className="link">{item.number}</Link></td><td>{locationName(locations, item.from)}</td><td>{locationName(locations, item.to)}</td><td>{item.items.reduce((sum, line) => sum + line.quantity, 0)}</td><td><Badge tone={TRANSFER_STATUS[item.status].tone}>{TRANSFER_STATUS[item.status].label}</Badge></td><td className="whitespace-nowrap">{dateTime(item.createdAt)}</td></tr>)}</DataTable><Pager page={page} totalPages={data.totalPages} onPage={setPage} /></>}
      {open && <NewTransfer locations={locations} onClose={() => setOpen(false)} />}
    </AdminPage>
  );
}
