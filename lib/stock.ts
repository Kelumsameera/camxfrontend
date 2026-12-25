export type Supplier = { _id: string; name: string; contact: string; phone: string; email: string; address: string; notes: string; active: boolean };
export type PurchaseLine = { productId: string; variantSku: string; name: string; quantity: number; received: number; unitCost: number };
export type Receipt = { _id: string; number: string; items: { name: string; quantity: number; unitCost: number; serials: string[] }[]; supplierInvoice: string; note: string; receivedBy: string; createdAt: string };
export type Purchase = { _id: string; number: string; supplier: string; supplierName: string; status: "draft" | "ordered" | "partial" | "received" | "cancelled"; items: PurchaseLine[]; expectedAt: string | null; notes: string; createdBy: string; createdAt: string; tracked?: string[]; receipts?: Receipt[] };
export const PURCHASE_STATUS = { draft: { label: "Draft", tone: "plain" }, ordered: { label: "Ordered", tone: "warn" }, partial: { label: "Partly received", tone: "warn" }, received: { label: "Received", tone: "good" }, cancelled: { label: "Cancelled", tone: "bad" } } as const;

export type Adjustment = { _id: string; number: string; type: "correction" | "damaged" | "returned" | "supplier_return"; productId: string; name: string; change: number; reason: string; serials: string[]; status: "pending" | "approved" | "rejected"; requestedBy: string; decidedBy?: string; createdAt: string };
export const ADJUSTMENTS = { correction: "Count correction", damaged: "Damaged", returned: "Returned by a customer", supplier_return: "Sent back to the supplier" } as const;

export type Serial = { _id: string; serial: string; productId: string; productName: string; status: "in_stock" | "sold" | "faulty" | "supplier"; receipt: string; orderId: string | null; soldAt: string | null; warrantyUntil: string | null };
export const SERIAL_STATUS = { in_stock: { label: "In stock", tone: "good" }, sold: { label: "Sold", tone: "plain" }, faulty: { label: "Faulty", tone: "bad" }, supplier: { label: "Back at supplier", tone: "warn" } } as const;

export type Till = { _id: string; cashierEmail: string; status: "open" | "closed"; openedAt: string; closedAt: string | null; sales: number; note: string; opening: number; cash: number; card: number; cashIn: number; cashOut: number; expected: number; counted: number | null; difference: number | null };
export type ReceiptSettings = { width: 58 | 80; header: string; footer: string; showBarcode: boolean };

export const splitSerials = (text: string) => text.split(/[\n,;]+/).map((item) => item.trim()).filter(Boolean);
export type Page<T> = { entries: T[]; totalPages: number };
