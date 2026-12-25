"use client";

import Link from "next/link";
import { Badge } from "@/app/admin/ui";
import { formatDay, formatPrice } from "@/lib/shop";
import { QUOTE_STATUS, type Quotation } from "@/lib/quotation";
import { useApi } from "@/lib/useApi";

export default function MyQuotes() {
  const { data, error } = useApi<Quotation[]>("/api/quotes/mine");
  return (
    <main className="page"><div className="mx-auto max-w-4xl px-4 sm:px-6">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4"><h1 className="title">My quotations</h1><Link href="/quote" className="btn btn-primary">New request</Link></div>
      {error ? <p role="alert">{error}</p> : !data ? <div role="status" aria-label="Loading quotations" className="h-60 animate-pulse rounded-3xl bg-muted" /> : !data.length ? <p className="rounded-3xl bg-muted px-6 py-16 text-center text-subtle">You have not asked for a quotation yet.</p> : (
        <ul className="space-y-3">{data.map((quote) => <li key={quote.number}><Link href={`/quote/${quote.number}`} className="panel flex flex-wrap items-center justify-between gap-3 p-5 hover:border-foreground/40"><span><strong className="block font-semibold">{quote.number}</strong><span className="text-sm text-subtle">{formatDay(quote.createdAt)}, {quote.items.length} product{quote.items.length === 1 ? "" : "s"}</span></span><span className="flex items-center gap-4">{quote.status !== "requested" && quote.total > 0 && <span className="font-medium">{formatPrice(quote.total)}</span>}<Badge tone={quote.expired ? "bad" : QUOTE_STATUS[quote.status].tone}>{quote.expired ? "Expired" : QUOTE_STATUS[quote.status].label}</Badge></span></Link></li>)}</ul>)}
    </div></main>
  );
}
