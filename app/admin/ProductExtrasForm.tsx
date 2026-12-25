"use client";

import Link from "next/link";
import axios from "axios";
import { Trash2, Upload } from "lucide-react";
import { useState, type ChangeEvent, type Dispatch, type SetStateAction } from "react";
import toast from "react-hot-toast";
import { send } from "@/lib/admin";
import { errorMessage } from "@/lib/errors";
import { MAX_VIDEO_MB, uploadVideo } from "@/lib/media";
import { CONDITIONS, type Product } from "@/lib/shop";
import { useApi } from "@/lib/useApi";
import { ProductsField } from "./content/Fields";
import { Check, Field } from "./ui";

export type SpecTemplate = { _id: string; name: string; category: string | null; fields: string[] };
type Row = Record<string, string>;

export const readExtras = (product?: Product) => ({
  attributes: (product?.attributes || []).map((row): Row => ({ name: row.name, value: row.value })),
  compatibility: (product?.compatibility || []).map((row): Row => ({ item: row.item, status: row.status, note: row.note || "" })),
  documents: (product?.documents || []).map((row): Row => ({ title: row.title, url: row.url })),
  videos: (product?.videos || []).map((id): Row => ({ url: id.startsWith("https://") ? id : `https://youtu.be/${id}` })),
  condition: product?.condition || "", months: String(product?.warranty?.months || ""), warrantyType: product?.warranty?.type || "", warrantyNote: product?.warranty?.note || "",
  accessories: product?.accessories || [], boughtTogether: product?.boughtTogether || [],
  bundle: (product?.bundleItems || []).map((row) => ({ ...row, quantity: String(row.quantity) })),
  preorder: Boolean(product?.preorder?.enabled), remaining: String(product?.preorder?.remaining ?? 0), availableFrom: product?.preorder?.availableFrom?.slice(0, 10) || "", preorderNote: product?.preorder?.note || "",
  trackSerials: Boolean(product?.trackSerials), reorderLevel: String(product?.reorderLevel ?? 5),
});
export type Extras = ReturnType<typeof readExtras>;
export const extrasToSend = (value: Extras, product?: Product) => ({
  attributes: value.attributes, compatibility: value.compatibility, documents: value.documents.filter((row) => row.title || row.url), videos: value.videos.map((row) => row.url).filter(Boolean), condition: value.condition,
  warranty: { months: Number(value.months) || null, type: value.warrantyType, note: value.warrantyNote }, accessories: value.accessories, boughtTogether: value.boughtTogether,
  bundleItems: value.bundle.map((row) => ({ ...row, quantity: Number(row.quantity) })),
  // The number of places only changes when staff edit it, so an open form cannot undo pre-orders made meanwhile.
  preorder: { enabled: value.preorder, ...(value.remaining !== String(product?.preorder?.remaining ?? "") && { remaining: Number(value.remaining) || 0 }), availableFrom: value.availableFrom || null, note: value.preorderNote },
  trackSerials: value.trackSerials, reorderLevel: Number(value.reorderLevel) || 0,
});

