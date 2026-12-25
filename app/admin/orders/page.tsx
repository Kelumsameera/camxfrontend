"use client";

import axios from "axios";
import { Download } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import toast from "react-hot-toast";
import { StatusPill } from "@/app/components/OrderDetails";
import { dateTime, download } from "@/lib/admin";
import { apiUrl, buildApiHeaders } from "@/lib/api";
import { paymentLabel, STATUSES, statusLabel, type Order } from "@/lib/orders";
import { formatPrice } from "@/lib/shop";
import { useApi } from "@/lib/useApi";
import { AdminPage, Badge, DataTable, LoadState, Pager } from "../ui";

function Orders() {
  const router = useRouter();
  const params = useSearchParams();
  const [exporting, setExporting] = useState(false);
  const [status, q, page] = [params.get("status") || "", params.get("q") || "", Math.max(1, Number(params.get("page")) || 1)];
  const { data, loading, error, reload } = useApi<{ orders: Order[]; total: number; totalPages: number }>(`/api/orders?${new URLSearchParams({ paginated: "true", limit: "20", page: String(page), status, q })}`);
  const show = (next: Record<string, string>) => router.replace(`/admin/orders?${new URLSearchParams(Object.entries({ status, q, page: "1", ...next }).filter(([, value]) => value))}`);

  async function exportCsv() {
    setExporting(true);
    try { download("camx-orders.csv", (await axios.get(apiUrl("/api/orders/download"), { headers: buildApiHeaders(), responseType: "blob" })).data); }
    catch { toast.error("Unable to export orders."); }
    finally { setExporting(false); }
  }

  return (
    <AdminPage title="Orders" actions={<button type="button" disabled={exporting} onClick={exportCsv} className="btn btn-outline"><Download size={16} aria-hidden />{exporting ? "Exporting…" : "Export CSV"}</button>}>
      <form key={q} onSubmit={(event) => { event.preventDefault(); show({ q: String(new FormData(event.currentTarget).get("q") || "").trim() }); }} className="flex flex-wrap gap-3">
        <input name="q" type="search" aria-label="Search orders" defaultValue={q} placeholder="Order ID, name, email or phone" className="field min-w-0 flex-1 basis-60" />
        <select aria-label="Status" value={status} onChange={(event) => show({ status: event.target.value })} className="field w-auto"><option value="">All statuses</option>{STATUSES.map((value) => <option key={value} value={value}>{statusLabel(value)}</option>)}</select>
        <button className="btn btn-primary">Search</button>
      </form>
      <LoadState loading={loading && !data} error={error} retry={reload} />
      {data && <div aria-busy={loading} className={`space-y-4 ${loading ? "opacity-60" : ""}`}>
        <p className="text-sm text-subtle">{data.total} {data.total === 1 ? "order" : "orders"}</p>
        <DataTable label="Orders" head={["Order", "Customer", "Placed", "Status", "Payment", "Total"]} empty={!data.orders.length && "No orders match these filters."}>
          {data.orders.map((order) => (
            <tr key={order.orderId}>
              <td><Link href={`/admin/orders/${encodeURIComponent(order.orderId)}`} className="link block min-w-40 break-all">{order.orderId}</Link>{order.returnRequest?.status === "Requested" && <span className="mt-1 block"><Badge tone="warn">Return requested</Badge></span>}</td>
              <td>{order.name || order.customerName}<span className="block text-subtle">{order.phone}</span></td>
              <td className="whitespace-nowrap">{dateTime(order.createdAt)}</td>
              <td><StatusPill status={order.status} /></td>
              <td>{paymentLabel(order.paymentMethod)}<span className="block text-subtle">{order.paymentStatus}</span></td>
              <td className="whitespace-nowrap tabular-nums">{formatPrice(order.total)}</td>
            </tr>
          ))}
        </DataTable>
        <Pager page={page} totalPages={data.totalPages} onPage={(next) => show({ page: String(next) })} />
      </div>}
    </AdminPage>
  );
}

export default function AdminOrdersPage() { return <Suspense><Orders /></Suspense>; }
