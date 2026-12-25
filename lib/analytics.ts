// GA4 e-commerce events. Nothing loads or is sent until the visitor accepts,
// and only product data is sent: never names, emails, phones or addresses.
export const ANALYTICS_ID = process.env.NEXT_PUBLIC_ANALYTICS_ID || "";
export const CONSENT_KEY = "CAMX_ANALYTICS_CONSENT";

type Line = { productId?: string; _id?: string; name: string; price?: number; unitPrice?: number; quantity?: number; brand?: string; variantName?: string };
type EventName = "view_item_list" | "view_item" | "add_to_cart" | "remove_from_cart" | "view_cart" | "add_to_wishlist" | "begin_checkout" | "purchase" | "search" | "sign_up" | "login";

declare global { interface Window { dataLayer?: unknown[] } }

function gtag(...args: unknown[]) {
  window.dataLayer = window.dataLayer || [];
  // gtag.js only understands a real `arguments` object.
  (function push() { window.dataLayer!.push(arguments); } as (...values: unknown[]) => void)(...args); // eslint-disable-line prefer-rest-params
}

export const hasConsent = () => typeof window !== "undefined" && window.localStorage.getItem(CONSENT_KEY) === "granted";

export function startAnalytics() {
  if (!/^G-[A-Z0-9]+$/.test(ANALYTICS_ID) || !hasConsent() || document.getElementById("ga4")) return;
  gtag("js", new Date());
  gtag("config", ANALYTICS_ID, { anonymize_ip: true });
  const script = document.createElement("script");
  script.id = "ga4";
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${ANALYTICS_ID}`;
  document.head.appendChild(script);
}

export function track(name: EventName, lines: Line[] = [], extra: Record<string, string | number | undefined> = {}) {
  if (typeof window === "undefined" || !ANALYTICS_ID || !hasConsent()) return;
  const items = lines.map((line) => ({ item_id: line.productId || line._id, item_name: line.name, item_brand: line.brand, item_variant: line.variantName, price: line.unitPrice ?? line.price, quantity: line.quantity || 1 }));
  const value = items.reduce((sum, item) => sum + (item.price || 0) * item.quantity, 0);
  gtag("event", name, { ...(items.length ? { currency: "LKR", value, items } : {}), ...extra });
}

// A purchase is reported once per order, even after a refresh.
export function trackPurchase(order: { orderId: string; total: number; shipping?: number; couponCode?: string | null; items: Line[] }) {
  const key = `CAMX_PURCHASE_${order.orderId}`;
  if (sessionStorage.getItem(key)) return;
  sessionStorage.setItem(key, "1");
  track("purchase", order.items, { transaction_id: order.orderId, value: order.total, shipping: order.shipping, coupon: order.couponCode || undefined });
}
