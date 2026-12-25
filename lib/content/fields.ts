import type { ContentKey, SectionType } from "./types";

// Describes the admin form for each kind of content. The API checks everything again when it is saved.
export type FieldDef = {
  name: string; label: string; hint?: string; max?: number;
  kind: "text" | "area" | "rich" | "image" | "link" | "bool" | "datetime" | "number" | "select" | "list" | "group" | "products" | "categories";
  options?: [string, string][]; fields?: FieldDef[]; item?: string; blank?: () => object; showIf?: (value: Record<string, unknown>) => boolean;
};
const text = (name: string, label: string, max: number, hint?: string): FieldDef => ({ name, label, max, hint, kind: "text" });
const area = (name: string, label: string, max: number, hint?: string): FieldDef => ({ name, label, max, hint, kind: "area" });
const image = (name: string, label: string, hint?: string): FieldDef => ({ name, label, hint, kind: "image" });
const link = (name: string, label: string): FieldDef => ({ name, label, kind: "link", hint: "A page of this site such as /products, or an https:// address" });
export const PERIOD: FieldDef[] = [{ name: "startsAt", label: "Show from", kind: "datetime", hint: "Empty: at once" }, { name: "endsAt", label: "Show until", kind: "datetime", hint: "Empty: no end" }];
const LINK = [text("label", "Text", 40), link("href", "Link")];
const blankLink = () => ({ label: "", href: "" });

export const SECTIONS: Record<SectionType, { label: string; fields: FieldDef[]; blank: () => object }> = {
  hero: { label: "Hero banner", blank: () => ({ slides: [] }), fields: [{ name: "slides", label: "Slides", item: "Slide", max: 8, kind: "list", blank: () => ({ heading: "", text: "", image: "", imageDark: "", mobileImage: "", alt: "", buttons: [], visible: true, startsAt: null, endsAt: null }), fields: [
    text("heading", "Headline", 120), area("text", "Text", 300), image("image", "Picture"), image("imageDark", "Picture for the dark theme", "Optional"), image("mobileImage", "Picture for phones", "Optional. Used below 640 pixels wide"), text("alt", "Picture description", 200, "For people who cannot see it. Leave empty if it is only decoration."),
    { name: "buttons", label: "Buttons", item: "Button", max: 3, kind: "list", fields: LINK, blank: blankLink }, { name: "visible", label: "Show this slide", kind: "bool" }, ...PERIOD] }] },
  categories: { label: "Categories", blank: () => ({ title: "Shop by category", slugs: [] }), fields: [text("title", "Title", 80), { name: "slugs", label: "Categories", kind: "categories", hint: "Choose none to show all" }] },
  products: { label: "Products", blank: () => ({ title: "", source: "featured", productIds: [], limit: 4, href: "" }), fields: [text("title", "Title", 80), { name: "source", label: "Products to show", kind: "select", options: [["featured", "Featured products"], ["new", "Newest"], ["bestsellers", "Best sellers"], ["sale", "On sale"], ["trending", "Popular this month"], ["manual", "Products I choose"]] }, { name: "productIds", label: "Chosen products", kind: "products", showIf: (value) => value.source === "manual" }, { name: "limit", label: "How many", kind: "number", max: 12 }, link("href", "“View all” link")] },
  promo: { label: "Promotion", blank: () => ({ title: "", text: "", image: "", mobileImage: "", alt: "", button: { label: "", href: "" } }), fields: [text("title", "Title", 100), area("text", "Text", 240), image("image", "Background picture", "Optional"), image("mobileImage", "Background for phones", "Optional"), text("alt", "Picture description", 200), { name: "button", label: "Button", kind: "group", fields: LINK }] },
  services: { label: "Services", blank: () => ({ title: "", note: "", items: [] }), fields: [text("title", "Title", 120), text("note", "Note below", 240), { name: "items", label: "Services", item: "Service", max: 8, kind: "list", blank: () => ({ title: "", text: "", href: "/services", icon: "tools" }), fields: [text("title", "Title", 60), area("text", "Text", 200), link("href", "Link"), { name: "icon", label: "Icon", kind: "select", options: [["camera", "Camera"], ["screen", "Screen"], ["lock", "Lock"], ["tools", "Tools"]] }] }] },
  reviews: { label: "Customer reviews", blank: () => ({ title: "What customers say" }), fields: [text("title", "Title", 80)] },
  brands: { label: "Brands", blank: () => ({ title: "", logos: [] }), fields: [text("title", "Title", 80), { name: "logos", label: "Logos", item: "Logo", max: 16, kind: "list", blank: () => ({ name: "", image: "" }), fields: [text("name", "Brand", 40), image("image", "Logo")] }] },
  text: { label: "Text", blank: () => ({ title: "", html: "" }), fields: [text("title", "Title", 120), { name: "html", label: "Text", kind: "rich" }] },
  recent: { label: "Recently viewed", blank: () => ({}), fields: [] },
};

