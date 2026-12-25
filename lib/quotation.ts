import { formatPrice } from "./shop";

export type QuoteStatus = "requested" | "sent" | "accepted" | "declined" | "ordered" | "closed";
export type QuoteItem = { productId: string; variantSku: string; name: string; quantity: number; unitPrice: number | null };
export type Quotation = {
  _id: string; number: string; kind: "quotation" | "bulk" | "business"; status: QuoteStatus; expired: boolean; createdAt: string; message: string; terms: string; validUntil: string | null; orderId: string | null;
  customer: { name: string; email: string; phone: string; company: string; address: string; city: string; district: string };
  items: QuoteItem[]; discount: number; delivery: number; subtotal: number; total: number;
};
export const QUOTE_KINDS = { quotation: "Quotation", bulk: "Bulk purchase", business: "Business inquiry" } as const;
export const QUOTE_STATUS: Record<QuoteStatus, { label: string; tone: "good" | "warn" | "bad" | "plain" }> = {
  requested: { label: "Waiting for prices", tone: "warn" }, sent: { label: "Ready to accept", tone: "plain" }, accepted: { label: "Accepted", tone: "good" }, declined: { label: "Declined", tone: "bad" }, ordered: { label: "Ordered", tone: "good" }, closed: { label: "Closed", tone: "plain" },
};
export const quoteTotals = (quote: Pick<Quotation, "subtotal" | "discount" | "delivery" | "total">): [string, string][] => [["Subtotal", formatPrice(quote.subtotal)], ...(quote.discount ? [["Discount", `-${formatPrice(quote.discount)}`] as [string, string]] : []), ["Delivery", quote.delivery ? formatPrice(quote.delivery) : "Free"], ["Total", formatPrice(quote.total)]];
