"use client";

import { Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { send } from "@/lib/admin";
import { formatPrice } from "@/lib/shop";
import type { Purchase, Supplier } from "@/lib/stock";
import ProductPicker from "../ProductPicker";
import { Field } from "../ui";

export default function PurchaseForm({ suppliers, order, onSaved }: { suppliers: Supplier[]; order?: Purchase; onSaved: (order: Purchase) => void }) {
  const [form, setForm] = useState({ supplier: order?.supplier || "", expectedAt: order?.expectedAt?.slice(0, 10) || "", notes: order?.notes || "" });
  const [items, setItems] = useState((order?.items || []).map((item) => ({ productId: item.productId, variantSku: item.variantSku, name: item.name, quantity: String(item.quantity), unitCost: String(item.unitCost) })));
  const [busy, setBusy] = useState(false);
  const edit = (index: number, change: Partial<(typeof items)[number]>) => setItems(items.map((item, at) => (at === index ? { ...item, ...change } : item)));
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!items.length) return toast.error("Add at least one product.");
    setBusy(true);
    const saved = await send<Purchase>(order ? "put" : "post", `/api/purchasing/orders${order ? `/${order.number}` : ""}`, { ...form, expectedAt: form.expectedAt || null, items: items.map((item) => ({ ...item, quantity: Number(item.quantity), unitCost: Number(item.unitCost) })) });
    setBusy(false);
    if (saved) onSaved(saved);
  }
  return (
    <form onSubmit={save} className="space-y-6">
      <section className="panel grid gap-4 p-5 sm:grid-cols-2"><Field label="Supplier"><select required value={form.supplier} onChange={(event) => setForm({ ...form, supplier: event.target.value })} className="field"><option value="">Choose a supplier</option>{suppliers.filter((item) => item.active || item._id === form.supplier).map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}</select></Field><Field label="Expected on"><input type="date" value={form.expectedAt} onChange={(event) => setForm({ ...form, expectedAt: event.target.value })} className="field" /></Field><Field label="Notes" className="sm:col-span-2"><textarea maxLength={1000} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} className="field min-h-20" /></Field></section>
      <section className="panel p-5"><h2 className="mb-4 text-lg font-semibold">Products</h2>
        <ul className="mb-4 space-y-3">{items.map((item, index) => <li key={`${item.productId}|${item.variantSku}`} className="grid grid-cols-2 items-end gap-3 rounded-xl bg-muted p-3 sm:grid-cols-[1fr_7rem_10rem_auto]"><p className="col-span-2 self-center sm:col-span-1">{item.name}</p><Field label="Quantity"><input required type="number" min="1" step="1" value={item.quantity} onChange={(event) => edit(index, { quantity: event.target.value })} className="field" /></Field><Field label="Unit cost (LKR)"><input required type="number" min="0" step="0.01" value={item.unitCost} onChange={(event) => edit(index, { unitCost: event.target.value })} className="field" /></Field><button type="button" aria-label={`Remove ${item.name}`} onClick={() => setItems(items.filter((_, at) => at !== index))} className="icon-btn"><Trash2 size={18} aria-hidden /></button></li>)}</ul>
        <ProductPicker onPick={(picked) => setItems((current) => (current.some((item) => item.productId === picked.productId && item.variantSku === picked.variantSku) ? current : [...current, { productId: picked.productId, variantSku: picked.variantSku, name: picked.name, quantity: "1", unitCost: "" }]))} />
      </section>
      <div className="flex flex-wrap items-center justify-between gap-4"><p className="text-lg font-semibold">Total {formatPrice(items.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitCost) || 0), 0))}</p><button disabled={busy} className="btn btn-primary">Save purchase order</button></div>
    </form>
  );
}
