"use client";

import Link from "next/link";
import { useState } from "react";
import { dateTime } from "@/lib/admin";
import { formatPrice } from "@/lib/shop";
import { QUOTE_KINDS, QUOTE_STATUS, type Quotation, type QuoteStatus } from "@/lib/quotation";
import { useApi } from "@/lib/useApi";
import { AdminPage, Badge, DataTable, LoadState, Pager, Tabs } from "../ui";

export default function QuotesPage() {
  const [status, setStatus] = useState<QuoteStatus | "">("requested");
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useApi<{ entries: Quotation[]; totalPages: number }>(`/api/quotes?page=${page}&status=${status}`);
  return (
    <AdminPage title="Quotations">
      <Tabs label="Status" value={status} onChange={(value) => { setStatus(value); setPage(1); }} options={[...(Object.keys(QUOTE_STATUS) as QuoteStatus[]).map((value) => ({ value, label: QUOTE_STATUS[value].label })), { value: "" as const, label: "All" }]} />
      <LoadState loading={loading && !data} error={error} retry={reload} />
      {data && <DataTable label="Quotations" head={["Number", "Received", "Customer", "Type", "Products", "Total", "Status"]} empty={!data.entries.length && "No quotations here."}>{data.entries.map((quote) => <tr key={quote.number}><td><Link href={`/admin/quotes/${quote.number}`} className="link whitespace-nowrap">{quote.number}</Link></td><td className="whitespace-nowrap">{dateTime(quote.createdAt)}</td><td>{quote.customer.name}{quote.customer.company && <span className="block text-subtle">{quote.customer.company}</span>}</td><td>{QUOTE_KINDS[quote.kind]}</td><td>{quote.items.length}</td><td className="whitespace-nowrap">{quote.total ? formatPrice(quote.total) : ""}</td><td><Badge tone={quote.expired ? "bad" : QUOTE_STATUS[quote.status].tone}>{quote.expired ? "Expired" : QUOTE_STATUS[quote.status].label}</Badge></td></tr>)}</DataTable>}
      {data && <Pager page={page} totalPages={data.totalPages} onPage={setPage} />}
    </AdminPage>
  );
}
