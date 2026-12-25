type Period = { startsAt?: string | null; endsAt?: string | null };
export type LinkItem = { label: string; href: string };
export type Slide = Period & { heading: string; text: string; image: string; imageDark: string; mobileImage: string; alt: string; buttons: LinkItem[]; visible: boolean };
export type SectionData = {
  hero: { slides: Slide[] };
  categories: { title: string; slugs: string[] };
  products: { title: string; source: "featured" | "new" | "bestsellers" | "sale" | "trending" | "manual"; productIds: string[]; limit: number; href: string };
  promo: { title: string; text: string; image: string; mobileImage: string; alt: string; button: LinkItem | null };
  services: { title: string; note: string; items: { title: string; text: string; href: string; icon: "camera" | "screen" | "lock" | "tools" }[] };
  reviews: { title: string };
  brands: { title: string; logos: { name: string; image: string }[] };
  text: { title: string; html: string };
  recent: Record<string, never>;
};
export type SectionType = keyof SectionData;
export type Section = { [T in SectionType]: Period & { id: string; type: T; visible: boolean; data: SectionData[T] } }[SectionType];
type Seo = { seoTitle: string; seoDescription: string };
export type HomeContent = Seo & { sections: Section[] };
export type PageContent = Seo & { title: string; intro: string; updated: string; sections: { title: string; html: string }[] };
export type SiteContent = {
  announcement: Period & { text: string; href: string };
  footer: { tagline: string; newsletterTitle: string; newsletterText: string; groups: { title: string; links: LinkItem[] }[]; note: string };
  contact: { title: string; intro: string; hours: string; whatsapp: string; whatsappMessage: string };
};
export type PageKey = "about" | "faq" | "shipping-policy" | "refund-policy" | "privacy-policy" | "terms-and-conditions";
export type ContentKey = "home" | "site" | PageKey;
export type ContentOf<K extends ContentKey> = K extends "home" ? HomeContent : K extends "site" ? SiteContent : PageContent;
