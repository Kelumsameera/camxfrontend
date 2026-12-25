"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { dateTime } from "@/lib/admin";
import { hasPermission, useUser } from "@/lib/auth";
import { STAGES, STATUS_STAFF, TICKET_TYPES, waitingFor, type TicketStatus, type TicketSummary, type TicketType } from "@/lib/support";
import { useApi } from "@/lib/useApi";
import { AdminPage, Badge, Check, DataTable, LoadState, Pager, Tabs } from "../ui";

export default function SupportDashboard() {
  const mayEdit = hasPermission(useUser(), "orders");
  const linked = useSearchParams().get("q") || "";
  const [filter, setFilter] = useState({ status: (linked ? "" : "open") as TicketStatus | "", type: "" as TicketType | "", q: linked, mine: false, page: 1 });
  const set = (change: Partial<typeof filter>) => setFilter({ ...filter, page: 1, ...change });
  const { data, loading, error, reload } = useApi<{ entries: TicketSummary[]; counts: Partial<Record<TicketStatus, number>>; totalPages: number }>(`/api/support/tickets?page=${filter.page}&status=${filter.status}&type=${filter.type}&mine=${filter.mine}&q=${encodeURIComponent(filter.q)}`);
  return (
    <AdminPage title="Support" actions={mayEdit && <Link href="/admin/support/replies" className="btn btn-outline">Saved answers</Link>}>
      <Tabs label="Status" value={filter.status} onChange={(status) => set({ status })} options={[...(Object.keys(STATUS_STAFF) as TicketStatus[]).map((value) => ({ value, label: `${STATUS_STAFF[value].label} (${data?.counts[value] || 0})` })), { value: "" as const, label: "All" }]} />
      <div className="flex flex-wrap items-center gap-3"><input type="search" aria-label="Search requests" placeholder="Number, customer, order, RMA or serial" value={filter.q} onChange={(event) => set({ q: event.target.value })} className="field min-w-0 max-w-md flex-1 basis-60" /><select aria-label="Type" value={filter.type} onChange={(event) => set({ type: event.target.value as TicketType | "" })} className="field w-auto"><option value="">All types</option>{Object.entries(TICKET_TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><Check label="Assigned to me" checked={filter.mine} onChange={(mine) => set({ mine })} /></div>
      <LoadState loading={loading && !data} error={error} retry={reload} />
      {data && <DataTable label="Support requests" head={["Request", "Customer", "Type", "Last message", "Assigned to", "Status"]} empty={!data.entries.length && "Nothing here."}>{data.entries.map((ticket) => <tr key={ticket.number}><td><Link href={`/admin/support/${ticket.number}`} className="font-medium hover:underline">{ticket.subject}</Link><span className="block text-subtle">{ticket.number}</span></td><td>{ticket.customer.name}<span className="block break-all text-subtle">{ticket.customer.email}</span></td><td>{TICKET_TYPES[ticket.type]}{ticket.claim && <span className="block text-subtle">{STAGES[ticket.claim.stage]}</span>}</td><td className="whitespace-nowrap">{dateTime(ticket.lastMessageAt)}{ticket.status === "open" && <span className="block text-subtle">Waiting {waitingFor(ticket.lastMessageAt)}</span>}</td><td className="break-all">{ticket.assignedTo || <span className="text-subtle">Nobody</span>}</td><td className="space-y-1"><Badge tone={STATUS_STAFF[ticket.status].tone}>{STATUS_STAFF[ticket.status].label}</Badge>{ticket.priority === "high" && <Badge tone="bad">Urgent</Badge>}</td></tr>)}</DataTable>}
      {data && <Pager page={filter.page} totalPages={data.totalPages} onPage={(page) => setFilter({ ...filter, page })} />}
    </AdminPage>
  );
}
