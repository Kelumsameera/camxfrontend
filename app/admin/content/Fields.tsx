"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { fromLocalInput, moved, toLocalInput, type FieldDef } from "@/lib/content/fields";
import type { CategoryNode, Product } from "@/lib/shop";
import { useApi } from "@/lib/useApi";
import { Check, Field } from "../ui";
import { MediaPicker } from "./MediaPicker";
import RichEditor from "./RichEditor";

type Value = Record<string, unknown>;

export function ItemTools({ name, index, count, onMove, onRemove }: { name: string; index: number; count: number; onMove: (to: number) => void; onRemove: () => void }) {
  return <span className="flex shrink-0"><button type="button" aria-label={`Move ${name} up`} disabled={index === 0} onClick={() => onMove(index - 1)} className="icon-btn disabled:opacity-30"><ArrowUp size={18} aria-hidden /></button><button type="button" aria-label={`Move ${name} down`} disabled={index === count - 1} onClick={() => onMove(index + 1)} className="icon-btn disabled:opacity-30"><ArrowDown size={18} aria-hidden /></button><button type="button" aria-label={`Remove ${name}`} onClick={onRemove} className="icon-btn"><Trash2 size={18} aria-hidden /></button></span>;
}

function ImageField({ field, value, onChange }: { field: FieldDef; value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <Field label={field.label} hint={field.hint}><input value={value} maxLength={500} placeholder="https://…" onChange={(event) => onChange(event.target.value)} className="field" /></Field>
      <div className="mt-2 flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- a preview of whatever address was entered */}
        {value && <img src={value} alt="" className="h-16 w-28 rounded-lg bg-muted object-contain" />}
        <button type="button" onClick={() => setOpen(true)} className="btn btn-outline">Choose picture</button>
      </div>
      {open && <MediaPicker onClose={() => setOpen(false)} onPick={(media) => { onChange(media.url); setOpen(false); }} />}
    </div>
  );
}

function CategoriesField({ field, value, onChange }: { field: FieldDef; value: string[]; onChange: (value: string[]) => void }) {
  const { data } = useApi<CategoryNode[]>("/api/categories/tree");
  const all = (data || []).flatMap((category) => [category, ...category.children]);
  return <fieldset><legend className="field-label">{field.label}</legend><p className="text-sm text-subtle">{field.hint}</p>{all.map((category) => <Check key={category._id} label={category.name} checked={value.includes(category.slug)} onChange={(on) => onChange(on ? [...value, category.slug].slice(0, 12) : value.filter((slug) => slug !== category.slug))} />)}</fieldset>;
}

export function ProductsField({ label, value, onChange, max = 12 }: { label: string; value: string[]; onChange: (value: string[]) => void; max?: number }) {
  const [q, setQ] = useState("");
  const chosen = useApi<Product[]>(value.length ? `/api/products?ids=${value.map(encodeURIComponent).join(",")}&limit=100` : "");
  const found = useApi<{ products: Product[] }>(q.trim().length > 1 ? `/api/products?paginated=true&limit=8&q=${encodeURIComponent(q.trim())}` : "");
  const nameOf = (id: string) => chosen.data?.find((product) => product.productId === id)?.name || found.data?.products.find((product) => product.productId === id)?.name || id;
  return (
    <fieldset>
      <legend className="field-label">{label}</legend>
      <ul className="mt-2 space-y-1">{value.map((id, index) => <li key={id} className="flex items-center justify-between gap-2 rounded-xl bg-muted pl-4 text-sm"><span className="min-w-0 truncate">{nameOf(id)}</span><ItemTools name={nameOf(id)} index={index} count={value.length} onMove={(to) => onChange(moved(value, index, to))} onRemove={() => onChange(value.filter((entry) => entry !== id))} /></li>)}</ul>
      {value.length < max && <><input type="search" aria-label={`Search products to add to ${label.toLowerCase()}`} placeholder="Search products to add" value={q} onChange={(event) => setQ(event.target.value)} className="field mt-2" />
        {q.trim().length > 1 && <ul className="mt-1">{found.data?.products.filter((product) => !value.includes(product.productId)).map((product) => <li key={product._id}><button type="button" onClick={() => { onChange([...value, product.productId]); setQ(""); }} className="link min-h-10 text-left text-sm">Add {product.name}</button></li>)}</ul>}</>}
    </fieldset>
  );
}

