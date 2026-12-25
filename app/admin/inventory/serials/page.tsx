"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { formatDay } from "@/lib/shop";
import { SERIAL_STATUS, type Page, type Serial } from "@/lib/stock";
import { useApi } from "@/lib/useApi";
import { locationName, useLocations } from "../../LocationSelect";
import { AdminPage, Badge, DataTable, LoadState, Pager } from "../../ui";

export default function SerialsPage() {
  const locations = useLocations();
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useApi<Page<Serial>>(`/api/inventory/serials?page=${page}&q=${encodeURIComponent(q)}`);
  return (
    <AdminPage title="Serial numbers and warranty">
      <form onSubmit={(event: FormEvent) => { event.preventDefault(); setQ(text.trim()); setPage(1); }} className="flex max-w-xl gap-3"><input autoFocus type="search" aria-label="Serial number, order or product ID" placeholder="Scan a serial number, or enter an order number" value={text} onChange={(event) => setText(event.target.value)} className="field min-w-0 flex-1" /><button className="btn btn-primary">Find</button></form>
      <LoadState loading={loading && !data} error={error} retry={reload} />
      {data && <DataTable label="Serial numbers" head={["Serial number", "Product", "Status", "Order", "Sold", "Warranty until"]} empty={!data.entries.length && (q ? `Nothing found for ${q}.` : "No serial numbers yet. Turn them on in a product, then receive or sell it.")}>{data.entries.map((item) => { const over = item.warrantyUntil && new Date(item.warrantyUntil) < new Date(); return <tr key={item._id}><td className="font-medium">{item.serial}</td><td>{item.productName}</td><td><Badge tone={SERIAL_STATUS[item.status].tone}>{SERIAL_STATUS[item.status].label}</Badge>{locations.length > 1 && item.status === "in_stock" && <span className="ml-2 text-subtle">{locationName(locations, item.location)}</span>}</td><td>{item.orderId && <Link href={`/admin/orders/${encodeURIComponent(item.orderId)}`} className="link">{item.orderId}</Link>}</td><td className="whitespace-nowrap">{formatDay(item.soldAt)}</td><td className="whitespace-nowrap">{item.warrantyUntil ? <>{formatDay(item.warrantyUntil)} {over && <Badge tone="bad">Ended</Badge>}</> : item.status === "sold" ? "None recorded" : ""}</td></tr>; })}</DataTable>}
      {data && <Pager page={page} totalPages={data.totalPages} onPage={setPage} />}
    </AdminPage>
  );
}
