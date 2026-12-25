"use client";

import Link from "next/link";
import { useState } from "react";
import { dateTime } from "@/lib/admin";
import { formatPrice } from "@/lib/shop";
import { useApi } from "@/lib/useApi";
import { KINDS, PROVIDERS, RefundActions, TONES, type Refund, type Transaction } from "../payments-ui";
import { AdminPage, Badge, DataTable, LoadState, Pager, Tabs } from "../ui";

type Page<T> = { entries: T[]; page: number; totalPages: number };
const label = (value: string) => (value ? value[0].toUpperCase() + value.slice(1) : "All");
const orderLink = (id: string) => <Link href={`/admin/orders/${encodeURIComponent(id)}`} className="link break-all">{id}</Link>;

export default function PaymentsPage() {
  const [tab, setTab] = useState<"refunds" | "transactions">("refunds");
  return (
    <AdminPage title="Payments">
      <Tabs label="Section" value={tab} onChange={setTab} options={[{ value: "refunds", label: "Refunds" }, { value: "transactions", label: "All transactions" }]} />
      {tab === "refunds" ? <Refunds /> : <Transactions />}
    </AdminPage>
  );
}

function Refunds() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useApi<Page<Refund>>(`/api/payments/refunds?page=${page}&status=${status}`);
  return (
    <>
      <Tabs label="Status" value={status} onChange={(value) => { setStatus(value); setPage(1); }} options={["", "requested", "approved", "processing", "completed", "failed", "rejected"].map((value) => ({ value, label: label(value) }))} />
      <LoadState loading={loading && !data} error={error} retry={reload} />
      {data && <><DataTable label="Refunds" head={["Order", "Amount", "Reason", "Requested", "Status", "Action"]} empty={!data.entries.length && "No refunds here."}>
        {data.entries.map((refund) => <tr key={refund._id}><td>{orderLink(refund.orderId)}</td><td className="whitespace-nowrap tabular-nums">{formatPrice(refund.amount)}</td><td>{refund.reason}{refund.problem && <span className="block text-red-700 dark:text-red-400">{refund.problem}</span>}</td><td>{dateTime(refund.createdAt)}<span className="block break-all text-subtle">{refund.requestedBy}</span></td><td><Badge tone={TONES[refund.status] || "plain"}>{refund.status}</Badge>{refund.reference && <span className="block text-subtle">{refund.reference}</span>}</td><td><RefundActions refund={refund} onDone={reload} /></td></tr>)}
      </DataTable><Pager page={data.page} totalPages={data.totalPages} onPage={setPage} /></>}
    </>
  );
}

function Transactions() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useApi<Page<Transaction>>(`/api/payments/transactions?page=${page}&status=${status}`);
  return (
    <>
      <Tabs label="Status" value={status} onChange={(value) => { setStatus(value); setPage(1); }} options={["", "completed", "unexpected", "pending", "failed", "cancelled"].map((value) => ({ value, label: value === "unexpected" ? "Needs a refund" : label(value) }))} />
      <LoadState loading={loading && !data} error={error} retry={reload} />
      {data && <><DataTable label="Transactions" head={["When", "Order", "Type", "Amount", "Reference", "Status"]} empty={!data.entries.length && "No transactions here."}>
        {data.entries.map((entry) => <tr key={entry._id}><td className="whitespace-nowrap">{dateTime(entry.createdAt)}</td><td>{orderLink(entry.orderId)}</td><td>{KINDS[entry.kind]}<span className="block text-subtle">{PROVIDERS[entry.provider]}</span></td><td className="whitespace-nowrap tabular-nums">{entry.kind === "refund" || entry.kind === "chargeback" ? "−" : ""}{formatPrice(entry.amount)}</td><td className="break-all">{entry.providerRef}{entry.note && <span className="block text-subtle">{entry.note}</span>}</td><td><Badge tone={TONES[entry.status] || "plain"}>{entry.status}</Badge></td></tr>)}
      </DataTable><Pager page={data.page} totalPages={data.totalPages} onPage={setPage} /></>}
    </>
  );
}
