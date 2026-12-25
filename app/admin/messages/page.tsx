"use client";

import { useState } from "react";
import { dateTime, send } from "@/lib/admin";
import { useApi } from "@/lib/useApi";
import { AdminPage, Badge, LoadState, Pager } from "../ui";

type Message = { _id: string; name: string; email: string; subject: string; message: string; replied: boolean; createdAt: string };

export default function MessagesPage() {
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useApi<{ contacts: Message[]; totalPages: number }>(`/api/contacts/admin/all?page=${page}&limit=20`);
  return (
    <AdminPage title="Messages">
      <LoadState loading={loading && !data} error={error} retry={reload} />
      {data && <>{data.contacts.length ? <ul className="space-y-4">{data.contacts.map((item) => (
        <li key={item._id} className="panel p-5">
          <div className="flex flex-wrap items-center gap-3 text-sm"><strong>{item.name}</strong><span className="break-all text-subtle">{item.email}</span><span className="text-subtle">{dateTime(item.createdAt)}</span><Badge tone={item.replied ? "good" : "warn"}>{item.replied ? "Replied" : "Needs a reply"}</Badge></div>
          <h2 className="mt-3 font-semibold">{item.subject}</h2><p className="mt-1 whitespace-pre-line break-words">{item.message}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={`mailto:${item.email}?subject=${encodeURIComponent(`Re: ${item.subject}`)}`} className="btn btn-primary">Reply by email</a>
            {!item.replied && <button type="button" onClick={async () => { if (await send("patch", `/api/contacts/admin/replied/${item._id}`, {}, "Marked as replied.")) reload(); }} className="btn btn-outline">Mark as replied</button>}
            <button type="button" onClick={async () => { if (window.confirm("Delete this message?") && await send("delete", `/api/contacts/admin/${item._id}`, undefined, "Message deleted.")) reload(); }} className="btn btn-outline">Delete</button>
          </div>
        </li>
      ))}</ul> : <p className="rounded-2xl bg-muted px-6 py-14 text-center text-subtle">No messages yet.</p>}<Pager page={page} totalPages={data.totalPages} onPage={setPage} /></>}
    </AdminPage>
  );
}
