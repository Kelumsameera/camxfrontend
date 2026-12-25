export type OrderLine = { productId: string; name: string; variantSku?: string; variantName?: string; quantity: number; unitPrice: number; image?: string; preorder?: boolean; serials?: string[]; warrantyMonths?: number | null; warrantyUntil?: string; restockedQuantity?: number; locations?: { location: string; quantity: number }[] };
export type Order = {
  location?: string | null; orderId: string; name: string; customerName?: string; email: string; phone?: string; address?: string; city?: string; district?: string; notes?: string;
  status: string; paymentStatus: string; paymentMethod: string; subtotal: number; shipping: number; discountGiven?: number; couponCode?: string | null; total: number;
  courier?: string; trackingNumber?: string; createdAt: string; items: OrderLine[];
  statusHistory?: { status: string; at: string; actorEmail?: string; note?: string }[];
  returnRequest?: { reason: string; status: "Requested" | "Approved" | "Rejected"; requestedAt: string };
  canCancel?: boolean; canReturn?: boolean; nextStatuses?: string[];
};

// "paid", "fulfilled" and "COMPLETED" only appear on orders that need them or predate the current lifecycle.
const LABELS: Record<string, string> = { pending: "Pending", paid: "Payment confirmed", confirmed: "Confirmed", processing: "Processing", packed: "Packed", shipped: "Shipped", delivered: "Delivered", fulfilled: "Fulfilled", COMPLETED: "Completed", cancelled: "Cancelled", returned: "Returned", refunded: "Refunded", "partially refunded": "Part refunded" };
export const STATUSES = Object.keys(LABELS).filter((key) => key !== "partially refunded");
// Till sales are saved with "POS" where an online order has a city.
export const isTillSale = (order: { city?: string }) => order.city === "POS";

export const statusLabel = (status: string) => LABELS[status] || status;

export function statusTone(status: string): string {
  if (["delivered", "fulfilled", "COMPLETED"].includes(status)) return "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200";
  if (["cancelled", "returned", "refunded"].includes(status)) return "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200";
  if (status === "pending") return "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200";
  return "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200";
}

export const paymentLabel = (method: string) => ({ COD: "Cash on delivery", BANK_TRANSFER: "Bank transfer", BankTransfer: "Bank transfer", CARD: "Card (PayHere)", CASH: "Cash", ONLINE: "Online" })[method] || method;

const STEPS = ["pending", "confirmed", "processing", "packed", "shipped", "delivered"];

export function progressOf(order: Pick<Order, "status">): { steps: string[]; current: number } | null {
  if (["cancelled", "returned", "refunded"].includes(order.status)) return null;
  const position = { paid: 0, fulfilled: STEPS.length - 1, COMPLETED: STEPS.length - 1 }[order.status] ?? STEPS.indexOf(order.status);
  return { steps: STEPS, current: position };
}
