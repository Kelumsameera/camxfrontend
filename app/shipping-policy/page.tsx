import type { Metadata } from "next";
import Link from "next/link";
import InfoPage from "../components/InfoPage";
import { getSettings } from "@/lib/server";
import { formatPrice } from "@/lib/shop";

export const metadata: Metadata = { title: "Shipping policy", description: "Delivery areas, charges and tracking for CAMX.lk orders.", alternates: { canonical: "/shipping-policy" } };

export default async function ShippingPolicyPage() {
  const { shipping } = await getSettings();
  const special = Object.entries(shipping?.districtRates || {});
  const charge = !shipping ? "The delivery charge for your district is shown at checkout before you place the order." : (
    <>
      <p>{shipping.flatRate ? `Standard delivery is ${formatPrice(shipping.flatRate)} per order.` : "Standard delivery is free."}{shipping.freeThreshold ? ` Orders over ${formatPrice(shipping.freeThreshold)} are delivered free.` : ""}</p>
      {special.length > 0 && <table className="mt-4 w-full text-left text-sm"><thead><tr className="border-b border-border"><th className="py-2 font-semibold">District</th><th className="py-2 text-right font-semibold">Charge</th></tr></thead><tbody>{special.map(([district, rate]) => <tr key={district} className="border-b border-border"><td className="py-2">{district}</td><td className="py-2 text-right">{formatPrice(rate)}</td></tr>)}</tbody></table>}
    </>
  );
  return <InfoPage title="Shipping policy" intro="Where we deliver, what it costs and how to follow your order." sections={[
    { title: "Where we deliver", text: "We deliver to all districts in Sri Lanka." },
    { title: "Delivery charges", text: charge },
    { title: "Delivery time", text: "Where a delivery estimate is available, it is shown on the product page. Weather, public holidays and courier delays can extend it." },
    { title: "Tracking", text: <>Once your order ships, the courier and tracking number appear on the order. Follow it under <Link href="/orders" className="link">My orders</Link>, or use <Link href="/track-order" className="link">Track an order</Link> if you checked out as a guest.</> },
    { title: "Damaged or missing items", text: "Check the parcel when it arrives and contact us as soon as possible if anything is damaged or missing." },
  ]} />;
}
