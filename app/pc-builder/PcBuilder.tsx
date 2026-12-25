"use client";

import axios from "axios";
import { CircleAlert, CircleCheck, CircleHelp } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { apiUrl } from "@/lib/api";
import { addToCart, OPEN_CART, toBagItem, useHydrated } from "@/lib/bag";
import { readBuild, writeBuild, type Build, type BuildCheck, type Part, type Pick, type Slot } from "@/lib/builder";
import { errorMessage } from "@/lib/errors";
import { formatPrice, isRemoteUnknown, productHref, safeImage } from "@/lib/shop";

const STATUS = {
  ok: { Icon: CircleCheck, tone: "text-emerald-700 dark:text-emerald-400", label: "Fits" },
  problem: { Icon: CircleAlert, tone: "text-red-700 dark:text-red-400", label: "Problem" },
  unknown: { Icon: CircleHelp, tone: "text-amber-700 dark:text-amber-400", label: "Not confirmed" },
};

function Chooser({ slot, onPick, onClose }: { slot: Slot; onPick: (part: Part, sku?: string) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [parts, setParts] = useState<Part[] | null>(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => { const element = dialog.current; element?.showModal(); return () => element?.close(); }, []);
  useEffect(() => { axios.get<Part[]>(apiUrl(`/api/builder/parts/${slot.name}`)).then(({ data }) => setParts(data)).catch((failure) => setError(errorMessage(failure, "Unable to load the parts."))); }, [slot.name]);
  const shown = (parts || []).filter((part) => `${part.name} ${part.brand}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <dialog ref={dialog} aria-label={`Choose: ${slot.label}`} onCancel={(event) => { event.preventDefault(); onClose(); }} className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-2xl border border-border bg-card p-5 text-foreground backdrop:bg-black/50">
      <div className="flex items-center justify-between gap-3"><h2 className="text-xl font-semibold">{slot.label}</h2><button type="button" onClick={onClose} className="btn btn-outline">Close</button></div>
      <input type="search" aria-label={`Search: ${slot.label}`} placeholder="Search" value={q} onChange={(event) => setQ(event.target.value)} className="field mt-4" />
      {error ? <p role="alert" className="py-8">{error}</p> : !parts ? <p role="status" className="py-8 text-subtle">Loading…</p> : !shown.length ? <p className="py-8 text-subtle">Nothing in stock matches.</p> : <ul className="mt-4 divide-y divide-border">{shown.map((part) => { const image = safeImage(part.images?.[0]); return (
        <li key={part.productId} className="flex gap-4 py-4"><Image src={image} alt="" width={72} height={72} unoptimized={isRemoteUnknown(image)} className="size-18 shrink-0 rounded-xl border border-border bg-white object-contain p-1" />
          <div className="min-w-0 flex-1"><p className="font-medium">{part.name}</p><p className="mt-1 text-sm text-subtle">{(part.attributes || []).slice(0, 5).map((row) => `${row.name}: ${row.value}`).join(", ")}</p>
            <div className="mt-3 flex flex-wrap gap-2">{part.variants?.length ? part.variants.filter((option) => option.stock > 0).map((option) => <button key={option.sku} type="button" onClick={() => onPick(part, option.sku)} className="btn btn-outline">{option.name}, {formatPrice(option.price)}</button>) : <button type="button" aria-label={`Choose ${part.name}`} onClick={() => onPick(part)} className="btn btn-outline">Choose, {formatPrice(part.price)}</button>}</div></div></li>); })}</ul>}
    </dialog>
  );
}

function Builder({ slots }: { slots: Slot[] }) {
  const [build, setBuild] = useState<Build>(() => readBuild(window.location.search, slots));
  const [answer, setAnswer] = useState<{ key: string; data?: BuildCheck; error?: string } | null>(null);
  const [choosing, setChoosing] = useState<Slot | null>(null);
  const [adding, setAdding] = useState(false);
  const key = writeBuild(build);
  useEffect(() => {
    window.history.replaceState(null, "", key ? `?${key}` : window.location.pathname);
    if (!key) return;
    const stop = new AbortController();
    axios.post<BuildCheck>(apiUrl("/api/builder/check"), { parts: readBuild(key, slots) }, { signal: stop.signal }).then(({ data }) => setAnswer({ key, data })).catch((failure) => { if (!axios.isCancel(failure)) setAnswer({ key, error: errorMessage(failure, "Unable to check these parts.") }); });
    return () => stop.abort();
  }, [key, slots]);
  const current = key && answer?.key === key ? answer : null;
  const names = new Map((answer?.data?.items || []).map((item) => [`${item.productId}|${item.variantSku}`, item]));
  const edit = (slot: Slot, picks: Pick[]) => setBuild((all) => ({ ...all, [slot.name]: picks }));
  function choose(slot: Slot, part: Part, variantSku?: string) {
    const picks = build[slot.name] || [];
    const pick = { productId: part.productId, quantity: 1, ...(variantSku ? { variantSku } : {}) };
    const same = picks.findIndex((entry) => entry.productId === pick.productId && entry.variantSku === pick.variantSku);
    edit(slot, slot.many === 1 ? [pick] : same >= 0 ? picks.map((entry, index) => (index === same ? { ...entry, quantity: Math.min(10, entry.quantity + 1) } : entry)) : [...picks, pick]);
    setChoosing(null);
  }
  async function addAll() {
    if (!current?.data) return;
    setAdding(true);
    try {
      const { data } = await axios.get<Part[]>(apiUrl(`/api/products?ids=${current.data.items.map((item) => encodeURIComponent(item.productId)).join(",")}&limit=100`));
      let short = false;
      for (const item of current.data.items) { const part = data.find((entry) => entry.productId === item.productId); const added = part ? addToCart(toBagItem(part, part.variants?.find((option) => option.sku === item.variantSku)), item.quantity) : 0; short ||= added < item.quantity; }
      if (short) toast.error("Some parts were already in your cart or are out of stock. Please check your cart.");
      window.dispatchEvent(new Event(OPEN_CART));
    } catch (failure) { toast.error(errorMessage(failure, "Unable to add the parts.")); }
    setAdding(false);
  }
  const data = current?.data;
  return (
    <div className="mt-10 grid items-start gap-8 lg:grid-cols-[1fr_24rem]">
      <ul className="divide-y divide-border border-y border-border">{slots.map((slot) => { const picks = build[slot.name] || []; return (
        <li key={slot.name} className="py-5"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-semibold">{slot.label}{!slot.required && <span className="font-normal text-subtle"> (optional)</span>}</h2>{(slot.many > 1 ? picks.length < slot.many : true) && <button type="button" aria-label={`${picks.length ? (slot.many > 1 ? "Add another" : "Change") : "Choose"}: ${slot.label}`} onClick={() => setChoosing(slot)} className="btn btn-outline">{picks.length ? (slot.many > 1 ? "Add another" : "Change") : "Choose"}</button>}</div>
          {picks.map((pick, index) => { const item = names.get(`${pick.productId}|${pick.variantSku || ""}`); const name = item ? [item.name, item.option].filter(Boolean).join(", ") : pick.productId; return <div key={`${pick.productId}|${pick.variantSku}`} className="mt-3 flex flex-wrap items-center justify-between gap-3"><Link href={productHref({ _id: pick.productId, productId: pick.productId })} className="link min-w-0 flex-1 basis-48">{name}</Link>{slot.many > 1 && <label className="flex items-center gap-2 text-sm">Quantity<input type="number" min="1" max="10" value={pick.quantity} onChange={(event) => edit(slot, picks.map((entry, at) => (at === index ? { ...entry, quantity: Math.min(10, Math.max(1, Math.trunc(Number(event.target.value)) || 1)) } : entry)))} className="field w-20" /></label>}{item && <span className="font-medium">{formatPrice(item.price * pick.quantity)}</span>}<button type="button" aria-label={`Remove ${name}`} onClick={() => edit(slot, picks.filter((_, at) => at !== index))} className="link min-h-11">Remove</button></div>; })}
        </li>); })}</ul>
      <section aria-label="Compatibility" aria-live="polite" className="panel p-6 lg:sticky lg:top-24"><h2 className="text-xl font-semibold">Does it fit together?</h2>
        {!key ? <p className="mt-3 text-subtle">Choose at least two parts to compare them.</p> : current?.error ? <p role="alert" className="mt-3">{current.error}</p> : !data ? <p className="mt-3 text-subtle">Checking…</p> : <>
          {data.checks.length ? <ul className="mt-4 space-y-3 text-sm">{data.checks.map((check) => { const { Icon, tone, label } = STATUS[check.status]; return <li key={check.id} className="flex gap-3"><Icon size={19} aria-hidden className={`mt-0.5 shrink-0 ${tone}`} /><span><strong className={`font-semibold ${tone}`}>{label}.</strong> {check.message}</span></li>; })}</ul> : <p className="mt-3 text-subtle">Choose another part to compare.</p>}
          {data.checks.some((check) => check.status === "unknown") && <p className="mt-4 text-sm">Not confirmed means a specification is missing on our side. <Link href="/support" className="link">Ask us</Link> before you order.</p>}
          {data.missing.length > 0 && <p className="mt-4 text-sm text-subtle">Still to choose: {data.missing.join(", ").toLowerCase()}.</p>}
          <p className="mt-5 flex items-baseline justify-between border-t border-border pt-5"><span>Total</span><strong className="text-2xl font-semibold">{formatPrice(data.total)}</strong></p>
          <button type="button" disabled={adding || !data.compatible || !data.items.length} onClick={addAll} className="btn btn-primary mt-4 w-full">Add all to cart</button>
          {!data.compatible && <p className="mt-3 text-sm">Change the parts marked as a problem first.</p>}
          <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(window.location.href); toast.success("Link copied"); } catch { toast.error("Copy the address from your browser instead."); } }} className="btn btn-outline mt-3 w-full">Copy a link to this build</button>
        </>}
      </section>
      {choosing && <Chooser slot={choosing} onPick={(part, sku) => choose(choosing, part, sku)} onClose={() => setChoosing(null)} />}
    </div>
  );
}

// The build lives in the address, which only the browser knows.
export default function PcBuilder({ slots }: { slots: Slot[] }) {
  return useHydrated() ? <Builder slots={slots} /> : <p role="status" className="mt-10 text-subtle">Loading…</p>;
}
