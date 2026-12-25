// Google (GA4, Ads) and Meta tags. Nothing loads before the visitor accepts, and only product data is sent:
// never names, emails, phones, addresses, or page addresses that identify an order or a request.
export type Tags = { ga4: string; googleAds: string; googleAdsPurchase: string; metaPixel: string };
export type Consent = { analytics: boolean; ads: boolean };
type Line = { productId?: string; _id?: string; name: string; price?: number; unitPrice?: number; quantity?: number; brand?: string; variantName?: string };
type EventName = "view_item_list" | "view_item" | "add_to_cart" | "remove_from_cart" | "view_cart" | "add_to_wishlist" | "begin_checkout" | "purchase" | "search" | "sign_up" | "login";
type Fbq = ((...args: unknown[]) => void) & { queue: unknown[][]; callMethod?: (...args: unknown[]) => void; push?: unknown; loaded?: boolean; version?: string; disablePushState?: boolean };
declare global { interface Window { dataLayer?: unknown[]; fbq?: Fbq; _fbq?: Fbq } }

export const CONSENT_KEY = "CAMX_CONSENT";
let tags: Tags = { ga4: "", googleAds: "", googleAdsPurchase: "", metaPixel: "" };
const started = { google: false, meta: false };
// Parts of a page can report something before the tags had their chance to start. Those events wait for the page view.
let waiting: (() => void)[] | null = [];

export function readConsent(): Consent | null {
  if (typeof window === "undefined") return null;
  try { const { analytics, ads } = JSON.parse(localStorage.getItem(CONSENT_KEY) || "null") || {}; return typeof analytics === "boolean" && typeof ads === "boolean" ? { analytics, ads } : null; }
  catch { return null; }
}
const allows = (kind: keyof Consent) => Boolean(readConsent()?.[kind]);
export const hasTags = (list: Tags) => Boolean(list.ga4 || list.googleAds || list.metaPixel);

// Pages whose address or content belongs to one person are never reported.
export const isPrivatePath = (path: string) => /^\/(admin|account|orders|quote\/|support\/|track-order|preview|login|register|forgot-password)/.test(path);
// Keeps only what campaign reports need; search words, keys and order numbers stay here.
export function cleanUrl(href: string): string {
  const url = new URL(href);
  const kept = [...url.searchParams].filter(([name]) => /^(utm_(source|medium|campaign|term|content|id)|gclid|gbraid|wbraid|category|page)$/.test(name));
  return `${url.origin}${isPrivatePath(url.pathname) ? "/private" : url.pathname}${kept.length ? `?${new URLSearchParams(kept)}` : ""}`;
}
export const isPersonal = (text: string) => /@|\d[\d\s()+-]{6,}/.test(text);

function gtag(...args: unknown[]) {
  window.dataLayer = window.dataLayer || [];
  // gtag.js only understands a real `arguments` object.
  (function push() { window.dataLayer!.push(arguments); } as (...values: unknown[]) => void)(...args); // eslint-disable-line prefer-rest-params
}
const modes = (consent: Consent | null) => { const ads = consent?.ads ? "granted" : "denied"; return { analytics_storage: consent?.analytics ? "granted" : "denied", ad_storage: ads, ad_user_data: ads, ad_personalization: ads }; };
function load(id: string, src: string) {
  const script = document.createElement("script");
  script.id = id; script.async = true; script.src = src;
  document.head.appendChild(script);
}

function startGoogle(consent: Consent) {
  const ids = [consent.analytics && tags.ga4, consent.ads && tags.googleAds].filter(Boolean) as string[];
  if (!ids.length || started.google) return;
  started.google = true;
  gtag("consent", "default", modes(null));
  gtag("consent", "update", modes(consent));
  gtag("set", { page_location: cleanUrl(location.href), page_referrer: document.referrer ? cleanUrl(document.referrer) : "" });
  gtag("js", new Date());
  for (const id of ids) gtag("config", id, { send_page_view: false, allow_enhanced_conversions: false });
  load("google-tag", `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ids[0])}`);
}
function startMeta(consent: Consent) {
  if (!consent.ads || !tags.metaPixel || started.meta) return;
  started.meta = true;
  const fbq = ((...args: unknown[]) => { if (fbq.callMethod) fbq.callMethod(...args); else fbq.queue.push(args); }) as Fbq;
  Object.assign(fbq, { queue: [], push: fbq, loaded: true, version: "2.0", disablePushState: true });
  window.fbq = window._fbq = fbq;
  fbq("set", "autoConfig", false, tags.metaPixel); // No automatic reading of forms and buttons.
  fbq("init", tags.metaPixel);
  load("meta-pixel", "https://connect.facebook.net/en_US/fbevents.js");
}
// A private address is never open while a tag starts, because Meta's script reads it by itself.
export function startTags(list: Tags) {
  tags = list;
  const consent = readConsent();
  if (!consent || isPrivatePath(location.pathname)) return;
  startGoogle(consent);
  startMeta(consent);
}
export function saveConsent(next: Consent) {
  const before = readConsent();
  localStorage.setItem(CONSENT_KEY, JSON.stringify(next));
  if (started.google) gtag("consent", "update", modes(next));
  // Loaded scripts cannot be unloaded, so withdrawing consent removes their cookies and starts a clean page.
  if ((before?.analytics && !next.analytics) || (before?.ads && !next.ads)) {
    sessionStorage.removeItem(SOURCE_KEY);
    for (const name of document.cookie.split(";").map((part) => part.split("=")[0].trim()).filter((item) => /^(_ga|_gid|_gcl|_fb)/.test(item))) for (const domain of ["", ...location.hostname.split(".").map((_, index, parts) => `; domain=.${parts.slice(index).join(".")}`)]) document.cookie = `${name}=; Max-Age=0; path=/${domain}`;
    location.reload();
    return;
  }
  // Someone who adds a permission later gets the missing tag on a fresh page.
  if (started.google && ((next.analytics && !before?.analytics) || (next.ads && !before?.ads))) location.reload();
}

