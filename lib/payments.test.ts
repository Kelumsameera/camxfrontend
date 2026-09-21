import { describe, expect, it } from "vitest";

import { assertSupportedPaymentMethod, normalizePaymentMethod, SUPPORTED_PAYMENT_METHODS } from "./payments";

describe("payment support contract", () => {
  it("only exposes the supported active payment methods", () => {
    expect(SUPPORTED_PAYMENT_METHODS).toEqual(["COD", "BANK_TRANSFER"]);
    expect(normalizePaymentMethod("COD")).toBe("COD");
    expect(normalizePaymentMethod("BANK_TRANSFER")).toBe("BANK_TRANSFER");
  });

  it("rejects unsupported payment methods from the client side", () => {
    expect(() => assertSupportedPaymentMethod("CARD")).toThrow(/unsupported payment method/i);
    expect(() => assertSupportedPaymentMethod("PayHere")).toThrow(/unsupported payment method/i);
    expect(() => assertSupportedPaymentMethod("ONLINE_GATEWAY")).toThrow(/unsupported payment method/i);
    expect(() => assertSupportedPaymentMethod("BankTransfer")).toThrow(/unsupported payment method/i);
  });
});
