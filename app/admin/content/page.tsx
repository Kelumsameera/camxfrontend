"use client";

import Link from "next/link";
import { useState } from "react";
import { dateTime } from "@/lib/admin";
import { EDITORS } from "@/lib/content/fields";
import type { ContentKey } from "@/lib/content/types";
import { useApi } from "@/lib/useApi";
import { AdminPage, Badge, DataTable, LoadState, Tabs } from "../ui";
import { MediaLibrary } from "./MediaPicker";

type Row = { key: ContentKey; publishedAt: string | null; updatedAt: string | null; updatedBy: string; hasDraft: boolean };

export default function ContentPage() {
  const [tab, setTab] = useState<"pages" | "media">("pages");
  const { data, error, loading, reload } = useApi<Row[]>("/api/content");
  return (
    <AdminPage title="Content">
      <Tabs label="Section" value={tab} onChange={setTab} options={[{ value: "pages", label: "Pages" }, { value: "media", label: "Pictures" }]} />
      {tab === "media" ? <MediaLibrary /> : <><LoadState loading={loading} error={error} retry={reload} />
        {data && <DataTable label="Pages" head={["Page", "Status", "Last change", "Action"]}>{data.map((row) => <tr key={row.key}><td className="font-medium">{EDITORS[row.key].label}</td><td><Badge tone={row.publishedAt ? "good" : "plain"}>{row.publishedAt ? "Published" : "Original text"}</Badge>{row.hasDraft && <span className="ml-2"><Badge tone="warn">Unpublished changes</Badge></span>}</td><td>{dateTime(row.updatedAt) || "Never"}<span className="block text-subtle">{row.updatedBy}</span></td><td><Link href={`/admin/content/${row.key}`} className="link inline-flex min-h-10 items-center">Edit</Link></td></tr>)}</DataTable>}</>}
    </AdminPage>
  );
}
