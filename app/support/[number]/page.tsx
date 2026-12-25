import type { Metadata } from "next";
import TicketView from "./TicketView";

// The address may carry the customer's private key, so it must not reach search engines or other sites.
export const metadata: Metadata = { title: "Your request", robots: { index: false }, referrer: "no-referrer" };
export default async function TicketPage({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ key?: string | string[] }> }) {
  const [{ number }, { key }] = await Promise.all([params, searchParams]);
  return <main className="page"><div className="mx-auto max-w-3xl px-4 sm:px-6"><TicketView number={decodeURIComponent(number)} secret={typeof key === "string" ? key : ""} /></div></main>;
}