export function trackPage() {
  reportPage();
  const events = waiting;
  waiting = null;
  events?.forEach((event) => event());
}
function reportPage() {
  if (isPrivatePath(location.pathname)) { if (started.google) gtag("set", { page_location: cleanUrl(location.href), page_title: "Private page" }); return; }
  if (started.google) { gtag("set", { page_location: cleanUrl(location.href), page_title: document.title }); if (allows("analytics") && tags.ga4) gtag("event", "page_view", { send_to: tags.ga4 }); }
  // Meta reads the whole address itself, so it is only told about pages whose address says nothing about the visitor.
  if (started.meta && cleanUrl(location.href) === location.href.split("#")[0]) window.fbq?.("track", "PageView");
}

const META: Partial<Record<EventName, string>> = { view_item: "ViewContent", add_to_cart: "AddToCart", add_to_wishlist: "AddToWishlist", begin_checkout: "InitiateCheckout", purchase: "Purchase" };
export function track(name: EventName, lines: Line[] = [], extra: Record<string, string | number | undefined> = {}, eventId?: string) {
  if (typeof window === "undefined") return;
  if (waiting) { if (waiting.length < 20) waiting.push(() => track(name, lines, extra, eventId)); return; }
  if (!(started.google || started.meta)) return;
  if (extra.search_term && isPersonal(String(extra.search_term))) return;
  const items = lines.map((line) => ({ item_id: line.productId || line._id, item_name: line.name, item_brand: line.brand, item_variant: line.variantName, price: line.unitPrice ?? line.price, quantity: line.quantity || 1 }));
  const value = Number(extra.value ?? items.reduce((sum, item) => sum + (item.price || 0) * item.quantity, 0));
  if (started.google && allows("analytics") && tags.ga4) gtag("event", name, { ...(items.length ? { currency: "LKR", value, items } : {}), ...extra, send_to: tags.ga4 });
  if (started.meta && META[name] && !isPrivatePath(location.pathname)) window.fbq?.("track", META[name], { currency: "LKR", value, content_type: "product", content_ids: items.map((item) => item.item_id), contents: items.map((item) => ({ id: item.item_id, quantity: item.quantity })) }, eventId ? { eventID: eventId } : undefined);
}

// A purchase is reported once per order, even after a refresh or in another tab.
export function trackPurchase(order: { orderId: string; total: number; shipping?: number; couponCode?: string | null; items: Line[] }) {
  if (typeof window === "undefined" || !(started.google || started.meta)) return;
  const key = "CAMX_REPORTED_ORDERS";
  const done: string[] = (localStorage.getItem(key) || "").split(",").filter(Boolean);
  if (done.includes(order.orderId)) return;
  localStorage.setItem(key, [...done, order.orderId].slice(-20).join(","));
  track("purchase", order.items, { transaction_id: order.orderId, value: order.total, shipping: order.shipping, coupon: order.couponCode || undefined }, order.orderId);
  if (started.google && allows("ads") && tags.googleAds && tags.googleAdsPurchase) gtag("event", "conversion", { send_to: `${tags.googleAds}/${tags.googleAdsPurchase}`, value: order.total, currency: "LKR", transaction_id: order.orderId });
}

// Which campaign brought the visitor. It stays in memory until analytics is accepted.
export type Attribution = { source: string; medium?: string; campaign?: string; term?: string; content?: string };
const SOURCE_KEY = "CAMX_SOURCE";
let landed: Attribution | null = null;
export function sourceOf(href: string): Attribution | null {
  const params = new URL(href).searchParams;
  const read = (name: string) => { const value = params.get(`utm_${name}`)?.trim().slice(0, 100); return value && !isPersonal(value) ? value : undefined; };
  const source = read("source") || (params.has("gclid") ? "google" : undefined);
  return source ? { source, medium: read("medium") || (params.has("gclid") ? "cpc" : undefined), campaign: read("campaign"), term: read("term"), content: read("content") } : null;
}
export function rememberSource() {
  landed = sourceOf(location.href) || landed;
  if (landed && allows("analytics")) sessionStorage.setItem(SOURCE_KEY, JSON.stringify(landed));
}
export function attribution(): Attribution | undefined {
  if (!allows("analytics")) return undefined;
  try { return JSON.parse(sessionStorage.getItem(SOURCE_KEY) || "null") || undefined; } catch { return undefined; }
}
