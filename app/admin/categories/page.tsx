"use client";

import { useState, type FormEvent } from "react";
import { send } from "@/lib/admin";
import { flattenCategories } from "@/lib/categories";
import type { CategoryNode } from "@/lib/shop";
import { useApi } from "@/lib/useApi";
import { AdminPage, Badge, Check, Field, LoadState, Modal } from "../ui";

type Node = CategoryNode & { parent?: string | null; order?: number };

function CategoryForm({ node, parent, tree, onClose, onSaved }: { node?: Node; parent?: string; tree: CategoryNode[]; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ name: node?.name || "", description: node?.description || "", image: node?.image || "", parent: node?.parent || parent || "", order: String(node?.order ?? 0), isActive: node?.isActive !== false });
  const [saving, setSaving] = useState(false);
  const bind = (name: "name" | "description" | "image" | "parent" | "order") => ({ value: form[name], onChange: (event: { target: { value: string } }) => setForm({ ...form, [name]: event.target.value }), className: "field" });
  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    if (await send(node ? "put" : "post", `/api/categories${node ? `/${node._id}` : ""}`, { ...form, parent: form.parent || null, order: Number(form.order) || 0 }, "Category saved.")) { onSaved(); onClose(); }
    setSaving(false);
  }
  return (
    <Modal title={node ? `Edit ${node.name}` : "New category"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name"><input required maxLength={80} {...bind("name")} /></Field>
        <Field label="Inside"><select {...bind("parent")}><option value="">Top level</option>{flattenCategories(tree, node?._id).map((item) => <option key={item._id} value={item._id}>{item.label}</option>)}</select></Field>
        <Field label="Description"><textarea {...bind("description")} className="field min-h-20" /></Field>
        <Field label="Image address"><input type="url" placeholder="https://" {...bind("image")} /></Field>
        <Field label="Display order" hint="Lower numbers come first."><input type="number" {...bind("order")} /></Field>
        <Check label="Active" checked={form.isActive} onChange={(isActive) => setForm({ ...form, isActive })} />
        <button disabled={saving} className="btn btn-primary w-full">{saving ? "Saving…" : "Save category"}</button>
      </form>
    </Modal>
  );
}

export default function CategoriesPage() {
  const { data, loading, error, reload } = useApi<Node[]>("/api/categories/tree");
  const [dialog, setDialog] = useState<{ node?: Node; parent?: string } | null>(null);
  const branch = (nodes: Node[]) => (
    <ul className="[&_ul]:ml-5 [&_ul]:border-l [&_ul]:border-border">
      {nodes.map((node) => (
        <li key={node._id}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-border px-4 py-3"><div className="min-w-40 flex-1"><p className="font-medium">{node.name} {node.isActive === false && <Badge tone="plain">Inactive</Badge>}</p><p className="text-sm text-subtle">{node.productCount} {node.productCount === 1 ? "product" : "products"}{node.description && `. ${node.description}`}</p></div>
            <div className="flex gap-4 text-sm"><button type="button" onClick={() => setDialog({ parent: node._id })} aria-label={`Add a category inside ${node.name}`} className="link min-h-10">Add inside</button><button type="button" onClick={() => setDialog({ node })} aria-label={`Edit ${node.name}`} className="link min-h-10">Edit</button><button type="button" onClick={async () => { if (window.confirm(`Delete ${node.name}? This cannot be undone.`) && await send("delete", `/api/categories/${node._id}`, undefined, "Category deleted.")) reload(); }} aria-label={`Delete ${node.name}`} className="link min-h-10">Delete</button></div></div>
          {node.children.length > 0 && branch(node.children)}
        </li>
      ))}
    </ul>
  );
  return (
    <AdminPage title="Categories" actions={<button type="button" onClick={() => setDialog({})} className="btn btn-primary">New category</button>}>
      <LoadState loading={loading} error={error} retry={reload} />
      {data && (data.length ? <div className="panel overflow-hidden">{branch(data)}</div> : <p className="rounded-2xl bg-muted px-6 py-14 text-center text-subtle">No categories yet.</p>)}
      {dialog && <CategoryForm {...dialog} tree={data || []} onClose={() => setDialog(null)} onSaved={reload} />}
    </AdminPage>
  );
}