const SEO = [text("seoTitle", "Search engine title", 70), area("seoDescription", "Search engine description", 170)];
const page = (item: string): FieldDef[] => [text("title", "Title", 120), area("intro", "Introduction", 600), text("updated", "Last updated", 40, "For example June 2026. Leave empty to hide it."),
  { name: "sections", label: `${item}s`, item, max: 40, kind: "list", blank: () => ({ title: "", html: "" }), fields: [text("title", "Title", 160), { name: "html", label: "Text", kind: "rich" }] }, ...SEO];

export const EDITORS: Record<ContentKey, { label: string; path: string; fields: FieldDef[] }> = {
  home: { label: "Home page", path: "/", fields: SEO },
  site: { label: "Announcement, footer and contact", path: "/contact", fields: [
    { name: "announcement", label: "Announcement bar", kind: "group", fields: [text("text", "Text", 160, "Leave empty to hide the bar"), link("href", "Link"), ...PERIOD] },
    { name: "footer", label: "Footer", kind: "group", fields: [area("tagline", "Short description", 240), text("newsletterTitle", "Newsletter title", 100), text("newsletterText", "Newsletter text", 200), { name: "groups", label: "Link groups", item: "Group", max: 5, kind: "list", blank: () => ({ title: "", links: [] }), fields: [text("title", "Title", 40), { name: "links", label: "Links", item: "Link", max: 12, kind: "list", fields: LINK, blank: blankLink }] }, text("note", "Extra line", 200, "For example a business registration number")] },
    { name: "contact", label: "Contact page", kind: "group", fields: [text("title", "Title", 120), area("intro", "Introduction", 300), text("hours", "Opening hours", 120), text("whatsapp", "WhatsApp number", 16, "With country code, such as 94771234567. Leave empty to hide WhatsApp everywhere."), text("whatsappMessage", "Message the customer starts with", 200)] },
  ] },
  about: { label: "About us", path: "/about", fields: page("Section") },
  faq: { label: "FAQ", path: "/faq", fields: page("Question") },
  "shipping-policy": { label: "Shipping policy", path: "/shipping-policy", fields: page("Section") },
  "refund-policy": { label: "Refund policy", path: "/refund-policy", fields: page("Section") },
  "privacy-policy": { label: "Privacy policy", path: "/privacy-policy", fields: page("Section") },
  "terms-and-conditions": { label: "Terms and conditions", path: "/terms-and-conditions", fields: page("Section") },
};
export const isContentKey = (key: string): key is ContentKey => Object.hasOwn(EDITORS, key);

export function moved<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}
// <input type="datetime-local"> speaks local time without a zone; the API stores UTC.
export const toLocalInput = (iso?: string | null) => (iso ? new Date(new Date(iso).getTime() - new Date(iso).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");
export const fromLocalInput = (value: string) => (value ? new Date(value).toISOString() : null);