function ListField({ field, value, onChange }: { field: FieldDef; value: Value[]; onChange: (value: Value[]) => void }) {
  const item = field.item || "Item";
  return (
    <fieldset className="space-y-3">
      <legend className="field-label">{field.label}</legend>
      {value.map((entry, index) => {
        const name = String(entry.heading || entry.title || entry.label || entry.name || `${item} ${index + 1}`);
        return (
          <div key={index} className="relative"><details open={!entry.heading && !entry.title && !entry.label && !entry.name} className="rounded-2xl border border-border">
            <summary className="flex cursor-pointer items-center justify-between gap-3 min-h-13 py-1 pl-4 pr-36"><span className="min-w-0 truncate font-medium">{name}</span></summary>
            <div className="border-t border-border p-4"><Fields fields={field.fields || []} value={entry} onChange={(next) => onChange(value.map((current, at) => (at === index ? next : current)))} /></div>
          </details><div className="absolute right-1 top-1"><ItemTools name={name} index={index} count={value.length} onMove={(to) => onChange(moved(value, index, to))} onRemove={() => onChange(value.filter((_, at) => at !== index))} /></div></div>
        );
      })}
      {value.length < (field.max || 50) && <button type="button" onClick={() => onChange([...value, (field.blank?.() || {}) as Value])} className="btn btn-outline"><Plus size={16} aria-hidden />Add {item.toLowerCase()}</button>}
    </fieldset>
  );
}

export function Fields({ fields, value, onChange }: { fields: FieldDef[]; value: Value; onChange: (value: Value) => void }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {fields.filter((field) => !field.showIf || field.showIf(value)).map((field) => {
        const current = value[field.name];
        const set = (next: unknown) => onChange({ ...value, [field.name]: next });
        const string = typeof current === "string" ? current : "";
        const wide = !["datetime", "number", "select", "bool"].includes(field.kind) && !(field.kind === "text" && (field.max || 0) <= 60) && field.kind !== "link";
        const control = () => {
          switch (field.kind) {
            case "area": return <Field label={field.label} hint={field.hint}><textarea rows={3} maxLength={field.max} value={string} onChange={(event) => set(event.target.value)} className="field" /></Field>;
            case "rich": return <RichEditor label={field.label} value={string} onChange={set} />;
            case "image": return <ImageField field={field} value={string} onChange={set} />;
            case "bool": return <Check label={field.label} checked={current !== false} onChange={set} />;
            case "datetime": return <Field label={field.label} hint={field.hint}><input type="datetime-local" value={toLocalInput(string)} onChange={(event) => set(fromLocalInput(event.target.value))} className="field" /></Field>;
            case "number": return <Field label={field.label} hint={field.hint}><input type="number" min={1} max={field.max} value={typeof current === "number" ? current : ""} onChange={(event) => set(event.target.value === "" ? null : Number(event.target.value))} className="field" /></Field>;
            case "select": return <Field label={field.label} hint={field.hint}><select value={string} onChange={(event) => set(event.target.value)} className="field">{field.options?.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></Field>;
            case "list": return <ListField field={field} value={Array.isArray(current) ? current as Value[] : []} onChange={set} />;
            case "group": return <fieldset className="rounded-2xl border border-border p-5"><legend className="px-2 font-semibold">{field.label}</legend><Fields fields={field.fields || []} value={(current || {}) as Value} onChange={set} /></fieldset>;
            case "products": return <ProductsField label={field.label} value={Array.isArray(current) ? current as string[] : []} onChange={set} />;
            case "categories": return <CategoriesField field={field} value={Array.isArray(current) ? current as string[] : []} onChange={set} />;
            default: return <Field label={field.label} hint={field.hint}><input maxLength={field.max || 500} value={string} onChange={(event) => set(event.target.value)} className="field" /></Field>;
          }
        };
        return <div key={field.name} className={wide ? "min-w-0 sm:col-span-2" : "min-w-0"}>{control()}</div>;
      })}
    </div>
  );
}
