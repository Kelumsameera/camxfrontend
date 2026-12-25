import Link from "next/link";
import Rich from "../components/Rich";
import { getContent, pageMetadata } from "@/lib/server";

export const generateMetadata = () => pageMetadata("about");

export default async function AboutPage() {
  const { title, intro, sections } = await getContent("about");
  return (
    <main className="page">
      <div className="shell">
        <h1 className="max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">{title}</h1>
        {intro && <p className="mt-6 max-w-2xl text-lg leading-8 text-subtle">{intro}</p>}
        {sections.length > 0 && <div className="mt-14 grid gap-10 border-t border-border pt-12 md:grid-cols-2">{sections.slice(0, 2).map((section, index) => <section key={index}><h2 className="text-2xl font-semibold">{section.title}</h2><Rich html={section.html} className="mt-3 leading-7 text-subtle" /></section>)}</div>}
        {sections.slice(2).map((section, index) => <section key={index} className="mt-14 rounded-3xl bg-muted p-8 sm:p-12"><h2 className="text-2xl font-semibold">{section.title}</h2><Rich html={section.html} className="mt-8 text-sm leading-6 text-subtle [&_li]:m-0! [&_strong]:text-base [&_strong]:text-foreground [&_ul]:grid [&_ul]:list-none [&_ul]:gap-8 [&_ul]:p-0 sm:[&_ul]:grid-cols-2 lg:[&_ul]:grid-cols-4" /></section>)}
        <div className="mt-12 flex flex-wrap gap-3"><Link href="/contact" className="btn btn-primary">Talk to us</Link><Link href="/products" className="btn btn-outline">Browse products</Link></div>
      </div>
    </main>
  );
}
