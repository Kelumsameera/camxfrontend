import { buildApiHeaders } from "./api";

type CheckoutChannel = "customer" | "pos";

export async function checkoutHeaders(channel: CheckoutChannel, payload: unknown): Promise<Record<string, string>> {
  let guestSession = localStorage.getItem("CAMX_CHECKOUT_SESSION");
  if (!guestSession) {
    guestSession = crypto.randomUUID();
    localStorage.setItem("CAMX_CHECKOUT_SESSION", guestSession);
  }
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(payload)));
  const fingerprint = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const storageKey = `CAMX_CHECKOUT_ATTEMPT_${channel}`;
  let attempt: { fingerprint: string; key: string } | null = null;
  try { attempt = JSON.parse(sessionStorage.getItem(storageKey) || "null"); } catch { /* Replace corrupt attempt metadata. */ }
  if (!attempt || attempt.fingerprint !== fingerprint || typeof attempt.key !== "string") {
    attempt = { fingerprint, key: crypto.randomUUID() };
    sessionStorage.setItem(storageKey, JSON.stringify(attempt));
  }
  return buildApiHeaders({ "Idempotency-Key": attempt.key, "X-Checkout-Session": guestSession });
}

export function clearCheckoutAttempt(channel: CheckoutChannel): void {
  sessionStorage.removeItem(`CAMX_CHECKOUT_ATTEMPT_${channel}`);
}
