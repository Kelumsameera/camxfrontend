import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "../components/JsonLd";

export const metadata: Metadata = { title: "FAQ", description: "Answers about CAMX.lk products, installation, payment and support.", alternates: { canonical: "/faq" } };

const FAQS = [
  ["What services does CAMX.lk provide?", "CCTV camera installation, smart surveillance systems, access control, security maintenance and monitoring systems across Sri Lanka."],
  ["Do your CCTV systems support remote viewing?", "Yes. Most of our CCTV systems support remote access through mobile apps and desktop platforms, so you can check your property from anywhere."],
  ["Do you provide installation services?", "Yes. Our technical team handles installation, system setup, testing and customer guidance for all supported products."],
  ["How long does installation take?", "It depends on the size and complexity of the project. Standard home installations are usually completed within one day."],
  ["What payment methods do you accept?", "Cash on delivery and bank transfer. The methods available for your order are shown at checkout."],
  ["Do your products include warranties?", "Most products and installations include warranty coverage. The period varies by manufacturer and service agreement."],
  ["Can I cancel or return an order?", "You can cancel an order yourself until we start processing it, and request a return within 7 days of delivery. Both are under My orders."],
  ["Can I request technical support after installation?", "Yes. We provide technical support, troubleshooting and maintenance for installed systems."],
  ["Do you provide security solutions for businesses?", "Yes. We design surveillance and security solutions for offices, warehouses, factories, shops and industrial sites."],
];

export default function FAQPage() {
  return (
    <main className="page">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQS.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })) }} />
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <h1 className="title">Frequently asked questions</h1>
        <div className="mt-8 divide-y divide-border border-y border-border">{FAQS.map(([question, answer]) => <details key={question} className="group py-1"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium [&::-webkit-details-marker]:hidden">{question}<span aria-hidden className="text-xl transition-transform group-open:rotate-45">+</span></summary><p className="pb-5 leading-7 text-subtle">{answer}</p></details>)}</div>
        <p className="mt-8 text-subtle">Still need help? <Link href="/contact" className="link">Contact us</Link>.</p>
      </div>
    </main>
  );
}
