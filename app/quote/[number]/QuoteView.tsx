"use client";

import axios from "axios";
import Link from "next/link";
import { useState } from "react";
import { Printer } from "lucide-react";
import toast from "react-hot-toast";
import QuoteSheet from "@/app/components/QuoteSheet";
import { apiUrl } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { formatDay } from "@/lib/shop";
import { QUOTE_STATUS, type Quotation } from "@/lib/quotation";
import { useApi } from "@/lib/useApi";

export default function QuoteView({ number, secret, shop }: { number: string; secret: string; shop: { phone: string; email: string; address: string } }) {
  const { data: quote, error, setData } = useApi<Quotation>(`/api/quotes/${encodeURIComponent(number)}${secret ? `?key=${encodeURIComponent(secret)}` : ""}`);
  const [busy, setBusy] = useState(false);
  async function answer(value: "accept" | "decline") {
    setBusy(true);
    try { const { data } = await axios.post<Quotation>(apiUrl(`/api/quotes/${encodeURIComponent(number)}/answer`), { key: secret, answer: value }); setData(data); toast.success(value === "accept" ? "Quotation accepted" : "Quotation declined"); }
    catch (problem) { toast.error(errorMessage(problem, "Unable to save your answer.")); }
    setBusy(false);
  }
  if (!quote) return error ? <div role="alert"><h1 className="title">Quotation not found</h1><p className="mt-4 text-subtle">Open it with the link in your email, or sign in with the account you used to ask for it.</p><Link href="/account/quotes" className="btn btn-primary mt-6">My quotations</Link></div> : <div role="status" aria-label="Loading quotation" className="h-96 animate-pulse rounded-3xl bg-muted" />;
  const messages: Record<Quotation["status"], string> = { requested: "We are preparing your prices and will email you when they are ready.", sent: quote.expired ? "These prices are no longer valid. Ask us for a new quotation." : `Accept by ${formatDay(quote.validUntil)} to keep these prices.`, accepted: "Thank you. We will contact you to arrange payment and delivery.", declined: "You declined this quotation.", ordered: `Your order is ${quote.orderId}.`, closed: "This quotation is closed." };
  return (
    <>
      <div className="mb-8 print:hidden"><h1 className="title">Quotation {quote.number}</h1><p role="status" className="mt-3"><strong className="font-semibold">{quote.expired ? "Expired" : QUOTE_STATUS[quote.status].label}.</strong> <span className="text-subtle">{messages[quote.status]}</span></p>
        <div className="mt-5 flex flex-wrap gap-3">{quote.status === "sent" && !quote.expired && <><button type="button" disabled={busy} onClick={() => answer("accept")} className="btn btn-primary">Accept</button><button type="button" disabled={busy} onClick={() => answer("decline")} className="btn btn-outline">Decline</button></>}<button type="button" onClick={() => window.print()} className="btn btn-outline"><Printer size={16} aria-hidden />Print</button></div></div>
      <QuoteSheet quote={quote} shop={shop} />
    </>
  );
}
