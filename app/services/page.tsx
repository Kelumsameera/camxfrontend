import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SERVICES } from "@/lib/services";

export const metadata: Metadata = { title: "Services", description: "CCTV installation, remote monitoring, access control and maintenance across Sri Lanka.", alternates: { canonical: "/services" } };

export default function ServicesPage() {
  return (
    <main className="page">
      <div className="shell">
        <h1 className="title">Services</h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-subtle">From a single camera at home to access control across several sites.</p>
        <ul className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">{SERVICES.map((service) => <li key={service.slug}><Link href={`/services/${service.slug}`} className="panel group flex h-full flex-col p-7 hover:border-foreground/40"><h2 className="text-lg font-semibold">{service.title}</h2><p className="mt-2 leading-7 text-subtle">{service.description}</p><ArrowRight aria-hidden size={18} className="mt-6 transition-transform group-hover:translate-x-1" /></Link></li>)}</ul>
        <section className="mt-14 border-t border-border pt-10"><h2 className="text-xl font-semibold">Computer and mobile repair</h2><p className="mt-2 max-w-2xl leading-7 text-subtle">Our workshop also handles PC troubleshooting, hardware repair, upgrades, regular system maintenance and smartphone display replacement. <Link href="/contact" className="link">Ask for a quote</Link>.</p></section>
      </div>
    </main>
  );
}
