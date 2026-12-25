"use client";

import { useState } from "react";
import { dateTime } from "@/lib/admin";
import { useApi } from "@/lib/useApi";
import { AdminPage, DataTable, LoadState, Pager } from "../ui";

type Entry = { _id: string; actorEmail: string; method: string; path: string; fields: string[]; status: number; createdAt: string };
const ACTIONS: Record<string, string> = { POST: "Created", PUT: "Updated", PATCH: "Updated", DELETE: "Deleted" };

export default function ActivityPage() {
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useApi<{ entries: Entry[]; totalPages: number }>(`/api/logs/audit?page=${page}`);
  return (
    <AdminPage title="Activity">
      <p className="text-subtle">Every change made by an admin account.</p>
      <LoadState loading={loading && !data} error={error} retry={reload} />
      {data && <><DataTable label="Admin activity" head={["When", "Admin", "Action", "Fields", "Result"]} empty={!data.entries.length && "No activity yet."}>{data.entries.map((entry) => <tr key={entry._id}><td className="whitespace-nowrap">{dateTime(entry.createdAt)}</td><td>{entry.actorEmail}</td><td>{ACTIONS[entry.method] || entry.method} <span className="break-all text-subtle">{entry.path.replace(/^\/api\//, "")}</span></td><td className="text-subtle">{entry.fields?.join(", ")}</td><td>{entry.status < 400 ? "Done" : `Refused (${entry.status})`}</td></tr>)}</DataTable><Pager page={page} totalPages={data.totalPages} onPage={setPage} /></>}
    </AdminPage>
  );
}
