import type { Metadata } from "next";
import QuoteView from "./QuoteView";
import { contactDefaults } from "@/app/components/InfoPage";
import { getSettings } from "@/lib/server";

// The address carries the customer's private key, so it must not reach search engines or other sites.
export const metadata: Metadata = { title: "Your quotation", robots: { index: false }, referrer: "no-referrer" };

export default async function QuotationPage({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ key?: string | string[] }> }) {
  const [{ number }, { key }, settings] = await Promise.all([params, searchParams, getSettings()]);
  return <main className="page print:p-0"><div className="mx-auto max-w-3xl px-4 sm:px-6 print:max-w-none print:px-0"><QuoteView number={decodeURIComponent(number)} secret={typeof key === "string" ? key : ""} shop={{ phone: settings.contactPhone || contactDefaults.phone, email: settings.contactEmail || contactDefaults.email, address: settings.contactAddress || contactDefaults.address }} /></div></main>;
}
