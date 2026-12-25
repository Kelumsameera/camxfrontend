"use client";

import { Trash2, Upload } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";
import toast from "react-hot-toast";
import { send } from "@/lib/admin";
import { uploadImage } from "@/lib/media";
import { flattenCategories } from "@/lib/categories";
import { sanitizeHtml } from "@/lib/sanitize";
import { isRemoteUnknown, safeImage, type CategoryNode, type Product } from "@/lib/shop";
import { specToHtml, textToHtml } from "@/lib/specImport";
import { useApi } from "@/lib/useApi";
import ProductExtrasForm, { extrasToSend, readExtras } from "./ProductExtrasForm";
import { AdminPage, Check, Field, LoadState } from "./ui";

export type AdminProduct = Product & { costPrice?: number; altName?: string[] };
type Row = { sku: string; name: string; price: string; labelPrice: string; stock: string; image: string };

const text = (value?: number) => (value === undefined || value === null ? "" : String(value));
const list = (value: string) => value.split(",").map((item) => item.trim()).filter(Boolean);
const PICKUP = "187/B/1 Colombo Horana Road, Bokundara, Piliyandala Showroom";

function read(product?: AdminProduct) {
  const shipping = product?.shippingOptions;
  return {
    name: product?.name || "", altName: (product?.altName || []).join(", "), description: product?.description || "", brand: product?.brand || "",
    category: (typeof product?.category === "object" ? product.category?._id : product?.category) || "",
    price: text(product?.price), labelPrice: text(product?.labelPrice), costPrice: text(product?.costPrice), stock: text(product?.stock), sku: product?.sku || "", barcode: product?.barcode || "",
    tags: (product?.tags || []).join(", "), seoTitle: product?.seoTitle || "", seoDescription: product?.seoDescription || "", spec: product?.specifications?.featureData || "",
    isPublished: product?.isPublished !== false, isAvailable: product?.isAvailable !== false, isFeatured: product?.isFeatured === true,
    priceMatch: Boolean(shipping?.priceMatch), protectionPlan: Boolean(shipping?.protectionPlan), fee: String(Math.round((shipping?.protectionFeePercentage ?? 0.06) * 1000) / 10), freeDelivery: Boolean(shipping?.freeDelivery),
    daysMin: String(shipping?.deliveryDaysMin ?? 3), daysMax: String(shipping?.deliveryDaysMax ?? 6), pickupAvailable: Boolean(shipping?.pickupAvailable), pickupTime: shipping?.pickupTime ?? PICKUP,
  };
}
const readRows = (product?: AdminProduct): Row[] => (product?.variants || []).map((item) => ({ sku: item.sku, name: item.name, price: text(item.price), labelPrice: item.labelPrice ? text(item.labelPrice) : "", stock: text(item.stock), image: item.image || "" }));

