import { getAllProducts, SITE_URL } from "@/lib/server";
import { discountOf, nameOf, productHref, safeImage } from "@/lib/shop";

export const revalidate = 3600;

const xml = (value: string) => value.replace(/<[^>]*>/g, " ").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/[<>&'"]/g, (char) => `&#${char.charCodeAt(0)};`).trim();
const absolute = (path: string) => (path.startsWith("/") ? SITE_URL + path : path);

// Product feed for Google Merchant Center.
export async function GET() {
  const items = (await getAllProducts()).flatMap((product) => (product.variants?.length ? product.variants : [null]).map((variant) => {
    const { price, labelPrice, stock } = variant || product;
    const sale = discountOf(price, labelPrice) > 0;
    const fields: Record<string, string | undefined> = {
      id: variant?.sku || product.productId, item_group_id: variant ? product.productId : undefined, title: variant ? `${product.name} - ${variant.name}` : product.name, description: product.description || product.name,
      link: absolute(productHref(product)), image_link: absolute(safeImage(variant?.image || product.images?.[0])), availability: stock > 0 && product.isAvailable !== false ? "in_stock" : "out_of_stock", condition: "new",
      price: `${sale ? labelPrice : price} LKR`, sale_price: sale ? `${price} LKR` : undefined, brand: product.brand, gtin: variant ? undefined : product.barcode, product_type: nameOf(product.category),
    };
    return `<item>${Object.entries(fields).filter(([, value]) => value).map(([key, value]) => `<g:${key}>${xml(String(value)).slice(0, 5000)}</g:${key}>`).join("")}</item>`;
  }));
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>CAMX.lk</title><link>${SITE_URL}</link><description>CAMX.lk products</description>${items.join("")}</channel></rss>`, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
