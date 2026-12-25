import { preorderable, productHref, safeImage, type Product } from "./shop";

// Only real GTINs are published. Barcodes the shop prints itself (starting with 2) mean nothing to anyone else.
export function gtinOf(code?: string | null): string | undefined {
  if (!code || !/^(\d{8}|\d{12,14})$/.test(code) || /^0?2/.test(code.padStart(14, "0").slice(1))) return undefined;
  const digits = [...code].map(Number);
  const check = digits.pop();
  const sum = digits.reverse().reduce((total, digit, index) => total + digit * (index % 2 ? 1 : 3), 0);
  return (10 - (sum % 10)) % 10 === check ? code : undefined;
}
export const plain = (text = "") => text.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
export type Availability = "in_stock" | "out_of_stock" | "preorder";
export function availabilityOf(product: Product, variant?: { stock: number } | null): Availability {
  if ((variant || product).stock > 0 && product.isAvailable !== false) return "in_stock";
  return !variant && preorderable(product) ? "preorder" : "out_of_stock";
}
const SCHEMA_AVAILABILITY = { in_stock: "InStock", out_of_stock: "OutOfStock", preorder: "PreOrder" };
const SCHEMA_CONDITION = { new: "NewCondition", open_box: "UsedCondition", refurbished: "RefurbishedCondition", used: "UsedCondition" };

export function productSchema(product: Product, site: string): object {
  const absolute = (path: string) => (path.startsWith("/") ? site + path : path);
  const url = site + productHref(product);
  const offer = (price: number, variant?: { stock: number }) => ({ "@type": "Offer", url, priceCurrency: "LKR", price, availability: `https://schema.org/${SCHEMA_AVAILABILITY[availabilityOf(product, variant)]}`, ...(product.condition ? { itemCondition: `https://schema.org/${SCHEMA_CONDITION[product.condition]}` } : {}) });
  const common = {
    "@context": "https://schema.org", name: product.name, description: plain(product.description) || undefined, image: (product.images || []).map(safeImage).map(absolute), url,
    brand: product.brand ? { "@type": "Brand", name: product.brand } : undefined,
    ...(product.reviews ? { aggregateRating: { "@type": "AggregateRating", ratingValue: product.rating, reviewCount: product.reviews } } : {}),
  };
  if (!product.variants?.length) return { ...common, "@type": "Product", sku: product.sku || product.productId, gtin: gtinOf(product.barcode), offers: offer(product.price) };
  return { ...common, "@type": "ProductGroup", productGroupID: product.productId, hasVariant: product.variants.map((variant) => ({ "@type": "Product", name: `${product.name} - ${variant.name}`, sku: variant.sku, image: absolute(safeImage(variant.image || product.images?.[0])), offers: offer(variant.price, variant) })) };
}
