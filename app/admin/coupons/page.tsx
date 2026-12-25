"use client";

import { useState, type FormEvent } from "react";
import { dateTime, send } from "@/lib/admin";
import { formatPrice } from "@/lib/shop";
import { useApi } from "@/lib/useApi";
import { AdminPage, Badge, Check, DataTable, Field, LoadState, Modal } from "../ui";

type Coupon = { _id: string; code: string; description: string; type: "percent" | "fixed"; value: number; minSubtotal: number; maxDiscount: number | null; startsAt: string | null; expiresAt: string | null; usageLimit: number | null; usedCount: number; onePerCustomer: boolean; isActive: boolean };
type Form = Record<"code" | "description" | "value" | "minSubtotal" | "maxDiscount" | "startsAt" | "expiresAt" | "usageLimit", string> & { type: Coupon["type"]; onePerCustomer: boolean; isActive: boolean };

// datetime-local works in the browser's own time zone.
const local = (value: string | null) => { if (!value) return ""; const at = new Date(value); return new Date(at.getTime() - at.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
const text = (value: number | null) => (value === null ? "" : String(value));

function CouponForm({ coupon, onClose, onSaved }: { coupon?: Coupon; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState<Form>(coupon ? { ...coupon, value: text(coupon.value), minSubtotal: text(coupon.minSubtotal), maxDiscount: text(coupon.maxDiscount), usageLimit: text(coupon.usageLimit), startsAt: local(coupon.startsAt), expiresAt: local(coupon.expiresAt) } : { code: "", description: "", type: "percent", value: "", minSubtotal: "", maxDiscount: "", startsAt: "", expiresAt: "", usageLimit: "", onePerCustomer: false, isActive: true });
  const [saving, setSaving] = useState(false);
  const bind = (name: keyof Form) => ({ value: String(form[name]), onChange: (event: { target: { value: string } }) => setForm({ ...form, [name]: event.target.value }), className: "field" });
  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    const iso = (value: string) => (value ? new Date(value).toISOString() : null);
    if (await send(coupon ? "put" : "post", `/api/coupons${coupon ? `/${coupon._id}` : ""}`, { ...form, startsAt: iso(form.startsAt), expiresAt: iso(form.expiresAt) }, "Coupon saved.")) { onSaved(); onClose(); }
    setSaving(false);
  }
  return (
    <Modal title={coupon ? `Edit ${coupon.code}` : "New coupon"} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Code"><input required pattern="[A-Za-z0-9_\-]{3,30}" title="3 to 30 letters, numbers, - or _" {...bind("code")} className="field uppercase" /></Field>
        <Field label="Discount type"><select {...bind("type")}><option value="percent">Percentage</option><option value="fixed">Fixed amount (LKR)</option></select></Field>
        <Field label={form.type === "percent" ? "Percent off" : "Amount off (LKR)"}><input required type="number" min="0.01" max={form.type === "percent" ? 100 : undefined} step="0.01" {...bind("value")} /></Field>
        <Field label="Minimum spend (LKR)"><input type="number" min="0" {...bind("minSubtotal")} /></Field>
        {form.type === "percent" && <Field label="Largest discount (LKR)" hint="Leave empty for no cap"><input type="number" min="0" {...bind("maxDiscount")} /></Field>}
        <Field label="Total uses allowed" hint="Leave empty for unlimited"><input type="number" min="1" step="1" {...bind("usageLimit")} /></Field>
        <Field label="Starts"><input type="datetime-local" {...bind("startsAt")} /></Field>
        <Field label="Ends"><input type="datetime-local" {...bind("expiresAt")} /></Field>
        <Field label="Description" className="sm:col-span-2"><input maxLength={200} {...bind("description")} /></Field>
        <Check label="One use per customer" checked={form.onePerCustomer} onChange={(onePerCustomer) => setForm({ ...form, onePerCustomer })} />
        <Check label="Active" checked={form.isActive} onChange={(isActive) => setForm({ ...form, isActive })} />
        <button disabled={saving} className="btn btn-primary sm:col-span-2">{saving ? "Saving…" : "Save coupon"}</button>
      </form>
    </Modal>
  );
}

function stateOf(coupon: Coupon, now: number): ["good" | "plain" | "bad", string] {
  if (!coupon.isActive) return ["plain", "Off"];
  if (coupon.expiresAt && Date.parse(coupon.expiresAt) <= now) return ["bad", "Expired"];
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) return ["bad", "Used up"];
  return coupon.startsAt && Date.parse(coupon.startsAt) > now ? ["plain", "Scheduled"] : ["good", "Active"];
}

export default function CouponsPage() {
  const { data, loading, error, reload } = useApi<Coupon[]>("/api/coupons");
  const [editing, setEditing] = useState<Coupon | "new" | null>(null);
  const [now] = useState(() => Date.now());
  return (
    <AdminPage title="Coupons" actions={<button type="button" onClick={() => setEditing("new")} className="btn btn-primary">New coupon</button>}>
      <LoadState loading={loading} error={error} retry={reload} />
      {data && <DataTable label="Coupons" head={["Code", "Discount", "Used", "Ends", "Status", "Action"]} empty={!data.length && "No coupons yet."}>
        {data.map((coupon) => { const [tone, label] = stateOf(coupon, now); return <tr key={coupon._id}><td className="font-medium">{coupon.code}<span className="block font-normal text-subtle">{coupon.description}</span></td><td>{coupon.type === "percent" ? `${coupon.value}%` : formatPrice(coupon.value)}{coupon.minSubtotal > 0 && <span className="block text-subtle">Over {formatPrice(coupon.minSubtotal)}</span>}</td><td className="tabular-nums">{coupon.usedCount}{coupon.usageLimit && ` of ${coupon.usageLimit}`}</td><td className="whitespace-nowrap">{dateTime(coupon.expiresAt) || "No end date"}</td><td><Badge tone={tone}>{label}</Badge></td><td className="whitespace-nowrap"><button type="button" onClick={() => setEditing(coupon)} className="link min-h-10">Edit</button><button type="button" onClick={async () => { if (window.confirm(`Delete ${coupon.code}?`) && await send("delete", `/api/coupons/${coupon._id}`, undefined, "Coupon deleted.")) reload(); }} className="link ml-4 min-h-10">Delete</button></td></tr>; })}
      </DataTable>}
      {editing && <CouponForm coupon={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} onSaved={reload} />}
    </AdminPage>
  );
}
