"use client";

import Link from "next/link";
import { useState } from "react";
import EmptyState from "../components/EmptyState";
import { StatusPill } from "../components/OrderDetails";
import type { Order } from "@/lib/orders";
import { formatPrice } from "@/lib/shop";
import { useApi } from "@/lib/useApi";

export default function OrdersPage() {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useApi<{ orders: Order[]; totalPages: number }>(`/api/orders?paginated=true&mine=true&limit=10&page=${page}`);
  return (
    <main className="page">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="title">My orders</h1><Link href="/account" className="link py-2 text-sm">My account</Link></div>
        <div className="mt-8">
          {error && <p role="alert">{error} <button type="button" onClick={reload} className="link">Try again</button></p>}
          {loading && !data ? <div role="status" aria-label="Loading orders" className="h-64 animate-pulse rounded-3xl bg-muted" /> : data && !data.orders.length ? <EmptyState title="No orders yet" text="Your orders, delivery progress and invoices will appear here." href="/products" action="Browse products" /> : (
            <ul className="space-y-4">{data?.orders.map((order) => <li key={order.orderId}><Link href={`/orders/${encodeURIComponent(order.orderId)}`} className="panel flex flex-wrap items-center gap-x-6 gap-y-3 p-5 hover:border-foreground/40"><div className="min-w-0 flex-1 basis-60"><p className="truncate font-medium">{order.items.map((item) => item.name).join(", ")}</p><p className="mt-1 text-sm text-subtle">{order.orderId}, {new Date(order.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p></div><StatusPill status={order.status} /><p className="font-semibold">{formatPrice(order.total)}</p></Link></li>)}</ul>
          )}
          {data && data.totalPages > 1 && <nav aria-label="Pages" className="mt-8 flex items-center justify-center gap-4"><button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="btn btn-outline">Newer</button><span className="text-sm">Page {page} of {data.totalPages}</span><button type="button" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)} className="btn btn-outline">Older</button></nav>}
        </div>
      </div>
    </main>
  );
}
