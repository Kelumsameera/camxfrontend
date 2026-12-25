import type { MetadataRoute } from "next";
import { getAllProducts, getCategories, SITE_URL } from "@/lib/server";
import { SERVICES } from "@/lib/services";
import { productHref, type CategoryNode } from "@/lib/shop";

export const revalidate = 3600;

const slugs = (nodes: CategoryNode[]): string[] => nodes.filter((node) => node.isActive !== false).flatMap((node) => [node.slug, ...slugs(node.children)]);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories] = await Promise.all([getAllProducts(), getCategories()]);
  return [
    ...["", "/products", "/services", "/about", "/contact", "/support", "/quote", "/faq", "/shipping-policy", "/refund-policy", "/privacy-policy", "/terms-and-conditions"].map((path) => ({ url: SITE_URL + path })),
    ...SERVICES.map((service) => ({ url: `${SITE_URL}/services/${service.slug}` })),
    ...slugs(categories).map((slug) => ({ url: `${SITE_URL}/products?category=${slug}` })),
    ...products.map((product) => ({ url: SITE_URL + productHref(product), lastModified: product.updatedAt })),
  ];
}
