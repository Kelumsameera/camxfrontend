"use client";

import { Printer, Trash2 } from "lucide-react";
import { useState } from "react";
import Barcode from "@/app/components/Barcode";
import { send } from "@/lib/admin";
import { formatPrice } from "@/lib/shop";
import ProductPicker from "../../ProductPicker";
import { AdminPage, Check, Field } from "../../ui";

type Label = { key: string; productId: string; name: string; price: number; code: string; own: boolean; count: string };
export default function LabelsPage() {
  const [labels, setLabels] = useState<Label[]>([]);
  const [price, setPrice] = useState(true);
  const edit = (key: string, change: Partial<Label>) => setLabels((current) => current.map((item) => (item.key === key ? { ...item, ...change } : item)));
  return (
    <AdminPage title="Barcode labels" actions={<button type="button" disabled={!labels.length} onClick={() => window.print()} className="btn btn-primary print:hidden"><Printer size={16} aria-hidden />Print labels</button>}>
      <div className="space-y-5 print:hidden">
        <p className="text-subtle">Labels are 50 × 25 mm. The till finds a product when its label is scanned.</p>
        <ProductPicker onPick={(picked) => { const variant = picked.product.variants?.find((item) => item.sku === picked.variantSku); const key = `${picked.productId}|${picked.variantSku}`; setLabels((current) => (current.some((item) => item.key === key) ? current : [...current, { key, productId: picked.productId, name: picked.name, price: variant?.price ?? picked.product.price, code: variant?.sku || picked.product.barcode || picked.product.sku || picked.productId, own: Boolean(variant || picked.product.barcode), count: "1" }])); }} />
        <Check label="Show the price" checked={price} onChange={setPrice} />
        <ul className="space-y-3">{labels.map((item) => <li key={item.key} className="flex flex-wrap items-end gap-3 rounded-xl bg-muted p-3"><p className="min-w-0 flex-1 basis-60 self-center">{item.name}<span className="block text-sm text-subtle">{item.code}</span></p>{!item.own && <button type="button" onClick={async () => { const saved = await send<{ barcode: string }>("post", `/api/inventory/barcodes/${encodeURIComponent(item.productId)}`, {}, "Barcode created"); if (saved) edit(item.key, { code: saved.barcode, own: true }); }} className="btn btn-outline">Create a barcode</button>}<Field label="Labels"><input type="number" min="1" max="200" step="1" value={item.count} onChange={(event) => edit(item.key, { count: event.target.value })} className="field w-24" /></Field><button type="button" aria-label={`Remove ${item.name}`} onClick={() => setLabels(labels.filter((entry) => entry.key !== item.key))} className="icon-btn"><Trash2 size={18} aria-hidden /></button></li>)}</ul>
      </div>
      <div className="flex flex-wrap gap-2 print:gap-0">{labels.flatMap((item) => Array.from({ length: Math.min(200, Number(item.count) || 0) }, (_, index) => <div key={`${item.key}|${index}`} className="flex h-[25mm] w-[50mm] break-inside-avoid flex-col justify-between overflow-hidden border border-border bg-white px-[2mm] py-[1.5mm] text-black print:border-0"><p className="truncate text-[9px] font-semibold leading-tight">{item.name}</p><Barcode value={item.code} height={36} /> {price && <p className="text-center text-[10px] font-semibold leading-none">{formatPrice(item.price)}</p>}</div>))}</div>
    </AdminPage>
  );
}
