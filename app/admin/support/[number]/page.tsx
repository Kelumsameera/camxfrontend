"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import TicketThread from "@/app/components/TicketThread";
import { dateTime, send } from "@/lib/admin";
import { hasPermission, useUser } from "@/lib/auth";
import { formatDay } from "@/lib/shop";
import { REASONS, RESOLUTIONS, STAGES, STATUS_STAFF, TICKET_TYPES, ticketPath, type SavedReply, type Stage, type Ticket } from "@/lib/support";
import { useApi } from "@/lib/useApi";
import LocationSelect, { locationName, useLocations } from "../../LocationSelect";
import { AdminPage, Badge, Check, Field, LoadState } from "../../ui";

const ACTIONS: Partial<Record<Stage, { stage: Stage; label: string }[]>> = {
  requested: [{ stage: "approved", label: "Accept the claim" }, { stage: "rejected", label: "Decline the claim" }],
  approved: [{ stage: "received", label: "The item arrived" }, { stage: "rejected", label: "Decline the claim" }],
  received: [{ stage: "done", label: "Finish" }, { stage: "supplier", label: "Send to the supplier or service centre" }],
  supplier: [{ stage: "done", label: "Finish" }],
};

function Claim({ ticket, onChange }: { ticket: Ticket; onChange: (ticket: Ticket) => void }) {
  const user = useUser();
  const claim = ticket.claim!;
  const actions = (ACTIONS[claim.stage] || []).filter((action) => !["approved", "rejected"].includes(action.stage) || hasPermission(user, "orders"));
  const [stage, setStage] = useState<Stage | "">("");
  const locations = useLocations();
  const [replace, setReplace] = useState({ take: false, serial: "", location: "main" });
  const [form, setForm] = useState({ note: "", resolution: "", restock: false });
  const decision = ["approved", "rejected"].includes(stage);
  async function save(event: FormEvent) { event.preventDefault(); const next = await send<Ticket>("post", ticketPath(ticket.number, "", "/claim"), { stage, ...form, ...(stage === "done" && form.resolution === "replaced" && replace.take && { replacement: { serial: replace.serial.trim(), location: replace.location } }) }, "Claim updated"); if (next) { onChange(next); setStage(""); setForm({ note: "", resolution: "", restock: false }); } }
  return (
    <section className="panel p-5"><h2 className="font-semibold">{TICKET_TYPES[ticket.type]}</h2>
      <dl className="mt-3 space-y-2 text-sm">{([["Step", STAGES[claim.stage]], ["Return number", claim.rma], ["Reason", claim.reason && REASONS[claim.reason]], ["Product", ticket.item?.name || ticket.items?.map((item) => `${item.quantity} × ${item.name}`).join(", ")], ["Serial number", ticket.item?.serial], ["Result", RESOLUTIONS[claim.resolution]], ["Replacement", claim.replacement && [claim.replacement.serial, locationName(locations, claim.replacement.location)].filter(Boolean).join(", ")]] as [string, string | null | undefined][]).filter(([, value]) => value).map(([label, value]) => <div key={label} className="flex justify-between gap-4"><dt className="text-subtle">{label}</dt><dd className="text-right">{value}</dd></div>)}
        {claim.warranty && <div className="flex justify-between gap-4"><dt className="text-subtle">Warranty</dt><dd><Badge tone={claim.warranty === "valid" ? "good" : claim.warranty === "ended" ? "bad" : "warn"}>{claim.warranty === "unknown" ? "Not on record" : `${claim.warranty === "valid" ? "Until" : "Ended"} ${formatDay(claim.warrantyUntil)}`}</Badge></dd></div>}</dl>
      {ACTIONS[claim.stage] && !actions.length && <p className="mt-4 text-sm text-subtle">A manager has to decide on this claim.</p>}
      {actions.length > 0 && <form onSubmit={save} className="mt-5 space-y-4 border-t border-border pt-5"><Field label="Next step"><select required value={stage} onChange={(event) => setStage(event.target.value as Stage)} className="field"><option value="">Choose</option>{actions.map((action) => <option key={action.stage} value={action.stage}>{action.label}</option>)}</select></Field>
        {stage === "done" && <Field label="How was it solved?"><select required value={form.resolution} onChange={(event) => setForm({ ...form, resolution: event.target.value })} className="field"><option value="">Choose</option>{Object.entries(RESOLUTIONS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>}
        {stage === "done" && form.resolution === "refunded" && ticket.orderId && <p className="text-sm">This does not move money. Request the refund on <Link href={`/admin/orders/${ticket.orderId}`} className="link">the order</Link>.</p>}
        {stage === "done" && form.resolution === "replaced" && ticket.item?.productId && hasPermission(user, "inventory") && <><Check label="Take one replacement from our stock" checked={replace.take} onChange={(take) => setReplace({ ...replace, take })} />
          {replace.take && <><Field label="Serial number of the replacement" hint="Needed when this product is tracked by serial number. The old unit is marked as faulty."><input maxLength={80} value={replace.serial} onChange={(event) => setReplace({ ...replace, serial: event.target.value })} className="field" /></Field><LocationSelect label="Taken from" value={replace.location} onChange={(location) => setReplace({ ...replace, location })} locations={locations} /></>}</>}
        {stage === "received" && ticket.type === "return" && <Check label="Put the items back in stock" checked={form.restock} onChange={(restock) => setForm({ ...form, restock })} />}
        {stage && <Field label={stage === "approved" ? "How the customer sends it back" : stage === "rejected" ? "Reason for the customer" : "Message for the customer (optional)"}><textarea required={decision} minLength={decision ? 5 : undefined} maxLength={2000} value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} className="field min-h-24" /></Field>}
        <button disabled={!stage} className="btn btn-primary w-full">Save step</button></form>}
    </section>
  );
}

export default function SupportTicketPage() {
  const { number } = useParams<{ number: string }>();
  const { data: ticket, loading, error, reload, setData } = useApi<Ticket>(ticketPath(number));
  const agents = useApi<string[]>("/api/support/agents");
  const replies = useApi<SavedReply[]>("/api/support/replies");
  const user = useUser();
  if (!ticket) return <AdminPage title="Request"><LoadState loading={loading} error={error} retry={reload} /></AdminPage>;
  const update = async (change: object) => { const next = await send<Ticket>("patch", ticketPath(number), change); if (next) setData(next); };
  return (
    <AdminPage title={ticket.subject} actions={<Badge tone={STATUS_STAFF[ticket.status].tone}>{STATUS_STAFF[ticket.status].label}</Badge>}>
      <p className="text-subtle"><Link href="/admin/support" className="link">All requests</Link>, {TICKET_TYPES[ticket.type]} {ticket.number}, {dateTime(ticket.createdAt)}</p>
      <div className="grid gap-8 xl:grid-cols-[1fr_22rem]">
        <TicketThread ticket={ticket} staff replies={replies.data || []} onChange={setData} />
        <div className="space-y-6">
          <section className="panel p-5"><h2 className="font-semibold">Customer</h2><p className="mt-2">{ticket.customer.name}</p><a href={`mailto:${ticket.customer.email}`} className="link block break-all">{ticket.customer.email}</a>{ticket.customer.phone && <a href={`tel:${ticket.customer.phone}`} className="link block">{ticket.customer.phone}</a>}{ticket.orderId && <Link href={`/admin/orders/${ticket.orderId}`} className="link mt-3 block break-all text-sm">Order {ticket.orderId}</Link>}</section>
          {ticket.claim && <Claim ticket={ticket} onChange={setData} />}
          <section className="panel space-y-4 p-5"><h2 className="font-semibold">Handling</h2>
            <Field label="Assigned to"><select value={ticket.assignedTo || ""} onChange={(event) => update({ assignedTo: event.target.value })} className="field"><option value="">Nobody</option>{[...new Set([...(agents.data || []), ...(ticket.assignedTo ? [ticket.assignedTo] : [])])].map((email) => <option key={email} value={email}>{email === user?.email ? `${email} (me)` : email}</option>)}</select></Field>
            <Field label="Status"><select value={ticket.status} onChange={(event) => update({ status: event.target.value })} className="field">{Object.entries(STATUS_STAFF).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}</select></Field>
            <Check label="Urgent" checked={ticket.priority === "high"} onChange={(high) => update({ priority: high ? "high" : "normal" })} /></section>
          <section className="panel p-5"><h2 className="font-semibold">History</h2><ol className="mt-3 space-y-3 text-sm">{ticket.history?.map((entry, index) => <li key={index}><span className="font-medium">{entry.event}</span><span className="block break-all text-subtle">{dateTime(entry.at)}, {entry.actorEmail}</span></li>)}</ol></section>
        </div>
      </div>
    </AdminPage>
  );
}
