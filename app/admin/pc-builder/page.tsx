"use client";

import Link from "next/link";
import { useState } from "react";
import { refreshStore, send } from "@/lib/admin";
import { flattenCategories, type CategoryOption } from "@/lib/categories";
import type { CategoryNode } from "@/lib/shop";
import { useApi } from "@/lib/useApi";
import { AdminPage, Badge, Check, LoadState } from "../ui";

type Setup = { enabled: boolean; slots: { name: string; label: string; needs: string[]; categories: string[]; products: number; incomplete: { productId: string; name: string; missing: string[] }[] }[] };

function SetupForm({ setup, options, onSaved }: { setup: Setup; options: CategoryOption[]; onSaved: () => void }) {
  const [enabled, setEnabled] = useState(setup.enabled);
  const [chosen, setChosen] = useState<Record<string, string[]>>(() => Object.fromEntries(setup.slots.map((slot) => [slot.name, slot.categories])));
  const [saving, setSaving] = useState(false);
  async function save() {
    setSaving(true);
    if (await send("put", "/api/builder/setup", { enabled, slots: chosen })) { await refreshStore(); onSaved(); }
    setSaving(false);
  }
  return <>
    <section className="panel space-y-3 p-5"><Check label="Show the PC builder in the store" checked={enabled} onChange={setEnabled} /><button type="button" disabled={saving} onClick={save} className="btn btn-primary">{saving ? "Saving…" : "Save"}</button></section>
    <ul className="space-y-4">{setup.slots.map((slot) => <li key={slot.name} className="panel p-5"><div className="flex flex-wrap items-center gap-3"><h2 className="text-lg font-semibold">{slot.label}</h2>{slot.categories.length > 0 && <Badge tone={slot.incomplete.length ? "warn" : "good"}>{slot.products - slot.incomplete.length} of {slot.products} products complete</Badge>}</div>
      <p className="mt-1 text-sm text-subtle">Specifications it compares: {slot.needs.join(", ")}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">{chosen[slot.name].map((id) => <button key={id} type="button" aria-label={`Remove ${options.find((option) => option._id === id)?.name || "category"} from ${slot.label}`} onClick={() => setChosen({ ...chosen, [slot.name]: chosen[slot.name].filter((entry) => entry !== id) })} className="min-h-10 rounded-full bg-muted px-4 text-sm">{options.find((option) => option._id === id)?.name || "Deleted category"} ×</button>)}
        <select aria-label={`Add a category for ${slot.label}`} value="" onChange={(event) => setChosen({ ...chosen, [slot.name]: [...chosen[slot.name], event.target.value] })} className="field w-auto max-w-full"><option value="">Add a category</option>{options.filter((option) => !chosen[slot.name].includes(option._id)).map((option) => <option key={option._id} value={option._id}>{option.label}</option>)}</select></div>
      {slot.incomplete.length > 0 && <details className="mt-3"><summary className="link min-h-10 cursor-pointer">Products with missing specifications ({slot.incomplete.length})</summary><ul className="mt-2 space-y-2 text-sm">{slot.incomplete.map((product) => <li key={product.productId}><Link href={`/admin/products/${encodeURIComponent(product.productId)}`} className="link">{product.name}</Link> <span className="text-subtle">needs {product.missing.join(", ")}</span></li>)}</ul></details>}</li>)}</ul>
  </>;
}

export default function PcBuilderSetupPage() {
  const { data, loading, error, reload } = useApi<Setup>("/api/builder/setup");
  const categories = useApi<CategoryNode[]>("/api/categories/tree");
  return (
    <AdminPage title="PC builder">
      <p className="max-w-3xl text-subtle">Tell the builder which categories hold each part. It compares the specifications on the products, using exactly the names below. A missing specification is shown to customers as not confirmed.</p>
      <LoadState loading={(loading && !data) || !categories.data} error={error || categories.error} retry={() => { void reload(); void categories.reload(); }} />
      {data && categories.data && <SetupForm setup={data} options={flattenCategories(categories.data)} onSaved={() => void reload()} />}
    </AdminPage>
  );
}
