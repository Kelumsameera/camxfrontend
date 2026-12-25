import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Camera, Lock, MonitorSmartphone, Wrench } from "lucide-react";
import JsonLd from "./components/JsonLd";
import ProductSection from "./components/ProductSection";
import RecentlyViewed from "./components/RecentlyViewed";
import Stars from "./components/Stars";
import { getCategories, getHome, getHomeReviews, getSettings, SITE_URL } from "@/lib/server";
import { isRemoteUnknown, productCount, safeImage } from "@/lib/shop";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const SERVICES = [
  { href: "/services/cctv-installation", title: "CCTV installation", text: "Site visit, cabling, mounting and setup for homes, shops and offices.", Icon: Camera },
  { href: "/services/remote-monitoring", title: "Remote viewing", text: "Watch your cameras from your phone, wherever you are.", Icon: MonitorSmartphone },
  { href: "/services/access-control", title: "Access control", text: "Fingerprint, card and smart lock systems for doors and gates.", Icon: Lock },
  { href: "/services/maintenance-support", title: "Maintenance", text: "Health checks, repairs and updates for systems already installed.", Icon: Wrench },
];
const BRANDS = [["Dahua", "/dahua.svg"], ["EZVIZ", "/ezviz.svg"], ["TP-Link", "/tplink.svg"], ["Ubiquiti", "/ubiquiti.svg"], ["Uniview", "/uniview.svg"]];

export default async function HomePage() {
  const [home, categories, settings, reviews] = await Promise.all([getHome(), getCategories(), getSettings(), getHomeReviews()]);
  const visible = categories.filter((category) => category.isActive !== false);
  const featured = home.featured.length ? home.featured : home.newArrivals;

  return (
    <main>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: "CAMX.lk", url: SITE_URL, potentialAction: { "@type": "SearchAction", target: `${SITE_URL}/products?q={search_term_string}`, "query-input": "required name=search_term_string" } }} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Store", name: "CAMX.lk", url: SITE_URL, image: `${SITE_URL}/logo.png`, telephone: settings.contactPhone || "+94722400123", email: settings.contactEmail || "info@camx.lk", address: { "@type": "PostalAddress", streetAddress: settings.contactAddress || "187/B/1 Colombo - Horana Road, Bokundara", addressLocality: "Piliyandala", addressCountry: "LK" } }} />

      <section className="relative isolate overflow-hidden">
        <Image src="/hero-light.png" alt="" fill priority sizes="100vw" className="-z-10 object-cover object-right dark:hidden" />
        <Image src="/hero-dark.png" alt="" fill loading="lazy" sizes="100vw" className="-z-10 hidden object-cover object-right dark:block" />
        <div className="absolute inset-0 -z-10 bg-white/85 dark:bg-[#0a0f1c]/85 lg:bg-white/70 lg:dark:bg-[#0a0f1c]/70" />
        <div className="shell py-20 lg:py-32">
          <h1 className="max-w-2xl text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">See what matters, from anywhere.</h1>
          <p className="mt-5 max-w-lg text-lg leading-8 text-foreground/80">CCTV cameras and smart security for homes and businesses across Sri Lanka. Buy online, or let our team install it for you.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link href="/products" className="btn btn-primary">Shop cameras</Link><Link href="/contact" className="btn btn-outline">Ask about installation</Link></div>
        </div>
      </section>

      {visible.length > 0 && (
        <section className="shell pt-12 lg:pt-16">
          <h2 className="mb-6 text-2xl font-semibold tracking-tight sm:text-3xl">Shop by category</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {visible.slice(0, 8).map((category) => {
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
      )}

      <ProductSection title={home.featured.length ? "Featured" : "New arrivals"} products={featured} href="/products" />

      {settings.promoTitle && (
        <section className="shell py-6">
          <div className="flex flex-col items-start gap-5 rounded-3xl bg-secondary p-8 text-white sm:p-12 lg:flex-row lg:items-center lg:justify-between">
            <div><h2 className="text-3xl font-semibold tracking-tight">{settings.promoTitle}</h2>{settings.promoText && <p className="mt-2 max-w-xl text-white/90">{settings.promoText}</p>}</div>
            {settings.promoLink && <Link href={settings.promoLink} className="btn shrink-0 bg-white text-[#0b1220] hover:bg-slate-100">See the offer</Link>}
          </div>
        </section>
      )}

      <ProductSection title="Best sellers" products={home.bestSellers.slice(0, 4)} />
      <ProductSection title="Special offers" products={home.onSale.slice(0, 4)} href="/products?onSale=true" />
      <ProductSection title="Popular this month" products={home.trending.slice(0, 4)} />
      {home.featured.length > 0 && <ProductSection title="New arrivals" products={home.newArrivals.slice(0, 4)} href="/products?sort=newest" />}

      <section className="mt-8 bg-muted py-16 lg:py-20">
        <div className="shell">
          <div className="flex flex-wrap items-end justify-between gap-4"><h2 className="max-w-xl text-2xl font-semibold tracking-tight sm:text-3xl">Need it installed? Our technicians can do that too.</h2><Link href="/services" className="link py-2 text-sm">All services</Link></div>
          <ul className="mt-8 grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
            {SERVICES.map(({ href, title, text, Icon }) => <li key={href} className="bg-card"><Link href={href} className="block h-full p-6 hover:text-secondary dark:hover:text-[#8ea6ff]"><Icon aria-hidden size={24} /><h3 className="mt-5 font-semibold">{title}</h3><p className="mt-1.5 text-sm leading-6 text-subtle">{text}</p></Link></li>)}
          </ul>
          <p className="mt-6 text-sm text-subtle">We regularly install in Colombo, Piliyandala, Kesbewa, Boralesgamuwa, Horana and Bandaragama.</p>
        </div>
      </section>

      {reviews.length > 0 && (
        <section className="shell py-14">
          <h2 className="mb-6 text-2xl font-semibold tracking-tight sm:text-3xl">What customers say</h2>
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
      )}

      <section className="shell py-14">
        <h2 className="text-center text-sm font-medium text-subtle">Brands we install and support</h2>
        <ul className="mt-6 flex flex-wrap items-center justify-center gap-3">{BRANDS.map(([name, logo]) => <li key={name} className="flex h-20 w-36 items-center justify-center rounded-2xl border border-border bg-white p-5"><Image src={logo} alt={name} width={100} height={40} className="max-h-10 w-auto object-contain" /></li>)}</ul>
      </section>
      <RecentlyViewed />
    </main>
  );
}
