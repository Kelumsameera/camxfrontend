import type { Metadata } from "next";
import Link from "next/link";
import InfoPage from "../components/InfoPage";

export const metadata: Metadata = { title: "Refund policy", description: "How returns, refunds and cancellations work at CAMX.lk.", alternates: { canonical: "/refund-policy" } };

export default function RefundPolicyPage() {
  return <InfoPage title="Refund policy" updated="June 2026" intro="The conditions under which refunds, cancellations and returns may be processed." sections={[
    { title: "Product returns", text: "You may request a return for eligible products within 7 days of delivery, subject to these conditions:", items: ["The product must be unused and in original condition.", "Original packaging, accessories, and invoices must be provided.", "Physically damaged or modified products are not eligible for refunds.", "Certain custom-installed or special-order products may not be returnable."] },
    { title: "How to request a return", text: <>Sign in, open the order under <Link href="/orders" className="link">My orders</Link> and choose “Request a return”. If you ordered as a guest, contact us with your order number.</> },
    { title: "Refund processing", text: "Approved refunds will be processed using the original payment method whenever possible.", items: ["Refund processing may take 5–14 business days depending on the payment provider.", "Installation or transportation charges may be non-refundable.", "Partial refunds may apply in certain service-related cases."] },
    { title: "Service cancellations", text: "You may cancel a service booking before installation or project commencement.", items: ["Cancellation requests must be submitted in advance.", "Deposits may be partially refundable depending on project preparation status.", "Completed installations and finalized services are generally non-refundable."] },
    { title: "Non-refundable items", text: "The following items and services are generally non-refundable:", items: ["Completed installation services", "Customized or special-order products", "Software licenses and activated subscriptions", "Products damaged due to misuse or negligence"] },
  ]} />;
}
