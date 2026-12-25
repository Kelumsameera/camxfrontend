"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { send } from "@/lib/admin";
import type { SavedReply } from "@/lib/support";
import { useApi } from "@/lib/useApi";
import { AdminPage, Field, LoadState } from "../../ui";

function Replies({ saved }: { saved: SavedReply[] }) {
  const [replies, setReplies] = useState(saved.map((entry, id) => ({ ...entry, id })));
  const [saving, setSaving] = useState(false);
  const change = (id: number, patch: Partial<SavedReply>) => setReplies(replies.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)));
  async function save(event: FormEvent) { event.preventDefault(); setSaving(true); await send("put", "/api/support/replies", { replies: replies.map(({ title, body }) => ({ title, body })) }); setSaving(false); }
  return (
    <form onSubmit={save} className="max-w-3xl space-y-5">
      {replies.map((entry, index) => <fieldset key={entry.id} className="panel space-y-4 p-5"><legend className="sr-only">Answer {index + 1}</legend><Field label="Title"><input required maxLength={80} value={entry.title} onChange={(event) => change(entry.id, { title: event.target.value })} className="field" /></Field><Field label="Text"><textarea required maxLength={5000} value={entry.body} onChange={(event) => change(entry.id, { body: event.target.value })} className="field min-h-28" /></Field><button type="button" aria-label={`Remove ${entry.title || `answer ${index + 1}`}`} onClick={() => setReplies(replies.filter((item) => item.id !== entry.id))} className="link min-h-10">Remove</button></fieldset>)}
      <div className="flex flex-wrap gap-3"><button type="button" disabled={replies.length >= 50} onClick={() => setReplies([...replies, { title: "", body: "", id: Math.max(-1, ...replies.map((entry) => entry.id)) + 1 }])} className="btn btn-outline">Add an answer</button><button disabled={saving} className="btn btn-primary">{saving ? "Saving…" : "Save answers"}</button></div>
    </form>
  );
}

export default function SavedRepliesPage() {
  const { data, loading, error, reload } = useApi<SavedReply[]>("/api/support/replies");
  return <AdminPage title="Saved answers"><p className="text-subtle"><Link href="/admin/support" className="link">All requests</Link>. Texts the team sends often. They are put in the answer box, where they can be changed before sending.</p><LoadState loading={loading && !data} error={error} retry={reload} />{data && <Replies saved={data} />}</AdminPage>;
}
