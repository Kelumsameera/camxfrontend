import type { Metadata } from "next";
import TrackOrder from "../components/TrackOrder";

export const metadata: Metadata = { title: "Track an order", description: "Check the progress of a CAMX.lk order with your order number and email.", alternates: { canonical: "/track-order" } };

export default async function TrackOrderPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { order, payment } = await searchParams;
  return <TrackOrder initialId={typeof order === "string" ? order.slice(0, 100) : ""} payment={payment === "return" || payment === "cancelled" ? payment : null} />;
}
