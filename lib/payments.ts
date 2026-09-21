export const SUPPORTED_PAYMENT_METHODS = ["COD", "BANK_TRANSFER"] as const;

export type PaymentMethod = (typeof SUPPORTED_PAYMENT_METHODS)[number];

export const DEFERRED_PAYMENT_METHODS = ["CARD", "PAYHERE", "ONLINE_GATEWAY"] as const;

export type DeferredPaymentMethod = (typeof DEFERRED_PAYMENT_METHODS)[number];

export interface PaymentGatewayDefinition {
  id: PaymentMethod | DeferredPaymentMethod;
  name: string;
  status: "active" | "deferred";
  notes?: string;
}

export const ACTIVE_PAYMENT_GATEWAYS: PaymentGatewayDefinition[] = [
  {
    id: "COD",
    name: "Cash on Delivery",
    status: "active",
    notes: "Payment is collected at the time of delivery.",
  },
  {
    id: "BANK_TRANSFER",
    name: "Bank Transfer",
    status: "active",
    notes: "Bank transfer is accepted for manual verification pending admin approval.",
  },
];

export const DEFERRED_PAYMENT_GATEWAYS: PaymentGatewayDefinition[] = [
  {
    id: "CARD",
    name: "Card Payment",
    status: "deferred",
    notes: "Card payments are disabled and must not be re-enabled without server-side payment verification and strict review.",
  },
  {
    id: "PAYHERE",
    name: "PayHere",
    status: "deferred",
    notes: "PayHere integration is deferred pending secure hash validation, webhook verification, replay protection, and idempotency controls.",
  },
  {
    id: "ONLINE_GATEWAY",
    name: "Online Gateway",
    status: "deferred",
    notes: "Online gateway support remains deferred and not active in the customer checkout flow.",
  },
];

export function isSupportedPaymentMethod(value: unknown): value is PaymentMethod {
  if (typeof value !== "string") {
    return false;
  }

  const normalized = value.trim().toUpperCase().replace(/[\s-]+/g, "_");
  return normalized === "COD" || normalized === "BANK_TRANSFER";
}

export function normalizePaymentMethod(value: unknown): PaymentMethod {
  if (typeof value !== "string") {
    throw new Error(`Unsupported payment method: ${String(value)}. Supported methods are: COD, BANK_TRANSFER.`);
  }

  const normalized = value.trim().toUpperCase().replace(/[\s-]+/g, "_");

  if (normalized === "COD") {
    return "COD";
  }

  if (normalized === "BANK_TRANSFER") {
    return "BANK_TRANSFER";
  }

  throw new Error(`Unsupported payment method: ${String(value)}. Supported methods are: COD, BANK_TRANSFER.`);
}

export function assertSupportedPaymentMethod(value: unknown): PaymentMethod {
  return normalizePaymentMethod(value);
}
