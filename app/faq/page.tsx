import Link from "next/link";
import JsonLd from "../components/JsonLd";
import Rich from "../components/Rich";
import { getContent, pageMetadata } from "@/lib/server";

export const generateMetadata = () => pageMetadata("faq");

export default async function FAQPage() {
  const { title, intro, sections } = await getContent("faq");
  return (
    <main className="page">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: sections.map((item) => ({ "@type": "Question", name: item.title, acceptedAnswer: { "@type": "Answer", text: item.html } })) }} />
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <h1 className="title">{title}</h1>
        {intro && <p className="mt-4 text-lg leading-8 text-subtle">{intro}</p>}
        <div className="mt-8 divide-y divide-border border-y border-border">{sections.map((item, index) => <details key={index} className="group py-1"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium [&::-webkit-details-marker]:hidden">{item.title}<span aria-hidden className="text-xl transition-transform group-open:rotate-45">+</span></summary><Rich html={item.html} className="pb-5 leading-7 text-subtle" /></details>)}</div>
        <p className="mt-8 text-subtle">Still need help? <Link href="/contact" className="link">Contact us</Link>.</p>
      </div>
    </main>
  );
}
