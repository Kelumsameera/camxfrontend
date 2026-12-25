"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

export function AdminPage({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-wrap items-center justify-between gap-3"><h1 className="min-w-0 text-2xl font-semibold tracking-tight break-words sm:text-3xl">{title}</h1>{actions && <div className="flex flex-wrap gap-2">{actions}</div>}</header>
      {children}
    </div>
  );
}

export function LoadState({ loading, error, retry }: { loading: boolean; error: string; retry: () => void }) {
  if (error) return <div role="alert" className="panel flex flex-wrap items-center justify-between gap-3 p-5"><p>{error}</p><button type="button" onClick={retry} className="btn btn-outline">Try again</button></div>;
  return loading ? <div role="status" className="space-y-3"><span className="sr-only">Loading</span>{[0, 1, 2, 3].map((row) => <div key={row} className="h-14 animate-pulse rounded-xl bg-muted" />)}</div> : null;
}

export function DataTable({ label, head, empty, children }: { label: string; head: string[]; empty?: string | false; children: ReactNode }) {
  if (empty) return <p className="rounded-2xl bg-muted px-6 py-14 text-center text-subtle">{empty}</p>;
  return (
    <div role="region" aria-label={label} tabIndex={0} className="panel overflow-x-auto">
      <table className="w-full min-w-[44rem] text-left text-sm [&_td]:px-4 [&_td]:py-3 [&_th]:whitespace-nowrap [&_th]:px-4 [&_th]:py-3">
        <thead className="border-b border-border text-subtle"><tr>{head.map((name) => <th key={name} scope="col" className="font-medium">{name}</th>)}</tr></thead>
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
    </div>
  );
}

export function Pager({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (page: number) => void }) {
  if (totalPages < 2) return null;
  return <nav aria-label="Pages" className="flex items-center justify-between gap-3"><button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} className="btn btn-outline">Previous</button><span className="text-sm text-subtle">Page {page} of {totalPages}</span><button type="button" disabled={page >= totalPages} onClick={() => onPage(page + 1)} className="btn btn-outline">Next</button></nav>;
}

export function Tabs<T extends string>({ label, options, value, onChange }: { label: string; options: { value: T; label: string }[]; value: T; onChange: (value: T) => void }) {
  return <div role="group" aria-label={label} className="flex flex-wrap gap-2">{options.map((option) => <button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)} className={`min-h-10 rounded-full border px-4 text-sm font-medium ${option.value === value ? "border-foreground bg-foreground text-background" : "border-border hover:border-foreground/40"}`}>{option.label}</button>)}</div>;
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const dialog = ref.current; dialog?.showModal(); return () => dialog?.close(); }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={(event) => { event.preventDefault(); onClose(); }} className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-2xl border border-border bg-card p-6 text-foreground backdrop:bg-black/50">
      <div className="mb-5 flex items-center justify-between gap-3"><h2 className="text-xl font-semibold">{title}</h2><button type="button" onClick={onClose} aria-label="Close" className="icon-btn"><X size={20} aria-hidden /></button></div>
      {children}
    </dialog>
  );
}

export function Field({ label, hint, className = "", children }: { label: string; hint?: string; className?: string; children: ReactNode }) {
  return <label className={`block ${className}`}><span className="field-label">{label}</span>{children}{hint && <span className="mt-1.5 block text-sm text-subtle">{hint}</span>}</label>;
}

export const Check = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) => <label className="flex min-h-10 items-center gap-3 text-sm"><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="size-5 accent-secondary" />{label}</label>;

export const Badge = ({ tone, children }: { tone: "good" | "warn" | "bad" | "plain"; children: ReactNode }) => <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${{ good: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200", warn: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200", bad: "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200", plain: "bg-muted text-subtle" }[tone]}`}>{children}</span>;