function Rows({ label, add, rows, columns, onChange }: { label: string; add: string; rows: Row[]; columns: { key: string; label: string; options?: [string, string][]; type?: string }[]; onChange: (rows: Row[]) => void }) {
  return (
    <div><h3 className="font-semibold">{label}</h3>
      <ul className="mt-2 space-y-2">{rows.map((row, index) => <li key={index} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">{columns.map((column) => { const props = { "aria-label": `${column.label} ${index + 1}`, value: row[column.key] || "", onChange: (event: { target: { value: string } }) => onChange(rows.map((entry, at) => (at === index ? { ...entry, [column.key]: event.target.value } : entry))), className: "field min-w-0 flex-1 basis-32" }; return column.options ? <select key={column.key} {...props}>{column.options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select> : <input key={column.key} type={column.type || "text"} placeholder={column.label} {...props} />; })}<button type="button" aria-label={`Remove ${label.toLowerCase()} ${index + 1}`} onClick={() => onChange(rows.filter((_, at) => at !== index))} className="icon-btn"><Trash2 size={17} aria-hidden /></button></li>)}</ul>
      <button type="button" onClick={() => onChange([...rows, Object.fromEntries(columns.map((column) => [column.key, column.options?.[0][0] || ""]))])} className="btn btn-outline mt-3">{add}</button>
    </div>
  );
}

export default function ProductExtrasForm({ value, onChange, category, product }: { value: Extras; onChange: Dispatch<SetStateAction<Extras>>; category: string; product?: Product }) {
  const templates = useApi<SpecTemplate[]>("/api/products/spec-templates");
  const [packs, setPacks] = useState("1");
  const [progress, setProgress] = useState<number | null>(null);
  async function addVideo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setProgress(0);
    try { const { url } = await uploadVideo(file, product?.name || file.name, setProgress); onChange((current) => ({ ...current, videos: [...current.videos, { url }] })); toast.success("Video added. Save the product to keep it."); }
    catch (problem) { toast.error(axios.isAxiosError(problem) ? errorMessage(problem, "Unable to upload the video.") : problem instanceof Error ? problem.message : "Unable to upload the video."); }
    setProgress(null);
  }
  const set = (change: Partial<Extras>) => onChange((current) => ({ ...current, ...change }));
  const text = (name: { [K in keyof Extras]: Extras[K] extends string ? K : never }[keyof Extras]) => ({ value: value[name] as string, onChange: (event: { target: { value: string } }) => set({ [name]: event.target.value }), className: "field" });
  const sorted = [...(templates.data || [])].sort((a, b) => Number(b.category === category) - Number(a.category === category));
  const panel = "panel space-y-6 p-5";
  return (
    <>
      <section className={panel}><h2 className="text-lg font-semibold">Specifications and warranty</h2>
        <div className="flex flex-wrap items-end gap-3"><Field label="Start from a template" className="min-w-0 flex-1 basis-60"><select value="" onChange={(event) => { const template = sorted.find((item) => item._id === event.target.value); if (template) set({ attributes: [...value.attributes, ...template.fields.filter((name) => !value.attributes.some((row) => row.name === name)).map((name) => ({ name, value: "" }))] }); }} className="field"><option value="">Choose a template</option>{sorted.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}</select></Field><Link href="/admin/spec-templates" className="link flex min-h-11 items-center text-sm">Manage templates</Link></div>
        <Rows label="Specifications" add="Add a specification" rows={value.attributes} columns={[{ key: "name", label: "Name" }, { key: "value", label: "Value" }]} onChange={(attributes) => set({ attributes })} />
        <Rows label="Compatibility" add="Add a compatible item" rows={value.compatibility} columns={[{ key: "item", label: "Device, app or system" }, { key: "status", label: "Works", options: [["unknown", "Not confirmed"], ["yes", "Works"], ["no", "Does not work"]] }, { key: "note", label: "Note" }]} onChange={(compatibility) => set({ compatibility })} />
        <div className="grid gap-4 sm:grid-cols-3"><Field label="Condition"><select {...text("condition")}><option value="">Not stated</option>{Object.entries(CONDITIONS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></Field><Field label="Warranty (months)"><input type="number" min="0" max="240" step="1" {...text("months")} /></Field><Field label="Warranty by"><select {...text("warrantyType")}><option value="">Not stated</option><option value="manufacturer">Manufacturer</option><option value="store">Store</option></select></Field><Field label="Warranty note" className="sm:col-span-3"><input maxLength={500} {...text("warrantyNote")} /></Field></div>
        <Rows label="Manuals and datasheets" add="Add a document" rows={value.documents} columns={[{ key: "title", label: "Title" }, { key: "url", label: "https:// address", type: "url" }]} onChange={(documents) => set({ documents })} />
        <div><Rows label="Videos" add="Add a YouTube video" rows={value.videos} columns={[{ key: "url", label: "Video address", type: "url" }]} onChange={(videos) => set({ videos })} />
          <label className={`btn btn-outline mt-3 cursor-pointer focus-within:outline-2 ${progress === null ? "" : "pointer-events-none opacity-60"}`}><Upload size={16} aria-hidden />{progress === null ? "Upload a video" : `Uploading ${progress}%`}<input type="file" accept="video/mp4,video/webm,video/quicktime" disabled={progress !== null} onChange={addVideo} className="sr-only" /></label><p className="mt-2 text-sm text-subtle">MP4, WebM or MOV, up to {MAX_VIDEO_MB} MB.</p></div>
      </section>
      <section className={panel}><h2 className="text-lg font-semibold">Related products and bundles</h2>
        <ProductsField label="Accessories" value={value.accessories} onChange={(accessories) => set({ accessories })} />
        <ProductsField label="Often bought together" value={value.boughtTogether} max={3} onChange={(boughtTogether) => set({ boughtTogether })} />
        <p className="text-sm text-subtle">When this is empty, products that customers really ordered together are shown.</p>
        <ProductsField label="Bundle contents" value={value.bundle.map((row) => row.productId)} onChange={(ids) => set({ bundle: ids.map((productId) => value.bundle.find((row) => row.productId === productId) || { productId, quantity: "1" }) })} />
        {value.bundle.length > 0 && <div className="grid gap-3 sm:grid-cols-3">{value.bundle.map((row, index) => <div key={row.productId} className="grid grid-cols-2 gap-2"><Field label={`${index + 1}. In each bundle`}><input type="number" min="1" step="1" required value={row.quantity} onChange={(event) => set({ bundle: value.bundle.map((entry, at) => (at === index ? { ...entry, quantity: event.target.value } : entry)) })} className="field" /></Field><Field label="Option SKU"><input value={row.variantSku || ""} onChange={(event) => set({ bundle: value.bundle.map((entry, at) => (at === index ? { ...entry, variantSku: event.target.value } : entry)) })} className="field" /></Field></div>)}</div>}
        {product && Boolean(product.bundleItems?.length) && <div className="flex flex-wrap items-end gap-3"><Field label="Pack bundles" hint="Takes the contents out of stock. Use a minus to unpack."><input type="number" step="1" value={packs} onChange={(event) => setPacks(event.target.value)} className="field w-32" /></Field><button type="button" onClick={() => send("post", `/api/products/${encodeURIComponent(product.productId)}/assemble`, { quantity: Number(packs) }, "Bundle stock updated")} className="btn btn-outline mb-7">Pack</button></div>}
      </section>
      <section className={panel}><h2 className="text-lg font-semibold">Pre-orders and stock control</h2>
        <Check label="Take pre-orders while it is out of stock" checked={value.preorder} onChange={(preorder) => set({ preorder })} />
        {value.preorder && <div className="grid gap-4 sm:grid-cols-3"><Field label="Pre-orders still accepted"><input type="number" min="0" step="1" {...text("remaining")} /></Field><Field label="Expected on"><input type="date" {...text("availableFrom")} /></Field><Field label="Note for customers"><input maxLength={200} {...text("preorderNote")} /></Field></div>}
        <Check label="Record serial numbers when receiving and selling" checked={value.trackSerials} onChange={(trackSerials) => set({ trackSerials })} />
        <Field label="Low stock alert at" className="max-w-xs"><input type="number" min="0" step="1" {...text("reorderLevel")} /></Field>
      </section>
    </>
  );
}
