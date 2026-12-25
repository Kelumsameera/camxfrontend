import type { Metadata } from "next";
import Link from "next/link";
import MyTickets from "./MyTickets";
import SupportForm from "./SupportForm";
import { getContent } from "@/lib/server";
import { whatsappHref } from "@/lib/shop";
import type { TicketType } from "@/lib/support";

export const metadata: Metadata = { title: "Support", description: "Get help with an order, a product or a warranty claim from CAMX.lk.", alternates: { canonical: "/support" } };
const one = (value?: string | string[]) => (typeof value === "string" ? value.slice(0, 150) : "");

export default async function SupportPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [query, { contact }] = await Promise.all([searchParams, getContent("site")]);
  const type = (["question", "order", "technical", "warranty"] as TicketType[]).find((item) => item === query.type) || (query.order ? "order" : "question");
  return (
    <main className="page"><div className="mx-auto max-w-3xl px-4 sm:px-6">
      <h1 className="title">Support</h1>
      <p className="mt-4 text-lg leading-8 text-subtle">Many answers are in our <Link href="/faq" className="link">FAQ</Link>. To send something back, open it in <Link href="/orders" className="link">your orders</Link>.{contact.whatsapp && <> You can also <a href={whatsappHref(contact)} target="_blank" rel="noopener noreferrer" className="link">write on WhatsApp</a>.</>}</p>
      <MyTickets />
      <SupportForm first={{ type, orderId: one(query.order), productId: one(query.product), variantSku: one(query.option), subject: one(query.subject) }} />
    </div></main>
  );
}
