import { connection } from "next/server";
import { getAllProducts, SITE_URL } from "@/lib/server";
import { availabilityOf, gtinOf } from "@/lib/structured";
import { discountOf, nameOf, productHref, safeImage } from "@/lib/shop";

const xml = (value: string) => value.replace(/<[^>]*>/g, " ").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/[<>&'"]/g, (char) => `&#${char.charCodeAt(0)};`).trim();
const absolute = (path: string) => (path.startsWith("/") ? SITE_URL + path : path);

// Product feed for Google Merchant Center.
export async function GET() {
  await connection(); // Not written during the build, when the API may be away.
  const products = await getAllProducts();
  // An empty feed would make Google remove every product; an error makes it try again later.
  if (!products) return new Response("The products are not available at the moment.", { status: 503, headers: { "Retry-After": "600" } });
  const items = products.flatMap((product) => (product.variants?.length ? product.variants : [null]).map((variant) => {
    const { price, labelPrice } = variant || product;
    const availability = availabilityOf(product, variant);
    const [first, ...others] = product.images || [];
    const sale = discountOf(price, labelPrice) > 0;
    const fields: Record<string, string | undefined> = {
      id: variant?.sku || product.productId, item_group_id: variant ? product.productId : undefined, title: variant ? `${product.name} - ${variant.name}` : product.name, description: product.description || product.name,
      link: absolute(productHref(product)), image_link: absolute(safeImage(variant?.image || first)), additional_image_link: others.slice(0, 10).map((image) => absolute(safeImage(image))).join(","), availability, availability_date: availability === "preorder" ? product.preorder?.availableFrom || undefined : undefined,
      condition: product.condition ? ({ new: "new", open_box: "used", refurbished: "refurbished", used: "used" } as const)[product.condition] : "new",
      price: `${sale ? labelPrice : price} LKR`, sale_price: sale ? `${price} LKR` : undefined, brand: product.brand, gtin: variant ? undefined : gtinOf(product.barcode), mpn: variant ? undefined : product.sku, product_type: nameOf(product.category),
    };
    return `<item>${Object.entries(fields).filter(([, value]) => value).map(([key, value]) => `<g:${key}>${xml(String(value)).slice(0, 5000)}</g:${key}>`).join("")}</item>`;
  }));
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>CAMX.lk</title><link>${SITE_URL}</link><description>CAMX.lk products</description>${items.join("")}</channel></rss>`, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, s-maxage=900" } });
}
