import type { Settings } from "../shop";
import pages from "./pages.json";
import type { ContentKey, ContentOf, HomeContent, PageContent, PageKey, SiteContent } from "./types";

// What the site shows until something is published, and what the editor starts from.
const home = (settings?: Settings | null): HomeContent => ({
  seoTitle: "", seoDescription: "",
  sections: [
    { id: "hero", type: "hero", visible: true, data: { slides: [{ heading: "See what matters, from anywhere.", text: "CCTV cameras and smart security for homes and businesses across Sri Lanka. Buy online, or let our team install it for you.", image: "/hero-light.png", imageDark: "/hero-dark.png", mobileImage: "", alt: "", visible: true, buttons: [{ label: "Shop cameras", href: "/products" }, { label: "Ask about installation", href: "/contact" }] }] } },
    { id: "categories", type: "categories", visible: true, data: { title: "Shop by category", slugs: [] } },
    { id: "featured", type: "products", visible: true, data: { title: "Featured", source: "featured", productIds: [], limit: 8, href: "/products" } },
    ...(settings?.promoTitle ? [{ id: "promo", type: "promo" as const, visible: true, data: { title: settings.promoTitle, text: settings.promoText, image: "", mobileImage: "", alt: "", button: settings.promoLink ? { label: "See the offer", href: settings.promoLink } : null } }] : []),
    { id: "best-sellers", type: "products", visible: true, data: { title: "Best sellers", source: "bestsellers", productIds: [], limit: 4, href: "" } },
    { id: "offers", type: "products", visible: true, data: { title: "Special offers", source: "sale", productIds: [], limit: 4, href: "/products?onSale=true" } },
    { id: "popular", type: "products", visible: true, data: { title: "Popular this month", source: "trending", productIds: [], limit: 4, href: "" } },
    { id: "new", type: "products", visible: true, data: { title: "New arrivals", source: "new", productIds: [], limit: 4, href: "/products?sort=newest" } },
    { id: "services", type: "services", visible: true, data: { title: "Need it installed? Our technicians can do that too.", note: "We regularly install in Colombo, Piliyandala, Kesbewa, Boralesgamuwa, Horana and Bandaragama.", items: [
      { href: "/services/cctv-installation", title: "CCTV installation", text: "Site visit, cabling, mounting and setup for homes, shops and offices.", icon: "camera" },
      { href: "/services/remote-monitoring", title: "Remote viewing", text: "Watch your cameras from your phone, wherever you are.", icon: "screen" },
      { href: "/services/access-control", title: "Access control", text: "Fingerprint, card and smart lock systems for doors and gates.", icon: "lock" },
      { href: "/services/maintenance-support", title: "Maintenance", text: "Health checks, repairs and updates for systems already installed.", icon: "tools" },
    ] } },
    { id: "reviews", type: "reviews", visible: true, data: { title: "What customers say" } },
    { id: "brands", type: "brands", visible: true, data: { title: "Brands we install and support", logos: [["Dahua", "/dahua.svg"], ["EZVIZ", "/ezviz.svg"], ["TP-Link", "/tplink.svg"], ["Ubiquiti", "/ubiquiti.svg"], ["Uniview", "/uniview.svg"]].map(([name, image]) => ({ name, image })) } },
    { id: "recent", type: "recent", visible: true, data: {} },
  ],
});

const site = (settings?: Settings | null): SiteContent => ({
  announcement: { text: settings?.announcement || "", href: "" },
  footer: {
    tagline: "CCTV and smart security products and installation for homes, shops and offices across Sri Lanka.", newsletterTitle: "New products and offers by email", newsletterText: "Only occasional updates from CAMX.lk.", note: "",
    groups: [
      { title: "Shop", links: [["All products", "/products"], ["Special offers", "/products?onSale=true"], ["Compare", "/compare"], ["Request a quotation", "/quote"], ["Track an order", "/track-order"]] },
      { title: "Company", links: [["About us", "/about"], ["Services", "/services"], ["Contact", "/contact"], ["FAQ", "/faq"], ["Support", "/support"]] },
      { title: "Policies", links: [["Shipping", "/shipping-policy"], ["Refunds", "/refund-policy"], ["Privacy", "/privacy-policy"], ["Terms", "/terms-and-conditions"]] },
    ].map((group) => ({ title: group.title, links: group.links.map(([label, href]) => ({ label, href })) })),
  },
  contact: { title: "Contact us", intro: "Tell us what you want to protect and we will suggest the right equipment.", hours: "Monday to Saturday, 8.00 am to 8.00 pm", whatsapp: "", whatsappMessage: "" },
});

export function defaultContent<K extends ContentKey>(key: K, settings?: Settings | null): ContentOf<K> {
  const value = key === "home" ? home(settings) : key === "site" ? site(settings) : (pages[key as PageKey] as PageContent);
  return structuredClone(value) as ContentOf<K>;
}
