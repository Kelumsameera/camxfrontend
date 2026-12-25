"use client";

import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { dateTime, send } from "@/lib/admin";
import { useApi } from "@/lib/useApi";
import { AdminPage, Badge, Check, DataTable, Field, LoadState, Modal, Pager, Tabs } from "../ui";

type Job = { _id: string; to: string; template: string; subject: string; status: string; attempts: number; lastError: string; reference: string; createdAt: string; sentAt?: string; nextAttemptAt: string };
type Log = { entries: Job[]; page: number; totalPages: number; counts: Record<string, number>; mode: string };
type Template = { key: string; group: string; label: string; locked: boolean; subject: string; heading: string; body: string; enabled: boolean; customised: boolean };

const STATUSES = ["", "pending", "sent", "failed", "expired", "cancelled"];
const TONE: Record<string, "good" | "warn" | "bad" | "plain"> = { sent: "good", pending: "warn", sending: "warn", failed: "bad", expired: "bad" };
const MODE: Record<string, string> = { off: "Email sending is not configured. Messages wait in the queue and are dropped when they become out of date.", refused: "Development may only use a mail catcher on this computer. Nothing is sent.", file: "Development mode: messages are written to the .mail folder on the server, not sent." };

export default function EmailsPage() {
  const [tab, setTab] = useState<"log" | "templates">("log");
  async function check() {
    const result = await send<{ ok: boolean; message: string }>("post", "/api/emails/check", {}, "");
    if (result) (result.ok ? toast.success : toast.error)(result.message, { duration: 8000 });
  }
  return (
    <AdminPage title="Emails" actions={<><button type="button" onClick={check} className="btn btn-outline">Check the mail server</button><button type="button" onClick={() => send("post", "/api/emails/test", {}, "Test message queued to your address.")} className="btn btn-outline">Send me a test</button></>}>
      <Tabs label="Section" value={tab} onChange={setTab} options={[{ value: "log", label: "Delivery log" }, { value: "templates", label: "Templates" }]} />
      {tab === "log" ? <DeliveryLog /> : <Templates />}
    </AdminPage>
  );
}

function DeliveryLog() {
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useApi<Log>(`/api/emails?page=${page}&status=${status}&q=${encodeURIComponent(q)}`);
  return (
    <>
      {data && MODE[data.mode] && <p role="status" className="rounded-2xl bg-amber-100 p-4 text-sm text-amber-950 dark:bg-amber-950 dark:text-amber-100">{MODE[data.mode]}</p>}
      <div className="flex flex-wrap gap-3">
        <input type="search" aria-label="Search emails" placeholder="Address or order ID" value={q} onChange={(event) => { setQ(event.target.value); setPage(1); }} className="field max-w-xs" />
        <Tabs label="Status" value={status} onChange={(value) => { setStatus(value); setPage(1); }} options={STATUSES.map((value) => ({ value, label: `${value ? value[0].toUpperCase() + value.slice(1) : "All"}${value && data?.counts[value] ? ` (${data.counts[value]})` : ""}` }))} />
      </div>
      <LoadState loading={loading && !data} error={error} retry={reload} />
      {data && <><DataTable label="Emails" head={["To", "Message", "Status", "Tries", "Created", "Action"]} empty={!data.entries.length && "No emails match."}>
        {data.entries.map((job) => <tr key={job._id}><td className="break-all">{job.to}</td><td>{job.subject || job.template.replace(/_/g, " ")}{job.reference && <span className="block text-subtle">{job.reference}</span>}{job.lastError && <span className="block text-red-700 dark:text-red-400">{job.lastError}</span>}</td><td><Badge tone={TONE[job.status] || "plain"}>{job.status}</Badge></td><td>{job.attempts}</td><td className="whitespace-nowrap">{dateTime(job.createdAt)}</td>
          <td>{["failed", "pending"].includes(job.status) && <span className="flex gap-4"><button type="button" onClick={async () => { if (await send("post", `/api/emails/${job._id}/retry`, {}, "Queued again.")) void reload(); }} className="link min-h-10">Send now</button><button type="button" onClick={async () => { if (await send("post", `/api/emails/${job._id}/cancel`, {}, "Cancelled.")) void reload(); }} className="link min-h-10">Cancel</button></span>}</td></tr>)}
      </DataTable><Pager page={data.page} totalPages={data.totalPages} onPage={setPage} /></>}
    </>
  );
}

function Templates() {
  const { data, error, loading, reload } = useApi<Template[]>("/api/emails/templates");
  const [editing, setEditing] = useState<Template | null>(null);
  const [preview, setPreview] = useState<{ subject: string; html: string } | null>(null);
  const url = editing ? `/api/emails/templates/${editing.key}` : "";
  const change = (patch: Partial<Template>) => { setEditing((current) => current && { ...current, ...patch }); setPreview(null); };
  const close = () => { setEditing(null); setPreview(null); };
  async function save(event: FormEvent) { event.preventDefault(); if (await send("put", url, editing, "Template saved.")) { close(); void reload(); } }
  return (
    <>
      <LoadState loading={loading} error={error} retry={reload} />
      {data && <DataTable label="Email templates" head={["Message", "Group", "Subject", "Status", "Action"]}>{data.map((item) => <tr key={item.key}><td className="font-medium">{item.label}</td><td>{item.group}</td><td>{item.subject}</td><td><Badge tone={item.enabled ? "good" : "plain"}>{item.enabled ? "On" : "Off"}</Badge>{item.customised && <span className="ml-2 text-subtle">Edited</span>}</td><td><button type="button" onClick={() => setEditing(item)} className="link min-h-10">Edit</button></td></tr>)}</DataTable>}
      {editing && <Modal title={editing.label} onClose={close}>
        <form onSubmit={save} className="space-y-4">
          <Field label="Subject"><input required maxLength={200} value={editing.subject} onChange={(event) => change({ subject: event.target.value })} className="field" /></Field>
          <Field label="Heading"><input required maxLength={200} value={editing.heading} onChange={(event) => change({ heading: event.target.value })} className="field" /></Field>
          <Field label="Text" hint="Leave an empty line between paragraphs. Order details, codes and buttons are added automatically."><textarea required rows={7} maxLength={5000} value={editing.body} onChange={(event) => change({ body: event.target.value })} className="field" /></Field>
          {editing.locked ? <p className="text-sm text-subtle">This message protects accounts, so it cannot be switched off.</p> : <Check label="Send this message" checked={editing.enabled} onChange={(enabled) => change({ enabled })} />}
          <div className="flex flex-wrap gap-3"><button className="btn btn-primary">Save</button><button type="button" onClick={async () => setPreview(await send("post", `${url}/preview`, editing, ""))} className="btn btn-outline">Preview</button>{editing.customised && <button type="button" onClick={async () => { if (await send("delete", url, undefined, "Original wording restored.")) { close(); void reload(); } }} className="btn btn-outline">Restore original</button>}</div>
          {preview && <div><p className="mb-2 text-sm"><span className="text-subtle">Subject:</span> {preview.subject}</p><iframe title="Email preview" sandbox="" srcDoc={preview.html} className="h-96 w-full rounded-xl border border-border bg-white" /></div>}
        </form>
      </Modal>}
    </>
  );
}
