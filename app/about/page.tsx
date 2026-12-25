import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "About us", description: "CAMX.lk supplies and installs CCTV and smart security systems across Sri Lanka.", alternates: { canonical: "/about" } };

const REASONS = [["Professional installation", "Experienced technicians and clean, reliable installations."], ["Current technology", "Modern CCTV systems with smart surveillance features."], ["Built to last", "Stable security systems for homes, shops and industrial sites."], ["Support afterwards", "Friendly technical support and after-sales service."]];

export default function AboutPage() {
  return (
    <main className="page">
      <div className="shell">
        <h1 className="max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">We make homes and businesses in Sri Lanka safer.</h1>
        <p className="mt-6 max-w-2xl text-lg leading-8 text-subtle">CAMX.lk supplies, installs and maintains CCTV, surveillance and smart security systems for homes, offices, shops and enterprises.</p>
        <div className="mt-14 grid gap-10 border-t border-border pt-12 md:grid-cols-2">
          <section><h2 className="text-2xl font-semibold">Who we are</h2><p className="mt-3 leading-7 text-subtle">We specialise in CCTV surveillance and smart security technology, backed by professional installation and long-term technical support.</p></section>
          <section><h2 className="text-2xl font-semibold">Our mission</h2><p className="mt-3 leading-7 text-subtle">To deliver reliable, modern and affordable security through good equipment and expert service.</p></section>
        </div>
        <section className="mt-14 rounded-3xl bg-muted p-8 sm:p-12"><h2 className="text-2xl font-semibold">Why customers choose us</h2><dl className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">{REASONS.map(([title, text]) => <div key={title}><dt className="font-semibold">{title}</dt><dd className="mt-1.5 text-sm leading-6 text-subtle">{text}</dd></div>)}</dl></section>
        <div className="mt-12 flex flex-wrap gap-3"><Link href="/contact" className="btn btn-primary">Talk to us</Link><Link href="/products" className="btn btn-outline">Browse products</Link></div>
      </div>
    </main>
  );
}
