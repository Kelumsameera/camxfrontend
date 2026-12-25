import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getAllProducts, getCategories, getSettings, SITE_URL } from "@/lib/server";
import { SERVICES } from "@/lib/services";
import { productHref, type CategoryNode } from "@/lib/shop";

const slugs = (nodes: CategoryNode[]): string[] => nodes.filter((node) => node.isActive !== false).flatMap((node) => [node.slug, ...slugs(node.children)]);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection(); // Not written during the build, when the API may be away.
  const [products, categories, settings] = await Promise.all([getAllProducts(), getCategories(), getSettings()]);
  return [
    ...["", "/products", "/services", "/about", "/contact", "/support", "/quote", "/faq", "/shipping-policy", "/refund-policy", "/privacy-policy", "/terms-and-conditions", ...(settings.pcBuilder ? ["/pc-builder"] : [])].map((path) => ({ url: SITE_URL + path })),
    ...SERVICES.map((service) => ({ url: `${SITE_URL}/services/${service.slug}` })),
    ...slugs(categories).map((slug) => ({ url: `${SITE_URL}/products?category=${slug}` })),
    ...(products || []).map((product) => ({ url: SITE_URL + productHref(product), lastModified: product.updatedAt })),
  ];
}
