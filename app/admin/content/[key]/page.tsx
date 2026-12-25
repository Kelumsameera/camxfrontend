"use client";

import axios from "axios";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { dateTime, send } from "@/lib/admin";
import { defaultContent } from "@/lib/content/defaults";
import { EDITORS, isContentKey, moved, PERIOD, SECTIONS } from "@/lib/content/fields";
import type { ContentKey, HomeContent, Section, SectionType } from "@/lib/content/types";
import type { Settings } from "@/lib/shop";
import { useApi } from "@/lib/useApi";
import { AdminPage, Badge, Check, Field, LoadState } from "../../ui";
import { Fields, ItemTools } from "../Fields";

type Value = Record<string, unknown>;
type Revision = { _id: string; number: number; note: string; actorEmail: string; createdAt: string };
type Entry = { draft: Value | null; published: Value | null; draftVersion: number; revision: number; publishedAt: string | null; revisions: Revision[] };

function HomeSections({ value, onChange }: { value: Section[]; onChange: (value: Section[]) => void }) {
  const [type, setType] = useState<SectionType>("products");
  const change = (index: number, patch: object) => onChange(value.map((section, at) => (at === index ? { ...section, ...patch } as Section : section)));
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">Sections, from top to bottom</h2>
      {value.map((section, index) => {
        const kind = SECTIONS[section.type];
        const title = "title" in section.data && section.data.title ? `${kind.label}: ${section.data.title}` : kind.label;
        return (
          <details key={section.id} className="panel">
            <summary className="flex cursor-pointer items-center justify-between gap-3 py-1 pl-5 pr-1"><span className="min-w-0 truncate font-medium">{title}{!section.visible && <span className="ml-2"><Badge tone="plain">Hidden</Badge></span>}{(section.startsAt || section.endsAt) && <span className="ml-2"><Badge tone="warn">Scheduled</Badge></span>}</span><span onClick={(event) => event.preventDefault()}><ItemTools name={title} index={index} count={value.length} onMove={(to) => onChange(moved(value, index, to))} onRemove={() => { if (window.confirm(`Remove “${title}”?`)) onChange(value.filter((_, at) => at !== index)); }} /></span></summary>
            <div className="space-y-5 border-t border-border p-5">
              <Check label="Show this section" checked={section.visible} onChange={(visible) => change(index, { visible })} />
              <Fields fields={kind.fields} value={section.data as unknown as Value} onChange={(data) => change(index, { data })} />
              <Fields fields={PERIOD} value={{ startsAt: section.startsAt, endsAt: section.endsAt }} onChange={(period) => change(index, period)} />
            </div>
          </details>
        );
      })}
      <div className="flex flex-wrap items-end gap-3"><Field label="Add a section"><select value={type} onChange={(event) => setType(event.target.value as SectionType)} className="field w-auto">{Object.entries(SECTIONS).map(([key, section]) => <option key={key} value={key}>{section.label}</option>)}</select></Field><button type="button" onClick={() => onChange([...value, { id: `${type}-${Date.now().toString(36)}`, type, visible: true, startsAt: null, endsAt: null, data: SECTIONS[type].blank() } as unknown as Section])} className="btn btn-outline">Add</button></div>
    </section>
  );
}

