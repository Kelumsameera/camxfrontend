"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import toast from "react-hot-toast";
import { download, parseCsv, send } from "@/lib/admin";
import { apiUrl, buildApiHeaders } from "@/lib/api";
import { flattenCategories } from "@/lib/categories";
import { getCollection } from "@/lib/collections";
import { productsToCsv, readProductRows } from "@/lib/productCsv";
import { formatPrice, isRemoteUnknown, nameOf, safeImage, type CategoryNode, type Product } from "@/lib/shop";
import { useApi } from "@/lib/useApi";
import { AdminPage, Badge, DataTable, LoadState, Modal, Pager } from "../ui";

const LIMIT = 50; // Largest batch the API accepts.

function ImportDialog({ categories, onClose, onDone }: { categories: CategoryNode[]; onClose: () => void; onDone: () => void }) {
  const [plan, setPlan] = useState<ReturnType<typeof readProductRows> | null>(null);
  const [busy, setBusy] = useState(false);
  async function run() {
    if (!plan) return;
    setBusy(true);
    let added = 0;
    for (let start = 0; start < plan.products.length; start += LIMIT) {
      const batch = plan.products.slice(start, start + LIMIT);
      if (!await send("post", "/api/products/bulk", { products: batch }, "")) break;
      added += batch.length;
    }
    setBusy(false);
    if (added) { toast.success(`${added} of ${plan.products.length} products added.`); onDone(); }
    if (added === plan.products.length) onClose(); else setPlan({ products: plan.products.slice(added), problems: plan.problems });
  }
  return (
    <Modal title="Import products" onClose={onClose}>
      <p>Add new products from a CSV file. Existing products are not changed. Export first to get a file with the right columns.</p>
      <input type="file" accept=".csv,text/csv" aria-label="CSV file" onChange={async (event) => { const file = event.target.files?.[0]; if (file) setPlan(readProductRows(parseCsv(await file.text()), flattenCategories(categories))); }} className="mt-4 block w-full text-sm file:mr-4 file:min-h-11 file:rounded-full file:border file:border-solid file:border-border file:bg-transparent file:px-5 file:font-semibold file:text-foreground" />
      {plan && (plan.problems.length ? <div role="alert" className="mt-4 rounded-xl bg-muted p-4 text-sm"><p className="font-semibold">Fix these in the file, then choose it again:</p><ul className="mt-2 list-disc pl-5">{plan.problems.slice(0, 12).map((problem) => <li key={problem}>{problem}</li>)}</ul>{plan.problems.length > 12 && <p className="mt-2">and {plan.problems.length - 12} more</p>}</div> : <button type="button" disabled={busy || !plan.products.length} onClick={run} className="btn btn-primary mt-5 w-full">{busy ? "Importing…" : `Add ${plan.products.length} products`}</button>)}
    </Modal>
  );
}

export default function AdminProductsPage() {
  const [query, setQuery] = useState({ q: "", category: "", page: 1 });
  const [importing, setImporting] = useState(false);
  const { data, loading, error, reload } = useApi<{ products: Product[]; total: number; totalPages: number }>(`/api/products?${new URLSearchParams({ paginated: "true", limit: "25", q: query.q, category: query.category, page: String(query.page) })}`);
  const categories = useApi<CategoryNode[]>("/api/categories/tree");
  async function exportCsv() {
    try { download("camx-products.csv", productsToCsv((await getCollection<Product>(apiUrl("/api/products"), { headers: buildApiHeaders() })).data)); } catch { toast.error("Unable to export products."); }
  }
  async function remove(product: Product) {
    if (window.confirm(`Delete ${product.name}? This cannot be undone. To hide it instead, edit it and turn off Published.`) && await send("delete", `/api/products/${encodeURIComponent(product.productId)}`, undefined, "Product deleted.")) reload();
  }
  return (
    <AdminPage title="Products" actions={<><button type="button" onClick={exportCsv} className="btn btn-outline">Export CSV</button><button type="button" disabled={!categories.data} onClick={() => setImporting(true)} className="btn btn-outline">Import CSV</button><Link href="/admin/productAdd" className="btn btn-primary">Add product</Link></>}>
      <form onSubmit={(event) => { event.preventDefault(); setQuery({ ...query, q: String(new FormData(event.currentTarget).get("q") || "").trim(), page: 1 }); }} className="flex flex-wrap gap-3"><input name="q" type="search" aria-label="Search products" placeholder="Name, brand, SKU or tag" className="field min-w-0 flex-1 basis-60" /><select aria-label="Category" value={query.category} onChange={(event) => setQuery({ ...query, category: event.target.value, page: 1 })} className="field w-auto max-w-full"><option value="">All categories</option>{flattenCategories(categories.data || []).map((item) => <option key={item._id} value={item._id}>{item.label}</option>)}</select><button className="btn btn-primary">Search</button></form>
      <LoadState loading={loading && !data} error={error} retry={reload} />
      {data && <div aria-busy={loading} className={`space-y-4 ${loading ? "opacity-60" : ""}`}><p className="text-sm text-subtle">{data.total} {data.total === 1 ? "product" : "products"}</p>
        <DataTable label="Products" head={["Product", "Category", "Price", "Stock", "Status", "Action"]} empty={!data.products.length && "No products match."}>{data.products.map((product) => { const src = safeImage(product.images[0]); const href = `/admin/products/${encodeURIComponent(product.productId)}`; return <tr key={product.productId}>
          <td className="min-w-64"><div className="flex items-center gap-3"><Image src={src} alt="" width={48} height={48} unoptimized={isRemoteUnknown(src)} className="size-12 shrink-0 rounded-lg border border-border bg-white object-contain" /><div><Link href={href} className="font-medium hover:underline">{product.name}</Link><span className="block text-subtle">{product.sku || product.brand}{!!product.variants?.length && `, ${product.variants.length} options`}</span></div></div></td>
          <td>{nameOf(product.category)}</td><td className="whitespace-nowrap tabular-nums">{formatPrice(product.price)}</td><td className="tabular-nums">{product.stock}</td>
          <td><Badge tone={product.isPublished === false ? "plain" : product.isAvailable === false || !product.stock ? "bad" : "good"}>{product.isPublished === false ? "Draft" : product.isAvailable === false ? "Unavailable" : product.stock ? "On sale" : "Out of stock"}</Badge>{product.isFeatured && <span className="ml-1"><Badge tone="plain">Featured</Badge></span>}</td>
          <td className="whitespace-nowrap"><Link href={href} className="link">Edit</Link><button type="button" onClick={() => remove(product)} className="link ml-4 min-h-10">Delete</button></td></tr>; })}</DataTable>
        <Pager page={query.page} totalPages={data.totalPages} onPage={(page) => setQuery({ ...query, page })} /></div>}
      {importing && categories.data && <ImportDialog categories={categories.data} onClose={() => setImporting(false)} onDone={reload} />}
    </AdminPage>
  );
}
