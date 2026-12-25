import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Camera, Lock, MonitorSmartphone, Wrench } from "lucide-react";
import Hero from "./components/Hero";
import JsonLd from "./components/JsonLd";
import ProductSection from "./components/ProductSection";
import RecentlyViewed from "./components/RecentlyViewed";
import Rich from "./components/Rich";
import Stars from "./components/Stars";
import type { Section, SectionData } from "@/lib/content/types";
import { getCategories, getContent, getHome, getHomeReviews, getProductsById, getSettings, SITE_URL, type HomeProducts } from "@/lib/server";
import { isRemoteUnknown, productCount, safeImage, type CategoryNode, type HomeReview, type Product } from "@/lib/shop";

export async function generateMetadata(): Promise<Metadata> {
  const { seoTitle, seoDescription } = await getContent("home");
  return { alternates: { canonical: "/" }, ...(seoTitle && { title: { absolute: seoTitle } }), ...(seoDescription && { description: seoDescription }) };
}

const ICONS = { camera: Camera, screen: MonitorSmartphone, lock: Lock, tools: Wrench };
const TITLE = "text-2xl font-semibold tracking-tight sm:text-3xl";

function Categories({ data, categories }: { data: SectionData["categories"]; categories: CategoryNode[] }) {
  const active = categories.filter((category) => category.isActive !== false);
  const chosen = data.slugs.length ? data.slugs.flatMap((slug) => active.find((category) => category.slug === slug) || []) : active.slice(0, 8);
  if (!chosen.length) return null;
  return (
    <section className="shell pt-12 lg:pt-16">
      {data.title && <h2 className={`mb-6 ${TITLE}`}>{data.title}</h2>}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {chosen.map((category) => {
          const image = category.image ? safeImage(category.image) : "";
          return (
            <li key={category._id}>
              <Link href={`/products?category=${category.slug}`} className="group flex h-full items-center justify-between gap-4 rounded-2xl bg-muted p-6 hover:ring-1 hover:ring-foreground/20">
                <span><span className="block text-lg font-semibold">{category.name}</span><span className="text-sm text-subtle">{productCount(category)} {productCount(category) === 1 ? "product" : "products"}</span></span>
                {image && image !== "/placeholder.jpg" ? <Image src={image} alt="" width={72} height={72} unoptimized={isRemoteUnknown(image)} className="size-18 rounded-xl object-contain" /> : <ArrowRight aria-hidden className="text-subtle transition-transform group-hover:translate-x-1" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Promo({ data }: { data: SectionData["promo"] }) {
  return (
    <section className="shell py-6">
      <div className="relative isolate flex flex-col items-start gap-5 overflow-hidden rounded-3xl bg-secondary p-8 text-white sm:p-12 lg:flex-row lg:items-center lg:justify-between">
        {data.image && <Image src={safeImage(data.image)} alt={data.alt} fill sizes="100vw" unoptimized={isRemoteUnknown(data.image)} className={`-z-10 object-cover ${data.mobileImage ? "hidden sm:block" : ""}`} />}
        {data.mobileImage && <Image src={safeImage(data.mobileImage)} alt={data.alt} fill sizes="100vw" unoptimized={isRemoteUnknown(data.mobileImage)} className="-z-10 object-cover sm:hidden" />}
        {(data.image || data.mobileImage) && <div className="absolute inset-0 -z-10 bg-[#0b1220]/65" />}
        <div><h2 className="text-3xl font-semibold tracking-tight">{data.title}</h2>{data.text && <p className="mt-2 max-w-xl text-white/90">{data.text}</p>}</div>
        {data.button && <Link href={data.button.href} className="btn shrink-0 bg-white text-[#0b1220] hover:bg-slate-100">{data.button.label}</Link>}
      </div>
    </section>
  );
}

function Services({ data }: { data: SectionData["services"] }) {
  return (
    <section className="mt-8 bg-muted py-16 lg:py-20">
      <div className="shell">
        <div className="flex flex-wrap items-end justify-between gap-4"><h2 className={`max-w-xl ${TITLE}`}>{data.title}</h2><Link href="/services" className="link py-2 text-sm">All services</Link></div>
        <ul className="mt-8 grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {data.items.map(({ href, title, text, icon }) => { const Icon = ICONS[icon]; return <li key={title} className="bg-card"><Link href={href} className="block h-full p-6 hover:text-secondary dark:hover:text-[#8ea6ff]"><Icon aria-hidden size={24} /><h3 className="mt-5 font-semibold">{title}</h3><p className="mt-1.5 text-sm leading-6 text-subtle">{text}</p></Link></li>; })}
        </ul>
        {data.note && <p className="mt-6 text-sm text-subtle">{data.note}</p>}
      </div>
    </section>
  );
}

function Reviews({ title, reviews }: { title: string; reviews: HomeReview[] }) {
  if (!reviews.length) return null;
  return (
    <section className="shell py-14">
      <h2 className={`mb-6 ${TITLE}`}>{title}</h2>
      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {reviews.map((review) => (
          <li key={review._id} className="panel p-6">
            <Stars rating={review.rating} />
            <h3 className="mt-3 font-semibold">{review.title}</h3>
            <p className="mt-1.5 line-clamp-4 text-sm leading-6 text-subtle">{review.comment}</p>
            <p className="mt-4 text-sm">{review.name}{review.verified && <span className="text-emerald-700 dark:text-emerald-400"> · Verified purchase</span>}</p>
            {review.productId && <Link href={`/products/${encodeURIComponent(review.productId.productId)}`} className="link mt-1 inline-block text-sm">{review.productId.name}</Link>}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Brands({ data }: { data: SectionData["brands"] }) {
  const logos = data.logos.filter((logo) => logo.image);
  if (!logos.length) return null;
  return (
    <section className="shell py-14">
      {data.title && <h2 className="text-center text-sm font-medium text-subtle">{data.title}</h2>}
      <ul className="mt-6 flex flex-wrap items-center justify-center gap-3">{logos.map(({ name, image }) => <li key={name} className="flex h-20 w-36 items-center justify-center rounded-2xl border border-border bg-white p-5"><Image src={safeImage(image)} alt={name} width={100} height={40} unoptimized={isRemoteUnknown(image)} className="max-h-10 w-auto object-contain" /></li>)}</ul>
    </section>
  );
}

const LISTS: Record<Exclude<SectionData["products"]["source"], "manual">, keyof HomeProducts> = { featured: "featured", new: "newArrivals", bestsellers: "bestSellers", sale: "onSale", trending: "trending" };

export default async function HomePage() {
  const [content, home, categories, settings, reviews] = await Promise.all([getContent("home"), getHome(), getCategories(), getSettings(), getHomeReviews()]);
  const { sections } = content;
  const picked = new Map((await getProductsById([...new Set(sections.flatMap((section) => (section.type === "products" && section.data.source === "manual" ? section.data.productIds : [])))])).map((product) => [product.productId, product]));
  const firstHero = sections.findIndex((section) => section.type === "hero" && section.data.slides.length);

  function render(section: Section, index: number) {
    switch (section.type) {
      case "hero": return <Hero key={section.id} slides={section.data.slides} top={index === firstHero} />;
      case "categories": return <Categories key={section.id} data={section.data} categories={categories} />;
      case "products": {
        const { source, productIds, limit, title, href } = section.data;
        const products: Product[] = source === "manual" ? productIds.flatMap((id) => picked.get(id) || []) : home[LISTS[source]];
        return <ProductSection key={section.id} title={title} products={products.slice(0, limit)} href={href || undefined} />;
      }
      case "promo": return <Promo key={section.id} data={section.data} />;
      case "services": return <Services key={section.id} data={section.data} />;
      case "reviews": return <Reviews key={section.id} title={section.data.title} reviews={reviews} />;
      case "brands": return <Brands key={section.id} data={section.data} />;
      case "text": return <section key={section.id} className="mx-auto max-w-3xl px-4 py-10 sm:px-6">{section.data.title && <h2 className={`mb-4 ${TITLE}`}>{section.data.title}</h2>}<Rich html={section.data.html} className="leading-7" /></section>;
      case "recent": return <RecentlyViewed key={section.id} />;
    }
  }

  return (
    <main>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: "CAMX.lk", url: SITE_URL, potentialAction: { "@type": "SearchAction", target: `${SITE_URL}/products?q={search_term_string}`, "query-input": "required name=search_term_string" } }} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Store", name: "CAMX.lk", url: SITE_URL, image: `${SITE_URL}/logo.png`, telephone: settings.contactPhone || "+94722400123", email: settings.contactEmail || "info@camx.lk", address: { "@type": "PostalAddress", streetAddress: settings.contactAddress || "187/B/1 Colombo - Horana Road, Bokundara", addressLocality: "Piliyandala", addressCountry: "LK" }, sameAs: [settings.facebook, settings.instagram, settings.youtube, settings.linkedin].filter(Boolean) }} />
      {firstHero < 0 && <h1 className="sr-only">CAMX.lk</h1>}
      {sections.map(render)}
    </main>
  );
}
