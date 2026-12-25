"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { dateTime, send } from "@/lib/admin";
import { formatPrice } from "@/lib/shop";
import { PURCHASE_STATUS, type Page, type Purchase, type Supplier } from "@/lib/stock";
import { useApi } from "@/lib/useApi";
import { AdminPage, Badge, Check, DataTable, Field, LoadState, Modal, Pager, Tabs } from "../ui";
import PurchaseForm from "./PurchaseForm";

type View = "orders" | "suppliers";
export default function PurchasingPage() {
  const router = useRouter();
  const [view, setView] = useState<View>("orders");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [supplier, setSupplier] = useState<Partial<Supplier> | null>(null);
  const orders = useApi<Page<Purchase>>(`/api/purchasing/orders?page=${page}`);
  const suppliers = useApi<Supplier[]>("/api/purchasing/suppliers");
  async function saveSupplier(event: FormEvent) {
    event.preventDefault();
    if (supplier && await send(supplier._id ? "put" : "post", `/api/purchasing/suppliers${supplier._id ? `/${supplier._id}` : ""}`, supplier)) { setSupplier(null); void suppliers.reload(); }
  }
  if (creating) return <AdminPage title="New purchase order" actions={<button type="button" onClick={() => setCreating(false)} className="btn btn-outline">Cancel</button>}><PurchaseForm suppliers={suppliers.data || []} onSaved={(order) => router.push(`/admin/purchasing/${order.number}`)} /></AdminPage>;
  return (
    <AdminPage title="Purchasing" actions={view === "orders" ? <button type="button" disabled={!suppliers.data?.length} title={suppliers.data?.length ? undefined : "Add a supplier first"} onClick={() => setCreating(true)} className="btn btn-primary">New purchase order</button> : <button type="button" onClick={() => setSupplier({ active: true })} className="btn btn-primary">Add a supplier</button>}>
      <Tabs<View> label="Show" value={view} onChange={setView} options={[{ value: "orders", label: "Purchase orders" }, { value: "suppliers", label: "Suppliers" }]} />
      {view === "orders" ? <>
        <LoadState loading={orders.loading && !orders.data} error={orders.error} retry={orders.reload} />
        {orders.data && <DataTable label="Purchase orders" head={["Number", "Created", "Supplier", "Products", "Cost", "Status"]} empty={!orders.data.entries.length && "No purchase orders yet. Add a supplier, then create the first one."}>{orders.data.entries.map((order) => <tr key={order.number}><td><Link href={`/admin/purchasing/${order.number}`} className="link whitespace-nowrap">{order.number}</Link></td><td className="whitespace-nowrap">{dateTime(order.createdAt)}</td><td>{order.supplierName}</td><td>{order.items.length}</td><td className="whitespace-nowrap">{formatPrice(order.items.reduce((sum, item) => sum + item.quantity * item.unitCost, 0))}</td><td><Badge tone={PURCHASE_STATUS[order.status].tone}>{PURCHASE_STATUS[order.status].label}</Badge></td></tr>)}</DataTable>}
        {orders.data && <Pager page={page} totalPages={orders.data.totalPages} onPage={setPage} />}
      </> : <>
        <LoadState loading={suppliers.loading && !suppliers.data} error={suppliers.error} retry={suppliers.reload} />
        {suppliers.data && <DataTable label="Suppliers" head={["Name", "Contact", "Phone", "Email", "Status", "Actions"]} empty={!suppliers.data.length && "No suppliers yet."}>{suppliers.data.map((item) => <tr key={item._id}><td className="font-medium">{item.name}</td><td>{item.contact}</td><td>{item.phone}</td><td>{item.email}</td><td><Badge tone={item.active ? "good" : "plain"}>{item.active ? "Active" : "Not used"}</Badge></td><td><button type="button" onClick={() => setSupplier(item)} className="link min-h-10">Edit</button></td></tr>)}</DataTable>}
      </>}
      {supplier && <Modal title={supplier._id ? "Edit supplier" : "New supplier"} onClose={() => setSupplier(null)}><form onSubmit={saveSupplier} className="grid gap-4 sm:grid-cols-2">{([["name", "Name", 150], ["contact", "Contact person", 100], ["phone", "Phone", 30], ["email", "Email", 254], ["address", "Address", 300]] as const).map(([name, label, max]) => <Field key={name} label={label} className={name === "address" ? "sm:col-span-2" : ""}><input required={name === "name"} type={name === "email" ? "email" : "text"} maxLength={max} value={supplier[name] || ""} onChange={(event) => setSupplier({ ...supplier, [name]: event.target.value })} className="field" /></Field>)}<Field label="Notes" className="sm:col-span-2"><textarea maxLength={1000} value={supplier.notes || ""} onChange={(event) => setSupplier({ ...supplier, notes: event.target.value })} className="field" /></Field><Check label="We buy from this supplier" checked={supplier.active !== false} onChange={(active) => setSupplier({ ...supplier, active })} /><button className="btn btn-primary sm:col-span-2">Save supplier</button></form></Modal>}
    </AdminPage>
  );
}
