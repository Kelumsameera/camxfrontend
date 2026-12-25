import { afterEach, describe, expect, it, vi } from "vitest";
import { checkoutHeaders, clearCheckoutAttempt } from "./checkout";
function storage() {
  const values = new Map<string, string>();
  return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => values.set(key, value), removeItem: (key: string) => values.delete(key) };
}
afterEach(() => vi.unstubAllGlobals());
describe("checkout retries", () => {
  it("reuses the key across retries and reloads, separates POS, and resets for a new sale", async () => {
    const local = storage(); const session = storage();
    vi.stubGlobal("localStorage", local); vi.stubGlobal("sessionStorage", session);
    vi.stubGlobal("window", { localStorage: local });
    const payload = { items: [{ productId: "CAM-1", quantity: 1 }] };
    const first = await checkoutHeaders("customer", payload);
    const retry = await checkoutHeaders("customer", payload);
    expect(retry["Idempotency-Key"]).toBe(first["Idempotency-Key"]);
    expect(retry["X-Checkout-Session"]).toBe(first["X-Checkout-Session"]);
    expect((await checkoutHeaders("pos", payload))["Idempotency-Key"]).not.toBe(first["Idempotency-Key"]);
    expect((await checkoutHeaders("customer", { ...payload, notes: "Changed" }))["Idempotency-Key"]).not.toBe(first["Idempotency-Key"]);
    clearCheckoutAttempt("customer");
    expect((await checkoutHeaders("customer", payload))["Idempotency-Key"]).not.toBe(first["Idempotency-Key"]);
    expect(session.getItem("CAMX_CHECKOUT_ATTEMPT_customer")).not.toContain("productId");
  });
});
