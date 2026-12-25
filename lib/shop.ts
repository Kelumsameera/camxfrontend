export type Named = string | { _id?: string; name?: string; slug?: string } | null | undefined;

export type Variant = { sku: string; name: string; price: number; labelPrice?: number; stock: number; image?: string };

export type Product = {
  _id: string;
  productId: string;
  name: string;
  description?: string;
  price: number;
  labelPrice?: number;
  images: string[];
  category?: Named;
  brand?: string;
  sku?: string;
  barcode?: string;
  stock: number;
  isAvailable?: boolean;
  isPublished?: boolean;
  isFeatured?: boolean;
  rating?: number;
  reviews?: number;
  tags?: string[];
  variants?: Variant[];
  specifications?: { featureData?: string };
  seoTitle?: string;
  seoDescription?: string;
  updatedAt?: string;
  attributes?: { name: string; value: string }[];
  warranty?: { months: number | null; type: "" | "manufacturer" | "store"; note: string };
  condition?: "" | "new" | "open_box" | "refurbished" | "used";
  compatibility?: { item: string; status: "yes" | "no" | "unknown"; note: string }[];
  videos?: string[];
  documents?: { title: string; url: string }[];
  accessories?: string[];
  boughtTogether?: string[];
  bundleItems?: { productId: string; variantSku?: string; quantity: number }[];
  preorder?: { enabled: boolean; remaining: number; availableFrom?: string | null; note: string };
  trackSerials?: boolean;
  reorderLevel?: number;
  shippingOptions?: { priceMatch?: boolean; protectionPlan?: boolean; protectionFeePercentage?: number; freeDelivery?: boolean; deliveryDaysMin?: number; deliveryDaysMax?: number; pickupAvailable?: boolean; pickupTime?: string };
};

export type RelatedProducts = { accessories: Product[]; boughtTogether: Product[]; bundle: { quantity: number; product: Product }[] };
export type CategoryNode = { _id: string; name: string; slug: string; description?: string; image?: string; isActive?: boolean; productCount: number; children: CategoryNode[] };

export type Settings = {
  announcement: string; promoTitle: string; promoText: string; promoLink: string;
  contactPhone: string; contactEmail: string; contactAddress: string;
  facebook: string; instagram: string; youtube: string; linkedin: string;
  shipping: { flatRate: number; freeThreshold: number | null; districtRates: Record<string, number> } | null;
  pcBuilder?: boolean;
  marketing: { ga4: string; googleAds: string; googleAdsPurchase: string; metaPixel: string; googleVerification: string; metaVerification: string };
};

export type Business = { legalName: string; registrationNumber: string; taxNumber: string; invoiceNote: string; alertEmail?: string; returnDays?: number };

export type HomeReview = { _id: string; name: string; rating: number; title: string; comment: string; verified: boolean; productId?: { name: string; productId: string } };
export type Review = { _id: string; name: string; rating: number; title: string; comment: string; createdAt: string; verified: boolean; helpful: number; adminReply?: string };

export const DISTRICTS = ["Ampara", "Anuradhapura", "Badulla", "Batticaloa", "Colombo", "Galle", "Gampaha", "Hambantota", "Jaffna", "Kalutara", "Kandy", "Kegalle", "Kilinochchi", "Kurunegala", "Mannar", "Matale", "Matara", "Monaragala", "Mullaitivu", "Nuwara Eliya", "Polonnaruwa", "Puttalam", "Ratnapura", "Trincomalee", "Vavuniya"];

export const CONDITIONS = { new: "New", open_box: "Open box", refurbished: "Refurbished", used: "Used" } as const;
export const conditionOf = (product: Product) => (product.condition ? CONDITIONS[product.condition] : "");
export function warrantyOf({ warranty }: Product): string {
  if (!warranty?.months) return "";
  const length = warranty.months % 12 === 0 ? `${warranty.months / 12} year${warranty.months === 12 ? "" : "s"}` : `${warranty.months} month${warranty.months === 1 ? "" : "s"}`;
  return `${length}${warranty.type ? ` ${warranty.type} warranty` : " warranty"}`;
}
// How many can be ordered now: what is in stock, or else the remaining pre-order places.
export const preorderable = (product: Product) => Boolean(product.preorder?.enabled && product.preorder.remaining > 0 && !product.variants?.length && product.stock <= 0 && product.isAvailable !== false);
export const formatDay = (value?: string | null) => (value ? new Date(value).toLocaleDateString("en-GB", { timeZone: "Asia/Colombo", day: "numeric", month: "long", year: "numeric" }) : "");
export const formatPrice = (value?: number) => `LKR ${Number(value || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
export const whatsappHref = ({ whatsapp, whatsappMessage }: { whatsapp: string; whatsappMessage: string }) => `https://wa.me/${whatsapp.replace(/\D/g, "")}${whatsappMessage ? `?text=${encodeURIComponent(whatsappMessage)}` : ""}`;
export const nameOf = (value: Named) => (typeof value === "string" ? value : value?.name || "");
export const slugOf = (value: Named) => (value && typeof value === "object" ? value.slug || "" : "");
export const productHref = (product: { productId?: string; _id: string }) => `/products/${encodeURIComponent(product.productId || product._id)}`;
export const discountOf = (price: number, labelPrice?: number) => (labelPrice && labelPrice > price ? Math.round((1 - price / labelPrice) * 100) : 0);
export const productCount = (node: CategoryNode): number => node.children.reduce((sum, child) => sum + productCount(child), node.productCount);

export function safeImage(src?: string): string {
  if (!src || src.includes("example.com") || !/^(https:\/\/|\/(?!\/))/.test(src)) return "/placeholder.jpg";
  // Ask Cloudinary for a web-sized copy instead of downloading the full original.
  return src.replace(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?=v\d+\/)/, "$1c_limit,w_1200,q_auto/");
}
// Product photos may come from hosts next/image is not configured for.
export const isRemoteUnknown = (src: string) => src.startsWith("http") && !src.startsWith("https://res.cloudinary.com/");
