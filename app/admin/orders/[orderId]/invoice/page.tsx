"use client";

import { Printer } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import Barcode from "@/app/components/Barcode";
import { isTillSale, paymentLabel, type Order } from "@/lib/orders";
import { formatDay, formatPrice, type Business, type Settings } from "@/lib/shop";
import { useApi } from "@/lib/useApi";
import { AdminPage, LoadState } from "../../../ui";

export default function InvoicePage() {
  const { orderId } = useParams<{ orderId: string }>();
  const { data: order, loading, error, reload } = useApi<Order & { customerPhone?: string; refundedAmount?: number }>(`/api/orders/${orderId}`);
  const settings = useApi<Settings>("/api/settings");
  const business = useApi<Business>("/api/settings/business").data;
  if (!order) return <AdminPage title="Invoice"><LoadState loading={loading} error={error} retry={reload} /></AdminPage>;
  const till = isTillSale(order);
  const phone = till ? order.customerPhone : order.phone;
  const totals: [string, string][] = [["Subtotal", formatPrice(order.subtotal)], ...(order.discountGiven ? [["Discount", `-${formatPrice(order.discountGiven)}`] as [string, string]] : []), ...(till ? [] : [["Delivery", order.shipping ? formatPrice(order.shipping) : "Free"] as [string, string]]), ["Total", formatPrice(order.total)], ...(order.refundedAmount ? [["Refunded", formatPrice(order.refundedAmount)] as [string, string]] : [])];
  return (
    <div className="p-4 sm:p-8 print:p-0">
      <style>{"@page { size: A4; margin: 15mm; }"}</style>
      <div className="mx-auto mb-6 flex max-w-[210mm] flex-wrap justify-between gap-3 print:hidden"><Link href={`/admin/orders/${orderId}`} className="link flex min-h-11 items-center">Back to the order</Link><button type="button" onClick={() => window.print()} className="btn btn-primary"><Printer size={16} aria-hidden />Print invoice</button></div>
      <article aria-label="Invoice" className="mx-auto max-w-[210mm] bg-white p-10 text-sm text-black print:max-w-none print:p-0">
        <header className="flex justify-between gap-8"><div><p className="text-2xl font-bold">CAMX.lk</p>{business?.legalName && <p className="font-semibold">{business.legalName}</p>}<p className="mt-2 leading-6">{settings.data?.contactAddress}<br />{settings.data?.contactPhone}<br />{settings.data?.contactEmail}{business?.registrationNumber && <><br />Registration {business.registrationNumber}</>}{business?.taxNumber && <><br />VAT {business.taxNumber}</>}</p></div><div className="text-right"><h1 className="text-2xl font-semibold">Invoice</h1><p className="mt-2 break-all leading-6">{order.orderId}<br />{formatDay(order.createdAt)}</p></div></header>
        <section className="mt-10"><h2 className="font-semibold">Customer</h2><p className="mt-1 leading-6">{order.customerName && till ? order.customerName : order.name}{!till && <><br />{order.address}<br />{order.city}, {order.district}</>}{phone && phone !== "N/A" && <><br />{phone}</>}</p></section>
        <table className="mt-8 w-full text-left [&_td]:py-2.5 [&_th]:py-2.5"><thead><tr className="border-b-2 border-black"><th scope="col">Item</th><th scope="col" className="text-right">Quantity</th><th scope="col" className="text-right">Unit price</th><th scope="col" className="text-right">Amount</th></tr></thead>
          <tbody>{order.items.map((item, index) => <tr key={index} className="break-inside-avoid border-b border-gray-300 align-top"><td className="pr-4">{item.name}{item.variantName && `, ${item.variantName}`}{Boolean(item.serials?.length) && <span className="block text-xs">Serial: {item.serials!.join(", ")}</span>}{Boolean(item.warrantyMonths) && <span className="block text-xs">Warranty: {item.warrantyMonths} months</span>}</td><td className="text-right">{item.quantity}</td><td className="text-right">{formatPrice(item.unitPrice)}</td><td className="text-right">{formatPrice(item.quantity * item.unitPrice)}</td></tr>)}</tbody></table>
        <div className="mt-6 flex justify-between gap-10"><div><p>Payment: {till && order.paymentMethod === "CARD" ? "Card" : paymentLabel(order.paymentMethod)}</p><p>Status: {order.paymentStatus}</p><Barcode value={order.orderId.slice(0, 12)} className="mt-4 w-48" /></div><dl className="w-64 space-y-2">{totals.map(([label, value]) => <div key={label} className={`flex justify-between ${label === "Total" ? "border-t-2 border-black pt-2 text-base font-bold" : ""}`}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></div>
        {business?.invoiceNote && <p className="mt-10 whitespace-pre-line border-t border-gray-300 pt-4">{business.invoiceNote}</p>}
      </article>
    </div>
  );
}
