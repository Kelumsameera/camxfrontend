import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import JsonLd from "@/app/components/JsonLd";
import ProductDetail from "@/app/components/ProductDetail";
import ProductReviews from "@/app/components/ProductReviews";
import ProductSection from "@/app/components/ProductSection";
import ProductExtras from "@/app/components/ProductExtras";
import RecentlyViewed from "@/app/components/RecentlyViewed";
import Specifications from "@/app/components/Specifications";
import { getProduct, getProductPage, getRelated, getSettings, SITE_URL } from "@/lib/server";
import { nameOf, preorderable, productHref, safeImage, slugOf } from "@/lib/shop";

type Props = { params: Promise<{ id: string }> };
const plain = (text = "") => text.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct(decodeURIComponent((await params).id));
  if (!product) return { title: "Product not found", robots: { index: false } };
  const title = product.seoTitle || product.name;
  const description = product.seoDescription || plain(product.description).slice(0, 160) || `Buy ${product.name} online at CAMX.lk.`;
  return { title, description, alternates: { canonical: productHref(product) }, openGraph: { type: "website", title, description, url: productHref(product), images: [safeImage(product.images?.[0])] } };
}

export default async function Page({ params }: Props) {
  const product = await getProduct(decodeURIComponent((await params).id));
  if (!product) notFound();
  const category = slugOf(product.category);
  const [related, settings, extras] = await Promise.all([category ? getProductPage(new URLSearchParams({ paginated: "true", limit: "5", category })) : null, getSettings(), getRelated(product.productId)]);
  const url = `${SITE_URL}${productHref(product)}`;
  const inStock = product.stock > 0 && product.isAvailable !== false;
  const condition = { new: "NewCondition", open_box: "UsedCondition", refurbished: "RefurbishedCondition", used: "UsedCondition" }[product.condition || "new"];
  const offer = { priceCurrency: "LKR", availability: `https://schema.org/${inStock ? "InStock" : preorderable(product) ? "PreOrder" : "OutOfStock"}`, itemCondition: `https://schema.org/${condition}`, url };
  const prices = (product.variants || []).map((variant) => variant.price);

  return (
    <main className="page">
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "Product", name: product.name, description: plain(product.description) || undefined, image: (product.images || []).map(safeImage).map((image) => (image.startsWith("/") ? SITE_URL + image : image)),
        sku: product.sku || product.productId, gtin: product.barcode || undefined, brand: product.brand ? { "@type": "Brand", name: product.brand } : undefined,
        offers: prices.length > 1 ? { "@type": "AggregateOffer", ...offer, lowPrice: Math.min(...prices), highPrice: Math.max(...prices), offerCount: prices.length } : { "@type": "Offer", ...offer, price: product.price },
        ...(product.reviews ? { aggregateRating: { "@type": "AggregateRating", ratingValue: product.rating, reviewCount: product.reviews } } : {}),
      }} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [["Products", "/products"], ...(category ? [[nameOf(product.category), `/products?category=${category}`]] : []), [product.name, productHref(product)]].map(([name, path], index) => ({ "@type": "ListItem", position: index + 1, name, item: SITE_URL + path })) }} />
      <div className="shell">
        <nav aria-label="Breadcrumb" className="mb-6 truncate text-sm text-subtle"><Link href="/products" className="hover:underline">Products</Link>{category && <> / <Link href={`/products?category=${category}`} className="hover:underline">{nameOf(product.category)}</Link></>} / <span aria-current="page">{product.name}</span></nav>
        <ProductDetail product={product} shipping={settings.shipping} />
        <ProductExtras product={product} related={extras} />
        <Specifications specifications={product.specifications} />
        <ProductReviews productId={product._id} />
      </div>
      <ProductSection title="Accessories" products={extras.accessories} />
      <ProductSection title="Related products" products={(related?.products || []).filter((item) => item._id !== product._id).slice(0, 4)} />
      <RecentlyViewed current={product} />
    </main>
  );
}