export default function ProductForm({ product }: { product?: AdminProduct }) {
  const router = useRouter();
  const categories = useApi<CategoryNode[]>("/api/categories/tree");
  const [form, setForm] = useState(() => read(product));
  const [images, setImages] = useState(product?.images || []);
  const [rows, setRows] = useState(() => readRows(product));
  const [extras, setExtras] = useState(() => readExtras(product));
  const [imageUrl, setImageUrl] = useState("");
  const [pasted, setPasted] = useState("");
  const [busy, setBusy] = useState("");

  type Name = { [K in keyof typeof form]: (typeof form)[K] extends string ? K : never }[keyof typeof form];
  const set = (change: Partial<typeof form>) => setForm((current) => ({ ...current, ...change }));
  const bind = (name: Name) => ({ value: form[name], onChange: (event: { target: { value: string } }) => set({ [name]: event.target.value }), className: "field" });
  const check = (name: Exclude<keyof typeof form, Name>, label: string) => <Check label={label} checked={form[name]} onChange={(value) => set({ [name]: value })} />;
  const editRow = (index: number, change: Partial<Row>) => setRows(rows.map((row, position) => (position === index ? { ...row, ...change } : row)));

  async function addFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    setBusy("Uploading images…");
    for (const file of files) {
      if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) { toast.error(`${file.name} is not an image under 10 MB.`); continue; }
      try { const { url } = await uploadImage(file, form.name); setImages((current) => [...current, url]); } catch { toast.error(`Unable to upload ${file.name}.`); }
    }
    setBusy("");
  }
  async function addSpec(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBusy("Reading file…");
    try { set({ spec: await specToHtml(file) }); } catch (error) { toast.error(error instanceof Error ? error.message : "Unable to read that file."); }
    setBusy("");
  }
  function addUrl() {
    if (!/^https:\/\/\S+$/.test(imageUrl.trim())) return toast.error("Enter an address that starts with https://");
    setImages([...images, imageUrl.trim()]);
    setImageUrl("");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!images.length) return toast.error("Add at least one image.");
    if (new Set(rows.map((row) => row.sku.trim())).size !== rows.length) return toast.error("Every option needs its own SKU.");
    const variantsChanged = JSON.stringify(rows) !== JSON.stringify(readRows(product));
    const data = {
      name: form.name, altName: list(form.altName), description: form.description, brand: form.brand || "No Brand", category: form.category, images, sku: form.sku.trim(), barcode: form.barcode.trim(), tags: list(form.tags),
      seoTitle: form.seoTitle, seoDescription: form.seoDescription, isPublished: form.isPublished, isAvailable: form.isAvailable, isFeatured: form.isFeatured, specifications: { featureData: form.spec }, ...extrasToSend(extras, product),
      ...(form.costPrice !== "" && { costPrice: Number(form.costPrice) }),
      ...(!rows.length && { price: Number(form.price), labelPrice: Number(form.labelPrice || form.price) }),
      // Unchanged stock is left out so an open form cannot undo sales made in the meantime.
      ...(!rows.length && (!product || variantsChanged || form.stock !== text(product.stock)) && { stock: Number(form.stock), ...(product && !product.variants?.length && { stockBefore: product.stock }) }),
      ...((!product || variantsChanged) && { variants: rows.map((row) => ({ ...row, sku: row.sku.trim(), price: Number(row.price), labelPrice: Number(row.labelPrice) || 0, stock: Number(row.stock) || 0, stockBefore: product?.variants?.find((item) => item.sku === row.sku.trim())?.stock })) }),
      ...(!product && rows.length > 0 && { price: Math.min(...rows.map((row) => Number(row.price))) }),
      ...((product?.shippingOptions || form.priceMatch || form.protectionPlan || form.freeDelivery || form.pickupAvailable) && { shippingOptions: { priceMatch: form.priceMatch, protectionPlan: form.protectionPlan, protectionFeePercentage: Number(form.fee) / 100, freeDelivery: form.freeDelivery, deliveryDaysMin: Number(form.daysMin), deliveryDaysMax: Number(form.daysMax), pickupAvailable: form.pickupAvailable, pickupTime: form.pickupTime } }),
    };
    setBusy("Saving…");
    const saved = await send(product ? "put" : "post", `/api/products${product ? `/${encodeURIComponent(product.productId)}` : ""}`, data, product ? "Product updated." : "Product added.");
    setBusy("");
    if (saved) router.push("/admin/products");
  }

  if (!categories.data) return <AdminPage title={product ? "Edit product" : "Add product"}><LoadState loading={categories.loading} error={categories.error} retry={categories.reload} /></AdminPage>;
  const panel = "panel p-5";
  const heading = "mb-4 text-lg font-semibold";
  return (
    <AdminPage title={product ? "Edit product" : "Add product"} actions={product && <Link href={`/products/${encodeURIComponent(product.productId)}`} className="btn btn-outline">View in store</Link>}>
      <form onSubmit={submit} className="grid items-start gap-6 xl:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-6">
          <section className={panel}><h2 className={heading}>Details</h2><div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" className="sm:col-span-2"><input required maxLength={200} {...bind("name")} /></Field>
            <Field label="Description" className="sm:col-span-2"><textarea required rows={6} {...bind("description")} /></Field>
            <Field label="Category"><select required {...bind("category")}><option value="" disabled>Choose a category</option>{flattenCategories(categories.data).map((item) => <option key={item._id} value={item._id} disabled={!item.isActive && item._id !== form.category}>{item.label}{!item.isActive && " (inactive)"}</option>)}</select></Field>
            <Field label="Brand"><input maxLength={60} {...bind("brand")} /></Field>
            <Field label="Other names" hint="Helps search. Separate with commas."><input {...bind("altName")} /></Field>
            <Field label="Tags" hint="Separate with commas."><input {...bind("tags")} /></Field>
          </div></section>

          <section className={panel}><h2 className={heading}>Images</h2>
            {images.length > 0 && <ul className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{images.map((url, index) => { const src = safeImage(url); return <li key={`${url}-${index}`} className="rounded-xl border border-border p-2 text-center text-sm"><Image src={src} alt={`Image ${index + 1}`} width={160} height={160} unoptimized={isRemoteUnknown(src)} className="aspect-square w-full rounded-lg bg-white object-contain" />{index === 0 ? <span className="flex min-h-9 items-center justify-center font-medium">Main image</span> : <button type="button" onClick={() => setImages([url, ...images.filter((_, position) => position !== index)])} className="link min-h-9">Make main</button>}<button type="button" onClick={() => setImages(images.filter((_, position) => position !== index))} className="link min-h-9">Remove</button></li>; })}</ul>}
            <div className="flex flex-wrap gap-3"><label className="btn btn-outline cursor-pointer focus-within:outline-2"><Upload size={16} aria-hidden />Upload images<input type="file" multiple accept="image/*" onChange={addFiles} className="sr-only" /></label><input aria-label="Image address" placeholder="or paste an https:// address" value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} className="field min-w-0 flex-1 basis-52" /><button type="button" onClick={addUrl} className="btn btn-outline">Add</button></div>
          </section>

          <section className={panel}><h2 className={heading}>Price and stock</h2><div className="grid gap-4 sm:grid-cols-3">
            {!rows.length && <><Field label="Price (LKR)"><input required type="number" min="0" step="0.01" {...bind("price")} /></Field><Field label="Price before discount"><input type="number" min="0" step="0.01" {...bind("labelPrice")} /></Field><Field label="Stock"><input required type="number" min="0" step="1" {...bind("stock")} /></Field></>}
            <Field label="Cost price" hint="Only admins see this."><input type="number" min="0" step="0.01" {...bind("costPrice")} /></Field><Field label="SKU"><input maxLength={60} {...bind("sku")} /></Field><Field label="Barcode"><input maxLength={60} {...bind("barcode")} /></Field>
          </div>
            <h3 className="mt-6 font-semibold">Options</h3><p className="text-sm text-subtle">Use options for sizes, colours or storage. Each has its own price and stock.</p>
            <ul className="mt-3 space-y-3">{rows.map((row, index) => <li key={index} className="grid grid-cols-2 gap-3 rounded-xl bg-muted p-3 sm:grid-cols-3">
              <Field label="Option name"><input required maxLength={100} placeholder="Black / 64GB" value={row.name} onChange={(event) => editRow(index, { name: event.target.value })} className="field" /></Field>
              <Field label="SKU"><input required maxLength={60} value={row.sku} onChange={(event) => editRow(index, { sku: event.target.value })} className="field" /></Field>
              <Field label="Price"><input required type="number" min="0" step="0.01" value={row.price} onChange={(event) => editRow(index, { price: event.target.value })} className="field" /></Field>
              <Field label="Before discount"><input type="number" min="0" step="0.01" value={row.labelPrice} onChange={(event) => editRow(index, { labelPrice: event.target.value })} className="field" /></Field>
              <Field label="Stock"><input required type="number" min="0" step="1" value={row.stock} onChange={(event) => editRow(index, { stock: event.target.value })} className="field" /></Field>
              <Field label="Image"><select value={row.image} onChange={(event) => editRow(index, { image: event.target.value })} className="field"><option value="">Main image</option>{images.map((url, position) => <option key={`${url}-${position}`} value={url}>Image {position + 1}</option>)}</select></Field>
              <button type="button" onClick={() => setRows(rows.filter((_, position) => position !== index))} className="link flex min-h-10 items-center gap-2 text-sm"><Trash2 size={15} aria-hidden />Remove option</button>
            </li>)}</ul>
            <button type="button" onClick={() => setRows([...rows, { sku: "", name: "", price: form.price, labelPrice: "", stock: "0", image: "" }])} className="btn btn-outline mt-3">Add an option</button>
          </section>

          <ProductExtrasForm value={extras} onChange={setExtras} category={form.category} product={product} />

          <section className={panel}><h2 className={heading}>Full specification sheet</h2>
            <div className="flex flex-wrap items-center gap-3"><label className="btn btn-outline cursor-pointer focus-within:outline-2"><Upload size={16} aria-hidden />Import a file<input type="file" accept=".docx,.pdf,.txt,.md" onChange={addSpec} className="sr-only" /></label><span className="text-sm text-subtle">DOCX, PDF, TXT or MD</span></div>
            <details className="mt-4"><summary className="link cursor-pointer">Paste text instead</summary><textarea aria-label="Specification text" placeholder="One point per line" value={pasted} onChange={(event) => setPasted(event.target.value)} className="field mt-3" /><button type="button" disabled={!pasted.trim()} onClick={() => { set({ spec: textToHtml(pasted) }); setPasted(""); }} className="btn btn-outline mt-3">Use this text</button></details>
            {form.spec && <div className="mt-4"><div className="flex items-center justify-between"><h3 className="font-semibold">Preview</h3><button type="button" onClick={() => set({ spec: "" })} className="link min-h-10">Clear</button></div><div role="region" aria-label="Specification preview" tabIndex={0} className="prose prose-sm mt-2 max-h-96 max-w-none overflow-auto rounded-xl border border-border p-4 dark:prose-invert" dangerouslySetInnerHTML={{ __html: sanitizeHtml(form.spec) }} /></div>}
          </section>
        </div>

        <div className="space-y-6">
          <section className={panel}><h2 className={heading}>Visibility</h2>{check("isPublished", "Published")}{check("isAvailable", "Available to buy")}{check("isFeatured", "Featured on the homepage")}<button disabled={Boolean(busy)} className="btn btn-primary mt-4 w-full">{busy || (product ? "Save changes" : "Add product")}</button></section>
          <section className={panel}><h2 className={heading}>Delivery and service</h2>
            {check("freeDelivery", "Free delivery")}{form.freeDelivery && <div className="mb-3 grid grid-cols-2 gap-3"><Field label="From (days)"><input type="number" min="0" {...bind("daysMin")} /></Field><Field label="To (days)"><input type="number" min={form.daysMin} {...bind("daysMax")} /></Field></div>}
            {check("pickupAvailable", "Store pickup")}{form.pickupAvailable && <Field label="Pickup details" className="mb-3"><input {...bind("pickupTime")} /></Field>}
            {check("priceMatch", "Price match")}{check("protectionPlan", "Protection plan")}{form.protectionPlan && <Field label="Fee (%)"><input type="number" min="0" max="100" step="0.1" {...bind("fee")} /></Field>}
          </section>
          <section className={panel}><h2 className={heading}>Search engines</h2><div className="space-y-4"><Field label="Title" hint={`${form.seoTitle.length} of 70. Uses the name when empty.`}><input maxLength={70} {...bind("seoTitle")} /></Field><Field label="Description" hint={`${form.seoDescription.length} of 170`}><textarea maxLength={170} {...bind("seoDescription")} className="field min-h-20" /></Field></div></section>
        </div>
      </form>
    </AdminPage>
  );
}
