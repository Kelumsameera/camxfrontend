"use client";

import axios from "axios";
import { useState } from "react";
import toast from "react-hot-toast";
import { dateTime, download, toCsv } from "@/lib/admin";
import { apiUrl, buildApiHeaders } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { AdminPage, DataTable, LoadState, Pager } from "../ui";

type Page = { subscribers: { _id: string; email: string; createdAt: string }[]; total: number; totalPages: number };

export default function NewsletterPage() {
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useApi<Page>(`/api/newsletter?page=${page}`);
  async function exportAll() {
    try {
      const rows: string[][] = [["Email", "Subscribed"]];
      for (let current = 1, last = 1; current <= last; current++) { const body = (await axios.get<Page>(apiUrl(`/api/newsletter?page=${current}&limit=100`), { headers: buildApiHeaders() })).data; last = body.totalPages; rows.push(...body.subscribers.map((item) => [item.email, item.createdAt])); }
      download("camx-subscribers.csv", toCsv(rows));
    } catch { toast.error("Unable to export subscribers."); }
  }
  return (
    <AdminPage title="Newsletter" actions={<button type="button" disabled={!data?.total} onClick={exportAll} className="btn btn-outline">Export CSV</button>}>
      <LoadState loading={loading && !data} error={error} retry={reload} />
      {data && <><p className="text-sm text-subtle">{data.total} {data.total === 1 ? "subscriber" : "subscribers"}</p><DataTable label="Subscribers" head={["Email", "Subscribed"]} empty={!data.subscribers.length && "No subscribers yet."}>{data.subscribers.map((item) => <tr key={item._id}><td>{item.email}</td><td>{dateTime(item.createdAt)}</td></tr>)}</DataTable><Pager page={page} totalPages={data.totalPages} onPage={setPage} /></>}
    </AdminPage>
  );
}
