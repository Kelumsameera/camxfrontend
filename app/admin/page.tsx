"use client";

import Link from "next/link";
import { StatusPill } from "@/app/components/OrderDetails";
import { dateTime } from "@/lib/admin";
import { statusLabel, type Order } from "@/lib/orders";
import { formatPrice, type Product } from "@/lib/shop";
import { useApi } from "@/lib/useApi";
import { AdminPage, Badge, DataTable, LoadState } from "./ui";

type Stats = { overall: { totalOrders: number; totalRevenue: number }; daily: { dailyOrders: number; dailyRevenue: number }; totalCustomers: number; totalProducts: number; statusCounts: Record<string, number>; lowStock: Product[] };

export default function DashboardPage() {
  const stats = useApi<Stats>("/api/orders/analytics/comprehensive");
  const recent = useApi<{ orders: Order[] }>("/api/orders?paginated=true&limit=8");
  const data = stats.data;
  const open = ["pending", "paid", "confirmed", "processing", "packed", "shipped"].filter((status) => data?.statusCounts[status]);
  return (
    <AdminPage title="Dashboard" actions={<><Link href="/admin/pos" className="btn btn-outline">New sale</Link><Link href="/admin/productAdd" className="btn btn-primary">Add product</Link></>}>
      <LoadState loading={stats.loading} error={stats.error} retry={stats.reload} />
      {data && (
        <>
          <dl className="panel grid grid-cols-2 gap-px overflow-hidden bg-border lg:grid-cols-4">
            {[["Paid today", formatPrice(data.daily.dailyRevenue), `${data.daily.dailyOrders} orders placed`], ["Paid in total", formatPrice(data.overall.totalRevenue), `${data.overall.totalOrders} orders`], ["Customers", data.totalCustomers.toLocaleString("en-US"), "Registered accounts"], ["Products", data.totalProducts.toLocaleString("en-US"), "In the catalogue"]].map(([label, value, note]) => (
              <div key={label} className="bg-card p-5"><dt className="text-sm text-subtle">{label}</dt><dd className="mt-1 text-xl font-semibold tabular-nums sm:text-2xl">{value}</dd><dd className="mt-1 text-sm text-subtle">{note}</dd></div>
            ))}
          </dl>
          <section aria-labelledby="open-orders"><h2 id="open-orders" className="mb-3 text-lg font-semibold">Orders to work on</h2>
            {open.length ? <ul className="flex flex-wrap gap-2">{open.map((status) => <li key={status}><Link href={`/admin/orders?status=${status}`} className="btn btn-outline px-4">{statusLabel(status)}<strong>{data.statusCounts[status]}</strong></Link></li>)}</ul> : <p className="text-subtle">Nothing is waiting.</p>}
          </section>
        </>
      )}
      <div className="grid gap-8 xl:grid-cols-[1fr_22rem]">
        <section className="min-w-0"><div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-semibold">Latest orders</h2><Link href="/admin/orders" className="link text-sm">All orders</Link></div>
          <LoadState loading={recent.loading} error={recent.error} retry={recent.reload} />
          {recent.data && <DataTable label="Latest orders" head={["Order", "Customer", "Placed", "Status", "Total"]} empty={!recent.data.orders.length && "No orders yet."}>{recent.data.orders.map((order) => <tr key={order.orderId}><td><Link href={`/admin/orders/${encodeURIComponent(order.orderId)}`} className="link block min-w-40 break-all">{order.orderId}</Link></td><td>{order.name || order.customerName}</td><td className="whitespace-nowrap">{dateTime(order.createdAt)}</td><td><StatusPill status={order.status} /></td><td className="whitespace-nowrap tabular-nums">{formatPrice(order.total)}</td></tr>)}</DataTable>}
        </section>
        <section><div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-semibold">Low stock</h2><Link href="/admin/inventory" className="link text-sm">Inventory</Link></div>
          {data && (data.lowStock.length ? <ul className="panel divide-y divide-border">{data.lowStock.map((product) => <li key={product.productId} className="flex items-center justify-between gap-3 p-4 text-sm"><Link href={`/admin/products/${encodeURIComponent(product.productId)}`} className="hover:underline">{product.name}</Link><Badge tone={product.stock ? "warn" : "bad"}>{product.stock ? `${product.stock} left` : "Out of stock"}</Badge></li>)}</ul> : <p className="text-subtle">All products have more than 5 in stock.</p>)}
        </section>
      </div>
    </AdminPage>
  );
}
