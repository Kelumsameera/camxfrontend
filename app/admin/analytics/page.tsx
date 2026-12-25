"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { statusLabel } from "@/lib/orders";
import { formatPrice } from "@/lib/shop";
import { useApi } from "@/lib/useApi";
import { AdminPage, DataTable, LoadState } from "../ui";

type Stats = {
  overall: { totalOrders: number; totalRevenue: number; totalProductsSold: number }; daily: { dailyOrders: number; dailyRevenue: number };
  growthData: { month: string; revenue: number }[]; bestSellers: { productId: string; name: string; totalSold: number; revenue: number }[]; statusCounts: Record<string, number>; sources?: { source: string; medium?: string; campaign?: string; orders: number; total: number }[];
};
const monthName = (month: string) => new Date(`${month}-01T00:00:00`).toLocaleDateString("en-GB", { month: "short", year: "2-digit" });
const compact = (value: number) => new Intl.NumberFormat("en", { notation: "compact" }).format(value);

export default function AnalyticsPage() {
  const { data, loading, error, reload } = useApi<Stats>("/api/orders/analytics/comprehensive");
  const categories = useApi<{ categoryId?: string; name: string; count: number }[]>("/api/products/categories");
  const most = Math.max(1, ...(categories.data || []).map((row) => row.count));
  return (
    <AdminPage title="Analytics" actions={<button type="button" onClick={() => { void reload(); void categories.reload(); }} className="btn btn-outline">Refresh</button>}>
      <LoadState loading={loading} error={error} retry={reload} />
      {data && (
        <>
          <dl className="panel grid grid-cols-2 gap-px overflow-hidden bg-border lg:grid-cols-4">{[["Paid revenue", formatPrice(data.overall.totalRevenue)], ["Paid today", formatPrice(data.daily.dailyRevenue)], ["Orders", data.overall.totalOrders.toLocaleString("en-US")], ["Items sold", data.overall.totalProductsSold.toLocaleString("en-US")]].map(([label, value]) => <div key={label} className="bg-card p-5"><dt className="text-sm text-subtle">{label}</dt><dd className="mt-1 text-xl font-semibold tabular-nums sm:text-2xl">{value}</dd></div>)}</dl>
          <section className="panel p-5"><h2 className="text-lg font-semibold">Paid revenue by month</h2><p className="text-sm text-subtle">Last six months, LKR</p>
            <div className="mt-4 h-72 min-w-0 overflow-hidden text-secondary dark:text-[#6f8bff]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.growthData.map((row) => ({ ...row, month: monthName(row.month) }))} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: "var(--subtle)", fontSize: 13 }} />
                  <YAxis tickFormatter={compact} width={48} tickLine={false} axisLine={false} tick={{ fill: "var(--subtle)", fontSize: 13 }} />
                  <Tooltip cursor={{ fill: "var(--muted)" }} formatter={(value) => [formatPrice(Number(value)), "Revenue"]} contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12 }} labelStyle={{ color: "var(--foreground)" }} itemStyle={{ color: "var(--foreground)" }} />
                  <Bar dataKey="revenue" fill="currentColor" radius={[4, 4, 0, 0]} maxBarSize={48} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <details className="mt-3 text-sm"><summary className="link cursor-pointer">Show as a table</summary><table className="mt-3"><tbody>{data.growthData.map((row) => <tr key={row.month}><th scope="row" className="pr-8 text-left font-normal text-subtle">{monthName(row.month)}</th><td className="text-right tabular-nums">{formatPrice(row.revenue)}</td></tr>)}</tbody></table></details>
          </section>
          <section className="min-w-0"><h2 className="mb-1 text-lg font-semibold">Orders by campaign</h2><p className="mb-3 text-sm text-subtle">From links with campaign tags, for shoppers who accepted statistics cookies</p><DataTable label="Orders by campaign" head={["Source", "Medium", "Campaign", "Orders", "Order value"]} empty={!data.sources?.length && "No campaign orders yet."}>{(data.sources || []).map((row, index) => <tr key={index}><td>{row.source}</td><td>{row.medium || "-"}</td><td>{row.campaign || "-"}</td><td>{row.orders}</td><td>{formatPrice(row.total)}</td></tr>)}</DataTable></section>
          <div className="grid gap-8 lg:grid-cols-2">
            <section className="min-w-0"><h2 className="mb-3 text-lg font-semibold">Best sellers</h2><DataTable label="Best sellers" head={["Product", "Sold", "Revenue"]} empty={!data.bestSellers.length && "No paid orders yet."}>{data.bestSellers.map((row) => <tr key={row.productId}><td>{row.name}</td><td className="tabular-nums">{row.totalSold}</td><td className="whitespace-nowrap tabular-nums">{formatPrice(row.revenue)}</td></tr>)}</DataTable></section>
            <section className="min-w-0"><h2 className="mb-3 text-lg font-semibold">Orders by status</h2><DataTable label="Orders by status" head={["Status", "Orders"]} empty={!Object.keys(data.statusCounts).length && "No orders yet."}>{Object.entries(data.statusCounts).sort((a, b) => b[1] - a[1]).map(([status, count]) => <tr key={status}><td>{statusLabel(status)}</td><td className="tabular-nums">{count}</td></tr>)}</DataTable></section>
          </div>
        </>
      )}
      {!!categories.data?.length && <section className="panel p-5"><h2 className="text-lg font-semibold">Products by category</h2><ul className="mt-4 space-y-3">{categories.data.map((row) => <li key={row.categoryId || row.name} className="grid grid-cols-[8rem_1fr_2rem] items-center gap-3 text-sm"><span className="truncate" title={row.name}>{row.name}</span><span className="h-3 rounded-r bg-secondary dark:bg-[#6f8bff]" style={{ width: `${(row.count / most) * 100}%` }} /><span className="text-right tabular-nums">{row.count}</span></li>)}</ul></section>}
    </AdminPage>
  );
}
