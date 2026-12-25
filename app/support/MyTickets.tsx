"use client";

import Link from "next/link";
import { Badge } from "@/app/admin/ui";
import { useUser } from "@/lib/auth";
import { formatDay } from "@/lib/shop";
import { STATUS_CUSTOMER, TICKET_TYPES, type TicketSummary } from "@/lib/support";
import { useApi } from "@/lib/useApi";

export default function MyTickets() {
  const user = useUser();
  const { data } = useApi<TicketSummary[]>(user ? "/api/support/mine" : "");
  if (!data?.length) return null;
  return <section className="mt-10"><h2 className="mb-4 text-xl font-semibold">Your requests</h2><ul className="space-y-3">{data.map((ticket) => <li key={ticket.number}><Link href={`/support/${ticket.number}`} className="panel flex flex-wrap items-center justify-between gap-3 p-5 hover:border-foreground/40"><span className="min-w-0"><strong className="block font-semibold">{ticket.subject}</strong><span className="text-sm text-subtle">{TICKET_TYPES[ticket.type]}, {formatDay(ticket.lastMessageAt)}</span></span><Badge tone={STATUS_CUSTOMER[ticket.status].tone}>{STATUS_CUSTOMER[ticket.status].label}</Badge></Link></li>)}</ul></section>;
}
