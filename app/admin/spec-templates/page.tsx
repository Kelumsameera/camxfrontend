"use client";

import { useState, type FormEvent } from "react";
import { send } from "@/lib/admin";
import { flattenCategories } from "@/lib/categories";
import type { CategoryNode } from "@/lib/shop";
import { useApi } from "@/lib/useApi";
import type { SpecTemplate } from "../ProductExtrasForm";
import { AdminPage, DataTable, Field, LoadState, Modal } from "../ui";

export default function SpecTemplatesPage() {
  const { data, loading, error, reload } = useApi<SpecTemplate[]>("/api/products/spec-templates");
  const categories = useApi<CategoryNode[]>("/api/categories/tree");
  const options = flattenCategories(categories.data || []);
  const [editing, setEditing] = useState<{ id?: string; name: string; category: string; fields: string } | null>(null);
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    const body = { name: editing.name, category: editing.category || null, fields: editing.fields.split("\n").map((line) => line.trim()).filter(Boolean) };
    if (await send(editing.id ? "put" : "post", `/api/products/spec-templates${editing.id ? `/${editing.id}` : ""}`, body)) { setEditing(null); void reload(); }
  }
  return (
    <AdminPage title="Specification templates" actions={<button type="button" onClick={() => setEditing({ name: "", category: "", fields: "" })} className="btn btn-primary">Add a template</button>}>
      <p className="text-subtle">Lists of specification names, so products of one kind can be filled in and compared the same way.</p>
      <LoadState loading={loading && !data} error={error} retry={reload} />
      {data && <DataTable label="Specification templates" head={["Name", "Category", "Specifications", "Actions"]} empty={!data.length && "No templates yet."}>{data.map((item) => <tr key={item._id}><td className="font-medium">{item.name}</td><td>{options.find((option) => option._id === item.category)?.name || "Any"}</td><td className="text-subtle">{item.fields.join(", ")}</td><td className="whitespace-nowrap"><button type="button" onClick={() => setEditing({ id: item._id, name: item.name, category: item.category || "", fields: item.fields.join("\n") })} className="link mr-4 min-h-10">Edit</button><button type="button" onClick={async () => { if (window.confirm(`Delete the template ${item.name}? Products keep their specifications.`) && await send("delete", `/api/products/spec-templates/${item._id}`, undefined, "Template deleted")) void reload(); }} className="link min-h-10">Delete</button></td></tr>)}</DataTable>}
      {editing && <Modal title={editing.id ? "Edit template" : "New template"} onClose={() => setEditing(null)}><form onSubmit={save} className="space-y-4"><Field label="Name"><input required maxLength={80} value={editing.name} onChange={(event) => setEditing({ ...editing, name: event.target.value })} className="field" /></Field><Field label="Category"><select value={editing.category} onChange={(event) => setEditing({ ...editing, category: event.target.value })} className="field"><option value="">Any</option>{options.map((option) => <option key={option._id} value={option._id}>{option.label}</option>)}</select></Field><Field label="Specification names" hint="One per line"><textarea required rows={8} value={editing.fields} onChange={(event) => setEditing({ ...editing, fields: event.target.value })} className="field" /></Field><button className="btn btn-primary">Save</button></form></Modal>}
    </AdminPage>
  );
}
