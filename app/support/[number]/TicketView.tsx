"use client";

import axios from "axios";
import Link from "next/link";
import toast from "react-hot-toast";
import { Badge } from "@/app/admin/ui";
import TicketThread from "@/app/components/TicketThread";
import { apiUrl } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { formatDay } from "@/lib/shop";
import { RESOLUTIONS, STAGES, STATUS_CUSTOMER, TICKET_TYPES, ticketPath, type Ticket } from "@/lib/support";
import { useApi } from "@/lib/useApi";

export default function TicketView({ number, secret }: { number: string; secret: string }) {
  const { data: ticket, error, setData } = useApi<Ticket>(ticketPath(number, secret));
  if (!ticket) return error ? <div role="alert"><h1 className="title">Request not found</h1><p className="mt-4 text-subtle">Open it with the link in your email, or sign in with the account you used.</p><Link href="/support" className="btn btn-primary mt-6">Support</Link></div> : <div role="status" aria-label="Loading request" className="h-96 animate-pulse rounded-3xl bg-muted" />;
  const { claim } = ticket;
  async function solved() { try { setData((await axios.post<Ticket>(apiUrl(ticketPath(number, secret, "/resolve")))).data); } catch (problem) { toast.error(errorMessage(problem, "Unable to update this request.")); } }
  return (
    <>
      <Link href="/support" className="link text-sm">Support</Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4"><div className="min-w-0"><h1 className="break-words text-2xl font-semibold tracking-tight">{ticket.subject}</h1><p className="mt-1 text-subtle">{TICKET_TYPES[ticket.type]} {ticket.number}, {formatDay(ticket.createdAt)}</p></div><Badge tone={STATUS_CUSTOMER[ticket.status].tone}>{STATUS_CUSTOMER[ticket.status].label}</Badge></div>
      {claim && <dl className="panel mt-6 grid gap-4 p-5 text-sm sm:grid-cols-2">{([["Progress", STAGES[claim.stage]], ["Return number", claim.rma], ["Product", ticket.item?.name || ticket.items?.map((item) => `${item.quantity} × ${item.name}`).join(", ")], ["Serial number", ticket.item?.serial], ["Warranty", claim.warrantyUntil ? `${claim.warranty === "valid" ? "Until" : "Ended on"} ${formatDay(claim.warrantyUntil)}` : claim.warranty === "unknown" ? "We will check it" : ""], ["Result", RESOLUTIONS[claim.resolution]], ["Serial number of the new item", claim.replacement?.serial]] as [string, string | null | undefined][]).filter(([, value]) => value).map(([label, value]) => <div key={label}><dt className="text-subtle">{label}</dt><dd className="font-medium">{value}</dd></div>)}</dl>}
      <div className="mt-8"><TicketThread ticket={ticket} secret={secret} onChange={setData} /></div>
      {["open", "waiting"].includes(ticket.status) && !claim && <button type="button" onClick={solved} className="link mt-6 min-h-11">My problem is solved</button>}
    </>
  );
}