function Editor({ contentKey, entry, settings, reload }: { contentKey: ContentKey; entry: Entry; settings: Settings; reload: () => Promise<void> }) {
  const { path, fields } = EDITORS[contentKey];
  const [value, setValue] = useState<Value>(() => entry.draft || (defaultContent(contentKey, settings) as unknown as Value));
  const [version, setVersion] = useState(entry.draftVersion);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const base = `/api/content/${contentKey}`;
  const change = (next: Value) => { setValue(next); setDirty(true); };
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function save(): Promise<number | null> {
    const saved = await send<{ draft: Value; draftVersion: number }>("put", `${base}/draft`, { data: value, draftVersion: version }, "Draft saved.");
    if (!saved) return null;
    setValue(saved.draft); setVersion(saved.draftVersion); setDirty(false);
    return saved.draftVersion;
  }
  const pass = async () => (await send<{ token: string }>("post", "/api/content/preview", {}, ""))?.token;
  const run = async (work: () => Promise<unknown>) => { setBusy(true); try { await work(); } finally { setBusy(false); } };
  // The tab is opened first: browsers block windows opened after waiting for an answer.
  const preview = () => {
    const name = `camx-preview-${contentKey}`;
    const tab = window.open("", name);
    void run(async () => {
      const token = !dirty || (await save()) !== null ? await pass() : null;
      if (!token) return tab?.close();
      const form = Object.assign(document.createElement("form"), { method: "post", action: "/preview", target: name });
      for (const [key, data] of Object.entries({ token, path })) form.append(Object.assign(document.createElement("input"), { type: "hidden", name: key, value: data }));
      document.body.append(form); form.submit(); form.remove();
    });
  };
  const refresh = async () => { const token = await pass(); if (token) await axios.post("/preview/refresh", {}, { headers: { "x-preview-token": token } }).catch(() => null); };
  const publish = () => run(async () => {
    const current = dirty || !entry.draft ? await save() : version;
    if (current === null || !(await send("post", `${base}/publish`, { draftVersion: current, note }, "Published."))) return;
    await refresh(); await reload();
  });
  const restore = (number: number) => run(async () => { if (window.confirm(`Go back to version ${number}? It is published at once and your current draft is replaced.`) && await send("post", `${base}/revisions/${number}/restore`, { draftVersion: version }, "Restored.")) { await refresh(); await reload(); } });

  return (
    <div className="grid items-start gap-8 xl:grid-cols-[1fr_20rem]">
      <div className="min-w-0 space-y-8">
        {contentKey === "home" && <HomeSections value={(value as unknown as HomeContent).sections} onChange={(sections) => change({ ...value, sections })} />}
        <div className="panel p-5"><Fields fields={fields} value={value} onChange={change} /></div>
        {contentKey === "shipping-policy" && <p className="text-sm text-subtle">{"{{delivery_charges}}"} in a text is replaced by the current delivery charges from Settings.</p>}
      </div>
      <aside className="space-y-6 xl:sticky xl:top-6">
        <section className="panel space-y-3 p-5"><h2 className="font-semibold">Publish</h2><p className="text-sm text-subtle">{dirty ? "You have changes that are not saved." : entry.publishedAt ? `Published ${dateTime(entry.publishedAt)}` : "Visitors see the original text."}</p>
          <button type="button" disabled={busy || !dirty} onClick={() => run(save)} className="btn btn-outline w-full">Save draft</button>
          <button type="button" disabled={busy} onClick={preview} className="btn btn-outline w-full">Preview</button>
          <Field label="What changed? (optional)"><input value={note} maxLength={200} onChange={(event) => setNote(event.target.value)} className="field" /></Field>
          <button type="button" disabled={busy} onClick={publish} className="btn btn-primary w-full">{busy ? "Please wait…" : "Publish"}</button>
          {entry.published && <button type="button" disabled={busy} onClick={() => run(async () => { if (window.confirm("Throw away the draft and go back to what is published?") && await send("post", `${base}/discard`, { draftVersion: version }, "Draft discarded.")) await reload(); })} className="link min-h-10 text-sm">Discard draft</button>}
        </section>
        {entry.revisions.length > 0 && <section className="panel p-5"><h2 className="font-semibold">History</h2><ol className="mt-3 space-y-3 text-sm">{entry.revisions.map((revision, index) => <li key={revision._id}><span className="font-medium">Version {revision.number}</span>{index === 0 && <span className="text-subtle"> (live)</span>}<span className="block text-subtle">{dateTime(revision.createdAt)}, <span className="break-all">{revision.actorEmail}</span></span>{revision.note && <span className="block">{revision.note}</span>}{index > 0 && <button type="button" disabled={busy} onClick={() => restore(revision.number)} className="link min-h-10">Go back to this version</button>}</li>)}</ol></section>}
      </aside>
    </div>
  );
}

export default function ContentEditorPage() {
  const { key } = useParams<{ key: string }>();
  const known = isContentKey(key);
  const entry = useApi<Entry>(known ? `/api/content/${key}/edit` : "");
  const settings = useApi<Settings>("/api/settings");
  if (!known) return <AdminPage title="Content"><p>This page does not exist.</p></AdminPage>;
  return (
    <AdminPage title={EDITORS[key].label} actions={<Link href="/admin/content" className="btn btn-outline">All content</Link>}>
      <LoadState loading={entry.loading || settings.loading} error={entry.error || settings.error} retry={entry.reload} />
      {entry.data && settings.data && <Editor key={`${entry.data.draftVersion}-${entry.data.revision}`} contentKey={key} entry={entry.data} settings={settings.data} reload={entry.reload} />}
    </AdminPage>
  );
}
